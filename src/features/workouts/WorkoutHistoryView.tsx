import { ChevronRight, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import {
  CarvedSteleIcon,
  LaurelMedalIcon,
} from '../../components/HeraclesIcons';
import type { ChampionGender } from '../../types/auth';
import type { ExerciseItem, WorkoutSession } from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { buildHistoricalPRSummaryMap } from '../../utils/personalRecords';
import {
  calculateWorkoutVolume,
  countCompletedSets,
  formatVolume,
  formatWorkoutDate,
  formatWorkoutDuration,
  formatWorkoutTime,
} from '../../utils/workoutMath';
import { WorkoutDetailModal } from './WorkoutDetailModal';
import { WorkoutEditModal } from './WorkoutEditModal';

interface WorkoutHistoryViewProps {
  workouts: WorkoutSession[];
  exercises: ExerciseItem[];
  scopeId?: string;
  championName?: string;
  championEpithet?: string;
  gender?: ChampionGender;
  onUpdateWorkout: (updated: WorkoutSession) => Promise<boolean>;
  onDeleteWorkout: (workoutId: string) => Promise<void>;
  onCreateExercise: (exercise: ExerciseItem) => Promise<boolean>;
  onStartNewWorkout: () => void;
}

export function WorkoutHistoryView({
  workouts,
  exercises,
  scopeId = 'guest',
  championName,
  championEpithet,
  gender = 'neutral',
  onUpdateWorkout,
  onDeleteWorkout,
  onCreateExercise,
  onStartNewWorkout,
}: WorkoutHistoryViewProps) {
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(
    null,
  );
  const [editingWorkoutId, setEditingWorkoutId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(25);

  const selectedWorkout = useMemo(
    () =>
      selectedWorkoutId
        ? (workouts.find((w) => w.id === selectedWorkoutId) ?? null)
        : null,
    [workouts, selectedWorkoutId],
  );

  const editingWorkout = useMemo(
    () =>
      editingWorkoutId
        ? (workouts.find((w) => w.id === editingWorkoutId) ?? null)
        : null,
    [workouts, editingWorkoutId],
  );

  const prSummaryMap = useMemo(
    () => buildHistoricalPRSummaryMap(workouts),
    [workouts],
  );

  const lifetimeVolume = workouts.reduce(
    (sum, w) => sum + calculateWorkoutVolume(w),
    0,
  );

  const visibleWorkouts = workouts.slice(0, visibleCount);
  const remainingCount = Math.max(0, workouts.length - visibleWorkouts.length);

  return (
    <div className="pb-8">
      {/* Clean History Header */}
      <header className="px-4 pt-4 pb-3 border-b border-[var(--h-rule-soft)] bg-[var(--h-surface)]">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="font-sans text-xl font-bold tracking-[-0.015em] text-[var(--h-ink)] leading-tight">
            Workout History
          </h1>
          <span className="font-mono text-xs font-semibold text-[var(--h-muted)] tabular-nums">
            {workouts.length} {workouts.length === 1 ? 'workout' : 'workouts'}
          </span>
        </div>
        {workouts.length > 0 && (
          <p className="font-sans text-xs text-[var(--h-muted)] mt-1 tabular-nums">
            Total volume:{' '}
            <strong className="font-mono text-[var(--h-ink)]">
              {formatVolume(lifetimeVolume)}
            </strong>
          </p>
        )}
      </header>

      {workouts.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<CarvedSteleIcon className="w-6 h-6" />}
            title="No workouts logged yet"
            description="Finish your first workout to track duration, volume, and personal records here."
            action={
              <Button fullWidth onClick={onStartNewWorkout}>
                <Play className="w-4 h-4 fill-current" />
                Start First Workout
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div
            className="p-4 space-y-3"
            aria-label="Completed workouts list"
          >
            {visibleWorkouts.map((workout) => {
              const volume = calculateWorkoutVolume(workout);
              const completedSets = countCompletedSets(workout);
              const timestamp = workout.finishedAt ?? workout.startedAt;
              const prSummary = prSummaryMap.get(workout.id);

              return (
                <article
                  key={workout.id}
                  className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] hover:border-[var(--h-rule-strong)] transition-colors overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedWorkoutId(workout.id)}
                    className="w-full text-left p-4 space-y-3 cursor-pointer"
                  >
                    {/* Top Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h2 className="font-sans text-base font-bold text-[var(--h-ink)] leading-snug break-words [overflow-wrap:anywhere]">
                          {workout.title}
                        </h2>
                        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-1">
                          <p className="font-mono text-[11px] text-[var(--h-muted)]">
                            {formatWorkoutDate(timestamp)} ·{' '}
                            {formatWorkoutTime(timestamp)}
                          </p>
                          {prSummary && prSummary.totalMedals > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--h-gold-bg)] text-[var(--h-gold)] font-sans text-[10px] font-bold tabular-nums">
                              <LaurelMedalIcon className="w-3 h-3 shrink-0" />
                              {prSummary.totalMedals}{' '}
                              {prSummary.brokenCount > 0
                                ? prSummary.totalMedals === 1
                                  ? 'PR'
                                  : 'PRs'
                                : prSummary.totalMedals === 1
                                  ? 'PB'
                                  : 'PBs'}
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[var(--h-faint)] mt-1 shrink-0" />
                    </div>

                    {/* Clean Metrics Strip */}
                    <div className="grid grid-cols-3 rounded-xl bg-[var(--h-band)] divide-x divide-[var(--h-rule-soft)] tabular-nums">
                      <div className="px-3 py-2">
                        <span className="font-sans text-[10.5px] text-[var(--h-muted)] block">
                          Duration
                        </span>
                        <span className="font-mono text-xs font-bold text-[var(--h-ink)]">
                          {formatWorkoutDuration(
                            workout.startedAt,
                            workout.finishedAt,
                          )}
                        </span>
                      </div>
                      <div className="px-3 py-2">
                        <span className="font-sans text-[10.5px] text-[var(--h-muted)] block">
                          Volume
                        </span>
                        <span className="font-mono text-xs font-bold text-[var(--h-ink)]">
                          {formatVolume(volume)}
                        </span>
                      </div>
                      <div className="px-3 py-2">
                        <span className="font-sans text-[10.5px] text-[var(--h-muted)] block">
                          Sets
                        </span>
                        <span className="font-mono text-xs font-bold text-[var(--h-ink)]">
                          {completedSets}
                        </span>
                      </div>
                    </div>

                    {/* Movement Summary Lines */}
                    <div className="space-y-1.5 pt-0.5">
                      {workout.exercises.slice(0, 4).map((ex) => (
                        <div
                          key={ex.id}
                          className="flex items-start justify-between gap-2.5"
                        >
                          <div className="flex items-baseline gap-1.5 min-w-0 flex-1">
                            <span className="font-mono text-xs text-[var(--h-muted)] tabular-nums font-semibold shrink-0">
                              {ex.sets.length}×
                            </span>
                            <span
                              className={getExerciseNameClass(
                                ex.exerciseName,
                                'compact',
                              )}
                            >
                              {ex.exerciseName}
                            </span>
                          </div>
                          <span className="font-sans text-[11px] text-[var(--h-muted)] shrink-0 mt-0.5">
                            {ex.primaryMuscle}
                          </span>
                        </div>
                      ))}
                      {workout.exercises.length > 4 && (
                        <p className="font-sans text-xs text-[var(--h-muted)] pt-0.5">
                          +{workout.exercises.length - 4} more exercises
                        </p>
                      )}
                    </div>
                  </button>
                </article>
              );
            })}
          </div>

          {remainingCount > 0 && (
            <div className="px-4 pt-1">
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => setVisibleCount((c) => c + 25)}
              >
                Show {Math.min(25, remainingCount)} More ({remainingCount} remaining)
              </Button>
            </div>
          )}
        </>
      )}

      <WorkoutDetailModal
        workout={editingWorkout ? null : selectedWorkout}
        prSummary={
          selectedWorkout ? prSummaryMap.get(selectedWorkout.id) : undefined
        }
        scopeId={scopeId}
        championName={championName}
        championEpithet={championEpithet}
        gender={gender}
        onClose={() => setSelectedWorkoutId(null)}
        onEdit={
          selectedWorkout
            ? () => setEditingWorkoutId(selectedWorkout.id)
            : undefined
        }
        onDelete={onDeleteWorkout}
      />

      {editingWorkout && (
        <WorkoutEditModal
          key={editingWorkout.id}
          workout={editingWorkout}
          allWorkouts={workouts}
          exercises={exercises}
          gender={gender}
          onClose={() => setEditingWorkoutId(null)}
          onSave={onUpdateWorkout}
          onCreateExercise={onCreateExercise}
        />
      )}
    </div>
  );
}
