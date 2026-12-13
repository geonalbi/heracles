import { Flame, Play, Shield, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { MuscleGroup, WorkoutSession } from '../types/fitness';
import { playForgeSound } from '../utils/forgeAudio';
import {
  ANATOMICAL_MUSCLES,
  computeMarbleIntegrity,
  formatHoursAgo,
  type RecoveryState,
} from '../utils/muscleRecovery';
import { formatVolume } from '../utils/workoutMath';

interface MarbleIntegrityMapProps {
  completedWorkouts: WorkoutSession[];
  onStartMuscleLabour?: (muscle: MuscleGroup) => void;
  compact?: boolean;
}

function getMuscleFill(state: RecoveryState, selected: boolean): string {
  if (state === 'fried') {
    return selected ? '#ff3b52' : 'var(--h-accent)';
  }
  if (state === 'recovering') {
    return selected ? '#e4ad4e' : 'var(--h-gold)';
  }
  return selected ? 'var(--h-ink)' : 'var(--h-band)';
}

function getMuscleStroke(state: RecoveryState, selected: boolean): string {
  if (selected) return 'var(--h-ink)';
  if (state === 'fried') return 'var(--h-accent-hover)';
  if (state === 'recovering') return 'var(--h-gold-border)';
  return 'var(--h-rule-strong)';
}

function stateBadgeMeta(state: RecoveryState): {
  label: string;
  className: string;
} {
  if (state === 'fried') {
    return {
      label: 'MOLTEN // FRIED',
      className:
        'bg-[var(--h-accent)] text-[var(--h-accent-ink)] border-[var(--h-accent)]',
    };
  }
  if (state === 'recovering') {
    return {
      label: 'BRONZE // RECOVERING',
      className:
        'bg-[var(--h-gold-bg)] text-[var(--h-gold)] border-[var(--h-gold-border)]',
    };
  }
  return {
    label: 'CLEAN MARBLE // FRESH',
    className:
      'bg-[var(--h-done-bg)] text-[var(--h-done-accent)] border-[var(--h-done-border)]',
  };
}

export function MarbleIntegrityMap({
  completedWorkouts,
  onStartMuscleLabour,
  compact = false,
}: MarbleIntegrityMapProps) {
  const report = useMemo(
    () => computeMarbleIntegrity(completedWorkouts),
    [completedWorkouts],
  );

  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup>(() => {
    if (report.friedMuscles[0]) return report.friedMuscles[0].muscle;
    if (report.recoveringMuscles[0]) return report.recoveringMuscles[0].muscle;
    return 'Chest';
  });

  const activeInfo = report.byMuscle[selectedMuscle] ?? report.byMuscle.Chest;
  const activeBadge = stateBadgeMeta(activeInfo.state);

  const pickMuscle = (muscle: MuscleGroup) => {
    playForgeSound('click');
    setSelectedMuscle(muscle);
  };

  const regionProps = (muscle: MuscleGroup) => {
    const info = report.byMuscle[muscle];
    const selected = selectedMuscle === muscle;
    return {
      fill: getMuscleFill(info.state, selected),
      stroke: getMuscleStroke(info.state, selected),
      strokeWidth: selected ? 2.4 : 1.35,
      className:
        'cursor-pointer transition-all duration-200 hover:opacity-85 focus:outline-none',
      onClick: () => pickMuscle(muscle),
      role: 'button' as const,
      tabIndex: 0,
      'aria-label': `${muscle}: ${info.state} (${info.integrityPct}% integrity)`,
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pickMuscle(muscle);
        }
      },
    };
  };

  return (
    <section
      id={compact ? 'atlas-marble-integrity' : 'launcher-marble-integrity'}
      className="border-b border-[var(--h-rule)] bg-[var(--h-surface)] px-4 py-4 space-y-3"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)]">
            <Shield className="w-3 h-3 shrink-0" />
            MARBLE INTEGRITY // 72H RECOVERY
          </span>
          <h2 className="font-display text-base sm:text-lg font-extrabold uppercase tracking-[0.02em] text-[var(--h-ink)] leading-snug mt-0.5">
            Statue Armor Map
          </h2>
        </div>

        <div className="text-right shrink-0">
          <span className="font-condensed text-2xl font-extrabold text-[var(--h-ink)] tabular-nums leading-none block">
            {report.overallIntegrityPct}%
          </span>
          <span className="font-mono text-[8.5px] uppercase tracking-wider text-[var(--h-muted)]">
            READINESS
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[var(--h-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 bg-[var(--h-band)] border border-[var(--h-rule-strong)]" />
          Fresh Marble
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 bg-[var(--h-gold)] border border-[var(--h-gold-border)]" />
          Recovering (24–72h)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 bg-[var(--h-accent)]" />
          Molten (0–24h)
        </span>
      </div>

      {/* Front & Back Classical Architectural Body Map */}
      <div className="border border-[var(--h-rule)] bg-[var(--h-canvas)] p-3">
        <div className="grid grid-cols-2 gap-2 items-center">
          {/* ANTERIOR (FRONT) FIGURE */}
          <div className="flex flex-col items-center">
            <svg
              viewBox="0 0 140 245"
              className="w-full max-w-[142px] h-auto select-none"
              aria-label="Anterior muscle recovery map"
            >
              {/* Head & Neck */}
              <polygon
                points="70,8 81,14 82,30 70,36 58,30 59,14"
                fill="var(--h-band)"
                stroke="var(--h-rule-strong)"
                strokeWidth="1.2"
              />
              <rect
                x="63"
                y="36"
                width="14"
                height="9"
                fill="var(--h-band)"
                stroke="var(--h-rule-strong)"
                strokeWidth="1"
              />

              {/* Shoulders (Delts) */}
              <polygon points="48,46 29,51 25,68 42,72" {...regionProps('Shoulders')} />
              <polygon points="92,46 111,51 115,68 98,72" {...regionProps('Shoulders')} />

              {/* Chest (Pectorals) */}
              <polygon points="48,47 69,49 69,78 44,75" {...regionProps('Chest')} />
              <polygon points="92,47 71,49 71,78 96,75" {...regionProps('Chest')} />

              {/* Biceps */}
              <polygon points="27,70 41,73 39,106 23,103" {...regionProps('Biceps')} />
              <polygon points="113,70 99,73 101,106 117,103" {...regionProps('Biceps')} />

              {/* Forearms (decorative marble) */}
              <polygon
                points="23,108 38,109 32,141 19,138"
                fill="var(--h-surface)"
                stroke="var(--h-rule)"
                strokeWidth="1"
              />
              <polygon
                points="117,108 102,109 108,141 121,138"
                fill="var(--h-surface)"
                stroke="var(--h-rule)"
                strokeWidth="1"
              />

              {/* Core / Abdominals */}
              <polygon points="50,80 90,80 86,124 54,124" {...regionProps('Core')} />

              {/* Quadriceps */}
              <polygon points="50,127 68,127 66,184 46,182" {...regionProps('Quadriceps')} />
              <polygon points="90,127 72,127 74,184 94,182" {...regionProps('Quadriceps')} />

              {/* Calves (Front Tibialis / Lower Leg) */}
              <polygon points="48,188 64,188 61,232 49,232" {...regionProps('Calves')} />
              <polygon points="92,188 76,188 79,232 91,232" {...regionProps('Calves')} />
            </svg>
            <span className="font-mono text-[9px] font-extrabold uppercase tracking-[0.2em] text-[var(--h-muted)] mt-1">
              ANTERIOR
            </span>
          </div>

          {/* POSTERIOR (BACK) FIGURE */}
          <div className="flex flex-col items-center">
            <svg
              viewBox="0 0 140 245"
              className="w-full max-w-[142px] h-auto select-none"
              aria-label="Posterior muscle recovery map"
            >
              {/* Head & Neck */}
              <polygon
                points="70,8 81,14 82,30 70,36 58,30 59,14"
                fill="var(--h-band)"
                stroke="var(--h-rule-strong)"
                strokeWidth="1.2"
              />
              <rect
                x="63"
                y="36"
                width="14"
                height="9"
                fill="var(--h-band)"
                stroke="var(--h-rule-strong)"
                strokeWidth="1"
              />

              {/* Rear Shoulders */}
              <polygon points="48,46 29,51 25,68 42,72" {...regionProps('Shoulders')} />
              <polygon points="92,46 111,51 115,68 98,72" {...regionProps('Shoulders')} />

              {/* Back (Traps + Lats + Erectors) */}
              <polygon
                points="50,45 90,45 96,76 86,114 54,114 44,76"
                {...regionProps('Back')}
              />

              {/* Triceps */}
              <polygon points="27,70 41,73 39,106 23,103" {...regionProps('Triceps')} />
              <polygon points="113,70 99,73 101,106 117,103" {...regionProps('Triceps')} />

              {/* Forearms */}
              <polygon
                points="23,108 38,109 32,141 19,138"
                fill="var(--h-surface)"
                stroke="var(--h-rule)"
                strokeWidth="1"
              />
              <polygon
                points="117,108 102,109 108,141 121,138"
                fill="var(--h-surface)"
                stroke="var(--h-rule)"
                strokeWidth="1"
              />

              {/* Glutes */}
              <polygon points="48,116 69,116 69,142 46,139" {...regionProps('Glutes')} />
              <polygon points="92,116 71,116 71,142 94,139" {...regionProps('Glutes')} />

              {/* Hamstrings */}
              <polygon points="48,144 67,144 65,184 47,183" {...regionProps('Hamstrings')} />
              <polygon points="92,144 73,144 75,184 93,183" {...regionProps('Hamstrings')} />

              {/* Calves */}
              <polygon points="48,188 64,188 61,232 49,232" {...regionProps('Calves')} />
              <polygon points="92,188 76,188 79,232 91,232" {...regionProps('Calves')} />
            </svg>
            <span className="font-mono text-[9px] font-extrabold uppercase tracking-[0.2em] text-[var(--h-muted)] mt-1">
              POSTERIOR
            </span>
          </div>
        </div>

        {/* Interactive Muscle Quick Chips (super easy on touchscreens!) */}
        <div className="flex flex-wrap gap-1 pt-3 mt-2 border-t border-[var(--h-rule-soft)]">
          {ANATOMICAL_MUSCLES.map((muscle) => {
            const info = report.byMuscle[muscle];
            const active = selectedMuscle === muscle;
            const dotColor =
              info.state === 'fried'
                ? 'bg-[var(--h-accent)]'
                : info.state === 'recovering'
                  ? 'bg-[var(--h-gold)]'
                  : 'bg-[var(--h-done-accent)]';
            return (
              <button
                key={muscle}
                type="button"
                onClick={() => pickMuscle(muscle)}
                className={[
                  'px-2 py-1 border font-mono text-[9px] font-bold uppercase tracking-wider inline-flex items-center gap-1 transition-all cursor-pointer active:scale-95',
                  active
                    ? 'bg-[var(--h-ink)] border-[var(--h-ink)] text-[var(--h-canvas)]'
                    : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-ink-body)] hover:border-[var(--h-accent)]',
                ].join(' ')}
              >
                <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotColor}`} />
                {muscle}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Muscle Inspector Readout */}
      <div
        id="marble-muscle-readout"
        className="border border-[var(--h-rule-strong)] bg-[var(--h-band)] p-3 space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-sm sm:text-base font-extrabold uppercase text-[var(--h-ink)] truncate">
              {activeInfo.muscle}
            </span>
            <span
              className={`px-1.5 py-0.5 border font-mono text-[8.5px] font-extrabold uppercase tracking-wider shrink-0 ${activeBadge.className}`}
            >
              {activeBadge.label}
            </span>
          </div>
          <span className="font-mono text-xs font-extrabold text-[var(--h-ink)] tabular-nums shrink-0">
            {activeInfo.integrityPct}%
          </span>
        </div>

        {/* Integrity Bar */}
        <div className="h-1.5 w-full bg-[var(--h-surface)] border border-[var(--h-rule)] overflow-hidden">
          <div
            className={[
              'h-full transition-all duration-300',
              activeInfo.state === 'fried'
                ? 'bg-[var(--h-accent)]'
                : activeInfo.state === 'recovering'
                  ? 'bg-[var(--h-gold)]'
                  : 'bg-[var(--h-done-accent)]',
            ].join(' ')}
            style={{ width: `${activeInfo.integrityPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="font-mono text-[10px] text-[var(--h-muted)] leading-snug">
            {activeInfo.recentSets72h > 0 ? (
              <>
                <strong className="text-[var(--h-ink)]">
                  {formatHoursAgo(activeInfo.hoursSinceTrained)}
                </strong>{' '}
                · {activeInfo.recentSets72h} sets ({formatVolume(activeInfo.recentVolume72h)}) in 72h
              </>
            ) : (
              <>
                <strong className="text-[var(--h-done-accent)]">FULLY RESTED</strong>{' '}
                · No recent fatigue in the last 72h
              </>
            )}
          </p>

          {onStartMuscleLabour && (
            <button
              id="marble-forge-muscle-btn"
              type="button"
              onClick={() => {
                playForgeSound('forgeStart');
                onStartMuscleLabour(activeInfo.muscle);
              }}
              className="min-h-8 px-2.5 py-1 bg-[var(--h-accent)] hover:bg-[var(--h-accent-hover)] text-[var(--h-accent-ink)] font-mono text-[9.5px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 active:scale-95 transition-all cursor-pointer chamfer-sm shrink-0"
            >
              <Play className="w-3 h-3 fill-current" />
              Forge {activeInfo.muscle}
            </button>
          )}
        </div>
      </div>

      {/* Fresh Recommendation Footer */}
      {report.recommendedMuscles.length > 0 && report.recentLabours72h > 0 && (
        <div className="flex items-center gap-1.5 font-mono text-[9.5px] text-[var(--h-muted)] uppercase">
          <Sparkles className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
          <span>
            PRIMED FOR TODAY:{' '}
            <strong className="text-[var(--h-ink)]">
              {report.recommendedMuscles.join(' · ')}
            </strong>
          </span>
        </div>
      )}
      {report.recentLabours72h === 0 && (
        <div className="flex items-center gap-1.5 font-mono text-[9.5px] text-[var(--h-muted)] uppercase">
          <Flame className="w-3.5 h-3.5 text-[var(--h-accent)] shrink-0" />
          <span>ALL MARBLE FRESH — COMPLETE A LABOUR TO TRACK 72H RECOVERY</span>
        </div>
      )}
    </section>
  );
}
