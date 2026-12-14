import { useId, useMemo, useState } from 'react';
import type { MuscleGroup, WorkoutSession } from '../types/fitness';
import { playForgeSound } from '../utils/forgeAudio';
import { triggerForgeHaptic } from '../utils/haptics';
import {
  ANATOMICAL_MUSCLES,
  computeMarbleIntegrity,
  formatHoursAgo,
  type RecoveryState,
} from '../utils/muscleRecovery';
import { formatVolume } from '../utils/workoutMath';
import { ForgedAnvilIcon } from './HeraclesIcons';

interface MarbleIntegrityMapProps {
  completedWorkouts: WorkoutSession[];
  onStartMuscleLabour?: (muscle: MuscleGroup) => void;
  compact?: boolean;
}

function getMuscleFill(
  state: RecoveryState,
  selected: boolean,
  gradIds: { fresh: string; recovering: string; fried: string },
): string {
  if (state === 'fried') {
    return selected ? '#ff3b52' : `url(#${gradIds.fried})`;
  }
  if (state === 'recovering') {
    return selected ? '#e4ad4e' : `url(#${gradIds.recovering})`;
  }
  return selected ? 'var(--h-ink)' : `url(#${gradIds.fresh})`;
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
      label: 'MOLTEN',
      className:
        'bg-[var(--h-accent)] text-[var(--h-accent-ink)] border-[var(--h-accent)]',
    };
  }
  if (state === 'recovering') {
    return {
      label: 'RECOVERING',
      className:
        'bg-[var(--h-gold-bg)] text-[var(--h-gold)] border-[var(--h-gold-border)]',
    };
  }
  return {
    label: 'FRESH MARBLE',
    className:
      'bg-[var(--h-done-bg)] text-[var(--h-done-accent)] border-[var(--h-done-border)]',
  };
}

export function MarbleIntegrityMap({
  completedWorkouts,
  onStartMuscleLabour,
  compact = false,
}: MarbleIntegrityMapProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradIds = {
    fresh: `marble-fresh-${uid}`,
    recovering: `marble-rec-${uid}`,
    fried: `marble-fried-${uid}`,
    glow: `marble-glow-${uid}`,
  };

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
    triggerForgeHaptic('tap');
    setSelectedMuscle(muscle);
  };

  const regionProps = (muscle: MuscleGroup) => {
    const info = report.byMuscle[muscle];
    const selected = selectedMuscle === muscle;
    return {
      fill: getMuscleFill(info.state, selected, gradIds),
      stroke: getMuscleStroke(info.state, selected),
      strokeWidth: selected ? 1.9 : 1.05,
      strokeLinejoin: 'round' as const,
      filter: info.state === 'fried' ? `url(#${gradIds.glow})` : undefined,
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

  const statueDefs = (
    <defs>
      <linearGradient id={gradIds.fresh} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="var(--h-surface)" />
        <stop offset="55%" stopColor="var(--h-band)" />
        <stop offset="100%" stopColor="var(--h-rule-soft)" />
      </linearGradient>
      <linearGradient id={gradIds.recovering} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#d4982a" />
        <stop offset="100%" stopColor="#9e6b14" />
      </linearGradient>
      <linearGradient id={gradIds.fried} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff455b" />
        <stop offset="100%" stopColor="#b8162a" />
      </linearGradient>
      <filter id={gradIds.glow} x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow
          dx="0"
          dy="0"
          stdDeviation="1.8"
          floodColor="#d91e36"
          floodOpacity="0.45"
        />
      </filter>
    </defs>
  );

  return (
    <section
      id={compact ? 'atlas-marble-integrity' : 'launcher-marble-integrity'}
      className="border-b border-[var(--h-rule)] bg-[var(--h-canvas)] px-4 py-5 space-y-4"
    >
      {/* Clean Editorial Section Header (no boilerplate // clutter) */}
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] block">
            72-HOUR RECOVERY
          </span>
          <h2 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-[0.01em] text-[var(--h-ink)] leading-tight mt-0.5">
            Marble Integrity
          </h2>
        </div>

        <div className="text-right shrink-0">
          <span className="font-condensed text-3xl font-extrabold text-[var(--h-ink)] tabular-nums leading-none block">
            {report.overallIntegrityPct}%
          </span>
          <span className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-[var(--h-muted)]">
            READINESS
          </span>
        </div>
      </div>

      {/* Minimal Inline State Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[var(--h-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--h-band)] border border-[var(--h-rule-strong)]" />
          Fresh
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--h-gold)]" />
          Recovering (24–72h)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--h-accent)]" />
          Molten (0–24h)
        </span>
      </div>

      {/* Twin Sculpted Greco-Roman Marble Figures */}
      <div className="stone-slab border border-[var(--h-rule)] bg-[var(--h-surface)] px-3 pt-4 pb-3">
        <div className="grid grid-cols-2 gap-2 items-end">
          {/* ANTERIOR (FRONT) SCULPTED STATUE */}
          <div className="flex flex-col items-center">
            <svg
              viewBox="0 0 160 272"
              className="w-full max-w-[152px] h-auto select-none"
              aria-label="Anterior muscle recovery sculpture"
            >
              {statueDefs}

              {/* Classical Head & Jawline */}
              <path
                d="M80 10 C89 10 94 17 93 27 C92 34 86 41 80 42 C74 41 68 34 67 27 C66 17 71 10 80 10 Z"
                fill={`url(#${gradIds.fresh})`}
                stroke="var(--h-rule-strong)"
                strokeWidth="1.15"
              />
              {/* Subtle classical brow / nose ridge line */}
              <path
                d="M74 22 Q80 20.5 86 22 M80 22 V30"
                fill="none"
                stroke="var(--h-rule-strong)"
                strokeWidth="0.7"
                opacity="0.55"
              />

              {/* Neck & Upper Collar Traps */}
              <path
                d="M72 40 C73 45 68 50 58 54 L70 57 L80 54 L90 57 L102 54 C92 50 87 45 88 40 C85 43 75 43 72 40 Z"
                {...regionProps('Neck')}
              />

              {/* Shoulders (Capped Anterior Deltoids) */}
              <path
                d="M57 54 C46 55 37 62 35 74 C36 81 42 84 48 82 C51 74 55 64 59 57 Z"
                {...regionProps('Shoulders')}
              />
              <path
                d="M103 54 C114 55 123 62 125 74 C124 81 118 84 112 82 C109 74 105 64 101 57 Z"
                {...regionProps('Shoulders')}
              />

              {/* Chest (Sculpted Broad Pectorals) */}
              <path
                d="M59 57 C66 56 74 57 79 60 L79 86 C71 89 58 88 52 82 C51 74 54 64 59 57 Z"
                {...regionProps('Chest')}
              />
              <path
                d="M101 57 C94 56 86 57 81 60 L81 86 C89 89 102 88 108 82 C109 74 106 64 101 57 Z"
                {...regionProps('Chest')}
              />

              {/* Biceps (Sculpted Upper Arms) */}
              <path
                d="M36 77 C32 88 31 102 33 114 C38 117 44 116 47 111 C49 100 50 89 48 82 C43 84 39 82 36 77 Z"
                {...regionProps('Biceps')}
              />
              <path
                d="M124 77 C128 88 129 102 127 114 C122 117 116 116 113 111 C111 100 110 89 112 82 C117 84 121 82 124 77 Z"
                {...regionProps('Biceps')}
              />

              {/* Forearms (Tapered Brachioradialis to Wrist) */}
              <path
                d="M33 115 C28 126 26 141 25 153 C28 156 33 156 36 153 C40 142 44 128 46 115 C42 118 37 118 33 115 Z"
                {...regionProps('Forearms')}
              />
              <path
                d="M127 115 C132 126 134 141 135 153 C132 156 127 156 124 153 C120 142 116 128 114 115 C118 118 123 118 127 115 Z"
                {...regionProps('Forearms')}
              />
              {/* Sculpted Hands */}
              <path
                d="M25 155 C23 161 24 167 27 169 C30 168 33 163 34 155 Z"
                fill={`url(#${gradIds.fresh})`}
                stroke="var(--h-rule-strong)"
                strokeWidth="0.9"
              />
              <path
                d="M135 155 C137 161 136 167 133 169 C130 168 127 163 126 155 Z"
                fill={`url(#${gradIds.fresh})`}
                stroke="var(--h-rule-strong)"
                strokeWidth="0.9"
              />

              {/* Core (Rectus Abdominis + Oblique Taper) */}
              <path
                d="M55 86 C64 90 96 90 105 86 C104 103 101 120 99 132 C92 141 85 144 80 144 C75 144 68 141 61 132 C59 120 56 103 55 86 Z"
                {...regionProps('Core')}
              />
              {/* Chiseled Linea Alba & Ab Divisions */}
              <path
                d="M80 91 V138 M67 103 H93 M68 116 H92 M70 128 H90"
                fill="none"
                stroke="var(--h-canvas)"
                strokeWidth="0.8"
                opacity="0.45"
                className="pointer-events-none"
              />

              {/* Quadriceps (Sweeping Outer Sweep + Inner Teardrop VMO) */}
              <path
                d="M59 135 C51 150 49 175 54 198 C59 203 69 203 74 196 C77 180 78 159 79 146 C72 145 65 141 59 135 Z"
                {...regionProps('Quadriceps')}
              />
              <path
                d="M101 135 C109 150 111 175 106 198 C101 203 91 203 86 196 C83 180 82 159 81 146 C88 145 95 141 101 135 Z"
                {...regionProps('Quadriceps')}
              />

              {/* Calves & Lower Leg */}
              <path
                d="M55 204 C51 217 52 232 56 248 L67 248 C70 233 73 218 72 204 C66 207 60 207 55 204 Z"
                {...regionProps('Calves')}
              />
              <path
                d="M105 204 C109 217 108 232 104 248 L93 248 C90 233 87 218 88 204 C94 207 100 207 105 204 Z"
                {...regionProps('Calves')}
              />

              {/* Marble Statue Plinth Base */}
              <path
                d="M42 252 H118 M36 257 H124"
                stroke="var(--h-rule-strong)"
                strokeWidth="1.4"
                strokeLinecap="square"
              />
            </svg>
            <span className="font-mono text-[8.5px] font-bold uppercase tracking-[0.22em] text-[var(--h-muted)] mt-1">
              ANTERIOR
            </span>
          </div>

          {/* POSTERIOR (BACK) SCULPTED STATUE */}
          <div className="flex flex-col items-center">
            <svg
              viewBox="0 0 160 272"
              className="w-full max-w-[152px] h-auto select-none"
              aria-label="Posterior muscle recovery sculpture"
            >
              {statueDefs}

              {/* Classical Cranium */}
              <path
                d="M80 10 C89 10 94 17 93 27 C92 34 86 40 80 41 C74 40 68 34 67 27 C66 17 71 10 80 10 Z"
                fill={`url(#${gradIds.fresh})`}
                stroke="var(--h-rule-strong)"
                strokeWidth="1.15"
              />

              {/* Posterior Neck & Upper Traps */}
              <path
                d="M72 39 C72 45 65 50 56 54 L80 61 L104 54 C95 50 88 45 88 39 C85 42 75 42 72 39 Z"
                {...regionProps('Neck')}
              />

              {/* Rear Shoulders (Posterior Deltoids) */}
              <path
                d="M56 54 C45 55 37 62 35 74 C36 81 42 84 48 81 C51 73 55 64 59 57 Z"
                {...regionProps('Shoulders')}
              />
              <path
                d="M104 54 C115 55 123 62 125 74 C124 81 118 84 112 81 C109 73 105 64 101 57 Z"
                {...regionProps('Shoulders')}
              />

              {/* Sculpted V-Taper Back (Traps, Lats, Rhomboids, Erectors) */}
              <path
                d="M59 57 L80 62 L101 57 C109 67 111 81 106 96 C102 108 99 119 98 128 C90 131 70 131 62 128 C61 119 58 108 54 96 C49 81 51 67 59 57 Z"
                {...regionProps('Back')}
              />
              {/* Chiseled Spine Furrow & Scapulae */}
              <path
                d="M80 63 V127 M65 73 Q72 82 77 80 M95 73 Q88 82 83 80"
                fill="none"
                stroke="var(--h-canvas)"
                strokeWidth="0.9"
                opacity="0.45"
                className="pointer-events-none"
              />

              {/* Triceps (Horseshoe Upper Arms) */}
              <path
                d="M36 77 C32 88 31 102 33 114 C38 117 44 116 47 111 C49 100 50 89 48 82 C43 84 39 82 36 77 Z"
                {...regionProps('Triceps')}
              />
              <path
                d="M124 77 C128 88 129 102 127 114 C122 117 116 116 113 111 C111 100 110 89 112 82 C117 84 121 82 124 77 Z"
                {...regionProps('Triceps')}
              />

              {/* Forearms (Extensors) */}
              <path
                d="M33 115 C28 126 26 141 25 153 C28 156 33 156 36 153 C40 142 44 128 46 115 C42 118 37 118 33 115 Z"
                {...regionProps('Forearms')}
              />
              <path
                d="M127 115 C132 126 134 141 135 153 C132 156 127 156 124 153 C120 142 116 128 114 115 C118 118 123 118 127 115 Z"
                {...regionProps('Forearms')}
              />
              <path
                d="M25 155 C23 161 24 167 27 169 C30 168 33 163 34 155 Z"
                fill={`url(#${gradIds.fresh})`}
                stroke="var(--h-rule-strong)"
                strokeWidth="0.9"
              />
              <path
                d="M135 155 C137 161 136 167 133 169 C130 168 127 163 126 155 Z"
                fill={`url(#${gradIds.fresh})`}
                stroke="var(--h-rule-strong)"
                strokeWidth="0.9"
              />

              {/* Glutes (Sculpted Classical Contours) */}
              <path
                d="M61 129 C54 136 53 149 58 158 C65 162 74 161 79 156 L79 131 C73 131 66 130 61 129 Z"
                {...regionProps('Glutes')}
              />
              <path
                d="M99 129 C106 136 107 149 102 158 C95 162 86 161 81 156 L81 131 C87 131 94 130 99 129 Z"
                {...regionProps('Glutes')}
              />

              {/* Hamstrings */}
              <path
                d="M57 160 C52 174 52 189 56 201 C62 204 70 203 74 198 C77 186 78 171 78 159 C71 163 63 163 57 160 Z"
                {...regionProps('Hamstrings')}
              />
              <path
                d="M103 160 C108 174 108 189 104 201 C98 204 90 203 86 198 C83 186 82 171 82 159 C89 163 97 163 103 160 Z"
                {...regionProps('Hamstrings')}
              />

              {/* Diamond Calves (Gastrocnemius) */}
              <path
                d="M56 204 C50 216 51 229 57 248 L67 248 C70 232 74 218 72 204 C66 208 61 207 56 204 Z"
                {...regionProps('Calves')}
              />
              <path
                d="M104 204 C110 216 109 229 103 248 L93 248 C90 232 86 218 88 204 C94 208 99 207 104 204 Z"
                {...regionProps('Calves')}
              />

              {/* Marble Statue Plinth Base */}
              <path
                d="M42 252 H118 M36 257 H124"
                stroke="var(--h-rule-strong)"
                strokeWidth="1.4"
                strokeLinecap="square"
              />
            </svg>
            <span className="font-mono text-[8.5px] font-bold uppercase tracking-[0.22em] text-[var(--h-muted)] mt-1">
              POSTERIOR
            </span>
          </div>
        </div>

        {/* Interactive Muscle Quick Chips */}
        <div className="flex flex-wrap gap-1 pt-3.5 mt-3 border-t border-[var(--h-rule-soft)]">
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
                    : 'bg-[var(--h-canvas)] border-[var(--h-rule)] text-[var(--h-ink-body)] hover:border-[var(--h-accent)]',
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
        className="stone-slab border border-[var(--h-rule)] bg-[var(--h-surface)] p-3.5 space-y-2.5"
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
        <div className="h-1.5 w-full bg-[var(--h-band)] overflow-hidden">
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
          <p className="font-sans text-xs text-[var(--h-muted)] leading-snug">
            {activeInfo.recentSets72h > 0 ? (
              <>
                <strong className="text-[var(--h-ink)] font-semibold">
                  {formatHoursAgo(activeInfo.hoursSinceTrained)}
                </strong>{' '}
                ·{' '}
                <span className="font-mono text-[11px] tabular-nums">
                  {activeInfo.recentSets72h} sets ({formatVolume(activeInfo.recentVolume72h)})
                </span>{' '}
                in 72h
              </>
            ) : (
              <>
                <strong className="text-[var(--h-done-accent)] font-semibold">
                  Fully rested
                </strong>{' '}
                — ready for heavy work
              </>
            )}
          </p>

          {onStartMuscleLabour && (
            <button
              id="marble-forge-muscle-btn"
              type="button"
              onClick={() => {
                playForgeSound('forgeStart');
                triggerForgeHaptic('tap');
                onStartMuscleLabour(activeInfo.muscle);
              }}
              className="min-h-8 px-2.5 py-1 bg-[var(--h-accent)] hover:bg-[var(--h-accent-hover)] text-[var(--h-accent-ink)] font-mono text-[9.5px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer chamfer-sm shrink-0"
            >
              <ForgedAnvilIcon className="w-3.5 h-3.5 shrink-0" />
              Forge {activeInfo.muscle}
            </button>
          )}
        </div>
      </div>

      {/* Fresh Recommendation Footer */}
      {report.recommendedMuscles.length > 0 && report.recentLabours72h > 0 && (
        <p className="font-sans text-xs text-[var(--h-muted)]">
          Primed today:{' '}
          <strong className="font-mono text-[11px] uppercase tracking-wider text-[var(--h-ink)]">
            {report.recommendedMuscles.join(' · ')}
          </strong>
        </p>
      )}
    </section>
  );
}
