import { useId, useState } from 'react';
import { formatVolume } from '../../utils/workoutMath';
import { formatCompactVolume, type VolumeBucket } from './reportAnalytics';

interface VolumeBarChartProps {
  sectionIndex?: string;
  title: string;
  subtitle?: string;
  buckets: VolumeBucket[];
  onSelectBucket?: (bucket: VolumeBucket) => void;
  actionLabel?: string;
}

export function VolumeBarChart({
  title,
  subtitle,
  buckets,
  onSelectBucket,
  actionLabel,
}: VolumeBarChartProps) {
  const hatchId = useId();

  const defaultIdx = (() => {
    for (let i = buckets.length - 1; i >= 0; i -= 1) {
      if (buckets[i].volumeKg > 0) return i;
    }
    return 0;
  })();

  const [selectedIdx, setSelectedIdx] = useState<number>(defaultIdx);
  const safeIdx =
    selectedIdx >= 0 && selectedIdx < buckets.length ? selectedIdx : defaultIdx;
  const activeBucket = buckets[safeIdx];

  const maxVolume = Math.max(1, ...buckets.map((b) => b.volumeKg));

  const chartHeight = 162;
  const topPad = 18;
  const bottomPad = 24;
  const plotHeight = chartHeight - topPad - bottomPad;
  const slotWidth = buckets.length > 8 ? 28 : 56;
  const barWidth = buckets.length > 8 ? 16 : 32;
  const svgWidth = Math.max(300, buckets.length * slotWidth + 16);

  return (
    <section className="border-t border-[var(--h-rule)] bg-[var(--h-canvas)] safe-x py-5 space-y-3.5">
      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-base font-extrabold tracking-[-0.01em] text-[var(--h-ink)]">
            {title}
          </h3>
          {subtitle && (
            <p className="font-sans text-[12px] text-[var(--h-muted)] mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {activeBucket && onSelectBucket && activeBucket.workoutsCount > 0 && (
          <button
            type="button"
            onClick={() => onSelectBucket(activeBucket)}
            className="min-h-9 px-3.5 py-1.5 rounded-xl bg-[var(--h-accent)] text-[var(--h-accent-ink)] font-sans text-[12px] font-semibold hover:bg-[var(--h-accent-hover)] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            {actionLabel ?? 'Open →'}
          </button>
        )}
      </div>

      {/* Selected Bucket Readout Strip */}
      {activeBucket && (
        <div className="rounded-xl bg-[var(--h-surface)] border border-[var(--h-rule)] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-2 flex-wrap">
            <span className="font-sans text-[13px] font-bold text-[var(--h-ink)]">
              {activeBucket.sublabel ?? activeBucket.label}
            </span>
            <span className="font-mono text-[11px] font-medium text-[var(--h-muted)] tabular-nums">
              {activeBucket.workoutsCount}{' '}
              {activeBucket.workoutsCount === 1 ? 'labour' : 'labours'} ·{' '}
              {activeBucket.setsCount} sets
            </span>
          </div>
          <span className="font-mono text-[13px] font-bold text-[var(--h-accent)] tabular-nums shrink-0">
            {formatVolume(activeBucket.volumeKg)}
          </span>
        </div>
      )}

      {/* Theme-Aware Pillar SVG Chart */}
      <div className="w-full overflow-x-auto no-scrollbar rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] pt-2 pb-1 px-1">
        <svg
          viewBox={`0 0 ${svgWidth} ${chartHeight}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label={title}
        >
          <defs>
            <pattern
              id={hatchId}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="6"
                stroke="var(--h-hatch-b)"
                strokeWidth="2"
              />
            </pattern>
            <linearGradient id={`${hatchId}-active`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--h-bar-active)" stopOpacity="1" />
              <stop offset="100%" stopColor="var(--h-bar-active)" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id={`${hatchId}-idle`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--h-bar-idle)" stopOpacity="0.92" />
              <stop offset="100%" stopColor="var(--h-bar-idle)" stopOpacity="0.45" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((ratio) => {
            const y = topPad + plotHeight * (1 - ratio);
            return (
              <g key={ratio}>
                <line
                  x1={6}
                  y1={y}
                  x2={svgWidth - 6}
                  y2={y}
                  stroke={ratio === 0 ? 'var(--h-rule-strong)' : 'var(--h-rule)'}
                  strokeWidth={ratio === 0 ? '1.25' : '1'}
                  strokeDasharray={ratio === 0 ? undefined : '2 3'}
                />
                {ratio > 0 && (
                  <text
                    x={svgWidth - 8}
                    y={y - 4}
                    textAnchor="end"
                    fill="var(--h-muted)"
                    fontSize="8.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {formatCompactVolume(maxVolume * ratio)}
                  </text>
                )}
              </g>
            );
          })}

          {buckets.map((bucket, idx) => {
            const isSelected = idx === safeIdx;
            const centerX = 8 + idx * slotWidth + slotWidth / 2;
            const ratio = bucket.volumeKg > 0 ? bucket.volumeKg / maxVolume : 0;
            const height =
              bucket.volumeKg > 0 ? Math.max(6, ratio * plotHeight) : 0;
            const x = centerX - barWidth / 2;
            const y = topPad + plotHeight - height;

            return (
              <g
                key={bucket.key}
                role="button"
                tabIndex={0}
                aria-label={`${bucket.sublabel ?? bucket.label}: ${formatVolume(bucket.volumeKg)}`}
                onClick={() => setSelectedIdx(idx)}
                onMouseEnter={() => setSelectedIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedIdx(idx);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <rect
                  x={centerX - slotWidth / 2}
                  y={topPad}
                  width={slotWidth}
                  height={plotHeight + bottomPad}
                  fill="transparent"
                />

                <rect
                  x={x}
                  y={topPad}
                  width={barWidth}
                  height={plotHeight}
                  rx="5"
                  fill={`url(#${hatchId})`}
                  opacity={isSelected ? '0.85' : '0.35'}
                />

                {height > 0 && (
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={height}
                    rx="5"
                    fill={
                      isSelected
                        ? `url(#${hatchId}-active)`
                        : `url(#${hatchId}-idle)`
                    }
                    style={{ animationDelay: `${idx * 24}ms` }}
                    className="animate-bar-rise transition-all duration-200"
                  />
                )}

                {bucket.volumeKg === maxVolume && maxVolume > 0 && (
                  <text
                    x={centerX}
                    y={Math.max(10, y - 5)}
                    textAnchor="middle"
                    className="fill-[var(--h-accent)] font-mono text-[9px] font-bold pointer-events-none"
                  >
                    {formatVolume(bucket.volumeKg)}
                  </text>
                )}

                {isSelected && height > 0 && (
                  <circle
                    cx={centerX}
                    cy={Math.max(7, y - 6)}
                    r="2.5"
                    fill="var(--h-bar-active)"
                  />
                )}

                <text
                  x={centerX}
                  y={chartHeight - 6}
                  textAnchor="middle"
                  fill={isSelected ? 'var(--h-ink)' : 'var(--h-muted)'}
                  fontSize="9.5"
                  fontWeight={isSelected ? 700 : 500}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {bucket.label.toUpperCase()}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
