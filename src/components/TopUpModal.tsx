import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { formatStarNumber, formatStars, validateTopUpStars } from '../utils/profile';
import { StarAmount, TelegramStarIcon } from './TelegramStarIcon';

interface TopUpModalProps {
  open: boolean;
  initialStars?: number;
  currentBalanceStars: number;
  onClose: () => void;
  onConfirm: (payload: {
    amountStars: number;
    detailLabel: string;
  }) => void;
}

const PRESET_STARS = [100, 250, 500, 1000];

export function TopUpModal({
  open,
  initialStars,
  currentBalanceStars,
  onClose,
  onConfirm,
}: TopUpModalProps) {
  const [amountInput, setAmountInput] = useState<string>('250');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialStars && initialStars >= 25) {
      setAmountInput(String(Math.ceil(initialStars / 5) * 5));
    } else {
      setAmountInput('250');
    }
    setError(null);
  }, [open, initialStars]);

  useEffect(() => {
    if (!open) return;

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
  }, [open, onClose]);

  if (!open) return null;

  const parsed = validateTopUpStars(amountInput);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const check = validateTopUpStars(amountInput);
    if (!check.valid) {
      setError(check.error ?? 'Проверьте сумму пополнения');
      return;
    }

    onConfirm({
      amountStars: check.amount,
      detailLabel: formatStars(check.amount),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="topup-modal-title"
    >
      <div
        onClick={onClose}
        className="animate-modal-fade fixed inset-0 bg-[#05070B]/68 backdrop-blur-sm"
        aria-hidden="true"
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="animate-sheet-up relative z-10 w-full max-w-[480px] max-h-[92dvh] sm:max-h-[88dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.42)] overflow-hidden"
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        <div className="flex items-center justify-between px-4 sm:px-5 pt-3.5 pb-3 border-b border-slate-900/[0.06] dark:border-white/[0.08]">
          <div>
            <h2
              id="topup-modal-title"
              className="text-[20px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Пополнение баланса
            </h2>
            <p className="mt-0.5 text-[13px] text-[#64748B] dark:text-[#94A3B8] inline-flex items-center gap-1.5">
              <span>Сейчас:</span>
              <StarAmount
                amount={currentBalanceStars}
                iconClassName="w-3.5 h-3.5"
                className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#E2E8F0]"
              />
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно пополнения"
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[#334155] dark:text-[#E2E8F0] inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto overscroll-contain flex-1">
          <div className="rounded-xl bg-[#F4F6F9] dark:bg-[#07090D] border border-slate-900/[0.06] dark:border-white/[0.08] px-3.5 py-2.5 flex items-center gap-2.5 text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            <TelegramStarIcon className="w-[18px] h-[18px]" />
            <span>Оплата через Telegram Stars</span>
          </div>

          {/* Stars input & presets */}
          <div>
            <label
              htmlFor="topup-amount-input"
              className="block text-[13px] font-semibold text-[#334155] dark:text-[#CBD5E1] mb-2"
            >
              Сумма в Telegram Stars
            </label>
            <div className="relative">
              <input
                id="topup-amount-input"
                type="number"
                inputMode="numeric"
                min={25}
                max={100000}
                step={1}
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="250"
                className="w-full h-12 pl-4 pr-10 rounded-xl bg-[#F4F6F9] dark:bg-[#07090D] border border-slate-900/[0.1] dark:border-white/[0.12] text-[16px] font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-accent-ring"
              />
              <TelegramStarIcon
                className="w-[18px] h-[18px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
            </div>

            {error && (
              <p className="mt-1.5 text-[12px] font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {PRESET_STARS.map((preset) => {
                const selected = parsed.valid && parsed.amount === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setAmountInput(String(preset));
                      setError(null);
                    }}
                    className={`min-h-[38px] rounded-xl text-[12px] sm:text-[13px] font-mono font-semibold tabular-nums inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring ${
                      selected
                        ? 'bg-accent text-accent-on'
                        : 'bg-[#F4F6F9] dark:bg-[#07090D] text-[#334155] dark:text-[#CBD5E1] hover:bg-slate-200/70 dark:hover:bg-white/[0.08]'
                    }`}
                  >
                    <StarAmount amount={preset} iconClassName="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live estimate summary */}
          <div className="rounded-2xl bg-[#F4F6F9] dark:bg-[#07090D] px-4 py-3.5 space-y-2 border border-slate-900/[0.05] dark:border-white/[0.06]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[13px] text-[#64748B] dark:text-[#94A3B8]">
                К списанию в Telegram
              </span>
              <span className="font-mono text-[15px] font-bold tabular-nums text-[#0F172A] dark:text-white">
                <StarAmount
                  amount={parsed.valid ? parsed.amount : 0}
                  iconClassName="w-4 h-4"
                />
              </span>
            </div>
            <div className="pt-2 border-t border-slate-900/[0.06] dark:border-white/[0.07] flex items-center justify-between gap-4 text-[12px]">
              <span className="text-[#64748B] dark:text-[#94A3B8]">
                Баланс после пополнения
              </span>
              <span
                data-testid="topup-projected-balance"
                className="font-mono font-semibold tabular-nums text-accent-ink"
              >
                <StarAmount
                  amount={currentBalanceStars + (parsed.valid ? parsed.amount : 0)}
                  iconClassName="w-3.5 h-3.5"
                />
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 sm:px-6 pb-safe border-t border-slate-900/[0.06] dark:border-white/[0.08]">
          <button
            type="submit"
            className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-accent-on text-[15px] font-bold shadow-accent inline-flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent-ring"
          >
            {parsed.valid ? (
              <>
                <span>Пополнить на {formatStarNumber(parsed.amount)}</span>
                <TelegramStarIcon className="w-[17px] h-[17px]" />
              </>
            ) : (
              'Пополнить баланс'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
