import { CheckCircle2, ExternalLink, Loader2, Send } from 'lucide-react';
import { openSafeTelegramUrl } from '../utils/telegram';
import { StarAmount } from './TelegramStarIcon';

interface ChannelBonusCardProps {
  channelUrl: string | null;
  bonusStars: number;
  claimed: boolean;
  checking: boolean;
  onCheck: () => void;
  onNotify: (msg: string) => void;
  compact?: boolean;
}

export function ChannelBonusCard({
  channelUrl,
  bonusStars,
  claimed,
  checking,
  onCheck,
  onNotify,
  compact = false,
}: ChannelBonusCardProps) {
  const safeUrl =
    channelUrl && channelUrl.startsWith('https://t.me/') ? channelUrl : null;

  const handleOpenChannel = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!safeUrl) {
      event.preventDefault();
      onNotify('Укажите CHANNEL_URL на сервере или сделайте канал публичным');
      return;
    }
    const opened = openSafeTelegramUrl(safeUrl);
    if (opened) {
      event.preventDefault();
    }
  };

  return (
    <div
      data-testid="channel-bonus-card"
      className={`rounded-2xl bg-white dark:bg-[#10141C] border border-slate-900/[0.06] dark:border-white/[0.08] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.34)] ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`${
            compact ? 'w-9 h-9' : 'w-10 h-10'
          } rounded-xl bg-accent-soft text-accent-ink inline-flex items-center justify-center shrink-0`}
          aria-hidden="true"
        >
          {claimed ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <h2
            className={`${
              compact ? 'text-[14px]' : 'text-[15.5px]'
            } font-extrabold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC] leading-snug`}
          >
            {claimed ? (
              <>
                Бонус получен:{' '}
                <StarAmount amount={bonusStars} prefix="+" iconClassName="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Подпишитесь на канал и получите{' '}
                <span className="text-accent-ink whitespace-nowrap">
                  <StarAmount amount={bonusStars} prefix="+" iconClassName="w-3.5 h-3.5" />
                </span>
              </>
            )}
          </h2>
          <p className="mt-0.5 text-[12px] leading-[1.45] text-[#64748B] dark:text-[#94A3B8]">
            {claimed
              ? 'Спасибо за подписку на Telegram-канал Eternity.'
              : 'Перейдите в наш Telegram-канал, подпишитесь и нажмите «Проверить» — звёзды зачислятся на баланс.'}
          </p>
        </div>
      </div>

      {!claimed && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {safeUrl ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleOpenChannel}
              className="min-h-[40px] px-3 rounded-xl bg-accent-soft hover:bg-accent-soft-hover text-accent-ink text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
            >
              <span>Канал</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() =>
                onNotify('Добавьте ссылку на канал в переменную CHANNEL_URL на Render')
              }
              className="min-h-[40px] px-3 rounded-xl bg-accent-soft text-accent-ink text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap opacity-80"
            >
              <span>Канал</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}

          <button
            type="button"
            disabled={checking}
            onClick={onCheck}
            className="min-h-[40px] px-3 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-accent-on text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-accent transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
          >
            {checking ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>Проверка...</span>
              </>
            ) : (
              <span>Проверить</span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
