import { useId } from 'react';

export type GreekRulePattern = 'meander' | 'wave' | 'palmette' | 'ovolo';

interface MeanderRuleProps {
  className?: string;
  pattern?: GreekRulePattern;
}

const PATTERN_CONFIG: Record<
  GreekRulePattern,
  { width: number; height: number; d: string; strokeWidth: number }
> = {
  meander: {
    width: 24,
    height: 7,
    d: 'M0 6 H9 V1 H18 V4.5 H13.5 V2.8 H15.5 M18 6 H24',
    strokeWidth: 0.9,
  },
  wave: {
    // Vitruvian Scroll (Running Dog / Greek Wave)
    width: 24,
    height: 8,
    d: 'M0 6.8 C6 6.8 8 1.4 13.5 1.4 C16.2 1.4 17.5 3.1 17.2 4.6 C16.9 5.9 15.4 6.2 14.5 5.4 C13.7 4.7 14.1 3.6 15.1 3.6 M12 6.8 H24',
    strokeWidth: 0.95,
  },
  palmette: {
    // Palmette (Anthemion)
    width: 24,
    height: 9,
    d: 'M0 8 H24 M12 8 V1.5 M12 8 C10 5.5 8 4 6.5 3.5 M12 8 C14 5.5 16 4 17.5 3.5 M12 8 C8.5 7 6 6.2 4 6 M12 8 C15.5 7 18 6.2 20 6',
    strokeWidth: 0.9,
  },
  ovolo: {
    // Egg & Dart (Ovolo)
    width: 20,
    height: 8,
    d: 'M0 1.2 H20 M10 2.5 V7.2 M3.5 4.2 A2.4 2.8 0 1 0 8.3 4.2 A2.4 2.8 0 1 0 3.5 4.2 M11.7 4.2 A2.4 2.8 0 1 0 16.5 4.2 A2.4 2.8 0 1 0 11.7 4.2',
    strokeWidth: 0.85,
  },
};

/**
 * Whisper-quiet architectural Greek frieze hairline rule.
 * Supports Meandros (Greek-key), Vitruvian Scroll (wave), Palmette (anthemion),
 * and Egg & Dart (ovolo) patterns.
 */
export function MeanderRule({
  className = '',
  pattern = 'meander',
}: MeanderRuleProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const cfg = PATTERN_CONFIG[pattern];
  const patternId = `heracles-frieze-${pattern}-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden text-[var(--h-rule-strong)] opacity-55 ${className}`}
    >
      <svg
        width="100%"
        height={cfg.height}
        className="block w-full"
        style={{ height: `${cfg.height}px` }}
        preserveAspectRatio="none"
      >
        <defs>
          <pattern
            id={patternId}
            width={cfg.width}
            height={cfg.height}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={cfg.d}
              fill="none"
              stroke="currentColor"
              strokeWidth={cfg.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </pattern>
        </defs>
        <rect width="100%" height={cfg.height} fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
}
