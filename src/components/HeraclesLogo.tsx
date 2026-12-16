import { useId } from 'react';

export type HeraclesMood = 'default' | 'smirk' | 'judge' | 'wink' | 'strain';

interface HeraclesLogoProps {
  size?: number;
  className?: string;
  /** Render inside a clean theme-matched tile frame (ideal for headers & cards). */
  framed?: boolean;
  /** Reactive micro-expression for victory, oracle roast, welcome, or strain states. */
  mood?: HeraclesMood;
  /** Enable subtle character animations (default true). */
  animated?: boolean;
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
  mood = 'default',
  animated = true,
}: HeraclesLogoProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `heracles-emblem-${uid}`;

  const groupAnimClass = !animated
    ? ''
    : mood === 'smirk'
      ? 'animate-heracles-nod'
      : mood === 'strain'
        ? 'animate-heracles-strain'
        : '';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="HERACLES emblem"
      className={`shrink-0 select-none transition-transform duration-150 hover:scale-105 active:scale-90 ${className}`}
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

        <g
          transform={groupAnimClass ? undefined : 'translate(-8, 2) scale(1.12)'}
          className={groupAnimClass}
        >
          <g fill="var(--h-ink, #12100E)">
            <circle cx="38" cy="28" r="8" />
            <circle cx="48" cy="23" r="8.5" />
            <circle cx="59" cy="25" r="7" />
            <circle cx="31" cy="38" r="8" />
            <circle cx="30" cy="49" r="6.5" />
            <path d="M 48 22 C 58 21 65 25 67 34 L 74 47 C 74 49 71 50 68 50 L 70 54 L 67 56 L 69 59 C 70 66 66 74 56 76 L 52 76 L 52 98 L 32 98 L 33 63 C 33 48 37 26 48 22 Z" />
          </g>

          {/* Reactive Brow & Eye */}
          {mood === 'wink' ? (
            <>
              <path
                d="M 55 36 Q 60 33 65 36.5"
                stroke="var(--h-canvas, #F4EFE6)"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M 57 42 Q 60.5 39 64 42"
                stroke="var(--h-canvas, #F4EFE6)"
                strokeWidth="2.2"
                strokeLinecap="round"
                className={animated ? 'animate-heracles-wink-eye' : undefined}
              />
            </>
          ) : mood === 'judge' ? (
            <>
              <path
                d="M 55 39 L 65 37.5"
                stroke="var(--h-canvas, #F4EFE6)"
                strokeWidth="2.4"
                strokeLinecap="round"
                className={animated ? 'animate-heracles-brow' : undefined}
              />
              <ellipse
                cx="61.5"
                cy="41.5"
                rx="2.3"
                ry="1.2"
                fill="var(--h-canvas, #F4EFE6)"
              />
            </>
          ) : mood === 'strain' ? (
            <>
              <path
                d="M 55 36.5 L 65 40"
                stroke="var(--h-canvas, #F4EFE6)"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <path
                d="M 57.5 42.2 L 63 42.2"
                stroke="var(--h-canvas, #F4EFE6)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <path
                d={mood === 'smirk' ? 'M 55 36.5 Q 60 34 65 37' : 'M 55 37.5 L 65 38.5'}
                stroke="var(--h-canvas, #F4EFE6)"
                strokeWidth="2.4"
                strokeLinecap="round"
                className={animated && mood === 'default' ? 'animate-heracles-brow' : undefined}
              />
              <ellipse
                cx="60.5"
                cy="41.5"
                rx="2.3"
                ry="1.4"
                fill="var(--h-canvas, #F4EFE6)"
                className={animated && mood === 'default' ? 'animate-heracles-wink-eye' : undefined}
              />
            </>
          )}

          {/* Reactive Mouth / Gritted Teeth */}
          {(mood === 'smirk' || mood === 'wink') && (
            <path
              d="M 59 53.5 Q 63 55 66 52.5"
              stroke="var(--h-canvas, #F4EFE6)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
          {mood === 'strain' && (
            <rect
              x="59"
              y="52.5"
              width="7.5"
              height="3.2"
              rx="1.2"
              fill="var(--h-canvas, #F4EFE6)"
            />
          )}

          {/* Crimson Headband */}
          <path
            d="M 29 40 C 40 32 54 29 67 32"
            stroke="#B82936"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Comic Sweat Drop (Judge / Strain) or Victory Spark (Smirk) */}
          {(mood === 'judge' || mood === 'strain') && (
            <path
              d="M 79 27 C 79 27 83 32 83 34.5 A 4 4 0 1 1 75 34.5 C 75 32 79 27 79 27 Z"
              fill="#B82936"
              className={animated ? 'animate-heracles-sweat' : undefined}
            />
          )}
          {mood === 'smirk' && (
            <path
              d="M 79 20 L 81 25 L 86 27 L 81 29 L 79 34 L 77 29 L 72 27 L 77 25 Z"
              fill="#C89B4B"
              className={animated ? 'animate-heracles-spark' : undefined}
            />
          )}
        </g>
      </g>
    </svg>
  );
}
