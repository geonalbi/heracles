import { LottieLight } from 'lottie-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { buildHeraclesLottie } from '../utils/heraclesLottie';

export type HeraclesMood =
  | 'default'
  | 'smirk'
  | 'judge'
  | 'wink'
  | 'strain'
  | 'flex'
  | 'clockIt'
  | 'letsCook'
  | 'lockedIn'
  | 'aura'
  | 'sideEye'
  | 'nod'
  | 'warCry'
  | 'heartbreak'
  | 'beastMode'
  | 'salute'
  | 'peaceOut'
  | 'scholar'
  | 'loading';

const TAP_CYCLE: HeraclesMood[] = ['clockIt', 'aura'];
const TRANSITION_MS = 180;

interface HeraclesLogoProps {
  size?: number;
  className?: string;
  /** Render inside a clean theme-matched tile frame (ideal for headers & cards). */
  framed?: boolean;
  /** Reactive micro-expression for victory, oracle roast, welcome, strain, or flex states. */
  mood?: HeraclesMood;
  /** Enable Lottie character animations (default true). */
  animated?: boolean;
  /** Loop animation continuously (defaults to true only for 'loading', false for all emote moods). */
  loop?: boolean;
  /** Optional Lottie playback speed multiplier (defaults to 1 for loading, 1.35 for emotes). */
  speed?: number;
}

function readThemeColors(): { canvas: string; ink: string } {
  if (typeof window === 'undefined') {
    return { canvas: '#F4EFE6', ink: '#12100E' };
  }
  const style = getComputedStyle(document.documentElement);
  const canvas = style.getPropertyValue('--h-canvas').trim() || '#F4EFE6';
  const ink = style.getPropertyValue('--h-ink').trim() || '#12100E';
  return { canvas, ink };
}

/**
 * Single canonical HERACLES emblem:
 * Minimalist chiseled Heracles profile emerging from the bottom-left edge
 * with sculpted curls, focused gaze, and a crimson fillet headband.
 * Uses LottieLight (expression-free, zero eval) with dual-layer GPU crossfade.
 */
export function HeraclesLogo({
  size = 40,
  className = '',
  framed = false,
  mood = 'default',
  animated = true,
  loop,
  speed,
}: HeraclesLogoProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `heracles-emblem-${uid}`;
  const [colors, setColors] = useState(readThemeColors);
  const [tapState, setTapState] = useState<{
    mood: HeraclesMood;
    nonce: number;
    forParentMood: HeraclesMood;
  } | null>(null);
  const tapIndexRef = useRef(0);

  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => {
      setColors(readThemeColors());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    });
    return () => observer.disconnect();
  }, []);

  // Derive active tap override without triggering synchronous setState in an effect
  const activeTap = tapState && tapState.forParentMood === mood ? tapState : null;
  const effectiveMood = activeTap?.mood ?? mood;
  const effectiveKey = `${effectiveMood}-${activeTap?.nonce ?? 0}`;

  // Silky dual-layer crossfade state whenever effectiveMood / tap replay changes
  const [displayState, setDisplayState] = useState<{ mood: HeraclesMood; key: string }>({
    mood: effectiveMood,
    key: effectiveKey,
  });
  const displayStateRef = useRef(displayState);
  const [prevState, setPrevState] = useState<{ mood: HeraclesMood; key: string } | null>(null);
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    const current = displayStateRef.current;
    if (effectiveKey === current.key) return;
    const next = { mood: effectiveMood, key: effectiveKey };
    displayStateRef.current = next;
    setPrevState(current);
    setDisplayState(next);
    setTransitioning(true);

    const raf = window.requestAnimationFrame(() => {
      setTransitioning(false);
    });
    const cleanup = window.setTimeout(() => {
      setPrevState(null);
    }, TRANSITION_MS + 35);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(cleanup);
    };
  }, [effectiveMood, effectiveKey]);

  const lottieData = useMemo(
    () => (animated ? buildHeraclesLottie(displayState.mood, colors) : null),
    [animated, displayState.mood, colors],
  );

  const prevLottieData = useMemo(
    () => (animated && prevState ? buildHeraclesLottie(prevState.mood, colors) : null),
    [animated, prevState, colors],
  );

  const shouldLoop = loop ?? (displayState.mood === 'loading');
  const playbackSpeed = speed ?? (displayState.mood === 'loading' ? 1 : 1.35);

  const handleTapReact = () => {
    if (!animated) return;
    let nextMood = TAP_CYCLE[tapIndexRef.current % TAP_CYCLE.length];
    tapIndexRef.current += 1;
    if (nextMood === displayState.mood) {
      nextMood = TAP_CYCLE[tapIndexRef.current % TAP_CYCLE.length];
      tapIndexRef.current += 1;
    }
    setTapState({ mood: nextMood, nonce: tapIndexRef.current, forParentMood: mood });
  };

  if (animated && lottieData && typeof window !== 'undefined') {
    return (
      <span
        role="img"
        aria-label="HERACLES emblem"
        onClick={handleTapReact}
        style={{
          width: size,
          height: size,
          backgroundColor: framed ? 'var(--h-canvas, #F4EFE6)' : 'transparent',
          borderRadius: framed ? '22%' : undefined,
        }}
        className={`relative inline-flex items-center justify-center shrink-0 select-none overflow-hidden cursor-pointer transition-transform duration-150 ease-out hover:scale-105 active:scale-92 ${className}`}
      >
        {prevLottieData && prevState && (
          <span
            aria-hidden="true"
            style={{
              width: size,
              height: size,
              opacity: transitioning ? 1 : 0,
              transform: transitioning ? 'scale(1)' : 'scale(0.96)',
              transition: `opacity ${TRANSITION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), transform ${TRANSITION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
            }}
            className="absolute inset-0 pointer-events-none flex items-center justify-center"
          >
            <LottieLight
              key={`prev-${prevState.key}`}
              src={prevLottieData}
              loop={false}
              autoplay={false}
              style={{ width: size, height: size }}
            />
          </span>
        )}
        <span
          style={{
            width: size,
            height: size,
            opacity: prevLottieData && transitioning ? 0 : 1,
            transform: prevLottieData && transitioning ? 'scale(0.95)' : 'scale(1)',
            transition: `opacity ${TRANSITION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), transform ${TRANSITION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
          className="relative flex items-center justify-center"
        >
          <LottieLight
            key={`curr-${displayState.key}`}
            src={lottieData}
            loop={shouldLoop}
            autoplay
            speed={playbackSpeed}
            style={{ width: size, height: size }}
          />
        </span>
      </span>
    );
  }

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

        <g transform="translate(-8, 2) scale(1.12)">
          <g fill="var(--h-ink, #12100E)">
            <circle cx="38" cy="28" r="8" />
            <circle cx="48" cy="23" r="8.5" />
            <circle cx="59" cy="25" r="7" />
            <circle cx="31" cy="38" r="8" />
            <circle cx="30" cy="49" r="6.5" />
            <path d="M 48 22 C 58 21 65 25 67 34 L 74 47 C 74 49 71 50 68 50 L 70 54 L 67 56 L 69 59 C 70 66 66 74 56 76 L 55 76 L 55 98 L 29 98 L 30 60 C 30 48 37 26 48 22 Z" />
          </g>

          <path
            d={
              mood === 'smirk' || mood === 'flex'
                ? 'M 55 36.8 Q 60 34.2 65 37.0'
                : mood === 'wink'
                  ? 'M 55 37.2 Q 60 34.8 65 37.4'
                  : mood === 'judge'
                    ? 'M 55 39.0 L 65 37.2'
                    : mood === 'strain'
                      ? 'M 55 35.4 L 65 38.2'
                      : 'M 55 37.6 L 65 38.2'
            }
            stroke="var(--h-canvas, #F4EFE6)"
            strokeWidth={mood === 'strain' ? '2.5' : '2.4'}
            strokeLinecap="round"
          />
          <circle cx="60.5" cy="42.2" r="2" fill="var(--h-canvas, #F4EFE6)" />

          {(mood === 'smirk' || mood === 'wink' || mood === 'flex') && (
            <path
              d="M 68.6 56.1 Q 65.0 56.1 62.0 54.8"
              stroke="var(--h-canvas, #F4EFE6)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          )}
          {mood === 'strain' && (
            <path
              d="M 68.6 56.1 L 62.0 56.8"
              stroke="var(--h-canvas, #F4EFE6)"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          )}

          <path
            d="M 29 40 C 40 32 54 29 67 32"
            stroke="#B82936"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {(mood === 'judge' || mood === 'strain') && (
            <path
              d="M 79 27 C 79 27 83 32 83 34.5 A 4 4 0 1 1 75 34.5 C 75 32 79 27 79 27 Z"
              fill="#B82936"
            />
          )}
          {mood === 'smirk' && (
            <path
              d="M 79 20 L 81 25 L 86 27 L 81 29 L 79 34 L 77 29 L 72 27 L 77 25 Z"
              fill="#C89B4B"
            />
          )}
        </g>
      </g>
    </svg>
  );
}
