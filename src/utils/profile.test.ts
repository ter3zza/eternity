import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCENT_PRESETS, DEFAULT_PROFILE_STATE, ITEMS } from '../data/items';
import {
  applyBalancePurchase,
  applyClaimUltraFreeItem,
  applyItemReview,
  applySubscriptionPurchase,
  applyTopUp,
  buildReferralLink,
  buildSupportDirectUrl,
  buildTopUpPayload,
  canClaimUltraFreeItem,
  formatStarNumber,
  formatStars,
  getItemAverageRating,
  getItemReviews,
  isItemCoveredBySubscription,
  isItemOwnedForever,
  recordPurchasedItem,
  validateReview,
  validateTopUpStars,
} from './profile';

test('formatStarNumber and formatStars format integer Stars cleanly', () => {
  assert.equal(formatStarNumber(0), '0');
  assert.equal(formatStarNumber(250), '250');
  assert.equal(formatStarNumber(1250), '1 250');
  assert.equal(formatStarNumber(-300), '−300');
  assert.equal(formatStars(0), '0 ★');
  assert.equal(formatStars(250), '250 ★');
  assert.equal(formatStars(1250), '1 250 ★');
  assert.equal(formatStars(-300), '−300 ★');
});

test('validateTopUpStars checks bounds and integer input', () => {
  assert.equal(validateTopUpStars('').valid, false);
  assert.equal(validateTopUpStars('12.5').valid, false);
  assert.equal(validateTopUpStars('10').valid, false);
  assert.equal(validateTopUpStars('250000').valid, false);
  assert.deepEqual(validateTopUpStars('500'), { valid: true, amount: 500 });
});

test('applyTopUp and applyBalancePurchase update Stars balance and history', () => {
  const now = new Date('2026-12-18T12:00:00.000Z');
  const funded = applyTopUp(DEFAULT_PROFILE_STATE, 500, '500 ★', now);
  assert.equal(funded.balanceStars, 500);
  assert.equal(funded.transactions[0].amountStars, 500);

  const ok = applyBalancePurchase(funded, 'item-1', 'Шаблон', 200, now);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.next.balanceStars, 300);
    assert.equal(ok.next.transactions[0].amountStars, -200);
  }

  const fail = applyBalancePurchase(funded, 'item-2', 'VIP', 900, now);
  assert.equal(fail.ok, false);
  if (!fail.ok) {
    assert.equal(fail.missingStars, 400);
  }
});

test('buildReferralLink, buildSupportDirectUrl, and buildTopUpPayload match Eternity config', () => {
  assert.equal(
    buildReferralLink('@eternity_store_bot', 'ETN-0001'),
    'https://t.me/eternity_store_bot?start=ref_ETN-0001',
  );

  const dmUrl = buildSupportDirectUrl('@eternity_support_hub', 'payment', 'Пополнил 250 ★');
  assert.ok(dmUrl.startsWith('https://t.me/eternity_support_hub?text='));
  assert.ok(decodeURIComponent(dmUrl).includes('Пополнение и баланс'));
  assert.ok(decodeURIComponent(dmUrl).includes('Пополнил 250 ★'));

  const now = new Date('2026-12-18T12:00:00.000Z');
  assert.deepEqual(buildTopUpPayload(500, now), {
    action: 'topup_balance',
    amountStars: 500,
    method: 'stars',
    asset: 'XTR',
    estimatedAmount: '500',
    timestamp: '2026-12-18T12:00:00.000Z',
  });
});

test('applyBalancePurchase and recordPurchasedItem deduplicate purchasedIds', () => {
  const now = new Date('2026-12-18T12:00:00.000Z');
  const funded = applyTopUp(DEFAULT_PROFILE_STATE, 500, '500 ★', now);

  const claimed = recordPurchasedItem(funded, 'win11-cleanup-ps1');
  assert.deepEqual(claimed.purchasedIds, ['win11-cleanup-ps1']);

  const claimedAgain = recordPurchasedItem(claimed, 'win11-cleanup-ps1');
  assert.deepEqual(claimedAgain.purchasedIds, ['win11-cleanup-ps1']);

  const buy1 = applyBalancePurchase(claimed, 'rust-fps-cfg', 'Rust CFG', 150, now);
  assert.equal(buy1.ok, true);
  if (buy1.ok) {
    assert.deepEqual(buy1.next.purchasedIds, ['rust-fps-cfg', 'win11-cleanup-ps1']);
    const buy2 = applyBalancePurchase(buy1.next, 'rust-fps-cfg', 'Rust CFG', 150, now);
    assert.equal(buy2.ok, true);
    if (buy2.ok) {
      assert.deepEqual(buy2.next.purchasedIds, ['rust-fps-cfg', 'win11-cleanup-ps1']);
    }
  }
});

test('ACCENT_PRESETS provides all 5 requested secondary colors with violet as default', () => {
  const ids = ACCENT_PRESETS.map((p) => p.id);
  assert.deepEqual(ids, ['violet', 'blue', 'red', 'green', 'mono']);
  assert.equal(DEFAULT_PROFILE_STATE.settings.accentColor, 'violet');
});

test('applySubscriptionPurchase enforces category limits, Ultra perks, and balance checks', () => {
  const now = new Date('2026-12-18T12:00:00.000Z');
  const basic = ITEMS.find((i) => i.id === 'sub-basic')!;
  const plus = ITEMS.find((i) => i.id === 'sub-plus')!;
  const ultra = ITEMS.find((i) => i.id === 'sub-ultra')!;
  const pcItem = ITEMS.find((i) => i.id === 'win-cleanup-ps1')!;

  const noFunds = applySubscriptionPurchase(DEFAULT_PROFILE_STATE, basic, ['telegram'], now);
  assert.equal(noFunds.ok, false);
  if (!noFunds.ok) {
    assert.equal(noFunds.missingStars, 250);
  }

  const funded = applyTopUp(DEFAULT_PROFILE_STATE, 3000, '3 000 ★', now);

  const buyBasic = applySubscriptionPurchase(funded, basic, ['telegram', 'discord', 'all'], now);
  assert.equal(buyBasic.ok, true);
  if (buyBasic.ok) {
    assert.equal(buyBasic.next.balanceStars, 2750);
    assert.deepEqual(buyBasic.next.activeSubscription?.selectedCategories, ['telegram']);
    assert.equal(buyBasic.next.activeSubscription?.hasBetaAccess, false);
    assert.equal(buyBasic.next.activeSubscription?.expiresAt, '17.01.2027');
    assert.equal(isItemCoveredBySubscription(pcItem, buyBasic.next.activeSubscription), false);
    assert.equal(isItemCoveredBySubscription(basic, buyBasic.next.activeSubscription), false);
  }

  const buyPlus = applySubscriptionPurchase(
    funded,
    plus,
    ['telegram', 'telegram', 'discord', 'pc', 'rust'],
    now,
  );
  assert.equal(buyPlus.ok, true);
  if (buyPlus.ok) {
    assert.equal(buyPlus.next.balanceStars, 2500);
    assert.deepEqual(buyPlus.next.activeSubscription?.selectedCategories, ['telegram', 'discord', 'pc']);
    assert.equal(isItemCoveredBySubscription(pcItem, buyPlus.next.activeSubscription), true);
  }

  const aiItem = ITEMS.find((i) => i.id === 'locally-uncensored-ai')!;
  const buyAiSub = applySubscriptionPurchase(funded, basic, ['ai'], now);
  assert.equal(buyAiSub.ok, true);
  if (buyAiSub.ok) {
    assert.equal(isItemCoveredBySubscription(aiItem, buyAiSub.next.activeSubscription), true);
    assert.equal(isItemCoveredBySubscription(pcItem, buyAiSub.next.activeSubscription), false);
  }

  const buyAiDirect = applyBalancePurchase(funded, aiItem.id, aiItem.title, aiItem.priceStars, now);
  assert.equal(buyAiDirect.ok, true);
  if (buyAiDirect.ok) {
    assert.equal(buyAiDirect.next.balanceStars, 2900);
    assert.ok(buyAiDirect.next.purchasedIds.includes('locally-uncensored-ai'));
  }

  const buyUltra = applySubscriptionPurchase(funded, ultra, [], now);
  assert.equal(buyUltra.ok, true);
  if (buyUltra.ok) {
    assert.equal(buyUltra.next.balanceStars, 1000);
    assert.deepEqual(buyUltra.next.activeSubscription?.selectedCategories, ['all']);
    assert.equal(buyUltra.next.activeSubscription?.hasBetaAccess, true);
    assert.equal(buyUltra.next.activeSubscription?.referralBonusPercent, 15);
    assert.equal(isItemCoveredBySubscription(pcItem, buyUltra.next.activeSubscription), true);
    assert.equal(isItemCoveredBySubscription(aiItem, buyUltra.next.activeSubscription), true);
    assert.equal(isItemCoveredBySubscription(ultra, buyUltra.next.activeSubscription), false);
  }
});

test('review validation, saving, replacing, and average rating calculation work accurately', () => {
  const aiItem = ITEMS.find((i) => i.id === 'locally-uncensored-ai')!;
  const now = new Date('2026-12-19T10:00:00.000Z');

  assert.equal(validateReview(0, 'Отлично').valid, false);
  assert.equal(validateReview(5, '  ').valid, false);
  assert.equal(validateReview(4, 'Хороший товар').valid, true);

  const initialAvg = getItemAverageRating(aiItem, []);
  assert.equal(initialAvg.rating, 5);
  assert.equal(initialAvg.count, 2);

  const withReview = applyItemReview(
    DEFAULT_PROFILE_STATE,
    aiItem.id,
    'Роман',
    2,
    'Тестовый отзыв',
    now,
  );
  assert.equal(getItemReviews(aiItem, withReview.userReviews).length, 3);
  assert.equal(getItemReviews(aiItem, withReview.userReviews)[0].isUser, true);
  assert.equal(getItemAverageRating(aiItem, withReview.userReviews).rating, 4);

  const updated = applyItemReview(
    withReview,
    aiItem.id,
    '',
    5,
    'Всё отлично работает',
    now,
  );
  assert.equal(getItemReviews(aiItem, updated.userReviews).length, 3);
  assert.equal(updated.userReviews[0].author, 'Покупатель Eternity');
  assert.equal(getItemAverageRating(aiItem, updated.userReviews).rating, 5);
});

test('Eternity Ultra allows claiming 1 free item forever that persists after subscription ends', () => {
  const now = new Date('2026-12-19T11:00:00.000Z');
  const ultra = ITEMS.find((i) => i.id === 'sub-ultra')!;
  const aiItem = ITEMS.find((i) => i.id === 'locally-uncensored-ai')!;
  const pcItem = ITEMS.find((i) => i.id === 'win-cleanup-ps1')!;

  const funded = applyTopUp(DEFAULT_PROFILE_STATE, 2500, '2 500 ★', now);

  // Claim immediately during Ultra purchase
  const boughtWithGift = applySubscriptionPurchase(funded, ultra, [], now, aiItem);
  assert.equal(boughtWithGift.ok, true);
  if (boughtWithGift.ok) {
    assert.equal(isItemOwnedForever(boughtWithGift.next, aiItem.id), true);
    assert.ok(boughtWithGift.next.purchasedIds.includes(aiItem.id));
    assert.equal(canClaimUltraFreeItem(boughtWithGift.next.activeSubscription), false);
    const secondClaim = applyClaimUltraFreeItem(boughtWithGift.next, pcItem, now);
    assert.equal(secondClaim.ok, false);

    // Simulate subscription expiration — item remains owned forever
    const expired = { ...boughtWithGift.next, activeSubscription: null };
    assert.equal(isItemOwnedForever(expired, aiItem.id), true);
    assert.ok(expired.purchasedIds.includes(aiItem.id));
  }

  // Or claim later after Ultra activation
  const boughtWithoutGift = applySubscriptionPurchase(funded, ultra, [], now);
  assert.equal(boughtWithoutGift.ok, true);
  if (boughtWithoutGift.ok) {
    assert.equal(canClaimUltraFreeItem(boughtWithoutGift.next.activeSubscription), true);
    const claimedLater = applyClaimUltraFreeItem(boughtWithoutGift.next, aiItem, now);
    assert.equal(claimedLater.ok, true);
    if (claimedLater.ok) {
      assert.equal(isItemOwnedForever(claimedLater.next, aiItem.id), true);
      assert.equal(canClaimUltraFreeItem(claimedLater.next.activeSubscription), false);
      assert.equal(claimedLater.next.activeSubscription?.freeForeverClaimedItemId, aiItem.id);
    }
  }
});
