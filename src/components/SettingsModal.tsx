import { useEffect, useState } from 'react';
import { Bell, Check, ChevronDown, Moon, Palette, RotateCcw, ShieldCheck, Sun, X } from 'lucide-react';
import { ACCENT_PRESETS } from '../data/items';
import type { ThemeMode, UserSettings } from '../types';

interface SettingsModalProps {
  open: boolean;
  theme: ThemeMode;
  settings: UserSettings;
  onClose: () => void;
  onToggleTheme: () => void;
  onChangeSettings: (patch: Partial<UserSettings>) => void;
  onResetLocalData: () => void;
  isAdmin?: boolean;
  onAdminAddStars?: (amountStars: number, target?: string) => Promise<void>;
  onNotify?: (msg: string) => void;
}

export function SettingsModal({
  open,
  theme,
  settings,
  onClose,
  onToggleTheme,
  onChangeSettings,
  onResetLocalData,
  isAdmin = false,
  onAdminAddStars,
  onNotify,
}: SettingsModalProps) {
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [ownerTarget, setOwnerTarget] = useState('');
  const [ownerAmount, setOwnerAmount] = useState('5000');
  const [ownerBusy, setOwnerBusy] = useState(false);

  const handleOwnerSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!onAdminAddStars || ownerBusy) return;
    const parsed = Number.parseInt(ownerAmount.replace(/\s+/g, ''), 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 1_000_000) {
      onNotify?.('Укажите сумму от 1 до 1 000 000 ★');
      return;
    }
    setOwnerBusy(true);
    try {
      await onAdminAddStars(parsed, ownerTarget.trim() || undefined);
    } finally {
      setOwnerBusy(false);
    }
  };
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        onClick={onClose}
        className="animate-modal-fade fixed inset-0 bg-[#05070B]/68 backdrop-blur-sm"
        aria-hidden="true"
      />

      <div className="animate-sheet-up relative z-10 w-full max-w-[480px] max-h-[92dvh] sm:max-h-[88dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.42)] overflow-hidden">
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        <div className="flex items-center justify-between px-4 sm:px-5 pt-3.5 pb-3 border-b border-slate-900/[0.06] dark:border-white/[0.08]">
          <div>
            <h2
              id="settings-modal-title"
              className="text-[20px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Настройки
            </h2>
            <p className="mt-0.5 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
              Внешний вид и уведомления
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройки"
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[#334155] dark:text-[#E2E8F0] inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 pb-safe space-y-5 overflow-y-auto overscroll-contain flex-1">
          {/* Secondary / Accent color */}
          <div>
            <p className="text-[13px] font-bold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-accent-ink" aria-hidden="true" />
              Акцентный цвет
            </p>
            <p className="mt-0.5 text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              Меняет второстепенный цвет кнопок, вкладок и цен
            </p>
            <div className="mt-3 grid grid-cols-5 gap-1.5 sm:gap-2" role="group" aria-label="Выбор акцентного цвета">
              {ACCENT_PRESETS.map((preset) => {
                const isActive = settings.accentColor === preset.id;
                const dotColor = theme === 'dark' ? preset.swatchDark : preset.swatchLight;
                const checkColor =
                  theme === 'dark' && preset.id === 'mono' ? '#07090D' : '#FFFFFF';
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-accent-option={preset.id}
                    aria-pressed={isActive}
                    onClick={() => onChangeSettings({ accentColor: preset.id })}
                    className={`min-h-[64px] px-1 sm:px-2 py-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring ${
                      isActive
                        ? 'bg-accent-soft border-accent-border text-[#0F172A] dark:text-white'
                        : 'bg-[#F4F6F9] dark:bg-[#07090D] border-slate-900/[0.06] dark:border-white/[0.07] text-[#475569] dark:text-[#CBD5E1] hover:border-slate-900/15 dark:hover:border-white/20'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: dotColor }}
                      className={`w-6 h-6 rounded-full inline-flex items-center justify-center border border-black/15 dark:border-white/25 transition-transform ${
                        isActive ? 'scale-110' : ''
                      }`}
                    >
                      {isActive && (
                        <Check
                          className="w-3.5 h-3.5"
                          style={{ color: checkColor }}
                          strokeWidth={3}
                        />
                      )}
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-semibold leading-none whitespace-nowrap">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggles */}
          <div className="pt-4 border-t border-slate-900/[0.06] dark:border-white/[0.07] space-y-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-[#F4F6F9] dark:bg-[#07090D] flex items-center justify-between gap-3 text-left transition-colors hover:bg-slate-200/70 dark:hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
            >
              <span className="inline-flex items-center gap-2.5 text-[14px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {theme === 'dark' ? (
                  <Moon className="w-4 h-4 text-accent-ink" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500" />
                )}
                Тема оформления
              </span>
              <span className="text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                {theme === 'dark' ? 'Тёмная' : 'Светлая'}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={settings.notificationsEnabled}
              onClick={() =>
                onChangeSettings({
                  notificationsEnabled: !settings.notificationsEnabled,
                })
              }
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-[#F4F6F9] dark:bg-[#07090D] flex items-center justify-between gap-3 text-left transition-colors hover:bg-slate-200/70 dark:hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
            >
              <span className="inline-flex items-center gap-2.5 text-[14px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                <Bell className="w-4 h-4 text-accent-ink" />
                Уведомления в боте
              </span>
              <span
                className={`text-[13px] font-semibold ${
                  settings.notificationsEnabled
                    ? 'text-accent-ink'
                    : 'text-[#64748B]'
                }`}
              >
                {settings.notificationsEnabled ? 'Вкл' : 'Выкл'}
              </span>
            </button>
          </div>

          {/* Local cache reset */}
          <div className="pt-4 border-t border-slate-900/[0.06] dark:border-white/[0.07]">
            <button
              type="button"
              onClick={onResetLocalData}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl text-[13px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <RotateCcw className="w-4 h-4" />
              Сбросить локальный баланс и историю
            </button>
          </div>

          {/* Discreet owner-only section (gated by server-verified ADMIN_TELEGRAM_ID) */}
          {isAdmin && onAdminAddStars && (
            <div className="pt-3 border-t border-slate-900/[0.06] dark:border-white/[0.07]">
              <button
                type="button"
                aria-expanded={ownerOpen}
                onClick={() => setOwnerOpen((prev) => !prev)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl text-[12.5px] font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-white/[0.05] inline-flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
              >
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 opacity-80" aria-hidden="true" />
                  <span>Владелец</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    ownerOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {ownerOpen && (
                <form
                  onSubmit={handleOwnerSubmit}
                  data-testid="owner-panel"
                  className="mt-2.5 p-3 rounded-2xl bg-[#F4F6F9] dark:bg-[#07090D] border border-slate-900/[0.06] dark:border-white/[0.08] space-y-2"
                >
                  <input
                    type="text"
                    value={ownerTarget}
                    onChange={(e) => setOwnerTarget(e.target.value)}
                    placeholder="Пусто (себе) или @username / ID"
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#10141C] border border-slate-900/[0.08] dark:border-white/[0.1] text-[14px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-accent-ring"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      max={1000000}
                      step={1}
                      value={ownerAmount}
                      onChange={(e) => setOwnerAmount(e.target.value)}
                      placeholder="Сумма"
                      className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-white dark:bg-[#10141C] border border-slate-900/[0.08] dark:border-white/[0.1] font-mono text-[14px] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-accent-ring"
                    />
                    <button
                      type="submit"
                      disabled={ownerBusy}
                      className="min-h-[40px] px-4 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-accent-on text-[13px] font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
                    >
                      {ownerBusy ? '...' : 'Готово'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
