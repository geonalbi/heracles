import { TrendingUp } from 'lucide-react';
import type { SparklinePoint } from '../utils/exerciseProgression';
import { formatWeight, formatWorkoutDate } from '../utils/workoutMath';

interface ExerciseSparklineProps {
  points: SparklinePoint[];
  isBodyweight?: boolean;
}

/**
 * Compact inline SVG sparkline visualizing estimated 1RM progression
 * across the last 8 carved sessions for a single Codex exercise.
 */
export function ExerciseSparkline({
  points,
  isBodyweight = false,
}: ExerciseSparklineProps) {
  if (points.length < 2) return null;

  const width = 260;
  const height = 64;
  const padX = 8;
  const padY = 10;

  const values = points.map((p) => p.est1rmKg);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(1, maxVal - minVal);

  const coords = points.map((p, idx) => {
    const x =
      padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((p.est1rmKg - minVal) / span) * (height - padY * 2);
    return { x, y, point: p };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - 2} L ${coords[0].x.toFixed(1)} ${height - 2} Z`;

  const first = values[0];
  const last = values[values.length - 1];
  const delta = Math.round((last - first) * 10) / 10;
  const unit = isBodyweight ? 'reps' : 'kg';

  return (
    <div className="rounded-2xl bg-[var(--h-surface)] border border-[var(--h-rule)] p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[var(--h-ink)]">
          <TrendingUp className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
          {isBodyweight ? 'Rep Trend' : 'Est. 1RM Trend'} ({points.length} sessions)
        </span>
        <span
          className={[
            'px-2 py-0.5 rounded-full font-mono text-[10px] font-bold tabular-nums',
            delta > 0
              ? 'bg-[var(--h-done-bg)] text-[var(--h-done-accent)]'
              : delta < 0
                ? 'bg-[var(--h-accent-soft)] text-[var(--h-accent)]'
                : 'bg-[var(--h-band)] text-[var(--h-muted)]',
          ].join(' ')}
        >
          {delta > 0 ? `+${delta}` : delta} {unit}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Progression sparkline from ${first} to ${last} ${unit}`}
        className="w-full h-16 overflow-visible"
      >
        <defs>
          <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--h-gold)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--h-gold)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#sparkGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--h-gold)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((c, idx) => {
          const isLast = idx === coords.length - 1;
          return (
            <circle
              key={`${c.point.dateMs}-${idx}`}
              cx={c.x}
              cy={c.y}
              r={isLast ? 3.8 : 2.3}
              fill={isLast ? 'var(--h-accent)' : 'var(--h-surface)'}
              stroke="var(--h-gold)"
              strokeWidth={isLast ? 2 : 1.5}
            />
          );
        })}
      </svg>

      <div className="flex items-center justify-between font-mono text-[10px] text-[var(--h-muted)] tabular-nums">
        <span>
          {formatWorkoutDate(points[0].dateMs)} · {formatWeight(first)} {unit}
        </span>
        <span className="text-[var(--h-ink)] font-semibold">
          Now {formatWeight(last)} {unit}
        </span>
      </div>
    </div>
  );
}
