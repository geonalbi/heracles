import { Dumbbell, Hammer, History, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import type { ExerciseItem, LastExercisePerformance } from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { formatWeight, formatWorkoutDate } from '../../utils/workoutMath';

interface ExerciseDetailModalProps {
  exercise: ExerciseItem | null;
  lastPerformance?: LastExercisePerformance;
  hasActiveWorkout: boolean;
  onClose: () => void;
  onAddToWorkout?: (exercise: ExerciseItem) => void;
  onEditCustom?: (exercise: ExerciseItem) => void;
  onDeleteCustom?: (exerciseId: string) => Promise<void>;
}

export function ExerciseDetailModal({
  exercise,
  lastPerformance,
  hasActiveWorkout,
  onClose,
  onAddToWorkout,
  onEditCustom,
  onDeleteCustom,
}: ExerciseDetailModalProps) {
  if (!exercise) return null;

  return (
    <Modal
      id="exercise-detail-modal"
      open={Boolean(exercise)}
      onClose={onClose}
      title={exercise.name}
      titleClassName={getExerciseNameClass(exercise.name, 'hero')}
      subtitle={`${exercise.primaryMuscle} · ${exercise.equipment}`}
      footer={
        <div className="space-y-2">
          {exercise.isCustom && (onEditCustom || onDeleteCustom) && (
            <div className="flex items-center gap-2">
              {onEditCustom && (
                <Button
                  id="edit-custom-exercise-btn"
                  variant="secondary"
                  size="md"
                  className="flex-1"
                  onClick={() => {
                    onEditCustom(exercise);
                    onClose();
                  }}
                  aria-label={`Edit custom exercise ${exercise.name}`}
                >
                  <Pencil className="w-4 h-4 text-[var(--h-accent)]" />
                  Edit Exercise
                </Button>
              )}
              {onDeleteCustom && (
                <Button
                  id="delete-custom-exercise-btn"
                  variant="danger"
                  size="md"
                  className="flex-1"
                  onClick={async () => {
                    await onDeleteCustom(exercise.id);
                    onClose();
                  }}
                  aria-label={`Delete custom exercise ${exercise.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </Button>
              )}
            </div>
          )}
          {onAddToWorkout && (
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                onAddToWorkout(exercise);
                onClose();
              }}
            >
              <Plus className="w-4 h-4" />
              {hasActiveWorkout
                ? 'Add to Active Workout'
                : 'Start Workout with Exercise'}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Clean Metadata Pills */}
        <div className="flex flex-wrap gap-1.5 font-sans text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--h-band)] text-[var(--h-ink)]">
            <Dumbbell className="w-3.5 h-3.5 text-[var(--h-muted)]" />
            {exercise.equipment}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[var(--h-accent-soft)] text-[var(--h-accent)] font-semibold">
            {exercise.primaryMuscle}
          </span>
          {exercise.isCustom && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--h-gold-bg)] text-[var(--h-gold)] font-semibold">
              <Hammer className="w-3 h-3 shrink-0" />
              {exercise.forgerName
                ? `Created by ${exercise.forgerName}${exercise.forgerUsername ? ` (@${exercise.forgerUsername})` : ''}`
                : exercise.forgerUsername
                  ? `Created by @${exercise.forgerUsername}`
                  : 'Custom Exercise'}
            </span>
          )}
        </div>

        {/* Secondary Muscles */}
        {exercise.secondaryMuscles.length > 0 && (
          <div>
            <h3 className="font-sans text-xs font-semibold text-[var(--h-muted)] mb-1.5">
              Secondary muscles
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {exercise.secondaryMuscles.map((muscle) => (
                <span
                  key={muscle}
                  className="px-2.5 py-1 rounded-full bg-[var(--h-surface)] border border-[var(--h-rule)] font-sans text-xs text-[var(--h-ink-body)]"
                >
                  {muscle}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Instructions */}
        <div>
          <h3 className="font-sans text-xs font-semibold text-[var(--h-muted)] mb-1.5">
            Instructions
          </h3>
          <p className="font-sans text-sm text-[var(--h-ink-body)] leading-relaxed bg-[var(--h-surface)] rounded-2xl border border-[var(--h-rule)] p-3.5">
            {exercise.instructions}
          </p>
        </div>

        {/* Recent Performance */}
        <div>
          <h3 className="font-sans text-xs font-semibold text-[var(--h-muted)] mb-1.5 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-[var(--h-muted)]" />
            Last time
          </h3>
          {lastPerformance ? (
            <div className="rounded-2xl bg-[var(--h-surface)] border border-[var(--h-rule)] p-3.5 space-y-2">
              <p className="font-sans text-xs text-[var(--h-muted)]">
                {formatWorkoutDate(lastPerformance.workoutDate)}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {lastPerformance.sets.map((s, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[var(--h-band)] font-mono text-xs tabular-nums"
                  >
                    <span className="text-[var(--h-muted)] font-semibold">
                      {s.setType === 'warmup'
                        ? 'W'
                        : s.setType === 'drop'
                          ? 'D'
                          : idx + 1}
                    </span>
                    <span className="text-[var(--h-ink)] font-bold">
                      {formatWeight(s.weightKg)} kg × {s.reps}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="font-sans text-xs text-[var(--h-muted)] rounded-2xl bg-[var(--h-surface)] border border-[var(--h-rule)] p-3.5">
              No sets logged for this exercise yet.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
