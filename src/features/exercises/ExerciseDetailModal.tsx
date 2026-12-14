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
      subtitle={`${exercise.primaryMuscle} // ${exercise.equipment}`}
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
                  Edit Trial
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
                ? 'Add to Active Labour'
                : 'Begin Labour with Trial'}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Sharp Metadata Stamps */}
        <div className="flex flex-wrap gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] text-[var(--h-ink)]">
            <Dumbbell className="w-3 h-3 text-[var(--h-accent)]" />
            {exercise.equipment}
          </span>
          <span className="px-2.5 py-1 bg-[var(--h-accent)] text-[var(--h-accent-ink)]">
            PRIMARY: {exercise.primaryMuscle}
          </span>
          {exercise.isCustom && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] text-[var(--h-gold)]">
              <Hammer className="w-3 h-3 shrink-0" />
              {exercise.forgerName
                ? `FORGED BY ${exercise.forgerName}${exercise.forgerUsername ? ` (@${exercise.forgerUsername})` : ''}`
                : exercise.forgerUsername
                  ? `FORGED BY @${exercise.forgerUsername}`
                  : 'COMMUNITY FORGED'}
            </span>
          )}
        </div>

        {/* Secondary Muscles */}
        {exercise.secondaryMuscles.length > 0 && (
          <div>
            <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] mb-1.5">
              SECONDARY ARMOR
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {exercise.secondaryMuscles.map((muscle) => (
                <span
                  key={muscle}
                  className="px-2.5 py-1 bg-[var(--h-surface)] border border-[var(--h-rule)] font-mono text-[10px] uppercase text-[var(--h-ink-body)]"
                >
                  {muscle}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Instructions */}
        <div>
          <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] mb-1.5">
            EXECUTION DOCTRINE
          </h3>
          <p className="text-sm text-[var(--h-ink-body)] leading-relaxed bg-[var(--h-surface)] border-l-2 border-l-[var(--h-accent)] border-y border-r border-[var(--h-rule)] p-3.5">
            {exercise.instructions}
          </p>
        </div>

        {/* Recent Performance */}
        <div>
          <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] mb-1.5 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-[var(--h-gold)]" />
            PRIOR FEAT
          </h3>
          {lastPerformance ? (
            <div className="bg-[var(--h-surface)] border border-[var(--h-rule)] p-3 space-y-2">
              <p className="font-mono text-[10px] uppercase text-[var(--h-muted)]">
                INSCRIBED {formatWorkoutDate(lastPerformance.workoutDate)}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {lastPerformance.sets.map((s, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-2.5 py-1.5 bg-[var(--h-band)] border border-[var(--h-rule-soft)] font-mono text-[11px] tabular-nums"
                  >
                    <span className="text-[var(--h-accent)] font-bold">
                      {s.setType === 'warmup'
                        ? 'W'
                        : s.setType === 'drop'
                          ? 'D'
                          : `0${idx + 1}`}
                    </span>
                    <span className="text-[var(--h-ink)] font-bold">
                      {formatWeight(s.weightKg)} KG × {s.reps}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="font-mono text-[11px] text-[var(--h-muted)] bg-[var(--h-surface)] border border-[var(--h-rule)] p-3">
              NO COMPLETED FEATS INSCRIBED YET.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
