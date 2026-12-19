"""Eternity Telegram Bot & Mini App API (FastAPI + SQLite, Render-ready).

All secrets are loaded strictly from environment variables. Never commit tokens.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import os
import secrets
import sqlite3
import time
from collections.abc import Iterator
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Literal
from urllib.parse import parse_qsl

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("eternity-backend")

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
WEBHOOK_SECRET = os.getenv("WEBHOOK_SECRET", "").strip()
MINI_APP_URL = os.getenv("MINI_APP_URL", "").strip().rstrip("/")
ADMIN_TELEGRAM_ID_RAW = os.getenv("ADMIN_TELEGRAM_ID", "5794414807").strip().strip('"').strip("'")
ADMIN_TELEGRAM_ID = int(ADMIN_TELEGRAM_ID_RAW) if ADMIN_TELEGRAM_ID_RAW.isdigit() else None
CHANNEL_ID_RAW = os.getenv("CHANNEL_ID", "5630938933").strip().strip('"').strip("'")
CHANNEL_URL_ENV = os.getenv("CHANNEL_URL", "").strip().strip('"').strip("'")
CHANNEL_BONUS_STARS = 50
DB_PATH = Path(os.getenv("DATABASE_PATH", "data/eternity.sqlite3"))
DIST_DIR = (Path(__file__).resolve().parent.parent / "dist").resolve()

INIT_DATA_MAX_AGE_SECONDS = 86400
MIN_TOPUP_STARS = 25
MAX_TOPUP_STARS = 100000

VALID_CATEGORIES = {"telegram", "ai", "discord", "rust", "roblox", "pc"}
_channel_cache: dict[str, Any] = {"chat_id": None, "url": None, "checked_at": 0.0}

# Server-authoritative catalog (prices & delivery payloads live strictly on the server).
CATALOG: dict[str, dict[str, Any]] = {
    "win-cleanup-ps1": {
        "id": "win-cleanup-ps1",
        "title": "Очистка Windows",
        "category": "pc",
        "price_stars": 0,
        "is_subscription": False,
        "file_name": "eternity-win-clean.ps1",
        "install_note": (
            "Нажмите ПКМ по файлу -> «Выполнить с помощью PowerShell». "
            "Для полной очистки C:\\Windows\\Temp запускайте от имени администратора."
        ),
        "file_content": (
            "# Eternity — Очистка Windows 10/11\n"
            "# Запуск: ПКМ по файлу -> Выполнить с помощью PowerShell\n\n"
            'Write-Host "=== Eternity — Очистка Windows ===" -ForegroundColor Magenta\n'
            '$tempPaths = @($env:TEMP, "C:\\Windows\\Temp")\n'
            "$removedFiles = 0\n"
            "$freedBytes = 0\n"
            "foreach ($path in $tempPaths) {\n"
            "  if (Test-Path $path) {\n"
            "    Get-ChildItem -Path $path -Recurse -Force -ErrorAction SilentlyContinue |\n"
            "      ForEach-Object {\n"
            "        try {\n"
            "          if (-not $_.PSIsContainer) {\n"
            "            $size = $_.Length\n"
            "            Remove-Item $_.FullName -Force -ErrorAction Stop\n"
            "            $removedFiles++\n"
            "            $freedBytes += $size\n"
            "          }\n"
            "        } catch {}\n"
            "      }\n"
            "  }\n"
            "}\n"
            "ipconfig /flushdns | Out-Null\n"
            "$freedMB = [math]::Round($freedBytes / 1MB, 2)\n"
            'Write-Host "Готово! Удалено файлов: $removedFiles (~$freedMB МБ)" -ForegroundColor Green\n'
            "Pause\n"
        ),
    },
    "locally-uncensored-ai": {
        "id": "locally-uncensored-ai",
        "title": "Локальная нейросеть без цензуры",
        "category": "ai",
        "price_stars": 100,
        "is_subscription": False,
        "file_name": "locally-uncensored-guide.txt",
        "external_url": "https://github.com/PurpleDoubleD/locally-uncensored",
        "install_note": (
            "Откройте репозиторий GitHub и скачайте установщик из раздела Releases "
            "для Windows или Linux."
        ),
        "file_content": (
            "=== Eternity — Локальная нейросеть без цензуры ===\n\n"
            "Репозиторий GitHub:\n"
            "https://github.com/PurpleDoubleD/locally-uncensored\n\n"
            "Как запустить:\n"
            "1. Перейдите по ссылке выше в раздел Releases.\n"
            "2. Скачайте установщик под Windows или Linux.\n"
            "3. Запустите приложение и выберите локальную модель под вашу видеокарту и ОЗУ.\n"
            "4. Docker и облачные аккаунты не требуются.\n\n"
            "Поддержка Eternity: https://t.me/eternity_support_hub\n"
        ),
    },
    "sub-basic": {
        "id": "sub-basic",
        "title": "Eternity Basic",
        "category": "all",
        "price_stars": 250,
        "is_subscription": True,
        "tier": "basic",
        "category_limit": 1,
        "has_beta_access": False,
        "has_free_forever_item": False,
        "referral_bonus_percent": None,
    },
    "sub-plus": {
        "id": "sub-plus",
        "title": "Eternity Plus",
        "category": "all",
        "price_stars": 500,
        "is_subscription": True,
        "tier": "plus",
        "category_limit": 3,
        "has_beta_access": False,
        "has_free_forever_item": False,
        "referral_bonus_percent": None,
    },
    "sub-ultra": {
        "id": "sub-ultra",
        "title": "Eternity Ultra",
        "category": "all",
        "price_stars": 2000,
        "is_subscription": True,
        "tier": "ultra",
        "category_limit": "all",
        "has_beta_access": True,
        "has_free_forever_item": True,
        "referral_bonus_percent": 15,
    },
}


# ---------------------------------------------------------------------
# SQLite helpers (strictly parameterized queries)
# ---------------------------------------------------------------------

@contextmanager
def get_db() -> Iterator[sqlite3.Connection]:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA busy_timeout=15000;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                telegram_id INTEGER PRIMARY KEY,
                username TEXT,
                balance_stars INTEGER NOT NULL DEFAULT 0,
                channel_bonus_claimed INTEGER NOT NULL DEFAULT 0,
                referral_code TEXT NOT NULL,
                invited_count INTEGER NOT NULL DEFAULT 0,
                referral_earned_stars INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS purchases (
                telegram_id INTEGER NOT NULL,
                item_id TEXT NOT NULL,
                is_forever INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL,
                PRIMARY KEY (telegram_id, item_id)
            );

            CREATE TABLE IF NOT EXISTS subscriptions (
                telegram_id INTEGER PRIMARY KEY,
                plan_id TEXT NOT NULL,
                plan_title TEXT NOT NULL,
                tier TEXT NOT NULL,
                selected_categories_json TEXT NOT NULL,
                price_stars INTEGER NOT NULL,
                has_beta_access INTEGER NOT NULL DEFAULT 0,
                referral_bonus_percent INTEGER,
                has_free_forever_item INTEGER NOT NULL DEFAULT 0,
                free_forever_claimed_item_id TEXT,
                activated_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                expires_ts INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS transactions (
                id TEXT PRIMARY KEY,
                telegram_id INTEGER NOT NULL,
                type TEXT NOT NULL,
                title TEXT NOT NULL,
                subtitle TEXT NOT NULL,
                amount_stars INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                created_ts INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS invoices (
                payload TEXT PRIMARY KEY,
                telegram_id INTEGER NOT NULL,
                kind TEXT NOT NULL,
                amount_stars INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                telegram_charge_id TEXT,
                created_ts INTEGER NOT NULL
            );
            """
        )
        # Safe migrations for pre-existing SQLite databases
        user_cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(users)").fetchall()
        }
        if "username" not in user_cols:
            conn.execute("ALTER TABLE users ADD COLUMN username TEXT")
        if "channel_bonus_claimed" not in user_cols:
            conn.execute(
                "ALTER TABLE users ADD COLUMN channel_bonus_claimed INTEGER NOT NULL DEFAULT 0"
            )
        conn.execute("CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)")


def format_short_date(dt: datetime | None = None) -> str:
    current = dt or datetime.now(timezone.utc)
    return current.strftime("%d.%m.%Y")


def safe_int(value: Any, default: int = 0) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def normalize_username(raw: str | None) -> str | None:
    if not raw:
        return None
    cleaned = raw.strip().lstrip("@").lower()
    if not cleaned:
        return None
    return cleaned[:64]


def ensure_user(
    conn: sqlite3.Connection,
    telegram_id: int,
    username: str | None = None,
) -> sqlite3.Row:
    clean_username = normalize_username(username)
    row = conn.execute(
        "SELECT * FROM users WHERE telegram_id = ?",
        (telegram_id,),
    ).fetchone()
    if row is not None:
        if clean_username and row["username"] != clean_username:
            conn.execute(
                "UPDATE users SET username = ? WHERE telegram_id = ?",
                (clean_username, telegram_id),
            )
            return conn.execute(
                "SELECT * FROM users WHERE telegram_id = ?",
                (telegram_id,),
            ).fetchone()
        return row
    ref_code = f"ETN-{telegram_id % 1000000:06d}"
    conn.execute(
        """
        INSERT INTO users (telegram_id, username, balance_stars, channel_bonus_claimed, referral_code, created_at)
        VALUES (?, ?, 0, 0, ?, ?)
        """,
        (telegram_id, clean_username, ref_code, int(time.time())),
    )
    return conn.execute(
        "SELECT * FROM users WHERE telegram_id = ?",
        (telegram_id,),
    ).fetchone()


def serialize_user_state(
    conn: sqlite3.Connection,
    telegram_id: int,
    username: str | None = None,
    channel_url: str | None = None,
) -> dict[str, Any]:
    user = ensure_user(conn, telegram_id, username)
    now_ts = int(time.time())

    purchase_rows = conn.execute(
        "SELECT item_id, is_forever FROM purchases WHERE telegram_id = ? ORDER BY created_at DESC",
        (telegram_id,),
    ).fetchall()
    purchased_ids = [r["item_id"] for r in purchase_rows]
    forever_ids = [r["item_id"] for r in purchase_rows if r["is_forever"]]

    sub_row = conn.execute(
        "SELECT * FROM subscriptions WHERE telegram_id = ?",
        (telegram_id,),
    ).fetchone()
    active_sub = None
    if sub_row is not None and sub_row["expires_ts"] > now_ts:
        active_sub = {
            "planId": sub_row["plan_id"],
            "planTitle": sub_row["plan_title"],
            "tier": sub_row["tier"],
            "selectedCategories": json.loads(sub_row["selected_categories_json"]),
            "priceStars": sub_row["price_stars"],
            "hasBetaAccess": bool(sub_row["has_beta_access"]),
            "referralBonusPercent": sub_row["referral_bonus_percent"],
            "hasFreeForeverItem": bool(sub_row["has_free_forever_item"]),
            "freeForeverClaimedItemId": sub_row["free_forever_claimed_item_id"],
            "activatedAt": sub_row["activated_at"],
            "expiresAt": sub_row["expires_at"],
        }

    tx_rows = conn.execute(
        """
        SELECT id, type, title, subtitle, amount_stars, created_at
        FROM transactions
        WHERE telegram_id = ?
        ORDER BY created_ts DESC
        LIMIT 15
        """,
        (telegram_id,),
    ).fetchall()
    transactions = [
        {
            "id": r["id"],
            "type": r["type"],
            "title": r["title"],
            "subtitle": r["subtitle"],
            "amountStars": r["amount_stars"],
            "createdAt": r["created_at"],
        }
        for r in tx_rows
    ]

    return {
        "telegramId": telegram_id,
        "username": user["username"],
        "isAdmin": bool(ADMIN_TELEGRAM_ID and telegram_id == ADMIN_TELEGRAM_ID),
        "balanceStars": user["balance_stars"],
        "channelBonusClaimed": bool(user["channel_bonus_claimed"]),
        "channelBonusStars": CHANNEL_BONUS_STARS,
        "channelUrl": channel_url if channel_url is not None else _channel_cache.get("url"),
        "invitedCount": user["invited_count"],
        "referralEarnedStars": user["referral_earned_stars"],
        "referralCode": user["referral_code"],
        "purchasedIds": purchased_ids,
        "foreverItemIds": forever_ids,
        "activeSubscription": active_sub,
        "transactions": transactions,
    }


def is_covered_by_sub(conn: sqlite3.Connection, telegram_id: int, item: dict[str, Any]) -> bool:
    if item["is_subscription"]:
        return False
    sub_row = conn.execute(
        "SELECT selected_categories_json, expires_ts FROM subscriptions WHERE telegram_id = ?",
        (telegram_id,),
    ).fetchone()
    if sub_row is None or sub_row["expires_ts"] <= int(time.time()):
        return False
    cats = json.loads(sub_row["selected_categories_json"])
    return "all" in cats or item["category"] in cats


# ---------------------------------------------------------------------
# Telegram Bot API helpers
# ---------------------------------------------------------------------

def tg_api_url(method: str) -> str:
    if not BOT_TOKEN:
        raise RuntimeError("TELEGRAM_BOT_TOKEN is not configured")
    return f"https://api.telegram.org/bot{BOT_TOKEN}/{method}"


async def tg_call(method: str, payload: dict[str, Any]) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=15.0) as client:
        res = await client.post(tg_api_url(method), json=payload)
        data = res.json()
        if not data.get("ok"):
            logger.error("Telegram API error on %s: %s", method, data.get("description"))
            raise HTTPException(
                status_code=502,
                detail=f"Telegram API error: {data.get('description', 'unknown')}",
            )
        return data


async def send_item_to_user_dm(telegram_id: int, item: dict[str, Any]) -> bool:
    if not BOT_TOKEN or item.get("is_subscription"):
        return False
    file_name = item.get("file_name")
    file_content = item.get("file_content")
    if not file_name or not file_content:
        return False

    caption_lines = [f"Eternity — {item['title']}"]
    if item.get("external_url"):
        caption_lines.append(f"Ссылка: {item['external_url']}")
    if item.get("install_note"):
        caption_lines.append(f"\n{item['install_note']}")
    caption = "\n".join(caption_lines)[:1024]

    encoded = ("\ufeff" + file_content).encode("utf-8")
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            res = await client.post(
                tg_api_url("sendDocument"),
                data={"chat_id": str(telegram_id), "caption": caption},
                files={"document": (file_name, encoded, "text/plain; charset=utf-8")},
            )
            data = res.json()
            if not data.get("ok"):
                logger.warning("sendDocument failed: %s", data.get("description"))
                return False
            return True
    except Exception as exc:
        logger.warning("Failed sending item DM: %s", exc)
        return False


async def send_text_dm(
    telegram_id: int,
    text: str,
    reply_markup: dict[str, Any] | None = None,
) -> None:
    if not BOT_TOKEN:
        return
    payload: dict[str, Any] = {"chat_id": telegram_id, "text": text}
    if reply_markup is not None:
        payload["reply_markup"] = reply_markup
    try:
        await tg_call("sendMessage", payload)
    except Exception as exc:
        logger.warning("sendMessage failed: %s", exc)


async def tg_call_raw(method: str, payload: dict[str, Any]) -> dict[str, Any]:
    if not BOT_TOKEN:
        return {"ok": False, "description": "TELEGRAM_BOT_TOKEN is not configured"}
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            res = await client.post(tg_api_url(method), json=payload)
            return res.json()
    except Exception as exc:
        logger.warning("Telegram API raw call %s failed: %s", method, exc)
        return {"ok": False, "description": str(exc)}


def normalize_safe_tg_url(raw: str | None) -> str | None:
    if not raw:
        return None
    cleaned = raw.strip()
    if cleaned.startswith("http://t.me/"):
        cleaned = "https://" + cleaned[len("http://"):]
    if cleaned.startswith("https://t.me/"):
        return cleaned
    return None


def get_channel_chat_id_candidates(raw: str) -> list[int | str]:
    cleaned = raw.strip()
    if not cleaned:
        return []
    if cleaned.startswith("@"):
        return [cleaned]
    if cleaned.startswith("-100") and cleaned[4:].isdigit():
        return [int(cleaned)]
    if cleaned.startswith("-") and cleaned[1:].isdigit():
        return [int(cleaned)]
    if cleaned.isdigit():
        return [int(f"-100{cleaned}"), -int(cleaned), int(cleaned)]
    return [cleaned]


async def resolve_channel_info() -> tuple[int | str | None, str | None]:
    env_url = normalize_safe_tg_url(CHANNEL_URL_ENV)
    now = time.time()
    if (
        _channel_cache.get("chat_id") is not None
        and (now - float(_channel_cache.get("checked_at", 0.0))) < 600
        and (_channel_cache.get("url") or env_url)
    ):
        return _channel_cache["chat_id"], env_url or _channel_cache["url"]

    candidates = get_channel_chat_id_candidates(CHANNEL_ID_RAW)
    resolved_chat_id: int | str | None = _channel_cache.get("chat_id")
    resolved_url: str | None = env_url or _channel_cache.get("url")

    if BOT_TOKEN and candidates:
        ordered = (
            [resolved_chat_id] + [c for c in candidates if c != resolved_chat_id]
            if resolved_chat_id is not None
            else candidates
        )
        for cand in ordered:
            data = await tg_call_raw("getChat", {"chat_id": cand})
            if data.get("ok"):
                result = data.get("result") or {}
                resolved_chat_id = cand
                if not env_url:
                    uname = result.get("username")
                    invite = result.get("invite_link")
                    if uname:
                        resolved_url = f"https://t.me/{uname}"
                    elif normalize_safe_tg_url(invite):
                        resolved_url = normalize_safe_tg_url(invite)
                break
        _channel_cache["chat_id"] = resolved_chat_id
        _channel_cache["url"] = resolved_url
        _channel_cache["checked_at"] = now

    return resolved_chat_id, env_url or resolved_url


async def check_user_channel_subscription(telegram_id: int) -> tuple[bool, bool, str | None]:
    if not BOT_TOKEN:
        return False, False, "Бот ещё не настроен на сервере."
    candidates = get_channel_chat_id_candidates(CHANNEL_ID_RAW)
    if not candidates:
        return False, False, "Канал для бонуса не настроен."

    cached_chat_id, _ = await resolve_channel_info()
    ordered = (
        [cached_chat_id] + [c for c in candidates if c != cached_chat_id]
        if cached_chat_id is not None
        else candidates
    )

    last_error = "Не удалось проверить подписку. Убедитесь, что бот — администратор канала."
    for cand in ordered:
        data = await tg_call_raw(
            "getChatMember",
            {"chat_id": cand, "user_id": telegram_id},
        )
        if data.get("ok"):
            _channel_cache["chat_id"] = cand
            member = data.get("result") or {}
            member_status = str(member.get("status", ""))
            is_member = member_status in {"creator", "administrator", "member"} or (
                member_status == "restricted" and bool(member.get("is_member"))
            )
            return True, is_member, None
        desc = str(data.get("description") or "")
        logger.warning("getChatMember failed for chat_id=%s: %s", cand, desc)
        if "chat not found" in desc.lower():
            continue
        last_error = "Не удалось проверить подписку на канал. Попробуйте позже."
        break
    return False, False, last_error


def claim_channel_bonus_atomic(telegram_id: int) -> tuple[bool, dict[str, Any]]:
    now_dt = datetime.now(timezone.utc)
    now_ts = int(now_dt.timestamp())
    with get_db() as conn:
        ensure_user(conn, telegram_id)
        cur = conn.execute(
            """
            UPDATE users
            SET channel_bonus_claimed = 1, balance_stars = balance_stars + ?
            WHERE telegram_id = ? AND channel_bonus_claimed = 0
            """,
            (CHANNEL_BONUS_STARS, telegram_id),
        )
        awarded = cur.rowcount == 1
        if awarded:
            conn.execute(
                """
                INSERT INTO transactions (id, telegram_id, type, title, subtitle, amount_stars, created_at, created_ts)
                VALUES (?, ?, 'deposit', 'Бонус за подписку на канал', 'Telegram-канал Eternity', ?, ?, ?)
                """,
                (
                    f"tx-chan-{now_ts}-{secrets.token_hex(3)}",
                    telegram_id,
                    CHANNEL_BONUS_STARS,
                    format_short_date(now_dt),
                    now_ts,
                ),
            )
        state = serialize_user_state(conn, telegram_id)
    return awarded, state


def build_start_markup(channel_url: str | None, bonus_claimed: bool) -> dict[str, Any] | None:
    rows: list[list[dict[str, Any]]] = []
    if MINI_APP_URL and MINI_APP_URL.startswith("https://"):
        rows.append([{"text": "Открыть магазин Eternity", "web_app": {"url": MINI_APP_URL}}])
    if channel_url and bonus_claimed:
        rows.append([{"text": "Наш Telegram-канал", "url": channel_url}])
    if not rows:
        return None
    return {"inline_keyboard": rows}


def build_channel_bonus_markup(channel_url: str | None) -> dict[str, Any] | None:
    rows: list[list[dict[str, Any]]] = []
    if channel_url:
        rows.append([{"text": "Перейти на канал", "url": channel_url}])
    if CHANNEL_ID_RAW:
        rows.append(
            [{"text": f"Проверить подписку (+{CHANNEL_BONUS_STARS} ★)", "callback_data": "check_channel_sub"}]
        )
    if not rows:
        return None
    return {"inline_keyboard": rows}


def credit_user_stars_by_target(
    conn: sqlite3.Connection,
    raw_target: str | None,
    amount: int,
    subtitle: str,
) -> tuple[int, str | None, int]:
    cleaned_target = (raw_target or "").strip()
    if not cleaned_target:
        if not ADMIN_TELEGRAM_ID:
            raise HTTPException(status_code=400, detail="ADMIN_TELEGRAM_ID не настроен")
        target_id = ADMIN_TELEGRAM_ID
        target_user = ensure_user(conn, target_id)
    elif cleaned_target.isdigit():
        target_id = int(cleaned_target)
        target_user = ensure_user(conn, target_id)
    else:
        uname = normalize_username(cleaned_target)
        if not uname:
            raise HTTPException(status_code=400, detail="Некорректный юзернейм или ID")
        row = conn.execute(
            "SELECT * FROM users WHERE LOWER(username) = ?",
            (uname,),
        ).fetchone()
        if row is None:
            raise HTTPException(
                status_code=404,
                detail=f"Пользователь @{uname} ещё не заходил в бота или магазин (/start)",
            )
        target_id = int(row["telegram_id"])
        target_user = row

    now_dt = datetime.now(timezone.utc)
    now_ts = int(now_dt.timestamp())
    conn.execute(
        "UPDATE users SET balance_stars = balance_stars + ? WHERE telegram_id = ?",
        (amount, target_id),
    )
    conn.execute(
        """
        INSERT INTO transactions (id, telegram_id, type, title, subtitle, amount_stars, created_at, created_ts)
        VALUES (?, ?, 'deposit', 'Начисление звёзд (владелец)', ?, ?, ?, ?)
        """,
        (
            f"tx-admin-{now_ts}-{secrets.token_hex(3)}",
            target_id,
            subtitle,
            amount,
            format_short_date(now_dt),
            now_ts,
        ),
    )
    new_balance = int(
        conn.execute(
            "SELECT balance_stars FROM users WHERE telegram_id = ?",
            (target_id,),
        ).fetchone()["balance_stars"]
    )
    return target_id, target_user["username"], new_balance


# ---------------------------------------------------------------------
# Telegram Mini App initData verification (HMAC-SHA256)
# ---------------------------------------------------------------------

def verify_telegram_init_data(init_data: str) -> dict[str, Any]:
    if not BOT_TOKEN:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Сервер ещё не настроен: отсутствует TELEGRAM_BOT_TOKEN",
        )
    if not init_data:
        raise HTTPException(status_code=401, detail="Откройте магазин внутри Telegram")

    pairs = dict(parse_qsl(init_data, keep_blank_values=True))
    received_hash = pairs.pop("hash", "")
    if not received_hash:
        raise HTTPException(status_code=401, detail="Некорректная подпись Telegram")

    auth_date_raw = pairs.get("auth_date", "0")
    if not auth_date_raw.isdigit():
        raise HTTPException(status_code=401, detail="Некорректная дата авторизации")
    if int(time.time()) - int(auth_date_raw) > INIT_DATA_MAX_AGE_SECONDS:
        raise HTTPException(status_code=401, detail="Сессия истекла, перезапустите приложение")

    data_check_string = "\n".join(f"{k}={v}" for k, v in sorted(pairs.items()))
    secret_key = hmac.new(b"WebAppData", BOT_TOKEN.encode("utf-8"), hashlib.sha256).digest()
    expected_hash = hmac.new(
        secret_key,
        data_check_string.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected_hash, received_hash):
        raise HTTPException(status_code=401, detail="Подпись Telegram не прошла проверку")

    user_json = pairs.get("user", "{}")
    try:
        user_obj = json.loads(user_json)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=401, detail="Некорректные данные пользователя") from exc

    if not isinstance(user_obj.get("id"), int):
        raise HTTPException(status_code=401, detail="Не найден Telegram ID пользователя")
    return user_obj


def require_tg_user(authorization: str = Header(default="")) -> dict[str, Any]:
    prefix = "tma "
    if not authorization.lower().startswith(prefix):
        raise HTTPException(status_code=401, detail="Требуется авторизация Telegram Mini App")
    init_data = authorization[len(prefix):].strip()
    return verify_telegram_init_data(init_data)


# ---------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------

class TopUpInvoiceRequest(BaseModel):
    amountStars: int = Field(ge=MIN_TOPUP_STARS, le=MAX_TOPUP_STARS)


class BalanceOrderRequest(BaseModel):
    itemId: str = Field(min_length=1, max_length=64)
    selectedCategories: list[str] = Field(default_factory=list, max_length=10)
    freeForeverItemId: str | None = Field(default=None, max_length=64)


class ItemActionRequest(BaseModel):
    itemId: str = Field(min_length=1, max_length=64)


class AdminAddStarsRequest(BaseModel):
    target: str | None = Field(default=None, max_length=64)
    amountStars: int = Field(ge=1, le=1_000_000)


# ---------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------

@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    if not BOT_TOKEN:
        logger.warning("TELEGRAM_BOT_TOKEN is empty — configure it in Render Environment.")
    if not WEBHOOK_SECRET:
        logger.warning("WEBHOOK_SECRET is empty — set it to protect /webhook/telegram.")
    if MINI_APP_URL and not MINI_APP_URL.startswith("https://"):
        logger.warning("MINI_APP_URL should start with https:// (got: %s)", MINI_APP_URL)
    yield


app = FastAPI(title="Eternity Store Backend", version="1.0.0", lifespan=lifespan)

allowed_origins = [MINI_APP_URL] if MINI_APP_URL else []
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/health")
async def health():
    return {
        "ok": True,
        "service": "eternity-backend",
        "botConfigured": bool(BOT_TOKEN),
        "webhookConfigured": bool(WEBHOOK_SECRET),
        "adminConfigured": bool(ADMIN_TELEGRAM_ID),
        "channelBonusConfigured": bool(CHANNEL_ID_RAW),
    }


@app.get("/api/me")
async def api_me(user: dict[str, Any] = Depends(require_tg_user)):
    _, channel_url = await resolve_channel_info()
    with get_db() as conn:
        return serialize_user_state(
            conn,
            int(user["id"]),
            username=user.get("username"),
            channel_url=channel_url,
        )


@app.post("/api/channel/check")
async def api_check_channel_bonus(user: dict[str, Any] = Depends(require_tg_user)):
    telegram_id = int(user["id"])
    _, channel_url = await resolve_channel_info()

    with get_db() as conn:
        u = ensure_user(conn, telegram_id, user.get("username"))
        already_claimed = bool(u["channel_bonus_claimed"])
        if already_claimed:
            state = serialize_user_state(conn, telegram_id, channel_url=channel_url)
            return {
                "ok": True,
                "subscribed": True,
                "alreadyClaimed": True,
                "awarded": False,
                "bonusStars": CHANNEL_BONUS_STARS,
                "channelUrl": channel_url,
                "message": f"Вы уже получили бонус +{CHANNEL_BONUS_STARS} ★ за подписку на канал.",
                "state": state,
            }

    checked_ok, is_subscribed, err_msg = await check_user_channel_subscription(telegram_id)
    if not checked_ok:
        with get_db() as conn:
            state = serialize_user_state(conn, telegram_id, channel_url=channel_url)
        return {
            "ok": False,
            "subscribed": False,
            "alreadyClaimed": False,
            "awarded": False,
            "bonusStars": CHANNEL_BONUS_STARS,
            "channelUrl": channel_url,
            "message": err_msg or "Не удалось проверить подписку.",
            "state": state,
        }

    if not is_subscribed:
        with get_db() as conn:
            state = serialize_user_state(conn, telegram_id, channel_url=channel_url)
        return {
            "ok": False,
            "subscribed": False,
            "alreadyClaimed": False,
            "awarded": False,
            "bonusStars": CHANNEL_BONUS_STARS,
            "channelUrl": channel_url,
            "message": "Подписка пока не найдена. Подпишитесь на канал и нажмите «Проверить».",
            "state": state,
        }

    awarded, state = claim_channel_bonus_atomic(telegram_id)
    state["channelUrl"] = channel_url
    if awarded:
        await send_text_dm(
            telegram_id,
            f"Спасибо за подписку на канал! На ваш баланс начислено +{CHANNEL_BONUS_STARS} ★.",
        )
    return {
        "ok": True,
        "subscribed": True,
        "alreadyClaimed": not awarded,
        "awarded": awarded,
        "bonusStars": CHANNEL_BONUS_STARS,
        "channelUrl": channel_url,
        "message": (
            f"Подписка подтверждена! Начислено +{CHANNEL_BONUS_STARS} ★ на ваш баланс."
            if awarded
            else f"Вы уже получили бонус +{CHANNEL_BONUS_STARS} ★ за подписку."
        ),
        "state": state,
    }


@app.post("/api/admin/addstars")
async def api_admin_add_stars(
    body: AdminAddStarsRequest,
    user: dict[str, Any] = Depends(require_tg_user),
):
    caller_id = int(user["id"])
    if not ADMIN_TELEGRAM_ID or caller_id != ADMIN_TELEGRAM_ID:
        raise HTTPException(status_code=403, detail="Доступно только владельцу магазина")

    _, channel_url = await resolve_channel_info()
    with get_db() as conn:
        ensure_user(conn, caller_id, user.get("username"))
        target_id, target_username, new_balance = credit_user_stars_by_target(
            conn,
            body.target,
            body.amountStars,
            "Начислено через панель владельца",
        )
        caller_state = serialize_user_state(conn, caller_id, channel_url=channel_url)

    label = f"@{target_username}" if target_username else f"ID {target_id}"
    await send_text_dm(
        target_id,
        f"На ваш баланс в Eternity начислено +{body.amountStars} ★. Новый баланс: {new_balance} ★.",
    )
    return {
        "ok": True,
        "targetId": target_id,
        "targetUsername": target_username,
        "amountStars": body.amountStars,
        "newBalance": new_balance,
        "message": f"Начислено +{body.amountStars} ★ ({label}). Новый баланс: {new_balance} ★",
        "state": caller_state,
    }


@app.post("/api/topup/invoice")
async def api_create_topup_invoice(
    body: TopUpInvoiceRequest,
    user: dict[str, Any] = Depends(require_tg_user),
):
    telegram_id = int(user["id"])
    now_ts = int(time.time())
    payload = f"topup:{telegram_id}:{body.amountStars}:{now_ts}:{secrets.token_hex(3)}"

    with get_db() as conn:
        ensure_user(conn, telegram_id)
        conn.execute(
            """
            INSERT INTO invoices (payload, telegram_id, kind, amount_stars, status, created_ts)
            VALUES (?, ?, 'topup', ?, 'pending', ?)
            """,
            (payload, telegram_id, body.amountStars, now_ts),
        )

    result = await tg_call(
        "createInvoiceLink",
        {
            "title": "Пополнение баланса Eternity",
            "description": f"Зачисление {body.amountStars} Telegram Stars на ваш баланс в магазине.",
            "payload": payload,
            "provider_token": "",
            "currency": "XTR",
            "prices": [{"label": "Telegram Stars", "amount": body.amountStars}],
        },
    )
    return {"invoiceLink": result["result"], "payload": payload}


@app.post("/api/orders/balance")
async def api_buy_with_balance(
    body: BalanceOrderRequest,
    user: dict[str, Any] = Depends(require_tg_user),
):
    telegram_id = int(user["id"])
    item = CATALOG.get(body.itemId)
    if item is None:
        raise HTTPException(status_code=404, detail="Товар не найден")

    price = int(item["price_stars"])
    now_dt = datetime.now(timezone.utc)
    now_ts = int(now_dt.timestamp())

    selected: list[str] = []
    if item["is_subscription"]:
        limit = item["category_limit"]
        if limit == "all":
            selected = ["all"]
        else:
            cleaned = [c for c in dict.fromkeys(body.selectedCategories) if c in VALID_CATEGORIES]
            if len(cleaned) != limit:
                raise HTTPException(
                    status_code=400,
                    detail=f"Выберите ровно {limit} {'категорию' if limit == 1 else 'категории'}",
                )
            selected = cleaned

    if item["is_subscription"] and item.get("has_free_forever_item") and body.freeForeverItemId:
        candidate = CATALOG.get(body.freeForeverItemId)
        if candidate is None or candidate["is_subscription"]:
            raise HTTPException(status_code=400, detail="Неверный товар для подарка Ultra")

    with get_db() as conn:
        u = ensure_user(conn, telegram_id)
        if not item["is_subscription"] and price > 0:
            already_owned = conn.execute(
                "SELECT 1 FROM purchases WHERE telegram_id = ? AND item_id = ?",
                (telegram_id, item["id"]),
            ).fetchone()
            if already_owned:
                raise HTTPException(
                    status_code=400,
                    detail="Этот товар уже есть в ваших покупках",
                )
            if is_covered_by_sub(conn, telegram_id, item):
                raise HTTPException(
                    status_code=400,
                    detail="Этот товар уже доступен в вашей подписке",
                )

        if price > 0:
            cur = conn.execute(
                """
                UPDATE users
                SET balance_stars = balance_stars - ?
                WHERE telegram_id = ? AND balance_stars >= ?
                """,
                (price, telegram_id, price),
            )
            if cur.rowcount != 1:
                missing = max(price - int(u["balance_stars"]), 0)
                raise HTTPException(
                    status_code=400,
                    detail=f"Не хватает {missing} ★ на балансе",
                )

        if item["is_subscription"]:

            existing_sub = conn.execute(
                "SELECT tier, free_forever_claimed_item_id FROM subscriptions WHERE telegram_id = ?",
                (telegram_id,),
            ).fetchone()
            claimed_id = (
                existing_sub["free_forever_claimed_item_id"]
                if existing_sub and existing_sub["tier"] == "ultra" and item["tier"] == "ultra"
                else None
            )

            gift_item: dict[str, Any] | None = None
            if item.get("has_free_forever_item") and not claimed_id and body.freeForeverItemId:
                candidate = CATALOG.get(body.freeForeverItemId)
                if candidate and not candidate["is_subscription"]:
                    gift_item = candidate
                    claimed_id = candidate["id"]
                    conn.execute(
                        """
                        INSERT INTO purchases (telegram_id, item_id, is_forever, created_at)
                        VALUES (?, ?, 1, ?)
                        ON CONFLICT(telegram_id, item_id) DO UPDATE SET is_forever = 1
                        """,
                        (telegram_id, candidate["id"], now_ts),
                    )

            expires_dt = now_dt + timedelta(days=30)
            conn.execute(
                """
                INSERT INTO subscriptions (
                    telegram_id, plan_id, plan_title, tier, selected_categories_json,
                    price_stars, has_beta_access, referral_bonus_percent,
                    has_free_forever_item, free_forever_claimed_item_id,
                    activated_at, expires_at, expires_ts
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(telegram_id) DO UPDATE SET
                    plan_id = excluded.plan_id,
                    plan_title = excluded.plan_title,
                    tier = excluded.tier,
                    selected_categories_json = excluded.selected_categories_json,
                    price_stars = excluded.price_stars,
                    has_beta_access = excluded.has_beta_access,
                    referral_bonus_percent = excluded.referral_bonus_percent,
                    has_free_forever_item = excluded.has_free_forever_item,
                    free_forever_claimed_item_id = excluded.free_forever_claimed_item_id,
                    activated_at = excluded.activated_at,
                    expires_at = excluded.expires_at,
                    expires_ts = excluded.expires_ts
                """,
                (
                    telegram_id,
                    item["id"],
                    item["title"],
                    item["tier"],
                    json.dumps(selected),
                    price,
                    1 if item["has_beta_access"] else 0,
                    item["referral_bonus_percent"],
                    1 if item.get("has_free_forever_item") else 0,
                    claimed_id,
                    format_short_date(now_dt),
                    format_short_date(expires_dt),
                    int(expires_dt.timestamp()),
                ),
            )
            conn.execute(
                """
                INSERT INTO transactions (id, telegram_id, type, title, subtitle, amount_stars, created_at, created_ts)
                VALUES (?, ?, 'purchase', ?, ?, ?, ?, ?)
                """,
                (
                    f"tx-sub-{item['id']}-{now_ts}-{secrets.token_hex(3)}",
                    telegram_id,
                    f"Подписка {item['title']}",
                    "Активирована на 30 дней"
                    + (f" · подарок: {gift_item['title']}" if gift_item else ""),
                    -price,
                    format_short_date(now_dt),
                    now_ts,
                ),
            )
            delivered_item = gift_item
        else:
            conn.execute(
                """
                INSERT INTO purchases (telegram_id, item_id, is_forever, created_at)
                VALUES (?, ?, 0, ?)
                ON CONFLICT(telegram_id, item_id) DO NOTHING
                """,
                (telegram_id, item["id"], now_ts),
            )
            conn.execute(
                """
                INSERT INTO transactions (id, telegram_id, type, title, subtitle, amount_stars, created_at, created_ts)
                VALUES (?, ?, 'purchase', ?, ?, ?, ?, ?)
                """,
                (
                    f"tx-buy-{item['id']}-{now_ts}-{secrets.token_hex(3)}",
                    telegram_id,
                    item["title"],
                    "Бесплатное получение" if price == 0 else "Оплата с баланса",
                    -price,
                    format_short_date(now_dt),
                    now_ts,
                ),
            )
            delivered_item = item

        state = serialize_user_state(conn, telegram_id)

    dm_sent = False
    if delivered_item is not None:
        dm_sent = await send_item_to_user_dm(telegram_id, delivered_item)

    return {"state": state, "dmSent": dm_sent}


@app.post("/api/orders/ultra-gift")
async def api_claim_ultra_gift(
    body: ItemActionRequest,
    user: dict[str, Any] = Depends(require_tg_user),
):
    telegram_id = int(user["id"])
    item = CATALOG.get(body.itemId)
    if item is None or item["is_subscription"]:
        raise HTTPException(status_code=400, detail="Неверный товар для подарка")

    now_dt = datetime.now(timezone.utc)
    now_ts = int(now_dt.timestamp())

    with get_db() as conn:
        sub_row = conn.execute(
            "SELECT * FROM subscriptions WHERE telegram_id = ?",
            (telegram_id,),
        ).fetchone()
        if (
            sub_row is None
            or sub_row["expires_ts"] <= now_ts
            or sub_row["tier"] != "ultra"
            or sub_row["free_forever_claimed_item_id"]
        ):
            raise HTTPException(status_code=400, detail="Бонус Ultra уже использован или не активен")

        cur = conn.execute(
            """
            UPDATE subscriptions
            SET free_forever_claimed_item_id = ?
            WHERE telegram_id = ? AND tier = 'ultra' AND expires_ts > ? AND free_forever_claimed_item_id IS NULL
            """,
            (item["id"], telegram_id, now_ts),
        )
        if cur.rowcount != 1:
            raise HTTPException(status_code=400, detail="Бонус Ultra уже использован или не активен")
        conn.execute(
            """
            INSERT INTO purchases (telegram_id, item_id, is_forever, created_at)
            VALUES (?, ?, 1, ?)
            ON CONFLICT(telegram_id, item_id) DO UPDATE SET is_forever = 1
            """,
            (telegram_id, item["id"], now_ts),
        )
        conn.execute(
            """
            INSERT INTO transactions (id, telegram_id, type, title, subtitle, amount_stars, created_at, created_ts)
            VALUES (?, ?, 'purchase', ?, 'Бонус Eternity Ultra · навсегда', 0, ?, ?)
            """,
            (
                f"tx-gift-{item['id']}-{now_ts}-{secrets.token_hex(3)}",
                telegram_id,
                item["title"],
                format_short_date(now_dt),
                now_ts,
            ),
        )
        state = serialize_user_state(conn, telegram_id)

    dm_sent = await send_item_to_user_dm(telegram_id, item)
    return {"state": state, "dmSent": dm_sent}


@app.post("/api/orders/resend")
async def api_resend_item_dm(
    body: ItemActionRequest,
    user: dict[str, Any] = Depends(require_tg_user),
):
    telegram_id = int(user["id"])
    item = CATALOG.get(body.itemId)
    if item is None or item["is_subscription"]:
        raise HTTPException(status_code=404, detail="Товар не найден")

    with get_db() as conn:
        owned = conn.execute(
            "SELECT 1 FROM purchases WHERE telegram_id = ? AND item_id = ?",
            (telegram_id, item["id"]),
        ).fetchone()
        allowed = bool(owned) or item["price_stars"] == 0 or is_covered_by_sub(conn, telegram_id, item)
        if not allowed:
            raise HTTPException(status_code=403, detail="Товар ещё не оплачен")

    dm_sent = await send_item_to_user_dm(telegram_id, item)
    return {"dmSent": dm_sent}


# ---------------------------------------------------------------------
# Telegram Bot webhook handler
# ---------------------------------------------------------------------

@app.post("/webhook/telegram")
async def telegram_webhook(
    request: Request,
    x_telegram_bot_api_secret_token: str = Header(default=""),
):
    if not WEBHOOK_SECRET:
        raise HTTPException(status_code=503, detail="Webhook secret is not configured")
    if not hmac.compare_digest(x_telegram_bot_api_secret_token, WEBHOOK_SECRET):
        logger.warning("Rejected webhook request: secret token mismatch")
        raise HTTPException(status_code=403, detail="Invalid webhook secret")

    update: dict[str, Any] = await request.json()

    # 0. Callback button handling (e.g., check channel subscription +50 Stars)
    callback_query = update.get("callback_query")
    if callback_query:
        cb_id = callback_query.get("id")
        cb_data = str(callback_query.get("data") or "")
        cb_from = callback_query.get("from") or {}
        cb_user_id = safe_int(cb_from.get("id"), 0)
        if cb_id and cb_user_id and cb_data == "check_channel_sub":
            with get_db() as conn:
                u = ensure_user(conn, cb_user_id, cb_from.get("username"))
                already_claimed = bool(u["channel_bonus_claimed"])
            if already_claimed:
                await tg_call_raw(
                    "answerCallbackQuery",
                    {
                        "callback_query_id": cb_id,
                        "text": f"Вы уже получили бонус +{CHANNEL_BONUS_STARS} ★ за подписку.",
                        "show_alert": True,
                    },
                )
                return {"ok": True}

            checked_ok, is_subscribed, err_msg = await check_user_channel_subscription(cb_user_id)
            if not checked_ok:
                await tg_call_raw(
                    "answerCallbackQuery",
                    {
                        "callback_query_id": cb_id,
                        "text": err_msg or "Не удалось проверить подписку.",
                        "show_alert": True,
                    },
                )
                return {"ok": True}

            if not is_subscribed:
                await tg_call_raw(
                    "answerCallbackQuery",
                    {
                        "callback_query_id": cb_id,
                        "text": "Подписка пока не найдена. Подпишитесь на канал и нажмите кнопку снова.",
                        "show_alert": True,
                    },
                )
                return {"ok": True}

            awarded, _ = claim_channel_bonus_atomic(cb_user_id)
            if awarded:
                await tg_call_raw(
                    "answerCallbackQuery",
                    {
                        "callback_query_id": cb_id,
                        "text": f"Подписка подтверждена! Начислено +{CHANNEL_BONUS_STARS} ★ на баланс.",
                        "show_alert": True,
                    },
                )
                await send_text_dm(
                    cb_user_id,
                    f"Спасибо за подписку на канал! На ваш баланс начислено +{CHANNEL_BONUS_STARS} ★.",
                )
            else:
                await tg_call_raw(
                    "answerCallbackQuery",
                    {
                        "callback_query_id": cb_id,
                        "text": f"Вы уже получили бонус +{CHANNEL_BONUS_STARS} ★.",
                        "show_alert": True,
                    },
                )
        elif cb_id:
            await tg_call_raw("answerCallbackQuery", {"callback_query_id": cb_id})
        return {"ok": True}

    # 1. Pre-checkout validation for Telegram Stars payments
    pre_checkout = update.get("pre_checkout_query")
    if pre_checkout:
        query_id = pre_checkout["id"]
        payload = pre_checkout.get("invoice_payload", "")
        with get_db() as conn:
            inv = conn.execute(
                "SELECT amount_stars, status FROM invoices WHERE payload = ?",
                (payload,),
            ).fetchone()
        ok = (
            inv is not None
            and inv["status"] == "pending"
            and safe_int(pre_checkout.get("total_amount"), -1) == int(inv["amount_stars"])
            and pre_checkout.get("currency") == "XTR"
        )
        await tg_call(
            "answerPreCheckoutQuery",
            {
                "pre_checkout_query_id": query_id,
                "ok": ok,
                **({"error_message": "Счёт недействителен или уже оплачен"} if not ok else {}),
            },
        )
        return {"ok": True}

    message = update.get("message")
    if not message:
        return {"ok": True}

    sender = message.get("from") or {}
    sender_id = safe_int(sender.get("id"), 0)
    if not sender_id:
        return {"ok": True}
    sender_username = sender.get("username")

    with get_db() as conn:
        sender_row = ensure_user(conn, sender_id, sender_username)
        sender_bonus_claimed = bool(sender_row["channel_bonus_claimed"])

    # 2. Successful Telegram Stars payment -> credit server-side balance atomically
    successful_payment = message.get("successful_payment")
    if successful_payment:
        payload = successful_payment.get("invoice_payload", "")
        charge_id = successful_payment.get("telegram_payment_charge_id", "")
        amount = safe_int(successful_payment.get("total_amount"), 0)
        now_dt = datetime.now(timezone.utc)
        now_ts = int(now_dt.timestamp())

        if amount <= 0:
            return {"ok": True}

        credited = False
        with get_db() as conn:
            inv = conn.execute(
                "SELECT * FROM invoices WHERE payload = ?",
                (payload,),
            ).fetchone()
            if (
                inv is not None
                and inv["status"] == "pending"
                and amount == int(inv["amount_stars"])
                and successful_payment.get("currency") == "XTR"
            ):
                cur = conn.execute(
                    """
                    UPDATE invoices
                    SET status = 'paid', telegram_charge_id = ?
                    WHERE payload = ? AND status = 'pending'
                    """,
                    (charge_id, payload),
                )
                if cur.rowcount == 1:
                    ensure_user(conn, inv["telegram_id"])
                    conn.execute(
                        "UPDATE users SET balance_stars = balance_stars + ? WHERE telegram_id = ?",
                        (amount, inv["telegram_id"]),
                    )
                    conn.execute(
                        """
                        INSERT INTO transactions (id, telegram_id, type, title, subtitle, amount_stars, created_at, created_ts)
                        VALUES (?, ?, 'deposit', 'Пополнение баланса', 'Telegram Stars (бот)', ?, ?, ?)
                        """,
                        (
                            f"tx-xtr-{now_ts}-{secrets.token_hex(3)}",
                            inv["telegram_id"],
                            amount,
                            format_short_date(now_dt),
                            now_ts,
                        ),
                    )
                    credited = True
        if credited:
            await send_text_dm(sender_id, f"Оплата прошла! На ваш баланс зачислено {amount} ★.")
        return {"ok": True}

    text = (message.get("text") or "").strip()
    parts = text.split()
    command = parts[0].split("@")[0].lower() if parts else ""
    logger.info("Webhook command=%s sender_id=%s", command or "<text>", sender_id)

    # 3. /start command -> welcome + dedicated channel subscription prompt (+50 Stars)
    if command == "/start":
        _, channel_url = await resolve_channel_info()
        welcome_markup = build_start_markup(channel_url, sender_bonus_claimed)
        await send_text_dm(
            sender_id,
            "Добро пожаловать в Eternity!\nОткрывайте магазин, покупайте товары и получайте файлы прямо сюда в личные сообщения.",
            reply_markup=welcome_markup,
        )
        if CHANNEL_ID_RAW and not sender_bonus_claimed:
            if not channel_url:
                logger.warning(
                    "CHANNEL_URL is empty and Telegram getChat did not return username/invite_link for CHANNEL_ID=%s",
                    CHANNEL_ID_RAW,
                )
            bonus_markup = build_channel_bonus_markup(channel_url)
            await send_text_dm(
                sender_id,
                f"Подпишитесь на наш Telegram-канал и получите +{CHANNEL_BONUS_STARS} ★ на баланс!\nПосле подписки нажмите кнопку «Проверить подписку» ниже — звёзды зачислятся автоматически.",
                reply_markup=bonus_markup,
            )
        return {"ok": True}

    # 4. /balance command -> show real server-side balance
    if command == "/balance":
        with get_db() as conn:
            u = ensure_user(conn, sender_id, sender_username)
            balance = u["balance_stars"]
        await send_text_dm(sender_id, f"Ваш баланс в Eternity: {balance} ★")
        return {"ok": True}

    # 5. Owner-only stars top-up command: /addstars <amount> OR /addstars <@username|id> <amount>
    if command == "/addstars":
        if not ADMIN_TELEGRAM_ID or sender_id != ADMIN_TELEGRAM_ID:
            return {"ok": True}
        raw_target: str | None = None
        amount_str = ""
        if len(parts) == 2:
            amount_str = parts[1]
        elif len(parts) >= 3:
            raw_target = parts[1]
            amount_str = parts[2]
        else:
            await send_text_dm(
                sender_id,
                "Использование:\n/addstars <сумма> — начислить себе\n/addstars @username <сумма> — начислить по юзернейму\n/addstars <telegram_id> <сумма> — начислить по ID",
            )
            return {"ok": True}

        if not amount_str.isdigit():
            await send_text_dm(
                sender_id,
                "Сумма должна быть целым числом. Пример:\n/addstars 5000\n/addstars @username 5000",
            )
            return {"ok": True}
        amount = int(amount_str)
        if amount < 1 or amount > 1_000_000:
            await send_text_dm(sender_id, "Укажите сумму от 1 до 1 000 000 ★.")
            return {"ok": True}

        try:
            with get_db() as conn:
                target_id, target_username, new_balance = credit_user_stars_by_target(
                    conn,
                    raw_target,
                    amount,
                    "Начислено владельцем",
                )
        except HTTPException as exc:
            await send_text_dm(sender_id, str(exc.detail))
            return {"ok": True}

        label = f"@{target_username}" if target_username else f"ID {target_id}"
        await send_text_dm(
            sender_id,
            f"Начислено +{amount} ★ для {label}. Новый баланс: {new_balance} ★",
        )
        if target_id != sender_id:
            await send_text_dm(
                target_id,
                f"На ваш баланс в Eternity начислено +{amount} ★. Новый баланс: {new_balance} ★.",
            )
        return {"ok": True}

    return {"ok": True}


# ---------------------------------------------------------------------
# Built React frontend (single-service deployment)
# ---------------------------------------------------------------------

def resolve_frontend_asset(full_path: str) -> Path | None:
    if not DIST_DIR.is_dir():
        return None
    normalized = full_path.strip("/")
    if normalized in ("api", "webhook", "health") or normalized.startswith(("api/", "webhook/")):
        return None
    if normalized:
        if "\x00" in normalized:
            return None
        candidate = (DIST_DIR / normalized).resolve()
        try:
            candidate.relative_to(DIST_DIR)
        except ValueError:
            return None
        if candidate.is_file():
            return candidate
        if normalized.startswith(("assets/", "src/")):
            return None
    index_file = (DIST_DIR / "index.html").resolve()
    if index_file.is_file():
        return index_file
    return None


@app.get("/", include_in_schema=False)
async def serve_root():
    target = resolve_frontend_asset("")
    if target is None:
        raise HTTPException(
            status_code=404,
            detail="Frontend build (dist/) is not present on this server.",
        )
    return FileResponse(target, media_type="text/html; charset=utf-8")


@app.get("/{full_path:path}", include_in_schema=False)
async def serve_spa(full_path: str):
    target = resolve_frontend_asset(full_path)
    if target is None:
        raise HTTPException(status_code=404, detail="Not Found")
    if target.name == "index.html":
        return FileResponse(target, media_type="text/html; charset=utf-8")
    return FileResponse(target)

