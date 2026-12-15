import { useState } from 'react';
import { getDonutColors, type ThemeMode } from '../../utils/theme';
import { formatCompactVolume, type MuscleDistributionItem } from './reportAnalytics';

interface MuscleDonutChartProps {
  sectionIndex?: string;
  title: string;
  items: MuscleDistributionItem[];
  themeMode: ThemeMode;
}

export function MuscleDonutChart({
  title,
  items,
  themeMode,
}: MuscleDonutChartProps) {
  const [activeIdx, setActiveIdx] = useState<number>(0);

  if (items.length === 0) {
    return null;
  }

  const palette = getDonutColors(themeMode);

  const topItems = items.slice(0, 6);
  const otherVolume = items
    .slice(6)
    .reduce((sum, item) => sum + item.volumeKg, 0);
  const otherSets = items
    .slice(6)
    .reduce((sum, item) => sum + item.setsCount, 0);
  const otherShare = items
    .slice(6)
    .reduce((sum, item) => sum + item.sharePct, 0);

  const slices =
    otherVolume > 0
      ? [
          ...topItems,
          {
            muscle: 'Other' as const,
            volumeKg: otherVolume,
            setsCount: otherSets,
            sharePct: Math.round(otherShare * 10) / 10,
          },
        ]
      : topItems;

  const totalVolume = slices.reduce((sum, s) => sum + s.volumeKg, 0);
  const safeIdx = activeIdx < slices.length ? activeIdx : 0;
  const focused = slices[safeIdx];

  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const segments = slices.reduce<
    Array<{
      label: string;
      volumeKg: number;
      setsCount: number;
      sharePct: number;
      color: string;
      dashLength: number;
      dashOffset: number;
    }>
  >((acc, slice, idx) => {
    const prevLength = acc.reduce((s, seg) => s + seg.dashLength, 0);
    const ratio = totalVolume > 0 ? slice.volumeKg / totalVolume : 1 / slices.length;
    const dashLength = Math.max(0, ratio * circumference);
    acc.push({
      label: slice.muscle,
      volumeKg: slice.volumeKg,
      setsCount: slice.setsCount,
      sharePct: slice.sharePct,
      color: palette[idx % palette.length],
      dashLength,
      dashOffset: -prevLength,
    });
    return acc;
  }, []);

  return (
    <section className="border-t border-[var(--h-rule)] bg-[var(--h-canvas)] safe-x py-5 space-y-4">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-extrabold tracking-[-0.01em] text-[var(--h-ink)]">
            {title}
          </h3>
          <p className="font-sans text-[12px] text-[var(--h-muted)] mt-0.5">
            Anatomical armor distribution
          </p>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-[var(--h-surface)] border border-[var(--h-rule)] font-mono text-[10px] font-semibold text-[var(--h-muted)] tabular-nums">
          {slices.length} zones
        </span>
      </div>

      {/* Segmented Linear Ribbon Bar */}
      <div className="h-3 w-full flex gap-[2px] rounded-full bg-[var(--h-surface)] p-[2px] border border-[var(--h-rule)] overflow-hidden">
        {segments.map((seg, idx) => (
          <button
            key={seg.label}
            type="button"
            aria-label={`${seg.label}: ${seg.sharePct}%`}
            onClick={() => setActiveIdx(idx)}
            className="h-full first:rounded-l-full last:rounded-r-full transition-opacity cursor-pointer"
            style={{
              width: `${Math.max(3, seg.sharePct)}%`,
              backgroundColor: seg.color,
              opacity: idx === safeIdx ? 1 : 0.68,
            }}
          />
        ))}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        {/* Radial Ring */}
        <div className="bento-card animate-step-in relative w-36 h-36 shrink-0 rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] p-1.5">
          <svg
            viewBox="0 0 140 140"
            className="w-full h-full -rotate-90"
            role="img"
            aria-label={title}
          >
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="var(--h-donut-track)"
              strokeWidth="14"
            />
            {segments.map((seg, idx) => {
              const isFocused = idx === safeIdx;
              const gap = slices.length > 1 ? 3 : 0;
              return (
                <circle
                  key={seg.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isFocused ? 17 : 13}
                  strokeDasharray={`${Math.max(1, seg.dashLength - gap)} ${circumference}`}
                  strokeDashoffset={seg.dashOffset}
                  strokeLinecap="round"
                  className="transition-all duration-200 cursor-pointer"
                  onClick={() => setActiveIdx(idx)}
                  onMouseEnter={() => setActiveIdx(idx)}
                />
              );
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
            <span className="font-sans text-[10px] font-semibold text-[var(--h-muted)] truncate max-w-[84px]">
              {focused.muscle}
            </span>
            <span className="font-condensed text-2xl font-extrabold text-[var(--h-ink)] tabular-nums leading-none mt-0.5">
              {focused.sharePct}%
            </span>
            <span className="font-mono text-[10px] font-bold text-[var(--h-accent)] tabular-nums mt-0.5">
              {formatCompactVolume(focused.volumeKg)}
            </span>
          </div>
        </div>

        {/* Rounded Legend Card */}
        <div className="w-full flex-1 rounded-2xl divide-y divide-[var(--h-rule-soft)] border border-[var(--h-rule)] bg-[var(--h-surface)] overflow-hidden">
          {segments.map((seg, idx) => {
            const isFocused = idx === safeIdx;
            return (
              <button
                key={seg.label}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={[
                  'w-full min-h-11 text-left px-3 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer border-l-2',
                  isFocused
                    ? 'bg-[var(--h-accent-soft)] border-l-[var(--h-accent)]'
                    : 'border-l-transparent hover:bg-[var(--h-band)]',
                ].join(' ')}
              >
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--h-ink)] truncate">
                  <span
                    className="h-3 w-1.5 shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  {seg.label}
                </span>
                <span className="font-mono text-[11px] text-[var(--h-muted)] tabular-nums shrink-0">
                  {seg.setsCount}s ·{' '}
                  <strong className="text-[var(--h-ink)]">
                    {seg.sharePct}%
                  </strong>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
