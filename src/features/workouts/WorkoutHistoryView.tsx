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
      {/* Editorial Stele Masthead */}
      <header className="px-4 pt-4 pb-3 border-b border-[var(--h-rule)] bg-[var(--h-surface)]">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--h-accent)]">
          <CarvedSteleIcon className="w-3.5 h-3.5 shrink-0" />
          STELE · INSCRIBED DEEDS
        </span>
        <div className="flex items-end justify-between gap-2 mt-1">
          <h1 className="font-display text-2xl font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] leading-none">
            Labours Archive
          </h1>
          <span className="font-mono text-[10px] font-bold uppercase text-[var(--h-gold)] tabular-nums">
            {workouts.length} {workouts.length === 1 ? 'LABOUR' : 'LABOURS'}
          </span>
        </div>
        {workouts.length > 0 && (
          <p className="font-mono text-[10px] text-[var(--h-muted)] mt-1.5 tabular-nums uppercase">
            WEIGHT OF THE WORLD:{' '}
            <strong className="text-[var(--h-ink)]">
              {formatVolume(lifetimeVolume)}
            </strong>
          </p>
        )}
      </header>

      {workouts.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<CarvedSteleIcon className="w-6 h-6" />}
            title="Stele Uncarved"
            description="Seal your first labour to inscribe your tonnage, forge time, and trials into history."
            action={
              <Button fullWidth onClick={onStartNewWorkout}>
                <Play className="w-4 h-4 fill-current" />
                Begin First Labour
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div
            className="divide-y divide-[var(--h-rule)]"
            aria-label="Completed workouts list"
          >
            {visibleWorkouts.map((workout, idx) => {
              const volume = calculateWorkoutVolume(workout);
              const completedSets = countCompletedSets(workout);
              const timestamp = workout.finishedAt ?? workout.startedAt;
              const prSummary = prSummaryMap.get(workout.id);

              return (
                <article
                  key={workout.id}
                  className="bg-[var(--h-canvas)] hover:bg-[var(--h-hover)] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedWorkoutId(workout.id)}
                    className="w-full text-left px-4 py-4 space-y-2.5 cursor-pointer"
                  >
                    {/* Top Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="font-mono text-[11px] font-bold text-[var(--h-accent)] tabular-nums mt-0.5 shrink-0">
                          #{String(workouts.length - idx).padStart(3, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h2 className="font-display text-base font-extrabold uppercase tracking-[0.02em] text-[var(--h-ink)] leading-snug break-words [overflow-wrap:anywhere]">
                            {workout.title}
                          </h2>
                          <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-0.5">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--h-muted)]">
                              {formatWorkoutDate(timestamp)} ·{' '}
                              {formatWorkoutTime(timestamp)}
                            </p>
                            {prSummary && prSummary.totalMedals > 0 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] font-mono text-[9px] font-extrabold uppercase text-[var(--h-gold)] tabular-nums">
                                <LaurelMedalIcon className="w-3.5 h-3.5 shrink-0" />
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
                      </div>
                      <ChevronRight className="w-4 h-4 text-[var(--h-muted)] mt-1 shrink-0" />
                    </div>

                    {/* Ruled Metrics Strip */}
                    <div className="grid grid-cols-3 border border-[var(--h-rule-soft)] divide-x divide-[var(--h-rule-soft)] bg-[var(--h-surface)] font-mono text-[11px] tabular-nums">
                      <div className="px-2.5 py-1.5">
                        <span className="text-[9px] text-[var(--h-muted)] block">
                          TIME
                        </span>
                        <span className="font-bold text-[var(--h-ink)]">
                          {formatWorkoutDuration(
                            workout.startedAt,
                            workout.finishedAt,
                          )}
                        </span>
                      </div>
                      <div className="px-2.5 py-1.5">
                        <span className="text-[9px] text-[var(--h-muted)] block">
                          TONNAGE
                        </span>
                        <span className="font-bold text-[var(--h-accent)]">
                          {formatVolume(volume)}
                        </span>
                      </div>
                      <div className="px-2.5 py-1.5">
                        <span className="text-[9px] text-[var(--h-muted)] block">
                          SETS
                        </span>
                        <span className="font-bold text-[var(--h-gold)]">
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
                            <span className="font-mono text-[10px] text-[var(--h-accent)] tabular-nums font-bold shrink-0">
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
                          <span className="font-mono text-[9px] uppercase text-[var(--h-muted)] shrink-0 mt-0.5">
                            {ex.primaryMuscle}
                          </span>
                        </div>
                      ))}
                      {workout.exercises.length > 4 && (
                        <p className="font-mono text-[10px] text-[var(--h-muted)] uppercase pt-0.5">
                          +{workout.exercises.length - 4} MORE TRIALS
                        </p>
                      )}
                    </div>
                  </button>
                </article>
              );
            })}
          </div>

          {remainingCount > 0 && (
            <div className="px-4 pt-4">
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => setVisibleCount((c) => c + 25)}
              >
                Reveal {Math.min(25, remainingCount)} More Labours (
                {remainingCount} Remaining)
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
