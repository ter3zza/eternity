import type { CatalogItem, CategoryConfig, CategoryId, TabId } from '../types';
import { formatStars } from './profile';

export interface CategoryWithCount extends CategoryConfig {
  count: number;
}

export interface PurchasePayload {
  action: 'buy_item';
  itemId: string;
  title: string;
  tab: TabId;
  category: CategoryId;
  priceStars: number;
  buyUrl: string;
  timestamp: string;
}

/**
 * Returns items belonging to a tab, optionally filtered by category and search query.
 */
export function filterCatalogItems(
  items: CatalogItem[],
  tab: TabId,
  category: CategoryId = 'all',
  query = '',
): CatalogItem[] {
  const normalizedQuery = query.trim().toLowerCase();

  return items.filter((item) => {
    if (item.tab !== tab) return false;
    if (
      category !== 'all' &&
      item.category !== category &&
      !(item.tab === 'subscriptions' && item.category === 'all')
    ) {
      return false;
    }
    if (!normalizedQuery) return true;

    const haystack = [
      item.title,
      item.shortDesc,
      item.badge ?? '',
      item.category,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

/**
 * Computes item counters for every category scoped to the currently active tab.
 */
export function getCategoryCounts(
  items: CatalogItem[],
  categories: CategoryConfig[],
  tab: TabId,
): CategoryWithCount[] {
  const tabItems = items.filter((item) => item.tab === tab);

  return categories.map((cat) => ({
    ...cat,
    count:
      cat.id === 'all'
        ? tabItems.length
        : tabItems.filter(
            (item) =>
              item.category === cat.id ||
              (item.tab === 'subscriptions' && item.category === 'all'),
          ).length,
  }));
}

/**
 * Formats rating with one decimal place (e.g. 5 -> "5.0").
 */
export function formatRating(rating: number): string {
  const clamped = Math.min(5, Math.max(0, Number.isFinite(rating) ? rating : 0));
  return clamped.toFixed(1);
}

/**
 * Formats primary button price label in Telegram Stars.
 */
export function getItemPriceLabel(item: CatalogItem): string {
  if (item.priceStars <= 0) return 'Бесплатно';
  if (item.tab === 'subscriptions') return `${formatStars(item.priceStars)} / мес`;
  return formatStars(item.priceStars);
}

/**
 * Builds the primary CTA label displayed in the product detail drawer.
 */
export function getItemCtaLabel(item: CatalogItem): string {
  if (item.ctaLabel) return item.ctaLabel;
  if (item.priceStars <= 0) return 'Получить бесплатно';
  if (item.tab === 'subscriptions') return 'Оформить подписку';
  if (item.tab === 'services') return 'Заказать услугу';
  return `Купить · ${formatStars(item.priceStars)}`;
}

/**
 * Resolves a human-readable category label from its id.
 */
export function getCategoryLabel(
  categories: CategoryConfig[],
  categoryId: CategoryId,
): string {
  if (categoryId === 'all') return 'Все категории';
  return categories.find((c) => c.id === categoryId)?.label ?? categoryId;
}

/**
 * Builds the deterministic payload sent to Telegram bot via WebApp.sendData().
 */
export function buildTelegramOrderPayload(
  item: CatalogItem,
  now: Date = new Date(),
): PurchasePayload {
  return {
    action: 'buy_item',
    itemId: item.id,
    title: item.title,
    tab: item.tab,
    category: item.category,
    priceStars: item.priceStars,
    buyUrl: item.buyUrl,
    timestamp: now.toISOString(),
  };
}
