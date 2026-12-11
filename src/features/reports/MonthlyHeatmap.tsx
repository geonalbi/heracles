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
  sectionIndex = '02',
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
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
            {sectionIndex} // BATTLE CALENDAR
          </span>
          <h3 className="font-display text-base font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] mt-0.5">
            Training Cadence
          </h3>
        </div>
        <span className="font-mono text-[10px] uppercase text-[var(--h-gold)] font-bold tabular-nums">
          {activeDaysCount} / {days.length} DAYS
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center font-mono text-[9px] font-bold tracking-wider text-[var(--h-muted)]">
        {WEEKDAY_LABELS.map((lbl) => (
          <span key={lbl}>{lbl}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDayOffsetMon }).map((_, idx) => (
          <div key={`pad-${idx}`} className="h-11" />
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
                'h-11 border font-mono text-xs font-bold tabular-nums relative transition-all active:scale-95 cursor-pointer',
                INTENSITY_CLASSES[cell.intensity],
                isSelected
                  ? 'ring-2 ring-[var(--h-ink)] ring-offset-1 ring-offset-[var(--h-band)] z-10'
                  : '',
              ].join(' ')}
            >
              {String(cell.day).padStart(2, '0')}
              {cell.intensity === 4 && (
                <span
                  className="absolute top-0.5 right-0.5 h-1.5 w-1.5"
                  style={{ backgroundColor: 'var(--h-hm4-pip)' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {selectedCell && (
        <div className="border-l-2 border-l-[var(--h-accent)] border-y border-r border-[var(--h-rule)] bg-[var(--h-surface)] px-3 py-2.5 font-mono text-[11px]">
          {selectedCell.workoutsCount === 0 ? (
            <p className="text-[var(--h-muted)] uppercase">
              RECOVERY DAY // {monthLabel.split(' ')[0]} {selectedCell.day}
            </p>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase text-[var(--h-ink)]">
                  {monthLabel.split(' ')[0]} {selectedCell.day}
                </span>
                <span className="font-bold text-[var(--h-accent)] tabular-nums">
                  {formatVolume(selectedCell.volumeKg)}
                </span>
              </div>
              {selectedCell.workouts.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between text-[10px] text-[var(--h-muted)]"
                >
                  <span className="truncate uppercase">{w.title}</span>
                  <span className="tabular-nums shrink-0 ml-2 font-bold text-[var(--h-ink)]">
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
