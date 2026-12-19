import type { CategoryId, UserProfileState } from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
const SAME_ORIGIN_API =
  (import.meta.env.VITE_SAME_ORIGIN_API ?? '').trim().toLowerCase() === 'true';

export function getTelegramInitData(): string {
  if (typeof window === 'undefined') return '';
  return window.Telegram?.WebApp?.initData ?? '';
}

export function isBackendEnabled(): boolean {
  return Boolean((API_BASE_URL || SAME_ORIGIN_API) && getTelegramInitData());
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const initData = getTelegramInitData();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `tma ${initData}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let detail = `Ошибка сервера (${res.status})`;
    try {
      const data = (await res.json()) as { detail?: string };
      if (data.detail) detail = data.detail;
    } catch {
      // Ignore parse errors
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

export type ServerUserState = Omit<UserProfileState, 'userReviews' | 'settings'> & {
  telegramId: number;
  username?: string | null;
  isAdmin: boolean;
  channelBonusClaimed?: boolean;
  channelBonusStars?: number;
  channelUrl?: string | null;
};

export async function fetchServerProfile(): Promise<ServerUserState> {
  return apiFetch<ServerUserState>('/api/me');
}

export async function checkChannelSubscription(): Promise<{
  ok: boolean;
  subscribed: boolean;
  alreadyClaimed: boolean;
  awarded: boolean;
  bonusStars: number;
  channelUrl: string | null;
  message: string;
  state: ServerUserState;
}> {
  return apiFetch('/api/channel/check', {
    method: 'POST',
  });
}

export async function adminAddStars(
  amountStars: number,
  target?: string,
): Promise<{
  ok: boolean;
  targetId: number;
  targetUsername: string | null;
  amountStars: number;
  newBalance: number;
  message: string;
  state: ServerUserState;
}> {
  return apiFetch('/api/admin/addstars', {
    method: 'POST',
    body: JSON.stringify({
      amountStars,
      target: target?.trim() || null,
    }),
  });
}

export async function createStarsInvoice(amountStars: number): Promise<{
  invoiceLink: string;
  payload: string;
}> {
  return apiFetch('/api/topup/invoice', {
    method: 'POST',
    body: JSON.stringify({ amountStars }),
  });
}

export async function buyWithServerBalance(payload: {
  itemId: string;
  selectedCategories: CategoryId[];
  freeForeverItemId?: string | null;
}): Promise<{ state: ServerUserState; dmSent: boolean }> {
  return apiFetch('/api/orders/balance', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function claimServerUltraGift(itemId: string): Promise<{
  state: ServerUserState;
  dmSent: boolean;
}> {
  return apiFetch('/api/orders/ultra-gift', {
    method: 'POST',
    body: JSON.stringify({ itemId }),
  });
}

export async function resendItemToBotDm(itemId: string): Promise<{ dmSent: boolean }> {
  return apiFetch('/api/orders/resend', {
    method: 'POST',
    body: JSON.stringify({ itemId }),
  });
}
