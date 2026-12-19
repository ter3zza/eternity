import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Crown,
  Download,
  ExternalLink,
  FileText,
  Gift,
  HelpCircle,
  MessageCircle,
  Settings,
  Share2,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { ACCENT_PRESETS, CATEGORIES, PROFILE_FAQ, STORE_CONFIG } from '../data/items';
import type { CatalogItem, SupportTopic, UserProfileState } from '../types';
import { getCategoryLabel } from '../utils/catalog';
import {
  buildReferralLink,
  buildSupportDirectUrl,
  buildTelegramShareUrl,
  canClaimUltraFreeItem,
  formatStarNumber,
  isItemOwnedForever,
  SUPPORT_TOPIC_LABELS,
} from '../utils/profile';
import { getTelegramDisplayUser, openSafeTelegramUrl } from '../utils/telegram';
import { ChannelBonusCard } from './ChannelBonusCard';
import { StarAmount, TelegramStarIcon } from './TelegramStarIcon';

interface ProfileViewProps {
  profile: UserProfileState;
  purchasedItems: CatalogItem[];
  claimableGiftItems?: CatalogItem[];
  onClaimUltraFreeItem?: (item: CatalogItem) => void;
  onOpenTopUp: () => void;
  onOpenSettings: () => void;
  onOpenDelivery: (item: CatalogItem) => void;
  onOpenSubscriptions: () => void;
  onCopySuccess: (msg: string) => void;
  channelUrl?: string | null;
  channelBonusStars?: number;
  channelBonusClaimed?: boolean;
  checkingChannelBonus?: boolean;
  onCheckChannelBonus?: () => void;
  isAdmin?: boolean;
  onAdminAddStars?: (amountStars: number, target?: string) => Promise<void>;
}

const SUPPORT_TOPICS = Object.entries(SUPPORT_TOPIC_LABELS) as Array<
  [SupportTopic, string]
>;

export function ProfileView({
  profile,
  purchasedItems,
  claimableGiftItems = [],
  onClaimUltraFreeItem,
  onOpenTopUp,
  onOpenSettings,
  onOpenDelivery,
  onOpenSubscriptions,
  onCopySuccess,
  channelUrl = null,
  channelBonusStars = 50,
  channelBonusClaimed = false,
  checkingChannelBonus = false,
  onCheckChannelBonus,
  isAdmin = false,
  onAdminAddStars,
}: ProfileViewProps) {
  const user = getTelegramDisplayUser();
  const referralUrl = buildReferralLink(STORE_CONFIG.botUsername, profile.referralCode);
  const accentLabel =
    ACCENT_PRESETS.find((p) => p.id === profile.settings.accentColor)?.label ?? 'Фиолетовый';
  const activeSub = profile.activeSubscription;
  const referralPercent = activeSub?.referralBonusPercent ?? STORE_CONFIG.referralPercent;

  const [copied, setCopied] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(PROFILE_FAQ[0]?.id ?? null);
  const [ticketTopic, setTicketTopic] = useState<SupportTopic>('payment');
  const [ticketMessage, setTicketMessage] = useState('');
  const [adminTarget, setAdminTarget] = useState('');
  const [adminAmount, setAdminAmount] = useState('5000');
  const [adminBusy, setAdminBusy] = useState(false);

  const handleAdminSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!onAdminAddStars || adminBusy) return;
    const parsed = Number.parseInt(adminAmount.replace(/\s+/g, ''), 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 1_000_000) {
      onCopySuccess('Укажите сумму от 1 до 1 000 000 ★');
      return;
    }
    setAdminBusy(true);
    try {
      await onAdminAddStars(parsed, adminTarget.trim() || undefined);
    } finally {
      setAdminBusy(false);
    }
  };

  const supportDirectUrl = buildSupportDirectUrl(
    STORE_CONFIG.supportUsername,
    ticketTopic,
    ticketMessage,
  );

  const handleCopyReferral = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(referralUrl).catch(() => {});
    }
    setCopied(true);
    onCopySuccess('Реферальная ссылка скопирована');
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleShareReferral = () => {
    const shareUrl = buildTelegramShareUrl(referralUrl, STORE_CONFIG.name);
    const opened = openSafeTelegramUrl(shareUrl);
    if (!opened) {
      onCopySuccess('Ссылка для приглашения скопирована');
    }
  };

  const handleOpenSupportDm = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const openedInTelegram = openSafeTelegramUrl(supportDirectUrl);
    if (openedInTelegram) {
      event.preventDefault();
      onCopySuccess(`Открываем чат с ${STORE_CONFIG.supportUsername}`);
    } else {
      onCopySuccess(`Ссылка на ${STORE_CONFIG.supportUsername} скопирована`);
    }
  };

  return (
    <section
      aria-label="Личный кабинет пользователя"
      className="pt-3 space-y-3.5"
    >
      {/* Identity + Wallet combined cleanly for mobile */}
      <div className="space-y-3">
        {/* Identity & Settings card */}
        <div className="rounded-2xl bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.08] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.34)] p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-12 h-12 rounded-2xl overflow-hidden bg-black border border-slate-900/10 dark:border-white/[0.14] inline-flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.35)] shrink-0"
                aria-hidden="true"
              >
                <img
                  src={STORE_CONFIG.logoImage}
                  alt=""
                  className="w-full h-full object-cover scale-[1.24]"
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-[18px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {user.fullName}
                </h1>
                <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] truncate">
                  {user.handle}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] truncate inline-flex items-center gap-1">
                  <TelegramStarIcon className="w-3 h-3" />
                  <span>Telegram Stars · {accentLabel}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Открыть настройки"
              title="Настройки"
              className="w-10 h-10 rounded-xl inline-flex items-center justify-center bg-[#F4F6F9] dark:bg-white/[0.06] hover:bg-slate-200/80 dark:hover:bg-white/[0.12] border border-slate-900/[0.06] dark:border-white/[0.08] text-[#334155] dark:text-[#E2E8F0] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {/* Balance card (Telegram Stars only) */}
        <div className="rounded-2xl bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.08] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.34)] p-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8] inline-flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-accent-ink" aria-hidden="true" />
                Баланс кошелька
              </p>
              <p
                data-testid="wallet-balance"
                className="mt-1.5 font-mono text-[30px] font-bold tracking-[-0.03em] leading-none tabular-nums text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <StarAmount amount={profile.balanceStars} iconClassName="w-[26px] h-[26px]" />
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="text-[12px] font-semibold text-accent-ink hover:underline pb-0.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring rounded"
            >
              Настройки
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenTopUp}
            className="mt-3.5 w-full min-h-[46px] px-4 rounded-xl bg-accent hover:bg-accent-hover text-accent-on text-[14px] font-bold shadow-accent transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent-ring"
          >
            Пополнить баланс
          </button>

          <div className="mt-3 pt-3 border-t border-slate-900/[0.06] dark:border-white/[0.07] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5">
              <TelegramStarIcon className="w-3.5 h-3.5" />
              Оплата в Telegram Stars
            </span>
          </div>
        </div>

        {/* Owner-only stars grant panel (strictly gated by server-verified ADMIN_TELEGRAM_ID) */}
        {isAdmin && onAdminAddStars && (
          <form
            onSubmit={handleAdminSubmit}
            data-testid="admin-addstars-panel"
            className="rounded-2xl bg-white dark:bg-[#10141C] border border-accent/35 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.34)] p-4 space-y-2.5"
          >
            <h2 className="text-[15px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-accent-ink shrink-0" aria-hidden="true" />
              <span>Начисление звёзд (владелец)</span>
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              Оставьте поле пустым, чтобы начислить себе, или введите @username / Telegram ID.
            </p>
            <div className="grid grid-cols-1 gap-2">
              <input
                type="text"
                value={adminTarget}
                onChange={(e) => setAdminTarget(e.target.value)}
                placeholder="Себе (пусто) или @username / ID"
                className="w-full h-10 px-3 rounded-xl bg-[#F4F6F9] dark:bg-[#07090D] border border-slate-900/[0.08] dark:border-white/[0.1] text-[14px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-accent-ring"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  step={1}
                  value={adminAmount}
                  onChange={(e) => setAdminAmount(e.target.value)}
                  placeholder="Сумма звёзд"
                  className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#F4F6F9] dark:bg-[#07090D] border border-slate-900/[0.08] dark:border-white/[0.1] font-mono text-[14px] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-accent-ring"
                />
                <button
                  type="submit"
                  disabled={adminBusy}
                  className="min-h-[40px] px-4 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-accent-on text-[13px] font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
                >
                  {adminBusy ? '...' : 'Начислить'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Telegram channel +50 Stars bonus */}
        {onCheckChannelBonus && (
          <ChannelBonusCard
            channelUrl={channelUrl}
            bonusStars={channelBonusStars}
            claimed={channelBonusClaimed}
            checking={checkingChannelBonus}
            onCheck={onCheckChannelBonus}
            onNotify={onCopySuccess}
          />
        )}
      </div>

      {/* Active Subscription card */}
      <div
        data-testid="active-subscription-section"
        className="rounded-2xl bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.08] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.34)] p-4"
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-accent-soft text-accent-ink inline-flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[16px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
                {activeSub ? activeSub.planTitle : 'Подписка не активна'}
              </h2>
              {activeSub ? (
                <>
                  <p className="mt-0.5 text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
                    Активна до <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{activeSub.expiresAt}</span>
                    {activeSub.hasBetaAccess && ' · Бета-тест включён'}
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#334155] dark:text-[#CBD5E1]">
                    {activeSub.selectedCategories.includes('all')
                      ? 'Доступны все категории без ограничений'
                      : `Категории: ${activeSub.selectedCategories
                          .map((id) => getCategoryLabel(CATEGORIES, id))
                          .join(', ')}`}
                  </p>
                </>
              ) : (
                <p className="mt-0.5 text-[12.5px] text-[#64748B] dark:text-[#94A3B8] leading-[1.5]">
                  <span className="whitespace-nowrap">
                    Basic (<StarAmount amount={250} iconClassName="w-3 h-3" />),
                  </span>{' '}
                  <span className="whitespace-nowrap">
                    Plus (<StarAmount amount={500} iconClassName="w-3 h-3" />)
                  </span>{' '}
                  или{' '}
                  <span className="whitespace-nowrap">
                    Ultra (<StarAmount amount={2000} iconClassName="w-3 h-3" />)
                  </span>{' '}
                  + 1 товар навсегда
                </p>
              )}
            </div>
          </div>

          {activeSub?.tier === 'ultra' && (
            <div className="rounded-xl bg-[#F4F6F9] dark:bg-[#07090D] border border-slate-900/[0.06] dark:border-white/[0.08] p-3">
              {canClaimUltraFreeItem(activeSub) && claimableGiftItems.length > 0 && onClaimUltraFreeItem ? (
                <>
                  <p className="text-[12.5px] font-bold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-accent-ink shrink-0" aria-hidden="true" />
                    <span>Бонус Ultra: выберите 1 товар навсегда</span>
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
                    Он останется в «Мои покупки» даже после окончания подписки.
                  </p>
                  <div className="mt-2.5 space-y-1.5">
                    {claimableGiftItems.map((gift) => {
                      const alreadyForever = isItemOwnedForever(profile, gift.id);
                      return (
                        <div
                          key={gift.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#10141C] border border-slate-900/[0.05] dark:border-white/[0.07] px-2.5 py-2"
                        >
                          <span className="text-[12.5px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {gift.title}
                          </span>
                          <button
                            type="button"
                            disabled={alreadyForever}
                            onClick={() => onClaimUltraFreeItem(gift)}
                            className="min-h-[32px] px-2.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-accent-on text-[11.5px] font-bold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
                          >
                            {alreadyForever ? 'Навсегда' : 'Забрать'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : activeSub.freeForeverClaimedItemId ? (
                <p className="text-[12.5px] font-semibold text-accent-ink inline-flex items-center gap-1.5">
                  <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Навсегда закреплён:{' '}
                    {claimableGiftItems.find((i) => i.id === activeSub.freeForeverClaimedItemId)
                      ?.title ?? activeSub.freeForeverClaimedItemId}
                  </span>
                </p>
              ) : null}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenSubscriptions}
            className="w-full min-h-[42px] px-4 rounded-xl bg-accent-soft hover:bg-accent hover:text-accent-on text-accent-ink text-[13px] font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
          >
            {activeSub ? 'Сменить тариф' : 'Выбрать тариф'}
          </button>
        </div>
      </div>

      {/* My Purchases / Instant file downloads */}
      <div
        data-testid="my-purchases-section"
        className="rounded-2xl bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.08] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.34)] p-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] sm:text-[20px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-2">
              <FileText className="w-5 h-5 text-accent-ink" aria-hidden="true" />
              Мои покупки
            </h2>
            <p className="mt-1 text-[13px] sm:text-[14px] text-[#64748B] dark:text-[#94A3B8]">
              Файлы и ссылки на Google Диск, доступные для повторного скачивания
            </p>
          </div>
          {purchasedItems.length > 0 && (
            <span className="font-mono text-[13px] font-semibold tabular-nums text-[#64748B] dark:text-[#94A3B8] shrink-0 pt-1">
              {purchasedItems.length}
            </span>
          )}
        </div>

        {purchasedItems.length > 0 ? (
          <ul className="mt-4 divide-y divide-slate-900/[0.06] dark:divide-white/[0.07]">
            {purchasedItems.map((item) => (
              <li
                key={item.id}
                className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-accent-soft text-accent-ink inline-flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {item.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
                      {isItemOwnedForever(profile, item.id) && (
                        <span className="px-1.5 py-0.5 rounded-md bg-accent-soft text-accent-ink text-[10px] font-bold leading-none shrink-0">
                          Навсегда
                        </span>
                      )}
                      <p className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                        {item.delivery?.fileName ?? 'Цифровой товар'}
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDelivery(item)}
                  className="min-h-[38px] px-3 rounded-xl bg-accent-soft hover:bg-accent hover:text-accent-on text-accent-ink text-[12px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Открыть</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 rounded-2xl bg-[#F4F6F9] dark:bg-[#07090D] px-4 py-6 text-center">
            <p className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              У вас пока нет полученных файлов
            </p>
            <p className="mt-1 text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              Купленные и бесплатные скрипты появятся здесь автоматически.
            </p>
          </div>
        )}
      </div>

      {/* Referral program */}
      <div className="rounded-2xl bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.08] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.34)] p-4">
        <div>
          <h2 className="text-[16px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-2">
            <Users className="w-4 h-4 text-accent-ink" aria-hidden="true" />
            Реферальная программа
          </h2>
          <p className="mt-1 text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
            Получайте {referralPercent}% в Stars с каждого пополнения приглашённых друзей.
          </p>
        </div>

        <div className="mt-3.5 grid grid-cols-3 divide-x divide-slate-900/[0.07] dark:divide-white/[0.08] py-2.5 rounded-xl bg-[#F4F6F9] dark:bg-[#07090D]">
          <div className="px-1.5 text-center">
            <p className="font-mono text-[18px] font-bold tabular-nums text-[#0F172A] dark:text-white">
              {profile.invitedCount}
            </p>
            <p className="mt-0.5 text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">
              Приглашено
            </p>
          </div>
          <div className="px-1.5 text-center">
            <p className="font-mono text-[16px] font-bold tabular-nums text-accent-ink">
              <StarAmount amount={profile.referralEarnedStars} iconClassName="w-3.5 h-3.5" />
            </p>
            <p className="mt-0.5 text-[10.5px] text-[#64748B] dark:text-[#94A3B8] truncate">
              Заработано
            </p>
          </div>
          <div className="px-1.5 text-center">
            <p className="font-mono text-[18px] font-bold tabular-nums text-[#0F172A] dark:text-white">
              {referralPercent}%
            </p>
            <p className="mt-0.5 text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">
              Бонус
            </p>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          <div className="h-10 px-3 rounded-xl bg-[#F4F6F9] dark:bg-[#07090D] border border-slate-900/[0.06] dark:border-white/[0.08] flex items-center">
            <span className="font-mono text-[12px] text-[#334155] dark:text-[#CBD5E1] truncate">
              {referralUrl}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyReferral}
              className="min-h-[42px] px-3 rounded-xl bg-accent-soft text-accent-ink hover:bg-accent hover:text-accent-on text-[13px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Готово' : 'Копировать'}</span>
            </button>
            <button
              type="button"
              onClick={handleShareReferral}
              className="min-h-[42px] px-3 rounded-xl bg-accent hover:bg-accent-hover text-accent-on text-[13px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
            >
              <Share2 className="w-4 h-4" />
              <span>Пригласить</span>
            </button>
          </div>
        </div>
      </div>

      {/* Help & Direct Support DM + History */}
      <div className="space-y-3.5">
        {/* Support & Help */}
        <div className="rounded-2xl bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.08] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.34)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[18px] sm:text-[20px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-accent-ink" aria-hidden="true" />
                Помощь и поддержка
              </h2>
              <p className="mt-1 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
                Частые вопросы и прямой переход в ЛС {STORE_CONFIG.supportUsername}
              </p>
            </div>
            <a
              href={STORE_CONFIG.supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleOpenSupportDm}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-accent-soft text-accent-ink hover:bg-accent hover:text-accent-on text-[13px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Открыть ЛС</span>
            </a>
          </div>

          <div className="mt-4 divide-y divide-slate-900/[0.07] dark:divide-white/[0.08] border-y border-slate-900/[0.07] dark:border-white/[0.08]">
            {PROFILE_FAQ.map((entry) => {
              const isOpen = openFaqId === entry.id;
              return (
                <div key={entry.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : entry.id)}
                    className="w-full min-h-[48px] py-3 flex items-center justify-between gap-3 text-left text-[14px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-accent-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring rounded-lg"
                  >
                    <span>{entry.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#64748B] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-3.5 text-[13px] sm:text-[14px] leading-[1.55] text-[#475569] dark:text-[#94A3B8]">
                      {entry.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Direct DM composer opening Telegram chat with pre-filled text */}
          <div className="mt-5 space-y-3">
            <h3 className="text-[14px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Написать обращение в ЛС
            </h3>

            <div>
              <label htmlFor="support-topic-select" className="sr-only">
                Тема обращения
              </label>
              <select
                id="support-topic-select"
                value={ticketTopic}
                onChange={(e) => setTicketTopic(e.target.value as SupportTopic)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#F4F6F9] dark:bg-[#07090D] border border-slate-900/[0.08] dark:border-white/[0.1] text-[16px] font-medium text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-accent-ring"
              >
                {SUPPORT_TOPICS.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="support-message-input" className="sr-only">
                Текст обращения
              </label>
              <textarea
                id="support-message-input"
                rows={3}
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                placeholder="Напишите вопрос — он автоматически подставится в чат с поддержкой..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6F9] dark:bg-[#07090D] border border-slate-900/[0.08] dark:border-white/[0.1] text-[16px] leading-[1.4] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-accent-ring resize-none"
              />
            </div>

            <a
              href={supportDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleOpenSupportDm}
              className="w-full min-h-[46px] px-5 rounded-xl bg-accent hover:bg-accent-hover text-accent-on text-[14px] font-bold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
            >
              <span>Написать в {STORE_CONFIG.supportUsername}</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          </div>
        </div>

        {/* Transaction history */}
        <div className="rounded-2xl bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.08] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.34)] p-4">
          <h2 className="text-[18px] sm:text-[20px] font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
            История операций
          </h2>
          <p className="mt-1 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
            Пополнения, покупки и реферальные бонусы
          </p>

          {profile.transactions.length > 0 ? (
            <ul className="mt-4 divide-y divide-slate-900/[0.06] dark:divide-white/[0.07]">
              {profile.transactions.map((tx) => {
                const isPositive = tx.amountStars >= 0;
                const Icon =
                  tx.type === 'referral'
                    ? Gift
                    : tx.type === 'deposit'
                      ? ArrowDownLeft
                      : ArrowUpRight;

                return (
                  <li key={tx.id} className="py-3 flex items-center gap-3">
                    <span
                      className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${
                        tx.type === 'referral'
                          ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                          : isPositive
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                            : 'bg-slate-100 dark:bg-white/[0.07] text-[#475569] dark:text-[#CBD5E1]'
                      }`}
                      aria-hidden="true"
                    >
                      <Icon className="w-4 h-4" strokeWidth={2.2} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {tx.title}
                      </p>
                      <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] truncate">
                        {tx.subtitle} · {tx.createdAt}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`block font-mono text-[13px] sm:text-[14px] font-bold tabular-nums whitespace-nowrap ${
                          isPositive
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[#0F172A] dark:text-[#E2E8F0]'
                        }`}
                      >
                        <StarAmount
                          amount={tx.amountStars}
                          prefix={isPositive ? '+' : ''}
                          iconClassName="w-3.5 h-3.5"
                        />
                      </span>
                      <span className="sr-only">{formatStarNumber(tx.amountStars)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-5 rounded-2xl bg-[#F4F6F9] dark:bg-[#07090D] px-4 py-8 text-center">
              <p className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Операций пока нет
              </p>
              <p className="mt-1 text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                Пополнения и покупки появятся здесь автоматически.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
