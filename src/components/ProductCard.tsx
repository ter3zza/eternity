import { useState } from 'react';
import { Star } from 'lucide-react';
import type { CatalogItem } from '../types';
import { formatRating } from '../utils/catalog';
import { StyledPreviewArt } from './CategoryIcon';
import { StarAmount } from './TelegramStarIcon';

interface ProductCardProps {
  item: CatalogItem;
  categoryLabel: string;
  statusLabel?: string | null;
  displayRating?: number;
  reviewCount?: number;
  onOpen: (item: CatalogItem) => void;
  animationDelayMs?: number;
}

function formatReviewsWord(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'отзыв';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'отзыва';
  return 'отзывов';
}

export function ProductCard({
  item,
  categoryLabel,
  statusLabel = null,
  displayRating,
  reviewCount,
  onOpen,
  animationDelayMs = 0,
}: ProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(item.image) && !imgFailed;

  const isSub = Boolean(item.subscription);
  const isRadialDark = item.imageBlend === 'radial-dark';
  const isDarkFrame = item.imageFit === 'contain' || isRadialDark || isSub;
  const effectiveReviews =
    typeof reviewCount === 'number' ? reviewCount : (item.reviews?.length ?? 0);

  return (
    <article
      style={{ animationDelay: `${animationDelayMs}ms` }}
      className="animate-card-reveal group h-full flex flex-col rounded-[18px] bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.08] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_18px_rgba(0,0,0,0.34)] transition-colors duration-150 overflow-hidden"
    >
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-label={`Подробнее о товаре: ${item.title}`}
        className="w-full text-left flex-1 flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-ring"
      >
        {/* Square artwork preview always enabled */}
        <div
          className={`relative w-full aspect-square overflow-hidden ${
            isDarkFrame ? 'bg-black' : 'bg-slate-100 dark:bg-[#151B26]'
          }`}
        >
          {showImage ? (
            <img
              src={item.image}
              alt={item.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`w-full h-full transition-transform duration-300 ${
                item.imageFit === 'contain'
                  ? 'object-contain p-5 group-hover:scale-[1.04]'
                  : isRadialDark
                    ? 'object-cover scale-[1.18] mask-radial-dark group-hover:scale-[1.22]'
                    : 'object-cover group-hover:scale-[1.04]'
              }`}
            />
          ) : (
            <StyledPreviewArt
              theme={item.previewTheme}
              icon={item.previewIcon}
              label={item.title}
              size="card"
            />
          )}

          {item.badge && (
            <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-lg bg-[#05070B]/82 backdrop-blur-md text-[10px] font-bold tracking-[0.01em] text-white leading-tight border border-white/[0.1]">
              {item.badge}
            </span>
          )}
        </div>

        {/* Wildberries-style info block: prominent price → category/title → rating + reviews */}
        <div className="flex-1 w-full px-2.5 pt-2.5 pb-1.5 flex flex-col">
          <div className="flex items-center gap-1.5 flex-wrap leading-none">
            <span className="font-mono text-[15.5px] font-extrabold tabular-nums text-accent-ink whitespace-nowrap">
              {statusLabel ? (
                statusLabel
              ) : item.priceStars <= 0 ? (
                'Бесплатно'
              ) : (
                <StarAmount
                  amount={item.priceStars}
                  iconClassName="w-[15px] h-[15px]"
                  suffix={item.tab === 'subscriptions' ? '/ мес' : ''}
                />
              )}
            </span>
          </div>

          <h3 className="mt-1.5 text-[12.5px] font-semibold tracking-[-0.01em] leading-[1.3] text-[#0F172A] dark:text-[#F1F5F9] line-clamp-2 min-h-[2.6em]">
            <span className="font-bold text-[#64748B] dark:text-[#94A3B8]">
              {isSub ? 'Подписка' : categoryLabel}
            </span>
            <span className="mx-1 text-[#94A3B8] dark:text-[#475569]" aria-hidden="true">
              /
            </span>
            {item.title}
          </h3>

          <div className="mt-1.5 flex items-center gap-1 text-[11px] leading-none text-[#64748B] dark:text-[#94A3B8]">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#E2E8F0]">
              {formatRating(displayRating ?? item.rating)}
            </span>
            {effectiveReviews > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {effectiveReviews} {formatReviewsWord(effectiveReviews)}
                </span>
              </>
            )}
          </div>
        </div>
      </button>

      {/* Full-width bottom CTA button matching marketplace card rhythm */}
      <div className="px-2.5 pb-2.5 pt-1 mt-auto">
        <button
          type="button"
          onClick={() => onOpen(item)}
          className={`w-full min-h-[38px] px-2.5 rounded-xl text-[12.5px] font-bold whitespace-nowrap inline-flex items-center justify-center transition-colors duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring ${
            statusLabel
              ? 'bg-accent-soft text-accent-ink hover:bg-accent hover:text-accent-on'
              : 'bg-accent hover:bg-accent-hover text-accent-on shadow-accent'
          }`}
        >
          {statusLabel === 'Навсегда'
            ? 'Открыть'
            : statusLabel === 'Активна'
              ? 'Активна'
              : statusLabel === 'В подписке'
                ? 'Открыть'
                : isSub
                  ? 'Выбрать'
                  : item.priceStars === 0
                    ? 'Забрать'
                    : 'Купить'}
        </button>
      </div>
    </article>
  );
}
