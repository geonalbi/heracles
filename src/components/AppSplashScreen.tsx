import { useEffect, useState } from 'react';
import { HeraclesLogo } from './HeraclesLogo';

interface AppSplashScreenProps {
  exiting: boolean;
  ready: boolean;
}

const STATUS_PHASES = [
  'AWAKENING THE FORGE...',
  'CALIBRATING OLYMPUS LEDGER...',
  'FORGE READY',
] as const;

export function AppSplashScreen({ exiting, ready }: AppSplashScreenProps) {
  const [phaseIdx, setPhaseIdx] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhaseIdx(1), 460);
    const t2 = window.setTimeout(() => setPhaseIdx(2), 980);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const statusText = ready ? STATUS_PHASES[2] : STATUS_PHASES[phaseIdx];

  return (
    <div
      id="heracles-splash-screen"
      role="status"
      aria-live="polite"
      aria-label="Loading Heracles"
      className={[
        'fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[var(--h-canvas)] px-6 select-none',
        exiting ? 'animate-splash-exit pointer-events-none' : '',
      ].join(' ')}
    >
      {/* Subtle architectural corner marks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-5 sm:inset-8 border border-[var(--h-rule-soft)]/70"
      >
        <span className="absolute -top-px -left-px w-4 h-4 border-t-2 border-l-2 border-[var(--h-accent)]" />
        <span className="absolute -top-px -right-px w-4 h-4 border-t-2 border-r-2 border-[var(--h-accent)]" />
        <span className="absolute -bottom-px -left-px w-4 h-4 border-b-2 border-l-2 border-[var(--h-gold)]" />
        <span className="absolute -bottom-px -right-px w-4 h-4 border-b-2 border-r-2 border-[var(--h-gold)]" />
      </div>

      {/* Ambient radial Forge glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-72 h-72 rounded-full animate-forge-glow"
        style={{
          background:
            'radial-gradient(circle, var(--h-accent-soft) 0%, rgba(158, 107, 20, 0.08) 45%, transparent 72%)',
        }}
      />

      {/* Centerpiece: Orbital rings + Framed Heracles Crest + Metallic Sheen */}
      <div className="relative flex items-center justify-center w-44 h-44 mb-7">
        {/* Outer rotating calibration ring */}
        <svg
          aria-hidden="true"
          viewBox="0 0 180 180"
          className="absolute inset-0 w-full h-full animate-forge-ring"
        >
          <circle
            cx="90"
            cy="90"
            r="84"
            fill="none"
            stroke="var(--h-rule-strong)"
            strokeWidth="1"
            strokeDasharray="6 6"
            opacity="0.7"
          />
          <circle
            cx="90"
            cy="90"
            r="84"
            fill="none"
            stroke="var(--h-accent)"
            strokeWidth="2.2"
            strokeDasharray="44 484"
            strokeLinecap="round"
          />
          <circle
            cx="90"
            cy="90"
            r="84"
            fill="none"
            stroke="var(--h-gold)"
            strokeWidth="1.8"
            strokeDasharray="24 504"
            strokeDashoffset="-240"
            strokeLinecap="round"
          />
        </svg>

        {/* Inner counter-rotating bronze geometric ring */}
        <svg
          aria-hidden="true"
          viewBox="0 0 180 180"
          className="absolute inset-0 w-full h-full animate-forge-ring-reverse"
        >
          <circle
            cx="90"
            cy="90"
            r="68"
            fill="none"
            stroke="var(--h-gold)"
            strokeWidth="1"
            strokeDasharray="2 8"
            opacity="0.65"
          />
          <polygon
            points="90,14 94,22 86,22"
            fill="var(--h-accent)"
            opacity="0.9"
          />
          <polygon
            points="90,166 94,158 86,158"
            fill="var(--h-gold)"
            opacity="0.9"
          />
        </svg>

        {/* Framed Brand Crest with diagonal metallic glint */}
        <div className="relative w-[92px] h-[92px] rounded-[22.5%] overflow-hidden border-2 border-[var(--h-rule-strong)] shadow-xl shadow-black/20 animate-forge-crest">
          <HeraclesLogo size={92} framed mood="loading" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-[-25%] left-0 w-10 animate-forge-sheen"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)',
            }}
          />
        </div>
      </div>

      {/* Editorial Wordmark & Expanding Rule */}
      <div className="relative z-10 text-center space-y-2.5 max-w-xs w-full">
        <div className="animate-forge-wordmark">
          <span className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[var(--h-ink)] block leading-none">
            HERACLES
          </span>
        </div>

        <div
          aria-hidden="true"
          className="h-[2px] w-36 mx-auto animate-forge-rule"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, var(--h-accent) 30%, var(--h-gold) 70%, transparent 100%)',
          }}
        />

        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[var(--h-muted)]">
          XII LABOURS // IRON CHRONICLE
        </p>

        {/* Forge Progress Bar */}
        <div className="pt-4 max-w-[210px] mx-auto space-y-2">
          <div className="h-[3px] w-full bg-[var(--h-band)] border border-[var(--h-rule)] overflow-hidden">
            <div
              className="h-full w-full animate-forge-bar"
              style={{
                background:
                  'linear-gradient(90deg, var(--h-accent) 0%, var(--h-gold) 100%)',
              }}
            />
          </div>
          <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.2em] text-[var(--h-accent)] min-h-[14px]">
            {statusText}
          </p>
        </div>
      </div>
    </div>
  );
}
