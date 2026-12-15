import { useState } from 'react';
import { calculateWorkoutVolume, formatVolume } from '../../utils/workoutMath';
import type { HeatmapDayCell } from './reportAnalytics';

interface MonthlyHeatmapProps {
  sectionIndex?: string;
  monthLabel: string;
  firstDayOffsetMon: number;
  days: HeatmapDayCell[];
}

const WEEKDAY_LABELS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;

const INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'hm-0',
  1: 'hm-1',
  2: 'hm-2',
  3: 'hm-3',
  4: 'hm-4',
};

export function MonthlyHeatmap({
  monthLabel,
  firstDayOffsetMon,
  days,
}: MonthlyHeatmapProps) {
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const selectedCell =
    days.find((d) => d.dateKey === selectedDateKey) ??
    [...days].reverse().find((d) => d.workoutsCount > 0) ??
    null;

  const activeDaysCount = days.filter((d) => d.workoutsCount > 0).length;

  return (
    <section className="border-t border-[var(--h-rule)] bg-[var(--h-band)] safe-x py-5 space-y-3.5">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-extrabold tracking-[-0.01em] text-[var(--h-ink)]">
            Training Cadence
          </h3>
          <p className="font-sans text-[12px] text-[var(--h-muted)] mt-0.5">
            Battle calendar · {monthLabel}
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-[var(--h-surface)] border border-[var(--h-rule)] font-mono text-[11px] text-[var(--h-gold)] font-bold tabular-nums">
          {activeDaysCount} / {days.length} days
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center font-sans text-[10px] font-semibold text-[var(--h-muted)]">
        {WEEKDAY_LABELS.map((lbl) => (
          <span key={lbl}>{lbl}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: firstDayOffsetMon }).map((_, idx) => (
          <div key={`pad-${idx}`} className="h-10" />
        ))}

        {days.map((cell) => {
          const isSelected = selectedCell?.dateKey === cell.dateKey;
          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => setSelectedDateKey(cell.dateKey)}
              aria-label={`Day ${cell.day}: ${cell.workoutsCount} workouts, ${formatVolume(cell.volumeKg)}`}
              className={[
                'h-10 rounded-xl border font-mono text-xs font-bold tabular-nums relative transition-all active:scale-95 cursor-pointer',
                INTENSITY_CLASSES[cell.intensity],
                isSelected
                  ? 'ring-2 ring-[var(--h-ink)] ring-offset-1 ring-offset-[var(--h-band)] z-10'
                  : '',
              ].join(' ')}
            >
              {String(cell.day).padStart(2, '0')}
              {cell.intensity === 4 && (
                <span
                  className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--h-hm4-pip)' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {selectedCell && (
        <div className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] px-3.5 py-3 font-sans text-[12px]">
          {selectedCell.workoutsCount === 0 ? (
            <p className="text-[var(--h-muted)] font-medium">
              Recovery day · {monthLabel.split(' ')[0]} {selectedCell.day}
            </p>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--h-ink)]">
                  {monthLabel.split(' ')[0]} {selectedCell.day}
                </span>
                <span className="font-mono font-bold text-[var(--h-accent)] tabular-nums">
                  {formatVolume(selectedCell.volumeKg)}
                </span>
              </div>
              {selectedCell.workouts.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between text-[11.5px] text-[var(--h-muted)]"
                >
                  <span className="truncate font-medium">{w.title}</span>
                  <span className="font-mono tabular-nums shrink-0 ml-2 font-bold text-[var(--h-ink)]">
                    {formatVolume(calculateWorkoutVolume(w))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
