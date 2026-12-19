import {
  Blocks,
  Brain,
  Code2,
  Cpu,
  Crown,
  Flame,
  Gamepad2,
  Layers,
  LayoutGrid,
  MessageSquare,
  Monitor,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Wifi,
  Wrench,
} from 'lucide-react';
import type { CategoryConfig, PreviewIconKey, PreviewTheme } from '../types';

export function CategoryIcon({
  icon,
  className = 'w-4 h-4',
}: {
  icon: CategoryConfig['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0Zm5.562 8.161c-.18 1.897-.962 6.502-1.359 8.627-.168.9-.5 1.201-.82 1.23-.697.064-1.228-.461-1.901-.903-1.056-.693-1.653-1.124-2.678-1.8-1.185-.781-.417-1.21.258-1.911.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.242-1.865-.442-.752-.244-1.349-.374-1.297-.789.027-.216.324-.437.893-.663 3.498-1.524 5.83-2.529 7.998-3.414 3.81-1.575 4.607-1.864 5.129-1.873.114-.002.37.026.536.158.138.111.179.26.199.364.022.106.036.347.018.551Z" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.011c3.927 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
        </svg>
      );
    case 'rust':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M1.6 12A10.4 10.4 0 0 1 6.8 2.99L9.9 8.36A4.2 4.2 0 0 0 7.8 12Z" />
          <path d="M17.2 2.99A10.4 10.4 0 0 1 22.4 12L16.2 12A4.2 4.2 0 0 0 14.1 8.36Z" />
          <path d="M17.2 21.01A10.4 10.4 0 0 1 6.8 21.01L9.9 15.64A4.2 4.2 0 0 0 14.1 15.64Z" />
          <circle cx="12" cy="12" r="2.2" />
        </svg>
      );
    case 'roblox':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.926 23.998 0 18.892 5.075.002 24 5.108Zm-3.578-13.908-5.282-1.453-1.414 5.273 5.282 1.453z" />
        </svg>
      );
    case 'send':
      return <Send className={className} />;
    case 'brain':
      return <Brain className={className} />;
    case 'message-square':
      return <MessageSquare className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'blocks':
      return <Blocks className={className} />;
    case 'monitor':
      return <Monitor className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'grid':
    default:
      return <LayoutGrid className={className} />;
  }
}

const PREVIEW_THEMES: Record<
  PreviewTheme,
  { bg: string; plate: string; accent: string; ring: string }
> = {
  slate: {
    bg: 'from-[#E8EDF4] to-[#D4DCE8] dark:from-[#1B2432] dark:to-[#111824]',
    plate: 'bg-white/75 dark:bg-white/10',
    accent: 'text-[#334155] dark:text-[#CBD5E1]',
    ring: 'border-slate-300/60 dark:border-white/10',
  },
  sky: {
    bg: 'from-[#E1F1FA] to-[#C8E4F4] dark:from-[#122638] dark:to-[#0E1B29]',
    plate: 'bg-white/80 dark:bg-sky-400/12',
    accent: 'text-[#126E9C] dark:text-[#67C2EE]',
    ring: 'border-sky-300/50 dark:border-sky-400/20',
  },
  indigo: {
    bg: 'from-[#E6E9FA] to-[#CFD6F2] dark:from-[#1C213B] dark:to-[#121629]',
    plate: 'bg-white/80 dark:bg-indigo-300/12',
    accent: 'text-[#3949AB] dark:text-[#A5B4FC]',
    ring: 'border-indigo-300/50 dark:border-indigo-300/20',
  },
  emerald: {
    bg: 'from-[#E1F3EC] to-[#C6E6DA] dark:from-[#122B25] dark:to-[#0D1E1A]',
    plate: 'bg-white/80 dark:bg-emerald-300/12',
    accent: 'text-[#0F7657] dark:text-[#6EE7B7]',
    ring: 'border-emerald-300/50 dark:border-emerald-300/20',
  },
  amber: {
    bg: 'from-[#F6EFE2] to-[#E9DCC3] dark:from-[#2C2417] dark:to-[#1C170F]',
    plate: 'bg-white/80 dark:bg-amber-300/12',
    accent: 'text-[#9A6012] dark:text-[#FCD34D]',
    ring: 'border-amber-300/50 dark:border-amber-300/20',
  },
  steel: {
    bg: 'from-[#E4EAEE] to-[#CBD6DF] dark:from-[#1A242D] dark:to-[#10181F]',
    plate: 'bg-white/80 dark:bg-slate-300/12',
    accent: 'text-[#355068] dark:text-[#94B4CC]',
    ring: 'border-slate-300/60 dark:border-slate-300/15',
  },
};

function renderPreviewIcon(icon: PreviewIconKey, className: string) {
  switch (icon) {
    case 'shield':
      return <ShieldCheck className={className} strokeWidth={1.6} />;
    case 'wifi':
      return <Wifi className={className} strokeWidth={1.6} />;
    case 'server':
      return <Server className={className} strokeWidth={1.6} />;
    case 'wrench':
      return <Wrench className={className} strokeWidth={1.6} />;
    case 'cpu':
      return <Cpu className={className} strokeWidth={1.6} />;
    case 'code':
      return <Code2 className={className} strokeWidth={1.6} />;
    case 'gamepad':
      return <Gamepad2 className={className} strokeWidth={1.6} />;
    case 'crown':
      return <Crown className={className} strokeWidth={1.6} />;
    case 'sparkles':
      return <Sparkles className={className} strokeWidth={1.6} />;
    case 'layers':
    default:
      return <Layers className={className} strokeWidth={1.6} />;
  }
}

export function StyledPreviewArt({
  theme = 'sky',
  icon = 'layers',
  label,
  size = 'card',
}: {
  theme?: PreviewTheme;
  icon?: PreviewIconKey;
  label: string;
  size?: 'card' | 'modal';
}) {
  const palette = PREVIEW_THEMES[theme];
  const iconBoxSize = size === 'modal' ? 'w-20 h-20 rounded-2xl' : 'w-14 h-14 rounded-2xl';
  const iconSize = size === 'modal' ? 'w-9 h-9' : 'w-7 h-7';

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-br ${palette.bg} flex items-center justify-center overflow-hidden select-none`}
      aria-hidden="true"
    >
      {/* Subtle architectural geometric planes */}
      <div
        className={`absolute -right-8 -top-8 w-28 h-28 rounded-2xl border ${palette.ring} rotate-12 opacity-65`}
      />
      <div
        className={`absolute -left-6 -bottom-10 w-32 h-24 rounded-2xl border ${palette.ring} -rotate-12 opacity-50`}
      />
      <div
        className={`relative z-10 ${iconBoxSize} ${palette.plate} border ${palette.ring} backdrop-blur-md shadow-[0_8px_24px_rgba(15,23,42,0.08)] flex items-center justify-center`}
      >
        {renderPreviewIcon(icon, `${iconSize} ${palette.accent}`)}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
