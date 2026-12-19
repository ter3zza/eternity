import type {
  ActiveSubscription,
  CatalogItem,
  CategoryId,
  ItemReview,
  SupportTopic,
  UserProfileState,
  WalletTransaction,
} from '../types';

export const MIN_TOPUP_STARS = 25;
export const MAX_TOPUP_STARS = 100000;

export const SUPPORT_TOPIC_LABELS: Record<SupportTopic, string> = {
  payment: 'Пополнение и баланс',
  order: 'Вопрос по заказу',
  referral: 'Реферальная программа',
  other: 'Другой вопрос',
};

/**
 * Formats integer Telegram Stars amounts with thin space grouping without symbol (e.g. 1250 -> "1 250").
 */
export function formatStarNumber(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = Math.abs(safe)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return safe < 0 ? `−${formatted}` : formatted;
}

/**
 * Formats integer Telegram Stars amounts with spaces and ★ symbol for plain-text strings/a11y.
 */
export function formatStars(amount: number): string {
  return `${formatStarNumber(amount)} ★`;
}

/**
 * Validates user-entered Telegram Stars top-up amount.
 */
export function validateTopUpStars(rawValue: string): {
  valid: boolean;
  amount: number;
  error?: string;
} {
  const cleaned = rawValue.replace(/\s+/g, '').replace(',', '.');
  if (!cleaned) {
    return { valid: false, amount: 0, error: 'Введите количество звёзд' };
  }
  const numeric = Number(cleaned);
  if (!Number.isFinite(numeric) || !Number.isInteger(numeric)) {
    return { valid: false, amount: 0, error: 'Укажите целое число звёзд' };
  }
  if (numeric < MIN_TOPUP_STARS) {
    return {
      valid: false,
      amount: 0,
      error: `Минимум — ${formatStars(MIN_TOPUP_STARS)}`,
    };
  }
  if (numeric > MAX_TOPUP_STARS) {
    return {
      valid: false,
      amount: 0,
      error: `Максимум — ${formatStars(MAX_TOPUP_STARS)}`,
    };
  }
  return { valid: true, amount: numeric };
}

/**
 * Formats a short DD.MM.YYYY Russian date string.
 */
export function formatShortDate(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

/**
 * Applies a top-up deposit atomically to profile state and prepends a transaction entry.
 */
export function applyTopUp(
  state: UserProfileState,
  amountStars: number,
  detailLabel: string = formatStars(amountStars),
  now: Date = new Date(),
): UserProfileState {
  const tx: WalletTransaction = {
    id: `tx-dep-${now.getTime()}`,
    type: 'deposit',
    title: 'Пополнение баланса',
    subtitle: `Telegram Stars · ${detailLabel}`,
    amountStars,
    createdAt: formatShortDate(now),
  };

  return {
    ...state,
    balanceStars: state.balanceStars + amountStars,
    transactions: [tx, ...state.transactions].slice(0, 15),
  };
}

/**
 * Adds an item ID to purchasedIds without duplicates (used for free instant claims too).
 */
export function recordPurchasedItem(
  state: UserProfileState,
  itemId: string,
): UserProfileState {
  const existing = Array.isArray(state.purchasedIds) ? state.purchasedIds : [];
  if (existing.includes(itemId)) {
    return state.purchasedIds === existing ? state : { ...state, purchasedIds: existing };
  }
  return {
    ...state,
    purchasedIds: [itemId, ...existing],
  };
}

/**
 * Applies a purchase against the user's Stars balance if funds are sufficient.
 */
export function applyBalancePurchase(
  state: UserProfileState,
  itemId: string,
  title: string,
  priceStars: number,
  now: Date = new Date(),
): { ok: true; next: UserProfileState } | { ok: false; missingStars: number } {
  if (priceStars > state.balanceStars) {
    return { ok: false, missingStars: priceStars - state.balanceStars };
  }

  const tx: WalletTransaction = {
    id: `tx-buy-${itemId}-${now.getTime()}`,
    type: 'purchase',
    title,
    subtitle: priceStars === 0 ? 'Бесплатное получение' : 'Оплата с баланса',
    amountStars: -priceStars,
    createdAt: formatShortDate(now),
  };

  const existingIds = Array.isArray(state.purchasedIds) ? state.purchasedIds : [];
  const purchasedIds = existingIds.includes(itemId)
    ? existingIds
    : [itemId, ...existingIds];

  return {
    ok: true,
    next: {
      ...state,
      balanceStars: state.balanceStars - priceStars,
      transactions: [tx, ...state.transactions].slice(0, 15),
      purchasedIds,
    },
  };
}

/**
 * Adds days to a date and returns a DD.MM.YYYY Russian string.
 */
export function addDaysShortDate(days: number, from: Date = new Date()): string {
  const next = new Date(from.getTime());
  next.setDate(next.getDate() + days);
  return formatShortDate(next);
}

/**
 * Checks whether an item is permanently unlocked forever (e.g. claimed via Eternity Ultra).
 */
export function isItemOwnedForever(
  state: Pick<UserProfileState, 'foreverItemIds'>,
  itemId: string,
): boolean {
  return Array.isArray(state.foreverItemIds) && state.foreverItemIds.includes(itemId);
}

/**
 * Checks whether the user currently has an unclaimed free-forever item bonus on Eternity Ultra.
 */
export function canClaimUltraFreeItem(
  subscription: ActiveSubscription | null | undefined,
): boolean {
  if (!subscription || subscription.tier !== 'ultra') return false;
  if (subscription.hasFreeForeverItem === false) return false;
  return !subscription.freeForeverClaimedItemId;
}

/**
 * Permanently locks 1 chosen item to the user's profile using their active Eternity Ultra bonus.
 * The item stays in purchasedIds and foreverItemIds even after the subscription expires.
 */
export function applyClaimUltraFreeItem(
  state: UserProfileState,
  item: CatalogItem,
  now: Date = new Date(),
): { ok: true; next: UserProfileState } | { ok: false; error: string } {
  if (item.subscription) {
    return { ok: false, error: 'Нельзя выбрать подписку в качестве подарочного товара' };
  }
  if (!canClaimUltraFreeItem(state.activeSubscription)) {
    return { ok: false, error: 'Бонусный товар по подписке Ultra уже выбран или тариф не активен' };
  }
  const existingForever = Array.isArray(state.foreverItemIds) ? state.foreverItemIds : [];
  if (existingForever.includes(item.id)) {
    return { ok: false, error: 'Этот товар уже закреплён за вами навсегда' };
  }
  const existingPurchased = Array.isArray(state.purchasedIds) ? state.purchasedIds : [];
  const nextPurchased = existingPurchased.includes(item.id)
    ? existingPurchased
    : [item.id, ...existingPurchased];
  const nextForever = [item.id, ...existingForever];

  const tx: WalletTransaction = {
    id: `tx-ultra-gift-${item.id}-${now.getTime()}`,
    type: 'purchase',
    title: item.title,
    subtitle: 'Бонус Eternity Ultra · навсегда',
    amountStars: 0,
    createdAt: formatShortDate(now),
  };

  return {
    ok: true,
    next: {
      ...state,
      purchasedIds: nextPurchased,
      foreverItemIds: nextForever,
      activeSubscription: state.activeSubscription
        ? {
            ...state.activeSubscription,
            hasFreeForeverItem: true,
            freeForeverClaimedItemId: item.id,
          }
        : null,
      transactions: [tx, ...state.transactions].slice(0, 15),
    },
  };
}

/**
 * Activates a subscription plan against the user's Stars balance and saves selected categories.
 * Optionally claims an eligible free-forever product when activating Eternity Ultra.
 */
export function applySubscriptionPurchase(
  state: UserProfileState,
  item: CatalogItem,
  selectedCategories: CategoryId[],
  now: Date = new Date(),
  freeForeverItem?: CatalogItem | null,
): { ok: true; next: UserProfileState } | { ok: false; missingStars: number } {
  if (!item.subscription) {
    return applyBalancePurchase(state, item.id, item.title, item.priceStars, now);
  }
  if (item.priceStars > state.balanceStars) {
    return { ok: false, missingStars: item.priceStars - state.balanceStars };
  }

  const normalizedCategories: CategoryId[] =
    item.subscription.categoryLimit === 'all'
      ? ['all']
      : Array.from(new Set(selectedCategories.filter((id) => id !== 'all'))).slice(
          0,
          item.subscription.categoryLimit,
        );

  const existingClaimedId =
    item.subscription.tier === 'ultra' && state.activeSubscription?.tier === 'ultra'
      ? state.activeSubscription.freeForeverClaimedItemId ?? null
      : null;

  const canClaimNow =
    Boolean(item.subscription.hasFreeForeverItem) &&
    !existingClaimedId &&
    Boolean(freeForeverItem && !freeForeverItem.subscription);

  const existingForever = Array.isArray(state.foreverItemIds) ? state.foreverItemIds : [];
  const existingPurchased = Array.isArray(state.purchasedIds) ? state.purchasedIds : [];

  const claimedId = canClaimNow && freeForeverItem ? freeForeverItem.id : existingClaimedId;
  const nextForever =
    canClaimNow && freeForeverItem && !existingForever.includes(freeForeverItem.id)
      ? [freeForeverItem.id, ...existingForever]
      : existingForever;
  const nextPurchased =
    canClaimNow && freeForeverItem && !existingPurchased.includes(freeForeverItem.id)
      ? [freeForeverItem.id, ...existingPurchased]
      : existingPurchased;

  const subscription: ActiveSubscription = {
    planId: item.id,
    planTitle: item.title,
    tier: item.subscription.tier,
    selectedCategories: normalizedCategories,
    priceStars: item.priceStars,
    hasBetaAccess: item.subscription.hasBetaAccess,
    referralBonusPercent: item.subscription.referralBonusPercent,
    hasFreeForeverItem: item.subscription.hasFreeForeverItem,
    freeForeverClaimedItemId: item.subscription.hasFreeForeverItem ? claimedId : undefined,
    activatedAt: formatShortDate(now),
    expiresAt: addDaysShortDate(30, now),
  };

  const tx: WalletTransaction = {
    id: `tx-sub-${item.id}-${now.getTime()}`,
    type: 'purchase',
    title: `Подписка ${item.title}`,
    subtitle:
      item.subscription.categoryLimit === 'all'
        ? canClaimNow && freeForeverItem
          ? `Все категории · бета-тест · подарок: ${freeForeverItem.title}`
          : 'Все категории · бета-тест · 30 дней'
        : `Выбранные категории: ${normalizedCategories.length} · 30 дней`,
    amountStars: -item.priceStars,
    createdAt: formatShortDate(now),
  };

  return {
    ok: true,
    next: {
      ...state,
      balanceStars: state.balanceStars - item.priceStars,
      purchasedIds: nextPurchased,
      foreverItemIds: nextForever,
      activeSubscription: subscription,
      transactions: [tx, ...state.transactions].slice(0, 15),
    },
  };
}

/**
 * Checks whether a regular product/manual is unlocked by the user's active subscription.
 */
export function isItemCoveredBySubscription(
  item: CatalogItem,
  subscription: ActiveSubscription | null | undefined,
): boolean {
  if (!subscription || item.tab === 'subscriptions') return false;
  if (subscription.selectedCategories.includes('all')) return true;
  return subscription.selectedCategories.includes(item.category);
}

/**
 * Builds the personal Telegram bot referral URL.
 */
export function buildReferralLink(botUsername: string, referralCode: string): string {
  const cleanBot = botUsername.replace(/^@/, '').trim();
  const cleanCode = referralCode.trim();
  return `https://t.me/${cleanBot}?start=ref_${cleanCode}`;
}

/**
 * Builds the Telegram share URL for inviting friends.
 */
export function buildTelegramShareUrl(referralUrl: string, storeName: string): string {
  const text = `Покупаю скрипты, мануалы и сборки в ${storeName} — оплата в Telegram Stars.`;
  return `https://t.me/share/url?url=${encodeURIComponent(referralUrl)}&text=${encodeURIComponent(text)}`;
}

/**
 * Builds a direct Telegram DM URL to @eternity_support_hub with a pre-filled topic and message.
 */
export function buildSupportDirectUrl(
  supportUsername: string,
  topic: SupportTopic,
  message: string,
): string {
  const cleanHandle = supportUsername.replace(/^@/, '').trim();
  const topicText = SUPPORT_TOPIC_LABELS[topic];
  const body = message.trim();
  const composed = body
    ? `Здравствуйте! Тема: ${topicText}\n${body}`
    : `Здравствуйте! Тема: ${topicText}`;
  return `https://t.me/${cleanHandle}?text=${encodeURIComponent(composed)}`;
}

/**
 * Builds the structured JSON payload for Telegram WebApp top-up requests.
 */
export function buildTopUpPayload(
  amountStars: number,
  now: Date = new Date(),
) {
  return {
    action: 'topup_balance' as const,
    amountStars,
    method: 'stars' as const,
    asset: 'XTR' as const,
    estimatedAmount: String(amountStars),
    timestamp: now.toISOString(),
  };
}

/**
 * Combines user-submitted reviews (newest first) with seeded item reviews.
 */
export function getItemReviews(
  item: CatalogItem,
  userReviews: ItemReview[] = [],
): ItemReview[] {
  const mine = userReviews.filter((r) => r.itemId === item.id);
  const seeded = item.reviews ?? [];
  return [...mine, ...seeded];
}

/**
 * Computes the average rating rounded to one decimal place across all item reviews.
 */
export function getItemAverageRating(
  item: CatalogItem,
  userReviews: ItemReview[] = [],
): { rating: number; count: number } {
  const all = getItemReviews(item, userReviews);
  if (all.length === 0) {
    return { rating: item.rating, count: 0 };
  }
  const sum = all.reduce((acc, r) => acc + Math.max(1, Math.min(5, r.rating)), 0);
  return {
    rating: Math.round((sum / all.length) * 10) / 10,
    count: all.length,
  };
}

/**
 * Validates review rating and text before saving.
 */
export function validateReview(
  rating: number,
  rawText: string,
): { valid: boolean; text: string; error?: string } {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { valid: false, text: '', error: 'Выберите оценку от 1 до 5 звёзд' };
  }
  const text = rawText.trim();
  if (text.length < 3) {
    return { valid: false, text, error: 'Напишите пару слов о товаре (минимум 3 символа)' };
  }
  if (text.length > 500) {
    return { valid: false, text, error: 'Максимум 500 символов' };
  }
  return { valid: true, text };
}

/**
 * Saves or updates the current user's review for a specific item.
 */
export function applyItemReview(
  state: UserProfileState,
  itemId: string,
  author: string,
  rating: number,
  text: string,
  now: Date = new Date(),
): UserProfileState {
  const cleanAuthor = author.trim() || 'Покупатель Eternity';
  const entry: ItemReview = {
    id: `rev-user-${itemId}-${now.getTime()}`,
    itemId,
    author: cleanAuthor,
    rating: Math.max(1, Math.min(5, Math.round(rating))),
    text: text.trim(),
    createdAt: formatShortDate(now),
    isUser: true,
  };
  const existing = Array.isArray(state.userReviews) ? state.userReviews : [];
  const filtered = existing.filter((r) => !(r.itemId === itemId && r.isUser));
  return {
    ...state,
    userReviews: [entry, ...filtered],
  };
}
