import { History, Medal, Plus, X } from 'lucide-react';
import { Button } from '../../components/Button';
import type {
  LastExercisePerformance,
  SetEntry,
  WorkoutExercise,
} from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { playForgeSound } from '../../utils/forgeAudio';
import type { SetPersonalRecordBadge } from '../../utils/personalRecords';
import {
  calculateExerciseVolume,
  formatVolume,
  formatWeight,
  formatWorkoutDate,
} from '../../utils/workoutMath';
import { SetRow } from './SetRow';

interface WorkoutExerciseCardProps {
  index: number;
  exercise: WorkoutExercise;
  lastPerformance?: LastExercisePerformance;
  prBadgesBySetId?: Map<string, SetPersonalRecordBadge>;
  willSetEarnPR?: (setId: string) => boolean;
  onAddSet: () => void;
  onUpdateSet: (setId: string, patch: Partial<SetEntry>) => void;
  onToggleSetComplete: (setId: string) => void;
  onDeleteSet: (setId: string) => void;
  onRemoveExercise: () => void;
}

export function WorkoutExerciseCard({
  index,
  exercise,
  lastPerformance,
  prBadgesBySetId,
  willSetEarnPR,
  onAddSet,
  onUpdateSet,
  onToggleSetComplete,
  onDeleteSet,
  onRemoveExercise,
}: WorkoutExerciseCardProps) {
  const exerciseVolume = calculateExerciseVolume(exercise);
  const completedCount = exercise.sets.filter((s) => s.completed).length;
  const exercisePRCount = prBadgesBySetId
    ? exercise.sets.filter((s) => s.completed && prBadgesBySetId.has(s.id)).length
    : 0;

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
                  <Medal className="w-3 h-3 shrink-0" />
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
        <div className="mx-5 mb-2.5 px-2.5 py-1.5 border-l-2 border-l-[var(--h-gold)] bg-[var(--h-band)] flex items-center gap-2 font-mono text-[10px] text-[var(--h-muted)]">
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

      {/* Add Set Strip */}
      <div className="safe-x">
        <Button
          variant="secondary"
          size="md"
          sound="addPlate"
          fullWidth
          onClick={onAddSet}
        >
          <Plus className="w-3.5 h-3.5" />
          Add Set
        </Button>
      </div>
    </section>
  );
}
