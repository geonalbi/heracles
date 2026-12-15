import {
  computeOlympianRank,
  type OlympianRankTier,
} from '../utils/olympianRank';
import { formatVolume } from '../utils/workoutMath';

interface RankCrestSvgProps {
  tier: OlympianRankTier;
  size?: number;
}

/**
 * Minimalist single-weight monoline architectural seal for Olympian Ranks I–VI.
 * Pure linework geometry — zero heavy gradients or drop shadows.
 */
export function OlympianRankCrest({ tier, size = 32 }: RankCrestSvgProps) {
  const accentStroke =
    tier.id === 'obsidian-demigod'
      ? 'var(--h-accent)'
      : tier.id === 'gilded-titan' || tier.id === 'marble-olympian'
        ? 'var(--h-gold)'
        : 'currentColor';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0 text-[var(--h-ink)]"
    >
      {/* Clean outer architectural seal */}
      <circle cx="18" cy="18" r="15.5" strokeOpacity="0.35" strokeWidth="1.1" />
      <circle
        cx="18"
        cy="18"
        r="12.5"
        stroke={accentStroke}
        strokeOpacity="0.8"
        strokeWidth="1.2"
      />

      {tier.id === 'bronze-hoplite' && (
        /* Single spear vertical axis + inner boss */
        <>
          <path d="M18 10 V26" stroke={accentStroke} />
          <circle cx="18" cy="18" r="3" />
        </>
      )}

      {tier.id === 'iron-spartan' && (
        /* Geometric chevron */
        <path d="M13 23 L18 12.5 L23 23" stroke={accentStroke} strokeWidth="1.7" />
      )}

      {tier.id === 'silver-myrmidon' && (
        /* Crossed axes + center diamond */
        <>
          <path d="M13 23 L23 13 M23 23 L13 13" strokeOpacity="0.65" />
          <path d="M18 14.5 L21.5 18 L18 21.5 L14.5 18 Z" stroke={accentStroke} />
        </>
      )}

      {tier.id === 'gilded-titan' && (
        /* Minimal Doric capital & crown */
        <>
          <path d="M12.5 15 H23.5 M14.5 15 V23.5 M18 15 V23.5 M21.5 15 V23.5 M12.5 23.5 H23.5" stroke={accentStroke} />
          <path d="M13.5 12.5 L18 10 L22.5 12.5" />
        </>
      )}

      {tier.id === 'obsidian-demigod' && (
        /* Sharp obsidian diamond & bolt */
        <>
          <path d="M18 9.5 L25 18 L18 26.5 L11 18 Z" strokeOpacity="0.45" />
          <path d="M19 12.5 L14.8 18.4 H18.2 L17 23.5 L21.2 17.6 H17.8 Z" stroke={accentStroke} />
        </>
      )}

      {tier.id === 'marble-olympian' && (
        /* Minimalist laurel arcs & 8-ray compass star */
        <>
          <path d="M12.5 22.5 C10.8 18.8 11.8 14.5 15 12.2 M23.5 22.5 C25.2 18.8 24.2 14.5 21 12.2" stroke={accentStroke} />
          <path d="M18 12.5 V23.5 M12.5 18 H23.5 M14.4 14.4 L21.6 21.6 M21.6 14.4 L14.4 21.6" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
}

interface OlympianRankBadgeProps {
  totalVolumeKg: number;
  variant?: 'pill' | 'progress';
  animatedProgressPct?: number;
}

export function OlympianRankBadge({
  totalVolumeKg,
  variant = 'pill',
  animatedProgressPct,
}: OlympianRankBadgeProps) {
  const rank = computeOlympianRank(totalVolumeKg);
  const barPct = animatedProgressPct ?? rank.progressPct;

  if (variant === 'pill') {
    return (
      <span className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full border border-[var(--h-rule-strong)] bg-[var(--h-canvas)] font-sans text-[11px] font-semibold text-[var(--h-ink)] shrink-0">
        <OlympianRankCrest tier={rank.tier} size={18} />
        <span>{rank.tier.name}</span>
        <span className="font-mono text-[10px] text-[var(--h-muted)]">
          {rank.tier.roman}
        </span>
      </span>
    );
  }

  return (
    <div className="px-3.5 py-3 rounded-xl bg-[var(--h-canvas)] border border-[var(--h-rule)] space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <OlympianRankCrest tier={rank.tier} size={32} />
          <div className="min-w-0">
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--h-muted)] block">
              Rank {rank.tier.roman}
            </span>
            <p className="font-display text-sm font-bold text-[var(--h-ink)] leading-tight truncate">
              {rank.tier.name}
            </p>
          </div>
        </div>

        <span className="font-mono text-[11px] font-semibold text-[var(--h-muted)] tabular-nums shrink-0">
          {rank.isMaxTier ? 'MAX' : `${barPct}%`}
        </span>
      </div>

      {/* Clean Minimalist 1.5px Progress Rail */}
      <div className="h-1.5 w-full rounded-full bg-[var(--h-band)] overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--h-ink)] transition-all duration-700 ease-out"
          style={{
            width: `${Math.max(rank.totalVolumeKg > 0 ? 3 : 0, barPct)}%`,
          }}
        />
      </div>

      <div className="flex items-center justify-between gap-2 font-sans text-[11px] text-[var(--h-muted)]">
        <span className="truncate">{rank.tier.tagline}</span>
        {rank.nextTier ? (
          <span className="font-mono text-[10.5px] font-medium text-[var(--h-ink)] tabular-nums shrink-0">
            {formatVolume(rank.remainingKg)} to {rank.nextTier.name}
          </span>
        ) : (
          <span className="font-mono text-[10.5px] font-semibold text-[var(--h-gold)] shrink-0">
            Apex Tier
          </span>
        )}
      </div>
    </div>
  );
}
