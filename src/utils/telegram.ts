import type { CatalogItem, ThemeMode } from '../types';
import { buildTelegramOrderPayload } from './catalog';
import { buildTopUpPayload, formatStars } from './profile';

export interface PurchaseResult {
  mode: 'sendData' | 'telegramLink' | 'externalLink' | 'fallback';
  message: string;
}

function getWebApp() {
  if (typeof window === 'undefined') return undefined;
  return window.Telegram?.WebApp;
}

function isInsideRealTelegram(): boolean {
  const tg = getWebApp();
  if (!tg) return false;
  if (typeof tg.initData === 'string' && tg.initData.length > 0) return true;
  if (typeof tg.platform === 'string' && tg.platform !== 'unknown') return true;
  return false;
}

/**
 * Reads Telegram user info when launched inside Telegram Mini App.
 */
export function getTelegramDisplayUser(): {
  fullName: string;
  handle: string;
  idLabel: string;
  isRealTelegramUser: boolean;
} {
  const user = getWebApp()?.initDataUnsafe?.user;
  if (user?.first_name) {
    const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
    return {
      fullName,
      handle: user.username ? `@${user.username}` : 'Telegram',
      idLabel: user.id ? `ID ${user.id}` : 'Telegram',
      isRealTelegramUser: true,
    };
  }

  return {
    fullName: 'Гость Eternity',
    handle: 'Подключите через Telegram-бота',
    idLabel: 'Локальный режим',
    isRealTelegramUser: false,
  };
}

/**
 * Initializes Telegram WebApp SDK safely when running inside Telegram.
 */
export function initTelegramWebApp(): ThemeMode | null {
  const tg = getWebApp();
  if (!tg) return null;

  try {
    tg.ready();
    tg.expand();
    if (!isInsideRealTelegram()) return null;
    return tg.colorScheme === 'dark' ? 'dark' : 'light';
  } catch {
    return null;
  }
}

/**
 * Synchronizes Telegram Mini App native chrome colors with the active theme.
 */
export function syncTelegramChromeColors(theme: ThemeMode): void {
  const tg = getWebApp();
  if (!tg || !isInsideRealTelegram()) return;

  const surface = theme === 'dark' ? '#07090D' : '#F4F6F9';
  try {
    tg.setHeaderColor?.(surface);
    tg.setBackgroundColor?.(surface);
  } catch {
    // Older Telegram clients ignore unsupported color calls.
  }
}

/**
 * Triggers a light haptic feedback pulse on supported Telegram devices.
 */
export function triggerHaptic(type: 'light' | 'selection' = 'selection'): void {
  const tg = getWebApp();
  if (!tg?.HapticFeedback || !isInsideRealTelegram()) return;

  try {
    if (type === 'selection') {
      tg.HapticFeedback.selectionChanged();
    } else {
      tg.HapticFeedback.impactOccurred('light');
    }
  } catch {
    // Ignore unsupported haptic calls.
  }
}

function sendOrFallback(
  payload: object,
  fallbackUrl: string,
  sentMsg: string,
  fallbackMsg: string,
): PurchaseResult {
  const tg = getWebApp();
  triggerHaptic('light');

  if (isInsideRealTelegram() && tg) {
    if (tg.initData && tg.initData.length > 0) {
      try {
        tg.sendData(JSON.stringify(payload));
        return { mode: 'sendData', message: sentMsg };
      } catch {
        // Continue to link fallback inside Telegram.
      }
    }

    if (fallbackUrl.startsWith('https://t.me/') && tg.openTelegramLink) {
      try {
        tg.openTelegramLink(fallbackUrl);
        return { mode: 'telegramLink', message: sentMsg };
      } catch {
        // Continue to generic link handler.
      }
    }

    if (tg.openLink && fallbackUrl) {
      try {
        tg.openLink(fallbackUrl);
        return { mode: 'externalLink', message: sentMsg };
      } catch {
        // Continue to clipboard fallback.
      }
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText && fallbackUrl) {
    navigator.clipboard.writeText(fallbackUrl).catch(() => {});
  }

  return { mode: 'fallback', message: fallbackMsg };
}

/**
 * Dispatches selected item data to Telegram bot or copies link safely outside Telegram.
 */
export function handleTelegramPurchase(item: CatalogItem): PurchaseResult {
  const payload = buildTelegramOrderPayload(item);
  return sendOrFallback(
    payload,
    item.buyUrl,
    `Заявка на «${item.title}» передана в бот`,
    `Заказ «${item.title}» сформирован. Ссылка на бота скопирована`,
  );
}

/**
 * Dispatches a balance top-up request via Telegram Stars.
 */
export function handleTelegramTopUp(
  amountStars: number,
  botUsername: string,
): PurchaseResult {
  const payload = buildTopUpPayload(amountStars);
  const url = `https://t.me/${botUsername}?start=topup_stars_${amountStars}`;
  const label = formatStars(amountStars);
  return sendOrFallback(
    payload,
    url,
    `Счёт на ${label} отправлен в бот`,
    `Баланс пополнен на ${label} (локально)`,
  );
}

/**
 * Opens a Telegram URL via WebApp SDK when inside Telegram, or returns false so caller can handle preview mode.
 */
export function openSafeTelegramUrl(url: string): boolean {
  const tg = getWebApp();
  if (isInsideRealTelegram() && tg?.openTelegramLink && url.startsWith('https://t.me/')) {
    try {
      tg.openTelegramLink(url);
      return true;
    } catch {
      // Fallback below.
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(url).catch(() => {});
  }
  return false;
}
