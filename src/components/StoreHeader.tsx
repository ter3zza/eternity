import { Moon, Plus, Sun } from 'lucide-react';
import { STORE_CONFIG } from '../data/items';
import type { ThemeMode } from '../types';
import { formatStarNumber, formatStars } from '../utils/profile';
import { TelegramStarIcon } from './TelegramStarIcon';

interface StoreHeaderProps {
  theme: ThemeMode;
  balanceStars: number;
  onToggleTheme: () => void;
  onOpenTopUp: () => void;
}

export function StoreHeader({
  theme,
  balanceStars,
  onToggleTheme,
  onOpenTopUp,
}: StoreHeaderProps) {
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-30 pt-safe bg-[#F4F6F9]/88 dark:bg-[#07090D]/85 backdrop-blur-lg border-b border-slate-900/[0.06] dark:border-white/[0.07] transition-colors duration-200">
      <div className="max-w-[480px] mx-auto h-[54px] px-3.5 flex items-center justify-between gap-2">
        <a
          href="#top"
          className="inline-flex items-center gap-2 text-[16px] font-extrabold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring rounded-lg"
        >
          <span className="w-8 h-8 rounded-[10px] overflow-hidden bg-black border border-slate-900/10 dark:border-white/[0.14] inline-flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.22)] shrink-0">
            <img
              src={STORE_CONFIG.logoImage}
              alt={`${STORE_CONFIG.name} logo`}
              className="w-full h-full object-cover scale-[1.28]"
            />
          </span>
          <span>{STORE_CONFIG.name}</span>
        </a>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenTopUp}
            aria-label={`Баланс ${formatStars(balanceStars)}. Пополнить`}
            className="h-9 pl-2.5 pr-1.5 rounded-xl bg-white/90 dark:bg-white/[0.06] border border-slate-900/[0.08] dark:border-white/[0.1] inline-flex items-center gap-1.5 text-[12px] font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9] active:scale-[0.96] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
          >
            <TelegramStarIcon className="w-4 h-4" />
            <span>{formatStarNumber(balanceStars)}</span>
            <span className="w-5 h-5 rounded-lg bg-accent-soft text-accent-ink inline-flex items-center justify-center">
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
            title={isDark ? 'Светлая тема' : 'Тёмная тема'}
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center bg-white/90 dark:bg-white/[0.06] border border-slate-900/[0.08] dark:border-white/[0.1] text-[#334155] dark:text-[#E2E8F0] hover:bg-white dark:hover:bg-white/[0.12] active:scale-[0.96] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring shrink-0"
          >
            {isDark ? <Sun className="w-[17px] h-[17px]" /> : <Moon className="w-[17px] h-[17px]" />}
          </button>
        </div>
      </div>
    </header>
  );
}
