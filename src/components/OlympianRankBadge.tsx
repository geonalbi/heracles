import { useId } from 'react';
import {
  computeOlympianRank,
  type OlympianRankTier,
} from '../utils/olympianRank';
import { formatVolume } from '../utils/workoutMath';

interface RankCrestSvgProps {
  tier: OlympianRankTier;
  size?: number;
}

export function OlympianRankCrest({ tier, size = 34 }: RankCrestSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `rank-metal-${tier.id}-${uid}`;
  const isObsidian = tier.id === 'obsidian-demigod';
  const isMarble = tier.id === 'marble-olympian';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.22)]"
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={tier.metalFrom} />
          <stop offset="52%" stopColor={tier.metalMid} />
          <stop offset="100%" stopColor={tier.metalTo} />
        </linearGradient>
      </defs>

      {/* Outer Chiseled Shield / Medallion Body */}
      <path
        d="M20 3 L34 8.5 V19.5 C34 28.4 27.6 34.4 20 37.5 C12.4 34.4 6 28.4 6 19.5 V8.5 L20 3 Z"
        fill={`url(#${gradId})`}
        stroke={isObsidian ? '#E63946' : isMarble ? '#D4AF37' : 'rgba(255,255,255,0.45)'}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Inner Bevel Rim */}
      <path
        d="M20 6.2 L31 10.6 V19.4 C31 26.4 25.9 31.3 20 33.9 C14.1 31.3 9 26.4 9 19.4 V10.6 L20 6.2 Z"
        fill="none"
        stroke={isObsidian ? 'rgba(244,198,97,0.45)' : 'rgba(255,255,255,0.32)'}
        strokeWidth="0.9"
      />

      {/* Evolving Tier Insignia */}
      {tier.id === 'bronze-hoplite' && (
        /* Classic Hoplite Shield Boss + Spear Cross */
        <circle
          cx="20"
          cy="19.5"
          r="5.5"
          fill="none"
          stroke="#FFF7EA"
          strokeWidth="1.6"
          strokeOpacity="0.9"
        />
      )}

      {tier.id === 'iron-spartan' && (
        /* Spartan Lambda Chevron */
        <path
          d="M14.2 26.5 L20 12.2 L25.8 26.5"
          stroke="#F8FAFC"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {tier.id === 'silver-myrmidon' && (
        /* Crossed Spears + Diamond Core */
        <>
          <path
            d="M14 25.5 L26 13.5 M26 25.5 L14 13.5"
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path d="M20 15.5 L23.5 19.5 L20 23.5 L16.5 19.5 Z" fill="#FFFDF8" />
        </>
      )}

      {tier.id === 'gilded-titan' && (
        /* Twin Winged Crown + Pillar */
        <path
          d="M12.5 23.5 L14.5 14.5 L20 18.2 L25.5 14.5 L27.5 23.5 H12.5 Z"
          fill="#2A1D06"
          fillOpacity="0.72"
          stroke="#FFF5D1"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      )}

      {tier.id === 'obsidian-demigod' && (
        /* Molten Crimson Core Bolt */
        <path
          d="M21.8 11 L14.5 20.5 H19.8 L18.2 28.5 L25.5 18.8 H20.2 L21.8 11 Z"
          fill="#F4C259"
          stroke="#FF4D5E"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      )}

      {tier.id === 'marble-olympian' && (
        /* Laurel Wreath + Olympian Star */
        <>
          <path
            d="M14 24.5 C12.5 20 13.8 14.8 17.5 12.5 M26 24.5 C27.5 20 26.2 14.8 22.5 12.5"
            stroke="#B4831D"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M20 13.5 L21.6 17.6 L26 17.8 L22.5 20.4 L23.7 24.6 L20 22.1 L16.3 24.6 L17.5 20.4 L14 17.8 L18.4 17.6 Z"
            fill="#991B22"
          />
        </>
      )}
    </svg>
  );
}

interface OlympianRankBadgeProps {
  totalVolumeKg: number;
  variant?: 'pill' | 'progress';
  /** Optional override for smooth animated progress bar (e.g. Victory Stele) */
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
      <span
        className={[
          'inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full border font-sans text-[11px] font-bold tracking-tight shrink-0',
          rank.tier.badgeClass,
        ].join(' ')}
      >
        <OlympianRankCrest tier={rank.tier} size={20} />
        <span>{rank.tier.name}</span>
        <span className="font-mono text-[9.5px] opacity-75">{rank.tier.roman}</span>
      </span>
    );
  }

  return (
    <div className="px-3.5 py-3 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule-soft)] space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <OlympianRankCrest tier={rank.tier} size={36} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-sans text-[10px] font-bold uppercase tracking-wider text-[var(--h-muted)]">
                Olympian Rank {rank.tier.roman}
              </span>
            </div>
            <p className="font-display text-sm font-extrabold text-[var(--h-ink)] leading-tight truncate">
              {rank.tier.name}
            </p>
          </div>
        </div>

        <span className="font-mono text-[11px] font-bold text-[var(--h-ink)] tabular-nums shrink-0">
          {rank.isMaxTier ? 'MAX' : `${barPct}%`}
        </span>
      </div>

      {/* Metallic Progress Rail */}
      <div className="h-2 w-full rounded-full bg-[var(--h-surface)] border border-[var(--h-rule-soft)] overflow-hidden p-[1px]">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${Math.max(rank.totalVolumeKg > 0 ? 4 : 0, barPct)}%`,
            background: `linear-gradient(90deg, ${rank.tier.metalTo}, ${rank.tier.metalFrom})`,
          }}
        />
      </div>

      <div className="flex items-center justify-between gap-2 font-sans text-[11px] text-[var(--h-muted)]">
        <span className="truncate">{rank.tier.tagline}</span>
        {rank.nextTier ? (
          <span className="font-mono text-[10.5px] font-semibold text-[var(--h-ink)] tabular-nums shrink-0">
            {formatVolume(rank.remainingKg)} to {rank.nextTier.name}
          </span>
        ) : (
          <span className="font-mono text-[10.5px] font-bold text-[var(--h-gold)] shrink-0">
            Immortal Tier
          </span>
        )}
      </div>
    </div>
  );
}
