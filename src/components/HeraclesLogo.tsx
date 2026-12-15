import { useId } from 'react';

interface HeraclesLogoProps {
  size?: number;
  className?: string;
  /** Render inside a clean theme-matched tile frame (ideal for headers & cards). */
  framed?: boolean;
}

/**
 * Single canonical HERACLES emblem:
 * Minimalist chiseled Heracles profile emerging from the bottom-left edge
 * with sculpted curls, focused gaze, and a crimson fillet headband.
 */
export function HeraclesLogo({
  size = 40,
  className = '',
  framed = false,
}: HeraclesLogoProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `heracles-emblem-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="HERACLES emblem"
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <clipPath id={clipId}>
          <rect width="100" height="100" rx="22" />
        </clipPath>
      </defs>

      <g clipPath={framed ? `url(#${clipId})` : undefined}>
        {framed && (
          <rect width="100" height="100" fill="var(--h-canvas, #F4EFE6)" />
        )}

        <g transform="translate(-8, 12) scale(1.12)">
          <g fill="var(--h-ink, #12100E)">
            <circle cx="38" cy="28" r="8" />
            <circle cx="48" cy="23" r="8.5" />
            <circle cx="59" cy="25" r="7" />
            <circle cx="31" cy="38" r="8" />
            <circle cx="30" cy="49" r="6.5" />
            <path d="M 48 22 C 58 21 65 25 67 34 L 74 47 C 74 49 71 50 68 50 L 70 54 L 67 56 L 69 59 C 70 66 66 74 56 76 L 52 76 L 52 90 L 32 90 L 33 63 C 33 48 37 26 48 22 Z" />
          </g>
          <path
            d="M 55 37.5 L 65 38.5"
            stroke="var(--h-canvas, #F4EFE6)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <ellipse
            cx="60.5"
            cy="41.5"
            rx="2.3"
            ry="1.4"
            fill="var(--h-canvas, #F4EFE6)"
          />
          <path
            d="M 29 40 C 40 32 54 29 67 32"
            stroke="#B82936"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  );
}
