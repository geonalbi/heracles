import { Crosshair, Flame, History, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import { IronPlatesIcon, LaurelMedalIcon } from '../../components/HeraclesIcons';
import type {
  LastExercisePerformance,
  SetEntry,
  WorkoutExercise,
} from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { playForgeSound } from '../../utils/forgeAudio';
import type {
  ExerciseHistoricalBest,
  SetPersonalRecordBadge,
} from '../../utils/personalRecords';
import { computePRHunterTarget } from '../../utils/prHunter';
import {
  calculateExerciseVolume,
  formatVolume,
  formatWeight,
  formatWorkoutDate,
} from '../../utils/workoutMath';
import { PlateCalculatorModal } from './PlateCalculatorModal';
import { SetRow } from './SetRow';

interface WorkoutExerciseCardProps {
  index: number;
  exercise: WorkoutExercise;
  lastPerformance?: LastExercisePerformance;
  priorBest?: ExerciseHistoricalBest;
  prBadgesBySetId?: Map<string, SetPersonalRecordBadge>;
  willSetEarnPR?: (setId: string) => boolean;
  onAddSet: () => void;
  onAddWarmupRamp?: () => void;
  onApplyPRTarget?: (weightKg: number, reps: number) => void;
  onUpdateSet: (setId: string, patch: Partial<SetEntry>) => void;
  onToggleSetComplete: (setId: string) => void;
  onDeleteSet: (setId: string) => void;
  onRemoveExercise: () => void;
}

export function WorkoutExerciseCard({
  index,
  exercise,
  lastPerformance,
  priorBest,
  prBadgesBySetId,
  willSetEarnPR,
  onAddSet,
  onAddWarmupRamp,
  onApplyPRTarget,
  onUpdateSet,
  onToggleSetComplete,
  onDeleteSet,
  onRemoveExercise,
}: WorkoutExerciseCardProps) {
  const [plateCalcOpen, setPlateCalcOpen] = useState(false);

  const exerciseVolume = calculateExerciseVolume(exercise);
  const completedCount = exercise.sets.filter((s) => s.completed).length;
  const exercisePRCount = prBadgesBySetId
    ? exercise.sets.filter((s) => s.completed && prBadgesBySetId.has(s.id)).length
    : 0;

  const prTarget = computePRHunterTarget(
    exercise,
    priorBest,
    lastPerformance,
    exercisePRCount > 0,
  );

  const suggestedPlateWeight =
    exercise.sets.reduce((max, s) => Math.max(max, s.weightKg ?? 0), 0) ||
    lastPerformance?.sets[0]?.weightKg ||
    priorBest?.bestWeightKg ||
    60;

  const setNumbers = exercise.sets.reduce<number[]>((acc, set) => {
    const prevCount = acc.length > 0 ? acc[acc.length - 1] : 0;
    acc.push(set.setType === 'normal' ? prevCount + 1 : prevCount);
    return acc;
  }, []);

  return (
    <section className="bg-[var(--h-canvas)] py-4">
      {/* Ruled Exercise Header with Editorial Index */}
      <div className="safe-x pb-2.5 flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <span className="font-condensed text-2xl sm:text-3xl font-extrabold text-[var(--h-accent)] leading-none tabular-nums shrink-0 mt-0.5">
            {String(index).padStart(2, '0')}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className={getExerciseNameClass(exercise.exerciseName, 'hero')}>
              {exercise.exerciseName}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 font-mono text-[10px] uppercase tracking-wider text-[var(--h-muted)]">
              <span>{exercise.primaryMuscle}</span>
              <span className="text-[var(--h-faint)]">/</span>
              <span>{exercise.equipment}</span>
              {completedCount > 0 && (
                <>
                  <span className="text-[var(--h-faint)]">/</span>
                  <span className="text-[var(--h-gold)] font-bold tabular-nums">
                    {formatVolume(exerciseVolume)}
                  </span>
                </>
              )}
              {exercisePRCount > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] text-[var(--h-gold)] text-[9px] font-extrabold">
                  <LaurelMedalIcon className="w-3.5 h-3.5 shrink-0" />
                  {exercisePRCount === 1 ? 'PB' : `${exercisePRCount} PBs`}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playForgeSound('remove');
            onRemoveExercise();
          }}
          aria-label={`Remove ${exercise.exerciseName} from workout`}
          className="h-11 min-w-11 px-2 border border-transparent hover:border-[var(--h-rule-strong)] inline-flex items-center justify-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-muted)] hover:text-[var(--h-ink)] hover:bg-[var(--h-hover)] active:scale-95 transition-all cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
          <span className="sr-only sm:not-sr-only">Remove</span>
        </button>
      </div>

      {/* Previous Session Reference Bar */}
      {lastPerformance && (
        <div className="mx-5 mb-2 px-2.5 py-1.5 border-l-2 border-l-[var(--h-gold)] bg-[var(--h-band)] flex items-center gap-2 font-mono text-[10px] text-[var(--h-muted)]">
          <History className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
          <span className="truncate">
            PREV ({formatWorkoutDate(lastPerformance.workoutDate)}):{' '}
            <strong className="text-[var(--h-ink)] tabular-nums">
              {lastPerformance.sets
                .slice(0, 3)
                .map((s) => `${formatWeight(s.weightKg)}×${s.reps}`)
                .join(', ')}
              {lastPerformance.sets.length > 3 ? '…' : ''}
            </strong>
          </span>
        </div>
      )}

      {/* Live PR Hunter Target Nudge */}
      {prTarget && !prTarget.alreadyCrushedToday && (
        <div
          data-pr-hunter-strip="true"
          className="mx-5 mb-2.5 px-2.5 py-2 border border-dashed border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] flex items-center justify-between gap-2"
        >
          <div className="flex items-start gap-1.5 min-w-0 flex-1">
            <Crosshair className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="font-mono text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-[var(--h-gold)] block leading-tight">
                PR HUNTER → {prTarget.unlocksLabel}
              </span>
              <span className="font-mono text-[10.5px] font-extrabold text-[var(--h-ink)] tabular-nums leading-snug block break-words">
                {prTarget.headline}
              </span>
            </div>
          </div>
          {onApplyPRTarget && (
            <button
              type="button"
              data-pr-hunter-load-btn="true"
              onClick={() => {
                playForgeSound('addPlate');
                onApplyPRTarget(
                  prTarget.suggestedWeightKg,
                  prTarget.suggestedReps,
                );
              }}
              className="min-h-8 px-2 py-1 bg-[var(--h-gold)] text-[#1a1308] font-mono text-[9px] font-extrabold uppercase tracking-wider active:scale-95 transition-all cursor-pointer shrink-0"
            >
              Load
            </button>
          )}
        </div>
      )}

      {/* Telemetry Table Header */}
      <div className="grid grid-cols-[44px_minmax(48px,1fr)_68px_60px_44px] items-center gap-1.5 safe-x pb-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)]">
        <span className="text-center">SET</span>
        <span className="text-center">PREV</span>
        <span className="text-center">KG</span>
        <span className="text-center">REPS</span>
        <span className="text-center">OK</span>
      </div>

      {/* Set Rows */}
      <div className="px-3 pb-2.5 space-y-1">
        {exercise.sets.map((set, idx) => {
          const previousSet = lastPerformance?.sets[idx];
          return (
            <SetRow
              key={set.id}
              set={set}
              normalSetNumber={setNumbers[idx] ?? 1}
              previousSet={previousSet}
              canDelete={exercise.sets.length > 1}
              prBadge={prBadgesBySetId?.get(set.id)}
              willEarnPR={willSetEarnPR ? willSetEarnPR(set.id) : false}
              onUpdate={(patch) => onUpdateSet(set.id, patch)}
              onToggleComplete={() => onToggleSetComplete(set.id)}
              onDelete={() => onDeleteSet(set.id)}
            />
          );
        })}
      </div>

      {/* Tactical Set Controls: Add Set + Plate Loader + Warmup Ramp */}
      <div className="safe-x flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="md"
          sound="addPlate"
          className="flex-1"
          onClick={onAddSet}
        >
          <Plus className="w-3.5 h-3.5" />
          Add Set
        </Button>

        <button
          type="button"
          data-plate-calc-btn="true"
          onClick={() => {
            playForgeSound('click');
            setPlateCalcOpen(true);
          }}
          title="Olympic barbell plate loader"
          aria-label={`Open plate calculator for ${exercise.exerciseName}`}
          className="min-h-11 px-2.5 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] hover:border-[var(--h-accent)] hover:text-[var(--h-accent)] active:scale-95 transition-all font-mono text-[10px] font-extrabold uppercase tracking-wider text-[var(--h-ink)] inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <IronPlatesIcon className="w-4 h-4 text-[var(--h-accent)]" />
          Plates
        </button>

        {onAddWarmupRamp && (
          <button
            type="button"
            data-warmup-ramp-btn="true"
            onClick={() => {
              playForgeSound('addPlate');
              onAddWarmupRamp();
            }}
            title="Prepend 3 progressive warmup sets (50%, 70%, 85%)"
            aria-label={`Add warmup ramp for ${exercise.exerciseName}`}
            className="min-h-11 px-2.5 border border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] hover:border-[var(--h-gold)] text-[var(--h-gold)] active:scale-95 transition-all font-mono text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Flame className="w-3.5 h-3.5" />
            Ramp
          </button>
        )}
      </div>

      {plateCalcOpen && (
        <PlateCalculatorModal
          open
          onClose={() => setPlateCalcOpen(false)}
          initialWeightKg={suggestedPlateWeight}
          exerciseName={exercise.exerciseName}
        />
      )}
    </section>
  );
}
