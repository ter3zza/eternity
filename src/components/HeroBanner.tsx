import { useState } from 'react';
import { STORE_CONFIG } from '../data/items';
import type { CategoryId } from '../types';
import type { CategoryWithCount } from '../utils/catalog';
import { CategoryIcon } from './CategoryIcon';

interface HeroBannerProps {
  categories: CategoryWithCount[];
  selectedCategory: CategoryId;
  onSelectCategory: (id: CategoryId) => void;
  hideCategories?: boolean;
}

export function HeroBanner({
  categories,
  selectedCategory,
  onSelectCategory,
  hideCategories = false,
}: HeroBannerProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <section className="pt-3" aria-label="Витрина магазина">
      <div className="relative overflow-hidden rounded-[22px] bg-[#05070B] border border-slate-900/10 dark:border-white/[0.09] shadow-[0_10px_28px_rgba(0,0,0,0.22)] dark:shadow-[0_12px_34px_rgba(0,0,0,0.5)]">
        {!heroImgError ? (
          <img
            src={STORE_CONFIG.heroImage}
            alt=""
            onError={() => setHeroImgError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0D131D] via-[#05070B] to-[#111927]" />
        )}

        <div
          className="absolute inset-0 bg-gradient-to-r from-[#05070B]/90 via-[#05070B]/62 to-[#05070B]/30"
          aria-hidden="true"
        />

        <div className="relative z-10 px-4 py-4.5 flex items-center justify-between gap-3.5">
          <div className="min-w-0">
            <h1 className="text-[24px] font-extrabold tracking-[-0.03em] leading-[1.1] text-white">
              {STORE_CONFIG.name}
            </h1>
            <p className="mt-1.5 text-[12.5px] leading-[1.45] text-slate-200/92">
              {STORE_CONFIG.tagline}
            </p>
          </div>

          <div
            className="flex w-14 h-14 rounded-2xl bg-black/75 border border-white/[0.14] backdrop-blur-sm overflow-hidden items-center justify-center shrink-0 shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
            aria-hidden="true"
          >
            <img
              src={STORE_CONFIG.logoImage}
              alt=""
              className="w-full h-full object-cover scale-[1.22]"
            />
          </div>
        </div>
      </div>

      {/* Wrapped mobile-friendly category grid — all categories visible at once */}
      {!hideCategories && (
        <div
          className="mt-3"
        role="group"
        aria-label="Фильтр по категориям"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.id;
            const isEmpty = cat.count === 0 && !isActive;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                aria-pressed={isActive}
                className={`min-h-[36px] px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring active:scale-[0.97] ${
                  isActive
                    ? 'bg-accent text-accent-on shadow-accent'
                    : isEmpty
                      ? 'bg-white/75 dark:bg-[#10141C]/75 text-[#475569] dark:text-[#94A3B8] border border-slate-900/[0.06] dark:border-white/[0.07]'
                      : 'bg-white dark:bg-[#10141C] text-[#1E293B] dark:text-[#E2E8F0] border border-slate-900/[0.08] dark:border-white/[0.1]'
                }`}
              >
                <CategoryIcon
                  icon={cat.icon}
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-accent-on' : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                />
                <span>{cat.label}</span>
                <span
                  className={`font-mono text-[11px] font-medium tabular-nums ${
                    isActive ? 'text-accent-on opacity-85' : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
        </div>
      )}
    </section>
  );
}
