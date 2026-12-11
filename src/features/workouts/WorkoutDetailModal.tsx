import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import type { WorkoutSession } from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import {
  calculateExerciseVolume,
  calculateWorkoutVolume,
  countCompletedSets,
  formatVolume,
  formatWeight,
  formatWorkoutDate,
  formatWorkoutDuration,
  formatWorkoutTime,
} from '../../utils/workoutMath';

interface WorkoutDetailModalProps {
  workout: WorkoutSession | null;
  onClose: () => void;
  onDelete: (workoutId: string) => Promise<void>;
}

export function WorkoutDetailModal({
  workout,
  onClose,
  onDelete,
}: WorkoutDetailModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!workout) return null;

  const totalVolume = calculateWorkoutVolume(workout);
  const totalSets = countCompletedSets(workout);
  const timestamp = workout.finishedAt ?? workout.startedAt;

  const handleClose = () => {
    setConfirmingDelete(false);
    onClose();
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    await onDelete(workout.id);
    setDeleting(false);
    setConfirmingDelete(false);
    onClose();
  };

  return (
    <Modal
      id="workout-detail-modal"
      open={Boolean(workout)}
      onClose={handleClose}
      title={workout.title}
      subtitle={`${formatWorkoutDate(timestamp)} // ${formatWorkoutTime(timestamp)}`}
      footer={
        confirmingDelete ? (
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase text-[var(--h-danger-ink)] text-center">
              SHATTER THIS STELE INSCRIPTION PERMANENTLY?
            </p>
            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setConfirmingDelete(false)}
              >
                Preserve
              </Button>
              <Button
                id="confirm-delete-history-btn"
                variant="primary"
                className="flex-1"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? 'Shattering...' : 'Shatter Record'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <Button
              id="delete-history-workout-btn"
              variant="danger"
              onClick={() => setConfirmingDelete(true)}
            >
              <Trash2 className="w-4 h-4" />
              Shatter
            </Button>
            <Button variant="secondary" fullWidth onClick={handleClose}>
              Close
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-4">
        {/* Summary Telemetry Strip */}
        <div className="grid grid-cols-3 border border-[var(--h-rule)] divide-x divide-[var(--h-rule)] bg-[var(--h-surface)]">
          <div className="p-3">
            <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--h-muted)] block">
              FORGE TIME
            </span>
            <p className="font-condensed text-2xl font-extrabold text-[var(--h-ink)] tabular-nums leading-tight mt-0.5">
              {formatWorkoutDuration(workout.startedAt, workout.finishedAt)}
            </p>
          </div>
          <div className="p-3">
            <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--h-muted)] block">
              TONNAGE
            </span>
            <p className="font-condensed text-2xl font-extrabold text-[var(--h-accent)] tabular-nums leading-tight mt-0.5">
              {formatVolume(totalVolume)}
            </p>
          </div>
          <div className="p-3">
            <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--h-muted)] block">
              SETS
            </span>
            <p className="font-condensed text-2xl font-extrabold text-[var(--h-gold)] tabular-nums leading-tight mt-0.5">
              {totalSets}
            </p>
          </div>
        </div>

        {/* Notes */}
        {workout.notes && (
          <div className="border-l-2 border-l-[var(--h-gold)] bg-[var(--h-band)] px-3 py-2.5">
            <span className="block font-mono text-[9px] font-bold uppercase tracking-widest text-[var(--h-gold)] mb-1">
              CHAMPION&apos;S NOTES
            </span>
            <p className="font-mono text-xs text-[var(--h-ink-body)] leading-relaxed whitespace-pre-wrap">
              {workout.notes}
            </p>
          </div>
        )}

        {/* Exercises Breakdown */}
        <div className="space-y-3">
          {workout.exercises.map((exercise, exIdx) => {
            const exVol = calculateExerciseVolume(exercise);
            const normalNumbers = exercise.sets.reduce<number[]>((acc, s) => {
              const prev = acc.length > 0 ? acc[acc.length - 1] : 0;
              acc.push(s.setType === 'normal' ? prev + 1 : prev);
              return acc;
            }, []);

            return (
              <div
                key={exercise.id}
                className="border border-[var(--h-rule)] bg-[var(--h-surface)]"
              >
                <div className="px-3 py-2.5 border-b border-[var(--h-rule-soft)] bg-[var(--h-band)] flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <span className="font-mono text-[11px] font-extrabold text-[var(--h-accent)] tabular-nums shrink-0 mt-0.5">
                      {String(exIdx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className={getExerciseNameClass(exercise.exerciseName, 'compact')}>
                        {exercise.exerciseName}
                      </h3>
                      <p className="font-mono text-[10px] uppercase text-[var(--h-muted)] mt-0.5">
                        {exercise.primaryMuscle} / {exercise.equipment}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-[var(--h-gold)] tabular-nums shrink-0 mt-0.5">
                    {formatVolume(exVol)}
                  </span>
                </div>

                <div className="divide-y divide-[var(--h-rule-soft)]">
                  {exercise.sets.map((set, idx) => {
                    const label =
                      set.setType === 'warmup'
                        ? 'W'
                        : set.setType === 'drop'
                          ? 'D'
                          : String(normalNumbers[idx] ?? idx + 1);
                    const badgeColor =
                      set.setType === 'warmup'
                        ? 'text-[var(--h-gold)] bg-[var(--h-gold-bg)] border-[var(--h-gold-border)]'
                        : set.setType === 'drop'
                          ? 'text-[var(--h-accent)] bg-[var(--h-danger-bg)] border-[var(--h-accent)]'
                          : 'text-[var(--h-ink)] bg-[var(--h-surface)] border-[var(--h-rule-strong)]';

                    return (
                      <div
                        key={set.id}
                        className="flex items-center justify-between px-3 py-2 font-mono text-xs tabular-nums"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`h-6 w-6 border flex items-center justify-center text-[10px] font-extrabold ${badgeColor}`}
                          >
                            {label}
                          </span>
                          <span className="text-[var(--h-ink)] font-bold">
                            {formatWeight(set.weightKg)} KG × {set.reps ?? 0}
                          </span>
                        </div>
                        <span className="text-[var(--h-muted)]">
                          {formatVolume((set.weightKg ?? 0) * (set.reps ?? 0))}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
