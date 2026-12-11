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
  sectionIndex = '01',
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
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
            {sectionIndex} // TONNAGE TELEMETRY
          </span>
          <h3 className="font-display text-base font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] mt-0.5">
            {title}
          </h3>
          {subtitle && (
            <p className="font-mono text-[10px] text-[var(--h-muted)] mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {activeBucket && onSelectBucket && activeBucket.workoutsCount > 0 && (
          <button
            type="button"
            onClick={() => onSelectBucket(activeBucket)}
            className="min-h-10 px-3 py-2 bg-[var(--h-accent)] text-[var(--h-accent-ink)] font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-[var(--h-accent-hover)] active:scale-95 transition-all cursor-pointer shrink-0 chamfer-sm"
          >
            {actionLabel ?? 'OPEN →'}
          </button>
        )}
      </div>

      {/* Inverted Telemetry Readout Strip */}
      {activeBucket && (
        <div className="bg-[var(--h-badge-bg)] text-[var(--h-badge-ink)] px-3 py-2 flex items-center justify-between gap-2 chamfer-sm">
          <div className="min-w-0">
            <span className="font-condensed text-sm font-extrabold uppercase tracking-wider">
              {activeBucket.sublabel ?? activeBucket.label}
            </span>
            <span className="font-mono text-[10px] font-semibold text-[var(--h-badge-muted)] ml-2 tabular-nums">
              {activeBucket.workoutsCount}{' '}
              {activeBucket.workoutsCount === 1 ? 'LABOUR' : 'LABOURS'} /{' '}
              {activeBucket.setsCount} SETS
            </span>
          </div>
          <span className="font-mono text-xs font-extrabold text-[var(--h-badge-accent)] tabular-nums shrink-0">
            {formatVolume(activeBucket.volumeKg)}
          </span>
        </div>
      )}

      {/* Theme-Aware Pillar SVG Chart */}
      <div className="w-full overflow-x-auto no-scrollbar border border-[var(--h-rule)] bg-[var(--h-surface)] pt-2 pb-1 px-1">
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
                  strokeWidth={ratio === 0 ? '1.5' : '1'}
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
                  fill={`url(#${hatchId})`}
                  opacity={isSelected ? '1' : '0.45'}
                />

                {height > 0 && (
                  <>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={height}
                      fill={
                        isSelected
                          ? 'var(--h-bar-active)'
                          : 'var(--h-bar-idle)'
                      }
                    />
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={isSelected ? 3 : 2}
                      fill={
                        isSelected
                          ? 'var(--h-bar-active-cap)'
                          : 'var(--h-bar-idle-cap)'
                      }
                    />
                  </>
                )}

                {isSelected && (
                  <polygon
                    points={`${centerX},${Math.max(4, y - 9)} ${centerX + 3.5},${Math.max(8, y - 5)} ${centerX - 3.5},${Math.max(8, y - 5)}`}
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
