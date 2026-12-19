import test from 'node:test';
import assert from 'node:assert/strict';
import type { CatalogItem } from '../types';
import { CATEGORIES, ITEMS } from '../data/items';
import {
  buildTelegramOrderPayload,
  filterCatalogItems,
  formatRating,
  getCategoryCounts,
  getCategoryLabel,
  getItemCtaLabel,
  getItemPriceLabel,
} from './catalog';

const SAMPLE_ITEMS: CatalogItem[] = [
  {
    id: 'discord-pro-template',
    tab: 'products',
    category: 'discord',
    title: 'Шаблон Discord Pro',
    shortDesc: 'Готовая архитектура сервера',
    fullDesc: 'Полное описание',
    features: ['Каналы'],
    priceStars: 250,
    rating: 5.0,
    badge: 'Хит',
    buyUrl: 'https://t.me/eternity_store_bot?start=item_discord_pro_template',
  },
  {
    id: 'win11-optimizer',
    tab: 'products',
    category: 'pc',
    title: 'Скрипт очистки Windows 11',
    shortDesc: 'Бесплатный скрипт',
    fullDesc: 'Полное описание',
    features: ['Открытый код'],
    priceStars: 0,
    rating: 4.9,
    badge: 'Бесплатно',
    buyUrl: 'https://t.me/eternity_store_bot?start=item_win11_optimizer',
  },
  {
    id: 'vip-sub',
    tab: 'subscriptions',
    category: 'pc',
    title: 'VIP-доступ',
    shortDesc: 'Ежемесячная подписка',
    fullDesc: 'Полное описание',
    features: ['Обновления'],
    priceStars: 300,
    rating: 5.0,
    buyUrl: 'https://t.me/eternity_store_bot?start=sub_vip',
  },
];

test('filterCatalogItems scopes strictly by active tab and category', () => {
  assert.equal(filterCatalogItems(SAMPLE_ITEMS, 'products', 'all').length, 2);
  assert.equal(filterCatalogItems(SAMPLE_ITEMS, 'products', 'discord').length, 1);
  assert.equal(filterCatalogItems(SAMPLE_ITEMS, 'manuals', 'rust').length, 0);
  assert.equal(filterCatalogItems([], 'products', 'all').length, 0);
});

test('getCategoryCounts computes exact per-tab counters', () => {
  const counts = getCategoryCounts(SAMPLE_ITEMS, CATEGORIES, 'products');
  const map = Object.fromEntries(counts.map((c) => [c.id, c.count]));
  assert.equal(map.all, 2);
  assert.equal(map.discord, 1);
  assert.equal(map.pc, 1);
  assert.equal(map.rust, 0);
});

test('getItemPriceLabel and getItemCtaLabel render Telegram Stars labels', () => {
  assert.equal(getItemPriceLabel(SAMPLE_ITEMS[0]), '250 ★');
  assert.equal(getItemPriceLabel(SAMPLE_ITEMS[1]), 'Бесплатно');
  assert.equal(getItemPriceLabel(SAMPLE_ITEMS[2]), '300 ★ / мес');
  assert.equal(getItemCtaLabel(SAMPLE_ITEMS[0]), 'Купить · 250 ★');
  assert.equal(getItemCtaLabel(SAMPLE_ITEMS[1]), 'Получить бесплатно');
  assert.equal(getItemCtaLabel(SAMPLE_ITEMS[2]), 'Оформить подписку');
});

test('formatRating clamps and renders one decimal place', () => {
  assert.equal(formatRating(5), '5.0');
  assert.equal(formatRating(4.86), '4.9');
  assert.equal(formatRating(6), '5.0');
  assert.equal(formatRating(-1), '0.0');
});

test('getCategoryLabel resolves readable Russian labels', () => {
  assert.equal(getCategoryLabel(CATEGORIES, 'pc'), 'ПК и утилиты');
  assert.equal(getCategoryLabel(CATEGORIES, 'custom'), 'custom');
});

test('buildTelegramOrderPayload emits priceStars deterministically', () => {
  const fixedDate = new Date('2026-12-18T10:00:00.000Z');
  const payload = buildTelegramOrderPayload(SAMPLE_ITEMS[0], fixedDate);
  assert.deepEqual(payload, {
    action: 'buy_item',
    itemId: 'discord-pro-template',
    title: 'Шаблон Discord Pro',
    tab: 'products',
    category: 'discord',
    priceStars: 250,
    buyUrl: SAMPLE_ITEMS[0].buyUrl,
    timestamp: '2026-12-18T10:00:00.000Z',
  });
});

test('real ITEMS catalog contains Очистка Windows, Locally Uncensored AI, Telegram/AI categories, and 3 subscriptions', () => {
  assert.ok(CATEGORIES.some((c) => c.id === 'telegram' && c.label === 'Telegram'));
  assert.ok(CATEGORIES.some((c) => c.id === 'ai' && c.label === 'Нейросети'));
  assert.equal(ITEMS.length, 5);

  const products = filterCatalogItems(ITEMS, 'products', 'all');
  assert.equal(products.length, 2);

  const winItem = products.find((p) => p.id === 'win-cleanup-ps1')!;
  assert.equal(winItem.title, 'Очистка Windows');
  assert.equal(winItem.priceStars, 0);
  assert.ok(winItem.delivery, `${winItem.id} must include delivery payload`);
  assert.equal(winItem.delivery.fileName, 'eternity-win-clean.ps1');
  assert.ok(winItem.delivery.fileContent.trim().length > 20);

  const iconMap = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.icon]));
  assert.equal(iconMap.telegram, 'telegram');
  assert.equal(iconMap.discord, 'discord');
  assert.equal(iconMap.rust, 'rust');
  assert.equal(iconMap.roblox, 'roblox');

  const aiProducts = filterCatalogItems(ITEMS, 'products', 'ai');
  assert.equal(aiProducts.length, 1);
  const aiItem = aiProducts[0];
  assert.equal(aiItem.id, 'locally-uncensored-ai');
  assert.equal(aiItem.priceStars, 100);
  assert.equal(aiItem.image, '/assets/aistudio/____________adfb85ce.png');
  assert.equal(aiItem.imageFit, 'contain');
  assert.equal(aiItem.rating, 5.0);
  assert.ok((aiItem.reviews?.length ?? 0) >= 1);
  assert.ok(aiItem.reviews?.every((r) => r.rating === 5));
  assert.equal(
    aiItem.delivery?.externalUrl,
    'https://github.com/PurpleDoubleD/locally-uncensored',
  );
  assert.ok(!aiItem.shortDesc.includes('github.com'));
  assert.ok(!aiItem.fullDesc.includes('github.com'));
  assert.ok(aiItem.delivery?.fileContent.includes('https://github.com/PurpleDoubleD/locally-uncensored'));

  const subs = filterCatalogItems(ITEMS, 'subscriptions', 'all');
  assert.equal(subs.length, 3);
  assert.deepEqual(
    subs.map((s) => [s.id, s.priceStars, s.subscription?.categoryLimit, s.subscription?.hasBetaAccess]),
    [
      ['sub-basic', 250, 1, false],
      ['sub-plus', 500, 3, false],
      ['sub-ultra', 2000, 'all', true],
    ],
  );
  assert.equal(subs[2].subscription?.referralBonusPercent, 15);

  const subCounts = Object.fromEntries(
    getCategoryCounts(ITEMS, CATEGORIES, 'subscriptions').map((c) => [c.id, c.count]),
  );
  assert.equal(subCounts.all, 3);
  assert.equal(subCounts.telegram, 3);
  assert.equal(subCounts.ai, 3);
  assert.equal(filterCatalogItems(ITEMS, 'subscriptions', 'ai').length, 3);

  for (const entry of ITEMS) {
    assert.ok(!entry.title.includes('₽') && !entry.fullDesc.includes('₽'));
  }
});
