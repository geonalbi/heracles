import { useMemo } from 'react';
import type { WorkoutSession } from '../types/fitness';
import { computeTwelveLabours } from '../utils/twelveLabours';
import { LaurelMedalIcon } from './HeraclesIcons';

interface TwelveLaboursSectionProps {
  workouts: WorkoutSession[];
}

export function TwelveLaboursSection({ workouts }: TwelveLaboursSectionProps) {
  const { labours, unlockedCount } = useMemo(
    () => computeTwelveLabours(workouts),
    [workouts],
  );

  return (
    <section
      id="twelve-labours-section"
      className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-sans text-sm font-bold text-[var(--h-ink)] flex items-center gap-1.5">
            <LaurelMedalIcon className="w-4 h-4 text-[var(--h-gold)] shrink-0" />
            The XII Labours
          </h2>
          <p className="font-sans text-xs text-[var(--h-muted)] mt-0.5">
            Season challenges forged from your Stele history
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] font-mono text-[11px] font-bold text-[var(--h-gold)] tabular-nums shrink-0">
          {unlockedCount} / 12
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {labours.map((labour) => {
          const pct = Math.max(
            0,
            Math.min(100, Math.round((labour.progress / labour.target) * 100)),
          );
          return (
            <div
              key={labour.id}
              className={[
                'rounded-xl border p-3 space-y-1.5 transition-colors',
                labour.unlocked
                  ? 'border-[var(--h-gold-border)] bg-[var(--h-gold-bg)]'
                  : 'border-[var(--h-rule)] bg-[var(--h-canvas)]',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={[
                      'w-6 h-6 rounded-full font-display text-[10px] font-extrabold flex items-center justify-center shrink-0',
                      labour.unlocked
                        ? 'bg-[var(--h-gold)] text-[#1a1308]'
                        : 'bg-[var(--h-band)] text-[var(--h-muted)] border border-[var(--h-rule)]',
                    ].join(' ')}
                  >
                    {labour.numeral}
                  </span>
                  <span className="font-sans text-xs font-bold text-[var(--h-ink)] truncate">
                    {labour.name}
                  </span>
                </div>
                {labour.unlocked && (
                  <LaurelMedalIcon className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
                )}
              </div>

              <p className="font-sans text-[11px] text-[var(--h-muted)] leading-tight">
                {labour.goal}
              </p>

              <div className="h-1.5 w-full rounded-full bg-[var(--h-band)] overflow-hidden">
                <div
                  className={[
                    'h-full rounded-full transition-all duration-500',
                    labour.unlocked ? 'bg-[var(--h-gold)]' : 'bg-[var(--h-accent)]',
                  ].join(' ')}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between font-mono text-[10px] text-[var(--h-muted)] tabular-nums">
                <span>
                  {labour.progress.toLocaleString()} / {labour.target.toLocaleString()}{' '}
                  {labour.unit}
                </span>
                <span className={labour.unlocked ? 'text-[var(--h-gold)] font-bold' : ''}>
                  {pct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
