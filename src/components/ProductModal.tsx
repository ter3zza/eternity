import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Crown,
  Download,
  Gift,
  MessageSquarePlus,
  Star,
  Wallet,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/items';
import type {
  ActiveSubscription,
  CatalogItem,
  CategoryId,
  ItemReview,
} from '../types';
import { formatRating, getItemCtaLabel } from '../utils/catalog';
import { formatStarNumber, validateReview } from '../utils/profile';
import { CategoryIcon, StyledPreviewArt } from './CategoryIcon';
import { StarAmount, TelegramStarIcon } from './TelegramStarIcon';

interface ProductModalProps {
  item: CatalogItem | null;
  categoryLabel: string;
  balanceStars: number;
  isOwned: boolean;
  isForever?: boolean;
  foreverItemIds?: string[];
  claimableItems?: CatalogItem[];
  canClaimAsUltraGift?: boolean;
  isCoveredBySub?: boolean;
  activeSubscription?: ActiveSubscription | null;
  reviews?: ItemReview[];
  displayRating?: number;
  reviewCount?: number;
  initialFocusReview?: boolean;
  onClose: () => void;
  onBuyDirect: (item: CatalogItem) => void;
  onBuyWithBalance: (
    item: CatalogItem,
    selectedCategories?: CategoryId[],
    freeForeverItemId?: string | null,
  ) => void;
  onClaimUltraFreeItem?: (item: CatalogItem) => void;
  onRequestTopUp: (missingStars: number) => void;
  onOpenDelivery: (item: CatalogItem) => void;
  onSubmitReview?: (itemId: string, author: string, rating: number, text: string) => void;
}

export function ProductModal({
  item,
  categoryLabel,
  balanceStars,
  isOwned,
  isForever = false,
  foreverItemIds = [],
  claimableItems = [],
  canClaimAsUltraGift = false,
  isCoveredBySub = false,
  activeSubscription = null,
  reviews = [],
  displayRating,
  reviewCount,
  initialFocusReview = false,
  onClose,
  onBuyDirect,
  onBuyWithBalance,
  onClaimUltraFreeItem,
  onRequestTopUp,
  onOpenDelivery,
  onSubmitReview,
}: ProductModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const selectableCategories = useMemo(
    () => CATEGORIES.filter((cat) => cat.id !== 'all'),
    [],
  );
  const [pickedCategories, setPickedCategories] = useState<CategoryId[]>([]);
  const [pickedGiftItemId, setPickedGiftItemId] = useState<string | null>(null);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const reviewSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPickedGiftItemId(null);
    setReviewError(null);
    setReviewRating(5);
    setReviewText('');
    setReviewFormOpen(initialFocusReview);
    if (initialFocusReview && item) {
      window.setTimeout(() => {
        reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }, [item?.id, initialFocusReview]);

  useEffect(() => {
    setImgFailed(false);
    if (!item?.subscription) {
      setPickedCategories([]);
      return;
    }
    if (item.subscription.categoryLimit === 'all') {
      setPickedCategories(selectableCategories.map((c) => c.id));
      return;
    }
    if (
      activeSubscription?.planId === item.id &&
      activeSubscription.selectedCategories.length > 0 &&
      !activeSubscription.selectedCategories.includes('all')
    ) {
      setPickedCategories(
        activeSubscription.selectedCategories.slice(0, item.subscription.categoryLimit),
      );
      return;
    }
    setPickedCategories(
      selectableCategories.slice(0, item.subscription.categoryLimit).map((c) => c.id),
    );
  }, [item?.id, item?.subscription, activeSubscription, selectableCategories]);

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  const showImage = Boolean(item.image) && !imgFailed;
  const ctaLabel = getItemCtaLabel(item);
  const isPaid = item.priceStars > 0;
  const canAfford = balanceStars >= item.priceStars;
  const missingStars = Math.max(0, item.priceStars - balanceStars);
  const hasDelivery = Boolean(item.delivery);
  const subMeta = item.subscription;
  const isCurrentSub = Boolean(subMeta && activeSubscription?.planId === item.id);
  const requiredCount =
    subMeta && subMeta.categoryLimit !== 'all' ? subMeta.categoryLimit : 0;
  const needsMoreCategories =
    Boolean(subMeta) &&
    subMeta?.categoryLimit !== 'all' &&
    pickedCategories.length < requiredCount;

  const handleToggleCategory = (catId: CategoryId) => {
    if (!subMeta || subMeta.categoryLimit === 'all') return;
    const limit = subMeta.categoryLimit;
    setPickedCategories((prev) => {
      if (limit === 1) {
        return [catId];
      }
      if (prev.includes(catId)) {
        return prev.filter((id) => id !== catId);
      }
      if (prev.length >= limit) {
        return prev;
      }
      return [...prev, catId];
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div
        onClick={onClose}
        className="animate-modal-fade fixed inset-0 bg-[#05070B]/68 backdrop-blur-sm"
        aria-hidden="true"
      />

      <div className="animate-sheet-up relative z-10 w-full max-w-[480px] max-h-[92dvh] sm:max-h-[88dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.42)] overflow-hidden">
        <div
          className="sm:hidden pt-2.5 pb-1 flex justify-center bg-white dark:bg-[#10141C]"
          aria-hidden="true"
        >
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть окно"
          className="absolute top-3.5 right-3.5 z-20 w-10 h-10 rounded-full bg-[#05070B]/70 hover:bg-[#05070B]/90 text-white backdrop-blur-md inline-flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="overflow-y-auto overscroll-contain flex-1">
          <div
            className={`relative w-full overflow-hidden ${
              item.imageFit === 'contain' || item.imageBlend === 'radial-dark' || subMeta
                ? 'bg-black'
                : 'bg-slate-100 dark:bg-[#151B26]'
            } ${subMeta ? 'aspect-[21/9] max-h-[190px]' : 'aspect-[16/10] max-h-[240px]'}`}
          >
            {showImage ? (
              <img
                src={item.image}
                alt={item.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className={`w-full h-full ${
                  item.imageFit === 'contain'
                    ? 'object-contain p-6 sm:p-8'
                    : item.imageBlend === 'radial-dark'
                      ? 'object-contain scale-[1.08] mask-radial-dark'
                      : subMeta
                        ? 'object-contain'
                        : 'object-cover'
                }`}
              />
            ) : (
              <StyledPreviewArt
                theme={item.previewTheme}
                icon={item.previewIcon}
                label={item.title}
                size="modal"
              />
            )}

            {item.badge && (
              <span className="absolute bottom-3 left-4 px-2.5 py-1 rounded-lg bg-[#05070B]/80 backdrop-blur-md text-[12px] font-semibold text-white">
                {item.badge}
              </span>
            )}
          </div>

          <div className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
              <span>{categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {formatRating(displayRating ?? item.rating)}
                {typeof reviewCount === 'number' && reviewCount > 0 && (
                  <span className="font-normal text-[#64748B] dark:text-[#94A3B8]">
                    ({reviewCount})
                  </span>
                )}
              </span>
              {item.updatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{item.updatedAt}</span>
                </>
              )}
            </div>

            <div className="mt-2.5 flex items-start justify-between gap-4">
              <h2
                id="product-modal-title"
                className="text-[22px] sm:text-[24px] font-extrabold tracking-[-0.025em] leading-[1.2] text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {item.title}
              </h2>
              <div className="text-right shrink-0">
                <span className="block font-mono text-[18px] sm:text-[20px] font-semibold tabular-nums text-accent-ink whitespace-nowrap">
                  {isCurrentSub ? (
                    'Активна'
                  ) : isForever ? (
                    'Навсегда'
                  ) : isOwned ? (
                    'Получено'
                  ) : isCoveredBySub ? (
                    'В подписке'
                  ) : item.priceStars <= 0 ? (
                    'Бесплатно'
                  ) : (
                    <StarAmount
                      amount={item.priceStars}
                      iconClassName="w-[18px] h-[18px]"
                      suffix={item.tab === 'subscriptions' ? '/ мес' : ''}
                    />
                  )}
                </span>
              </div>
            </div>

            <p className="mt-3 text-[14px] sm:text-[15px] leading-[1.6] text-[#334155] dark:text-[#CBD5E1]">
              {item.fullDesc}
            </p>

            {/* Interactive subscription category selector */}
            {subMeta && (
              <div className="mt-5 pt-5 border-t border-slate-900/[0.07] dark:border-white/[0.08]">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[13px] font-bold tracking-[-0.01em] text-[#0F172A] dark:text-[#F1F5F9]">
                    {subMeta.categoryLimit === 'all'
                      ? 'Все включённые категории'
                      : subMeta.categoryLimit === 1
                        ? 'Выберите 1 категорию'
                        : `Выберите ${subMeta.categoryLimit} категории`}
                  </h3>
                  <span className="font-mono text-[12px] font-semibold tabular-nums text-accent-ink">
                    {subMeta.categoryLimit === 'all'
                      ? `${selectableCategories.length} / ${selectableCategories.length}`
                      : `${pickedCategories.length} / ${subMeta.categoryLimit}`}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {selectableCategories.map((cat) => {
                    const isAllLocked = subMeta.categoryLimit === 'all';
                    const isPicked = isAllLocked || pickedCategories.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        data-sub-cat={cat.id}
                        disabled={isAllLocked}
                        aria-pressed={isPicked}
                        onClick={() => handleToggleCategory(cat.id)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5 border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring ${
                          isPicked
                            ? 'bg-accent-soft border-accent-border text-accent-ink'
                            : 'bg-[#F4F6F9] dark:bg-[#07090D] border-slate-900/[0.06] dark:border-white/[0.08] text-[#475569] dark:text-[#CBD5E1] hover:border-slate-900/15 dark:hover:border-white/20'
                        } ${isAllLocked ? 'cursor-default' : ''}`}
                      >
                        <CategoryIcon icon={cat.icon} className="w-3.5 h-3.5 shrink-0" />
                        <span>{cat.label}</span>
                        {isPicked && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                </div>

                {subMeta.hasBetaAccess && (
                  <p className="mt-3 text-[12px] font-medium text-accent-ink inline-flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Включён ранний бета-тест и повышенная рефералка 15%</span>
                  </p>
                )}

                {subMeta.hasFreeForeverItem && claimableItems.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-900/[0.07] dark:border-white/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[13px] font-bold tracking-[-0.01em] text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1.5">
                        <Gift className="w-4 h-4 text-accent-ink shrink-0" aria-hidden="true" />
                        <span>1 товар бесплатно навсегда</span>
                      </h3>
                      <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        {activeSubscription?.tier === 'ultra' &&
                        activeSubscription.freeForeverClaimedItemId
                          ? 'Выбран'
                          : 'Можно позже'}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] leading-[1.45] text-[#64748B] dark:text-[#94A3B8]">
                      Закрепится в «Мои покупки» даже после окончания подписки Ultra.
                    </p>
                    <div className="mt-2.5 space-y-2">
                      {claimableItems.map((gift) => {
                        const alreadyForever = foreverItemIds.includes(gift.id);
                        const isPicked = pickedGiftItemId === gift.id;
                        const lockedByOtherClaim =
                          activeSubscription?.tier === 'ultra' &&
                          Boolean(activeSubscription.freeForeverClaimedItemId);
                        return (
                          <button
                            key={gift.id}
                            type="button"
                            disabled={alreadyForever || lockedByOtherClaim}
                            aria-pressed={isPicked}
                            data-ultra-gift={gift.id}
                            onClick={() =>
                              setPickedGiftItemId((prev) =>
                                prev === gift.id ? null : gift.id,
                              )
                            }
                            className={`w-full px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring ${
                              isPicked
                                ? 'bg-accent-soft border-accent-border text-accent-ink'
                                : alreadyForever
                                  ? 'bg-[#F4F6F9] dark:bg-[#07090D] border-slate-900/[0.05] dark:border-white/[0.06] opacity-65 cursor-default'
                                  : 'bg-[#F4F6F9] dark:bg-[#07090D] border-slate-900/[0.06] dark:border-white/[0.08] text-[#0F172A] dark:text-[#F1F5F9] hover:border-slate-900/15 dark:hover:border-white/20 disabled:opacity-60'
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="block text-[13px] font-bold truncate">
                                {gift.title}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                                {alreadyForever ? (
                                  'Уже закреплён навсегда'
                                ) : gift.priceStars > 0 ? (
                                  <>
                                    <span>Обычно</span>
                                    <StarAmount amount={gift.priceStars} iconClassName="w-3 h-3" />
                                    <span>→</span>
                                    <StarAmount amount={0} iconClassName="w-3 h-3" />
                                  </>
                                ) : (
                                  'Бесплатный скрипт'
                                )}
                              </span>
                            </div>
                            <span
                              className={`w-5 h-5 rounded-full border inline-flex items-center justify-center shrink-0 ${
                                isPicked || alreadyForever
                                  ? 'bg-accent border-accent text-accent-on'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                              aria-hidden="true"
                            >
                              {(isPicked || alreadyForever) && (
                                <Check className="w-3 h-3" strokeWidth={3} />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {needsMoreCategories && (
                  <p className="mt-2.5 text-[12px] font-medium text-amber-600 dark:text-amber-400">
                    Выберите ещё {requiredCount - pickedCategories.length}{' '}
                    {requiredCount - pickedCategories.length === 1 ? 'категорию' : 'категории'}
                  </p>
                )}
              </div>
            )}

            <div className="mt-5 pt-5 border-t border-slate-900/[0.07] dark:border-white/[0.08]">
              <h3 className="text-[13px] font-bold tracking-[-0.01em] text-[#0F172A] dark:text-[#F1F5F9]">
                Что входит в комплект
              </h3>
              <ul className="mt-3 space-y-2.5">
                {item.features.map((feature, index) => (
                  <li
                    key={`${item.id}-feat-${index}`}
                    className="flex items-start gap-2.5 text-[14px] leading-[1.45] text-[#334155] dark:text-[#CBD5E1]"
                  >
                    <span
                      className="mt-0.5 w-5 h-5 rounded-full bg-accent-soft text-accent-ink inline-flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Отзывы и форма оценки после покупки */}
            <div
              ref={reviewSectionRef}
              className="mt-5 pt-5 border-t border-slate-900/[0.07] dark:border-white/[0.08]"
              data-testid="product-reviews-section"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-[13px] font-bold tracking-[-0.01em] text-[#0F172A] dark:text-[#F1F5F9]">
                    Отзывы
                  </h3>
                  <span className="font-mono text-[12px] font-semibold tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                    {reviews.length}
                  </span>
                </div>
                {(isOwned || isCoveredBySub) && onSubmitReview && !reviewFormOpen && (
                  <button
                    type="button"
                    onClick={() => setReviewFormOpen(true)}
                    className="min-h-[34px] px-3 py-1.5 rounded-xl bg-accent-soft hover:bg-accent-soft-hover text-accent-ink text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>Оставить отзыв</span>
                  </button>
                )}
              </div>

              {(isOwned || isCoveredBySub) && onSubmitReview && reviewFormOpen && (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const check = validateReview(reviewRating, reviewText);
                    if (!check.valid) {
                      setReviewError(check.error ?? 'Проверьте текст отзыва');
                      return;
                    }
                    setReviewError(null);
                    onSubmitReview(item.id, reviewAuthor, reviewRating, check.text);
                    setReviewText('');
                    setReviewFormOpen(false);
                  }}
                  className="mt-3 p-3.5 rounded-2xl bg-[#F4F6F9] dark:bg-[#07090D] border border-slate-900/[0.06] dark:border-white/[0.08] space-y-3"
                >
                  <div>
                    <span className="block text-[12px] font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1.5">
                      Ваша оценка
                    </span>
                    <div className="flex items-center gap-1" role="radiogroup" aria-label="Оценка товара">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          aria-label={`${value} из 5`}
                          aria-checked={reviewRating === value}
                          role="radio"
                          onClick={() => setReviewRating(value)}
                          className="p-1 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
                        >
                          <Star
                            className={`w-6 h-6 ${
                              value <= reviewRating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="review-author"
                      className="block text-[12px] font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1"
                    >
                      Имя (необязательно)
                    </label>
                    <input
                      id="review-author"
                      type="text"
                      value={reviewAuthor}
                      onChange={(e) => setReviewAuthor(e.target.value)}
                      placeholder="Покупатель Eternity"
                      maxLength={40}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#10141C] border border-slate-900/[0.08] dark:border-white/[0.1] text-[16px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-accent-ring"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="review-text"
                      className="block text-[12px] font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1"
                    >
                      Комментарий
                    </label>
                    <textarea
                      id="review-text"
                      rows={3}
                      value={reviewText}
                      onChange={(e) => {
                        setReviewText(e.target.value);
                        if (reviewError) setReviewError(null);
                      }}
                      placeholder="Поделитесь впечатлением о товаре..."
                      maxLength={500}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#10141C] border border-slate-900/[0.08] dark:border-white/[0.1] text-[16px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-accent-ring resize-none"
                    />
                    {reviewError && (
                      <p className="mt-1 text-[12px] font-medium text-red-500">{reviewError}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReviewFormOpen(false);
                        setReviewError(null);
                      }}
                      className="min-h-[38px] px-3.5 rounded-xl text-[12px] font-semibold text-[#64748B] dark:text-[#94A3B8] hover:bg-slate-200/70 dark:hover:bg-white/[0.08] transition-colors"
                    >
                      Отмена
                    </button>
                    <button
                      type="submit"
                      className="min-h-[38px] px-4 rounded-xl bg-accent hover:bg-accent-hover text-accent-on text-[12px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
                    >
                      Опубликовать отзыв
                    </button>
                  </div>
                </form>
              )}

              {!(isOwned || isCoveredBySub) && (
                <p className="mt-2 text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                  Оставить отзыв можно после покупки товара.
                </p>
              )}

              {reviews.length > 0 ? (
                <ul className="mt-3 space-y-2.5">
                  {reviews.map((rev) => (
                    <li
                      key={rev.id}
                      className="p-3.5 rounded-2xl bg-[#F4F6F9] dark:bg-[#07090D] border border-slate-900/[0.05] dark:border-white/[0.07]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[13px] font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {rev.author}
                          </span>
                          {rev.isUser && (
                            <span className="text-[10px] font-semibold text-accent-ink bg-accent-soft px-1.5 py-0.5 rounded-md">
                              Ваш отзыв
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] shrink-0">
                          {rev.createdAt}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-0.5" aria-label={`Оценка ${rev.rating} из 5`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-3.5 h-3.5 ${
                              n <= rev.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <p className="mt-1.5 text-[13px] leading-[1.45] text-[#334155] dark:text-[#CBD5E1]">
                        {rev.text}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
                  Пока нет отзывов — станьте первым.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 sm:px-6 pb-safe border-t border-slate-900/[0.07] dark:border-white/[0.08] bg-white/95 dark:bg-[#10141C]/95 backdrop-blur-md space-y-2">
          {canClaimAsUltraGift && !isForever && !subMeta && onClaimUltraFreeItem && (
            <button
              type="button"
              onClick={() => onClaimUltraFreeItem(item)}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-accent hover:bg-accent-hover text-accent-on text-[14px] font-bold shadow-accent inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent-ring"
            >
              <Gift className="w-4 h-4 shrink-0" />
              <span>Забрать навсегда (бонус Ultra)</span>
            </button>
          )}

          {(isOwned || isForever || isCoveredBySub) && hasDelivery ? (
            <button
              type="button"
              onClick={() => onOpenDelivery(item)}
              className={`w-full min-h-[48px] px-5 py-3 rounded-2xl text-[15px] font-bold inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent-ring ${
                canClaimAsUltraGift && !isForever && !subMeta
                  ? 'bg-accent-soft hover:bg-accent-soft-hover text-accent-ink'
                  : 'bg-accent hover:bg-accent-hover text-accent-on shadow-accent'
              }`}
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Открыть / скачать файл</span>
            </button>
          ) : isPaid ? (
            <>
              <div className="flex items-center justify-between text-[12px] text-[#64748B] dark:text-[#94A3B8] px-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-accent-ink" aria-hidden="true" />
                  Баланс:
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#E2E8F0] inline-flex items-center gap-1.5 flex-wrap justify-end">
                  <StarAmount amount={balanceStars} iconClassName="w-3.5 h-3.5" />
                  {!canAfford && (
                    <span className="text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
                      <span>(не хватает</span>
                      <StarAmount amount={missingStars} iconClassName="w-3 h-3" />
                      <span>)</span>
                    </span>
                  )}
                </span>
              </div>

              {canAfford ? (
                <button
                  type="button"
                  disabled={needsMoreCategories}
                  onClick={() =>
                    onBuyWithBalance(item, pickedCategories, pickedGiftItemId)
                  }
                  className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-accent-on text-[15px] font-bold shadow-accent inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent-ring"
                >
                  <Wallet className="w-4 h-4 shrink-0" />
                  <span className="inline-flex items-center gap-1.5">
                    <span>{isCurrentSub ? 'Продлить ·' : 'Оплатить с баланса ·'}</span>
                    <StarAmount amount={item.priceStars} iconClassName="w-4 h-4" />
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRequestTopUp(missingStars)}
                  className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-accent-on text-[15px] font-bold shadow-accent inline-flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent-ring"
                >
                  <span>Пополнить баланс (+{formatStarNumber(missingStars)}</span>
                  <TelegramStarIcon className="w-4 h-4" />
                  <span>)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onBuyDirect(item)}
                className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-accent-soft hover:bg-accent-soft-hover text-accent-ink text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
              >
                <span className="inline-flex items-center gap-1">
                  <span>{ctaLabel.replace(/\s*·\s*[\d\s]+★/, '')}</span>
                  <StarAmount amount={item.priceStars} iconClassName="w-3.5 h-3.5" prefix="· " />
                  <span>в боте</span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onBuyDirect(item)}
              className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-accent-on text-[15px] font-bold shadow-accent inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent-ring"
            >
              {hasDelivery ? (
                <Download className="w-4 h-4 shrink-0" />
              ) : (
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              )}
              <span>{ctaLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
