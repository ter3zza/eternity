import { useId } from 'react';
import { formatStarNumber } from '../utils/profile';

interface TelegramStarIconProps {
  className?: string;
}

/**
 * Crisp vector replica of the official golden Telegram Star mark:
 * rounded 5-point star with the signature curved left-side plane cutout
 * separating warm orange-gold back tips from the bright yellow-gold front wing.
 */
export function TelegramStarIcon({ className = 'w-4 h-4' }: TelegramStarIconProps) {
  const uid = useId().replace(/:/g, '');
  const backId = `tg-star-back-${uid}`;
  const frontId = `tg-star-front-${uid}`;
  const cutId = `tg-star-cut-${uid}`;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`inline-block shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={backId} x1="12" y1="1.8" x2="17.5" y2="21.8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFB81C" />
          <stop offset="100%" stopColor="#FF970A" />
        </linearGradient>
        <linearGradient id={frontId} x1="2" y1="9" x2="21.5" y2="11" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF53B" />
          <stop offset="48%" stopColor="#FFDA24" />
          <stop offset="100%" stopColor="#FFA814" />
        </linearGradient>
        <mask id={cutId}>
          <rect width="24" height="24" fill="white" />
          {/* Sleek rounded notch entering from left side, keeping the wings plump */}
          <path
            d="M1.2 12.1L6.6 13.0C8.8 13.3 10.6 12.8 11.7 12.3C12.2 12.1 12.3 12.6 11.8 12.9C9.7 14.0 7.6 15.1 5.6 16.4L2.0 14.1Z"
            fill="black"
          />
        </mask>
      </defs>

      <g mask={`url(#${cutId})`}>
        {/* Warm orange-gold base star (top point & bottom-right point clearly visible) */}
        <path
          d="M10.82 2.42C11.31 1.43 12.69 1.43 13.18 2.42L15.48 7.08C15.67 7.47 16.04 7.74 16.47 7.8L21.62 8.55C22.71 8.71 23.14 10.05 22.35 10.82L18.63 14.44C18.32 14.74 18.18 15.18 18.25 15.6L19.13 20.73C19.32 21.81 18.18 22.64 17.21 22.13L12.61 19.71C12.23 19.51 11.77 19.51 11.39 19.71L6.79 22.13C5.82 22.64 4.68 21.81 4.87 20.73L5.75 15.6C5.82 15.18 5.68 14.74 5.37 14.44L1.65 10.82C0.86 10.05 1.29 8.71 2.38 8.55L7.53 7.8C7.96 7.74 8.33 7.47 8.52 7.08L10.82 2.42Z"
          fill={`url(#${backId})`}
        />

        {/* Bright yellow-gold swept front plane covering left arm, right arm, and bottom-left arm */}
        <path
          d="M2.38 8.55C1.29 8.71 0.86 10.05 1.65 10.82L4.2 13.3C5.0 13.85 6.4 13.65 8.1 13.05L11.7 11.8C12.5 11.55 12.7 12.35 11.9 12.75L7.6 14.9C6.1 15.65 5.45 16.5 5.25 17.9L4.87 20.73C4.68 21.81 5.82 22.64 6.79 22.13L12.2 19.25C14.1 18.25 15.9 17.05 17.55 15.48L22.35 10.82C23.14 10.05 22.71 8.71 21.62 8.55L16.47 7.8C13.5 7.36 10.5 7.36 7.53 7.8L2.38 8.55Z"
          fill={`url(#${frontId})`}
        />
      </g>
    </svg>
  );
}

interface StarAmountProps {
  amount: number;
  iconClassName?: string;
  className?: string;
  prefix?: string;
  suffix?: string;
}

/**
 * Formats an integer amount paired with the golden Telegram Star logo.
 */
export function StarAmount({
  amount,
  iconClassName = 'w-[0.95em] h-[0.95em]',
  className = '',
  prefix = '',
  suffix = '',
}: StarAmountProps) {
  return (
    <span className={`inline-flex items-center gap-[0.22em] whitespace-nowrap ${className}`}>
      <span>
        {prefix}
        {formatStarNumber(amount)}
      </span>
      <TelegramStarIcon className={`${iconClassName} translate-y-[-0.03em]`} />
      {suffix && <span>{suffix}</span>}
    </span>
  );
}
