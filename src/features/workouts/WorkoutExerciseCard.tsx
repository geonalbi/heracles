import { ArrowDown, ArrowUp, Link2, Plus, Timer, X } from 'lucide-react';
import { Button } from '../../components/Button';
import {
  LaurelMedalIcon,
  OlympianTorchIcon,
  OracleEyeIcon,
  SundialIcon,
} from '../../components/HeraclesIcons';
import type {
  LastExercisePerformance,
  SetEntry,
  WorkoutExercise,
} from '../../types/fitness';
import {
  getNextSetSuggestion,
  getRecommendedRestSec,
  type PlateauInfo,
} from '../../utils/exerciseProgression';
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
import { SetRow } from './SetRow';

interface WorkoutExerciseCardProps {
  index: number;
  exercise: WorkoutExercise;
  lastPerformance?: LastExercisePerformance;
  priorBest?: ExerciseHistoricalBest;
  plateau?: PlateauInfo | null;
  highlighted?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  prBadgesBySetId?: Map<string, SetPersonalRecordBadge>;
  willSetEarnPR?: (setId: string) => boolean;
  onAddSet: () => void;
  onAddWarmupRamp?: () => void;
  onQuickStartRest?: (seconds: number) => void;
  onToggleSuperset?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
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
  plateau,
  highlighted = false,
  canMoveUp = false,
  canMoveDown = false,
  prBadgesBySetId,
  willSetEarnPR,
  onAddSet,
  onAddWarmupRamp,
  onQuickStartRest,
  onToggleSuperset,
  onMoveUp,
  onMoveDown,
  onApplyPRTarget,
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

  const recommendedRestSec = getRecommendedRestSec(
    exercise.exerciseName,
    exercise.primaryMuscle,
    exercise.equipment,
  );
  const restLabel =
    recommendedRestSec % 60 === 0
      ? `${recommendedRestSec / 60}m`
      : `${recommendedRestSec}s`;

  const nextUncompletedIdx = exercise.sets.findIndex((s) => !s.completed);
  const nextSuggestion =
    nextUncompletedIdx >= 0
      ? getNextSetSuggestion(lastPerformance, nextUncompletedIdx, exercise.equipment)
      : null;

  const prTarget = computePRHunterTarget(
    exercise,
    priorBest,
    lastPerformance,
    exercisePRCount > 0,
  );

  const setNumbers = exercise.sets.reduce<number[]>((acc, set) => {
    const prevCount = acc.length > 0 ? acc[acc.length - 1] : 0;
    acc.push(set.setType === 'normal' ? prevCount + 1 : prevCount);
    return acc;
  }, []);

  return (
    <section
      data-exercise-card-id={exercise.id}
      className={[
        'bg-[var(--h-canvas)] py-4 relative transition-colors',
        exercise.supersetGroup ? 'border-l-[3px] border-l-[var(--h-gold)]' : '',
        highlighted ? 'animate-superset-pulse' : '',
      ].join(' ')}
    >
      {/* Clean Exercise Header */}
      <div className="safe-x pb-2.5 flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <span className="h-7 w-7 rounded-lg bg-[var(--h-accent-soft)] text-[var(--h-accent)] font-mono text-xs font-bold flex items-center justify-center tabular-nums shrink-0 mt-0.5">
            {index}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className={getExerciseNameClass(exercise.exerciseName, 'hero')}>
              {exercise.exerciseName}
            </h2>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-1 font-sans text-xs text-[var(--h-muted)]">
              <span>{exercise.primaryMuscle}</span>
              <span className="text-[var(--h-faint)]">·</span>
              <span>{exercise.equipment}</span>
              {completedCount > 0 && (
                <>
                  <span className="text-[var(--h-faint)]">·</span>
                  <span className="font-mono text-[11px] text-[var(--h-ink)] font-semibold tabular-nums">
                    {formatVolume(exerciseVolume)}
                  </span>
                </>
              )}
              {exercise.supersetGroup && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] text-[var(--h-gold)] font-mono text-[10px] font-bold">
                  <Link2 className="w-2.5 h-2.5 shrink-0" />
                  SS {exercise.supersetGroup}
                </span>
              )}
              {exercisePRCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] text-[var(--h-gold)] font-sans text-[10px] font-bold">
                  <LaurelMedalIcon className="w-3 h-3 shrink-0" />
                  {exercisePRCount === 1 ? 'PB' : `${exercisePRCount} PBs`}
                </span>
              )}
              {plateau && exercisePRCount === 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--h-accent-soft)] text-[var(--h-accent)] font-sans text-[10px] font-bold">
                  Same {plateau.streak}× · Add weight?
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {(onMoveUp || onMoveDown) && (canMoveUp || canMoveDown) && (
            <>
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={() => {
                  playForgeSound('click');
                  onMoveUp?.();
                }}
                aria-label={`Move ${exercise.exerciseName} up`}
                className="h-8 w-7 rounded-lg inline-flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-ink)] hover:bg-[var(--h-band)] disabled:opacity-25 active:scale-90 transition cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={() => {
                  playForgeSound('click');
                  onMoveDown?.();
                }}
                aria-label={`Move ${exercise.exerciseName} down`}
                className="h-8 w-7 rounded-lg inline-flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-ink)] hover:bg-[var(--h-band)] disabled:opacity-25 active:scale-90 transition cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              playForgeSound('remove');
              onRemoveExercise();
            }}
            aria-label={`Remove ${exercise.exerciseName} from workout`}
            className="h-8 w-8 rounded-full inline-flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-accent)] hover:bg-[var(--h-band)] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Previous Session Reference Bar + One-Tap Progressive Overload Chip */}
      {lastPerformance && (
        <div className="mx-5 mb-2 px-3 py-1.5 rounded-xl bg-[var(--h-band)] flex flex-wrap items-center justify-between gap-2 font-sans text-xs text-[var(--h-muted)]">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <SundialIcon className="w-3.5 h-3.5 text-[var(--h-muted)] shrink-0" />
            <span className="truncate">
              Last ({formatWorkoutDate(lastPerformance.workoutDate)}):{' '}
              <strong className="font-mono text-[11px] text-[var(--h-ink)] tabular-nums">
                {lastPerformance.sets
                  .slice(0, 3)
                  .map((s) => `${formatWeight(s.weightKg)}×${s.reps}`)
                  .join(', ')}
                {lastPerformance.sets.length > 3 ? '…' : ''}
              </strong>
            </span>
          </div>
          {nextSuggestion && nextUncompletedIdx >= 0 && (
            <button
              type="button"
              onClick={() => {
                playForgeSound('addPlate');
                const targetSet = exercise.sets[nextUncompletedIdx];
                if (targetSet) {
                  onUpdateSet(targetSet.id, {
                    weightKg: nextSuggestion.weightKg,
                    reps: nextSuggestion.reps,
                  });
                }
              }}
              className="px-2 py-0.5 rounded-lg bg-[var(--h-surface)] border border-[var(--h-rule-strong)] hover:border-[var(--h-gold-border)] font-mono text-[10px] font-bold text-[var(--h-ink)] tabular-nums cursor-pointer shrink-0 active:scale-95 transition"
            >
              Try {nextSuggestion.label}
            </button>
          )}
        </div>
      )}

      {/* Live PR Target Nudge */}
      {prTarget && !prTarget.alreadyCrushedToday && (
        <div
          data-pr-hunter-strip="true"
          className="mx-5 mb-2.5 px-3 py-2 rounded-xl border border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] flex items-center justify-between gap-2"
        >
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <OracleEyeIcon className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="font-sans text-[11px] font-semibold text-[var(--h-gold)] block leading-tight">
                PR Target · {prTarget.unlocksLabel}
              </span>
              <span className="font-mono text-xs font-bold text-[var(--h-ink)] tabular-nums leading-snug block break-words">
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
              className="min-h-8 px-3 py-1 rounded-lg bg-[var(--h-gold)] text-[#1a1308] font-sans text-xs font-semibold active:scale-95 transition-all cursor-pointer shrink-0"
            >
              Load
            </button>
          )}
        </div>
      )}

      {/* Clean Column Labels */}
      <div className="grid grid-cols-[44px_minmax(48px,1fr)_68px_60px_44px] items-center gap-1.5 safe-x pb-1.5 font-sans text-[11px] font-semibold text-[var(--h-muted)]">
        <span className="text-center">Set</span>
        <span className="text-center">Prev</span>
        <span className="text-center">kg</span>
        <span className="text-center">Reps</span>
        <span className="text-center">Done</span>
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

      {/* Set Controls: Add Set + Warmup + Smart Rest + Superset */}
      <div className="safe-x flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="md"
          sound="addPlate"
          className="flex-1 min-w-[110px]"
          onClick={onAddSet}
        >
          <Plus className="w-4 h-4" />
          Add Set
        </Button>

        {onAddWarmupRamp && (
          <button
            type="button"
            data-warmup-ramp-btn="true"
            onClick={() => {
              playForgeSound('addPlate');
              onAddWarmupRamp();
            }}
            title="Add 3 progressive warmup sets (50%, 70%, 85%)"
            aria-label={`Add warmup sets for ${exercise.exerciseName}`}
            className="min-h-11 px-3 rounded-xl border border-[var(--h-rule-strong)] bg-[var(--h-surface)] hover:border-[var(--h-gold-border)] hover:text-[var(--h-gold)] text-[var(--h-ink)] active:scale-95 transition-all font-sans text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <OlympianTorchIcon className="w-3.5 h-3.5 text-[var(--h-gold)]" />
            Warmup
          </button>
        )}

        {onQuickStartRest && (
          <button
            type="button"
            onClick={() => onQuickStartRest(recommendedRestSec)}
            title={`Start smart rest (${restLabel} recommended for ${exercise.exerciseName})`}
            aria-label={`Start ${restLabel} rest timer`}
            className="min-h-11 px-2.5 rounded-xl border border-[var(--h-rule-strong)] bg-[var(--h-surface)] hover:border-[var(--h-accent)] text-[var(--h-ink)] active:scale-95 transition-all font-mono text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Timer className="w-3.5 h-3.5 text-[var(--h-accent)]" />
            {restLabel}
          </button>
        )}

        {onToggleSuperset && (
          <button
            type="button"
            onClick={() => {
              playForgeSound('ironTap');
              onToggleSuperset();
            }}
            title="Link with next exercise as a Superset / Giant Set"
            aria-label={`Toggle superset for ${exercise.exerciseName}`}
            className={[
              'min-h-11 px-2.5 rounded-xl border active:scale-95 transition-all font-mono text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0',
              exercise.supersetGroup
                ? 'border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] text-[var(--h-gold)]'
                : 'border-[var(--h-rule-strong)] bg-[var(--h-surface)] text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            <Link2 className="w-3.5 h-3.5" />
            {exercise.supersetGroup ? exercise.supersetGroup : 'SS'}
          </button>
        )}
      </div>
    </section>
  );
}
