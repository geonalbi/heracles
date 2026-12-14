import {
  Check,
  Dices,
  Medal,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import type { ChampionGender } from '../../types/auth';
import type {
  ExerciseItem,
  SetEntry,
  SetType,
  WorkoutExercise,
  WorkoutSession,
} from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { playForgeSound } from '../../utils/forgeAudio';
import { generateWorkoutTitle } from '../../utils/mythicTitles';
import { evaluateSessionPRs } from '../../utils/personalRecords';
import {
  calculateExerciseVolume,
  calculateWorkoutVolume,
  countCompletedSets,
  createId,
  formatVolume,
  formatWorkoutDate,
  formatWorkoutTime,
  isSetValidForCompletion,
} from '../../utils/workoutMath';
import { ExercisePickerModal } from '../exercises/ExercisePickerModal';

interface WorkoutEditModalProps {
  workout: WorkoutSession;
  allWorkouts: WorkoutSession[];
  exercises: ExerciseItem[];
  gender?: ChampionGender;
  onClose: () => void;
  onSave: (updated: WorkoutSession) => Promise<boolean>;
  onCreateExercise: (exercise: ExerciseItem) => Promise<boolean>;
}

const SET_TYPE_CYCLE: SetType[] = ['normal', 'warmup', 'drop'];

function cloneWorkout(session: WorkoutSession): WorkoutSession {
  return {
    ...session,
    exercises: session.exercises.map((ex) => ({
      ...ex,
      sets: ex.sets.map((s) => ({ ...s })),
    })),
  };
}

export function WorkoutEditModal({
  workout,
  allWorkouts,
  exercises,
  gender = 'neutral',
  onClose,
  onSave,
  onCreateExercise,
}: WorkoutEditModalProps) {
  const [draft, setDraft] = useState<WorkoutSession>(() => cloneWorkout(workout));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [titleSeed, setTitleSeed] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const workoutTimestamp = workout.finishedAt ?? workout.startedAt;

  // Prior workouts completed chronologically BEFORE this carved session,
  // matching buildHistoricalPRSummaryMap so live PR medals are 100% accurate.
  const priorWorkouts = useMemo(
    () =>
      allWorkouts.filter(
        (w) =>
          w.id !== workout.id &&
          w.finishedAt !== null &&
          (w.finishedAt ?? w.startedAt) < workoutTimestamp,
      ),
    [allWorkouts, workout.id, workoutTimestamp],
  );

  const livePRSummary = useMemo(
    () => evaluateSessionPRs(draft, priorWorkouts),
    [draft, priorWorkouts],
  );

  const liveVolume = calculateWorkoutVolume(draft);
  const liveSets = countCompletedSets(draft);

  const alreadyAddedIds = useMemo(
    () => new Set(draft.exercises.map((e) => e.exerciseId)),
    [draft.exercises],
  );

  const updateExercise = (
    workoutExerciseId: string,
    updater: (ex: WorkoutExercise) => WorkoutExercise,
  ) => {
    setError(null);
    setDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) =>
        ex.id === workoutExerciseId ? updater(ex) : ex,
      ),
    }));
  };

  const handleSetFieldChange = (
    workoutExerciseId: string,
    setId: string,
    field: 'weightKg' | 'reps',
    rawValue: string,
  ) => {
    const trimmed = rawValue.trim();
    let parsed: number | null = null;
    if (trimmed !== '') {
      const n =
        field === 'weightKg'
          ? Number.parseFloat(trimmed)
          : Number.parseInt(trimmed, 10);
      if (Number.isFinite(n) && n >= 0) {
        parsed = n;
      } else {
        return;
      }
    }

    updateExercise(workoutExerciseId, (ex) => ({
      ...ex,
      sets: ex.sets.map((s) => {
        if (s.id !== setId) return s;
        const next: SetEntry = {
          ...s,
          [field]: parsed,
        };
        return {
          ...next,
          completed: isSetValidForCompletion(next),
        };
      }),
    }));
  };

  const handleCycleSetType = (workoutExerciseId: string, setId: string) => {
    playForgeSound('ironTap');
    updateExercise(workoutExerciseId, (ex) => ({
      ...ex,
      sets: ex.sets.map((s) => {
        if (s.id !== setId) return s;
        const nextIdx =
          (SET_TYPE_CYCLE.indexOf(s.setType) + 1) % SET_TYPE_CYCLE.length;
        return { ...s, setType: SET_TYPE_CYCLE[nextIdx] };
      }),
    }));
  };

  const handleAddSet = (workoutExerciseId: string) => {
    playForgeSound('click');
    updateExercise(workoutExerciseId, (ex) => {
      const last = ex.sets[ex.sets.length - 1];
      const newSet: SetEntry = {
        id: createId('set'),
        weightKg: last?.weightKg ?? 0,
        reps: last?.reps ?? 10,
        completed: true,
        setType: 'normal',
      };
      return {
        ...ex,
        sets: [...ex.sets, newSet],
      };
    });
  };

  const handleRemoveSet = (workoutExerciseId: string, setId: string) => {
    playForgeSound('remove');
    setError(null);
    setDraft((prev) => ({
      ...prev,
      exercises: prev.exercises
        .map((ex) =>
          ex.id === workoutExerciseId
            ? { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
            : ex,
        )
        .filter((ex) => ex.sets.length > 0),
    }));
  };

  const handleRemoveExercise = (workoutExerciseId: string) => {
    playForgeSound('remove');
    setError(null);
    setDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((ex) => ex.id !== workoutExerciseId),
    }));
  };

  const handleAddExercises = (selected: ExerciseItem[]) => {
    playForgeSound('click');
    setError(null);
    setDraft((prev) => ({
      ...prev,
      exercises: [
        ...prev.exercises,
        ...selected.map<WorkoutExercise>((item) => ({
          id: createId('wex'),
          exerciseId: item.id,
          exerciseName: item.name,
          primaryMuscle: item.primaryMuscle,
          equipment: item.equipment,
          sets: [
            {
              id: createId('set'),
              weightKg: item.equipment === 'Bodyweight' ? 0 : 20,
              reps: 10,
              completed: true,
              setType: 'normal',
            },
          ],
        })),
      ],
    }));
  };

  const handleRerollTitle = () => {
    playForgeSound('ironTap');
    const generated = generateWorkoutTitle(draft, priorWorkouts, titleSeed, gender);
    setTitleSeed((s) => s + 1);
    setDraft((prev) => ({
      ...prev,
      title: generated.title.slice(0, 60),
    }));
  };

  const handleSave = async () => {
    const cleanedExercises: WorkoutExercise[] = draft.exercises
      .map((ex) => ({
        ...ex,
        sets: ex.sets
          .filter((s) => isSetValidForCompletion(s))
          .map((s) => ({
            ...s,
            weightKg: s.weightKg ?? 0,
            completed: true,
          })),
      }))
      .filter((ex) => ex.sets.length > 0);

    if (cleanedExercises.length === 0) {
      playForgeSound('error');
      setError(
        'Keep at least one valid set with reps > 0, or shatter the record instead.',
      );
      return;
    }

    const updated: WorkoutSession = {
      ...draft,
      title: draft.title.trim().slice(0, 60) || workout.title || 'Labour',
      notes: draft.notes?.trim() ? draft.notes.trim() : undefined,
      exercises: cleanedExercises,
    };

    setSaving(true);
    setError(null);
    const ok = await onSave(updated);
    setSaving(false);
    if (ok) {
      playForgeSound('seal');
      onClose();
    } else {
      playForgeSound('error');
      setError('Could not save your re-carved stele. Please try again.');
    }
  };

  return (
    <>
      <Modal
        id="workout-edit-modal"
        open
        onClose={onClose}
        title="Re-Carve Stele"
        subtitle={`${formatWorkoutDate(workoutTimestamp)} // ${formatWorkoutTime(workoutTimestamp)}`}
        footer={
          <div className="flex items-center gap-2">
            <Button
              id="cancel-edit-workout-btn"
              variant="secondary"
              size="md"
              disabled={saving}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              id="save-edit-workout-btn"
              variant="primary"
              size="md"
              className="flex-1"
              disabled={saving}
              sound="none"
              onClick={() => void handleSave()}
            >
              <Check className="w-4 h-4 shrink-0" />
              {saving ? 'Re-Carving...' : 'Save Changes'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Live Recalculation Telemetry Strip */}
          <div className="grid grid-cols-3 border border-[var(--h-rule-strong)] divide-x divide-[var(--h-rule)] bg-[var(--h-surface)]">
            <div className="p-2.5">
              <span className="font-mono text-[8.5px] uppercase tracking-widest text-[var(--h-muted)] block">
                TONNAGE
              </span>
              <p
                id="edit-live-tonnage"
                className="font-condensed text-xl font-extrabold text-[var(--h-accent)] tabular-nums leading-tight mt-0.5"
              >
                {formatVolume(liveVolume)}
              </p>
            </div>
            <div className="p-2.5">
              <span className="font-mono text-[8.5px] uppercase tracking-widest text-[var(--h-muted)] block">
                VALID SETS
              </span>
              <p
                id="edit-live-sets"
                className="font-condensed text-xl font-extrabold text-[var(--h-ink)] tabular-nums leading-tight mt-0.5"
              >
                {liveSets}
              </p>
            </div>
            <div className="p-2.5">
              <span className="font-mono text-[8.5px] uppercase tracking-widest text-[var(--h-muted)] block">
                PR MEDALS
              </span>
              <p
                id="edit-live-prs"
                className="font-condensed text-xl font-extrabold text-[var(--h-gold)] tabular-nums leading-tight mt-0.5 flex items-center gap-1"
              >
                <Medal className="w-4 h-4 shrink-0" />
                {livePRSummary.totalMedals}
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="px-3 py-2 bg-[var(--h-accent-soft)] border-l-4 border-l-[var(--h-accent)] font-mono text-[11px] text-[var(--h-ink)]"
            >
              {error}
            </div>
          )}

          {/* Title & Notes */}
          <div className="border border-[var(--h-rule)] bg-[var(--h-surface)] p-3 space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="edit-workout-title"
                  className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]"
                >
                  LABOUR TITLE
                </label>
                <button
                  id="edit-reroll-title-btn"
                  type="button"
                  onClick={handleRerollTitle}
                  className="inline-flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[var(--h-gold)] hover:text-[var(--h-ink)] cursor-pointer"
                >
                  <Dices className="w-3 h-3" />
                  Refresh Title
                </button>
              </div>
              <input
                id="edit-workout-title"
                type="text"
                maxLength={60}
                value={draft.title}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Labour Title"
                className="w-full h-10 px-2.5 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-workout-notes"
                className="block font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
              >
                CHAMPION&apos;S NOTES (OPTIONAL)
              </label>
              <textarea
                id="edit-workout-notes"
                rows={2}
                maxLength={500}
                value={draft.notes ?? ''}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="Add notes on form, tempo, or forgotten sets..."
                className="w-full px-2.5 py-2 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)] resize-none"
              />
            </div>
          </div>

          {/* Exercises & Sets Editor */}
          <div className="space-y-3">
            {draft.exercises.map((exercise, exIdx) => {
              const exVol = calculateExerciseVolume(exercise);
              const normalNumbers = exercise.sets.reduce<number[]>((acc, s) => {
                const prev = acc.length > 0 ? acc[acc.length - 1] : 0;
                acc.push(s.setType === 'normal' ? prev + 1 : prev);
                return acc;
              }, []);

              return (
                <div
                  key={exercise.id}
                  className="border border-[var(--h-rule-strong)] bg-[var(--h-surface)]"
                >
                  {/* Exercise Header */}
                  <div className="px-3 py-2 border-b border-[var(--h-rule-soft)] bg-[var(--h-band)] flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <span className="font-mono text-[11px] font-extrabold text-[var(--h-accent)] tabular-nums shrink-0 mt-0.5">
                        {String(exIdx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className={getExerciseNameClass(exercise.exerciseName, 'compact')}>
                          {exercise.exerciseName}
                        </h3>
                        <p className="font-mono text-[9.5px] uppercase text-[var(--h-muted)] mt-0.5 tabular-nums">
                          {exercise.primaryMuscle} · {formatVolume(exVol)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveExercise(exercise.id)}
                      aria-label={`Remove ${exercise.exerciseName}`}
                      className="h-8 w-8 border border-[var(--h-rule)] bg-[var(--h-surface)] hover:border-[var(--h-danger-border)] hover:text-[var(--h-danger-ink)] text-[var(--h-muted)] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Column Labels */}
                  <div className="grid grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1fr)_2rem] gap-1.5 px-2.5 pt-2 pb-1 font-mono text-[8.5px] font-bold uppercase tracking-widest text-[var(--h-muted)]">
                    <span className="text-center">SET</span>
                    <span>KG</span>
                    <span>REPS</span>
                    <span className="sr-only">Remove</span>
                  </div>

                  {/* Set Rows */}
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
                            : 'text-[var(--h-ink)] bg-[var(--h-band)] border-[var(--h-rule-strong)]';
                      const setPR = livePRSummary.bySetId.get(set.id);

                      return (
                        <div
                          key={set.id}
                          className={[
                            'px-2.5 py-2 space-y-1.5',
                            setPR ? 'bg-[var(--h-gold-bg)]/50' : '',
                          ].join(' ')}
                        >
                          <div className="grid grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1fr)_2rem] gap-1.5 items-center">
                            <button
                              type="button"
                              onClick={() =>
                                handleCycleSetType(exercise.id, set.id)
                              }
                              title="Tap to cycle set type (Normal / Warm-up / Drop)"
                              className={`h-9 w-9 border font-mono text-[11px] font-extrabold flex items-center justify-center cursor-pointer ${badgeColor}`}
                            >
                              {label}
                            </button>

                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.5"
                              min="0"
                              max="2000"
                              aria-label={`${exercise.exerciseName} set ${idx + 1} weight kg`}
                              value={set.weightKg === null ? '' : String(set.weightKg)}
                              onChange={(e) =>
                                handleSetFieldChange(
                                  exercise.id,
                                  set.id,
                                  'weightKg',
                                  e.target.value,
                                )
                              }
                              placeholder="0"
                              className="w-full h-9 px-2 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs font-bold text-[var(--h-ink)] tabular-nums focus:outline-none focus:border-[var(--h-accent)]"
                            />

                            <input
                              type="number"
                              inputMode="numeric"
                              step="1"
                              min="0"
                              max="999"
                              aria-label={`${exercise.exerciseName} set ${idx + 1} reps`}
                              value={set.reps === null ? '' : String(set.reps)}
                              onChange={(e) =>
                                handleSetFieldChange(
                                  exercise.id,
                                  set.id,
                                  'reps',
                                  e.target.value,
                                )
                              }
                              placeholder="0"
                              className="w-full h-9 px-2 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs font-bold text-[var(--h-ink)] tabular-nums focus:outline-none focus:border-[var(--h-accent)]"
                            />

                            <button
                              type="button"
                              onClick={() => handleRemoveSet(exercise.id, set.id)}
                              aria-label={`Remove set ${idx + 1}`}
                              className="h-9 w-8 border border-[var(--h-rule)] hover:border-[var(--h-danger-border)] text-[var(--h-muted)] hover:text-[var(--h-danger-ink)] flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {setPR && (
                            <div className="pl-[2.625rem] flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[var(--h-gold)] text-[#1a1308] font-mono text-[8px] font-extrabold uppercase tracking-wider">
                                <Medal className="w-2.5 h-2.5 shrink-0" />
                                {setPR.shortLabel}
                              </span>
                              <span className="font-mono text-[9.5px] font-bold text-[var(--h-gold)] tabular-nums">
                                {setPR.detailText}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Add Set Button */}
                  <div className="p-2 border-t border-[var(--h-rule-soft)] bg-[var(--h-band)]/60">
                    <button
                      type="button"
                      onClick={() => handleAddSet(exercise.id)}
                      className="w-full min-h-9 border border-dashed border-[var(--h-rule-strong)] hover:border-[var(--h-accent)] hover:text-[var(--h-accent)] font-mono text-[10px] font-extrabold uppercase tracking-wider text-[var(--h-muted)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Set
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Add Exercise Button */}
            <Button
              id="edit-add-exercise-btn"
              variant="secondary"
              size="md"
              fullWidth
              onClick={() => setPickerOpen(true)}
            >
              <Plus className="w-4 h-4 text-[var(--h-accent)]" />
              Add Trial to This Labour
            </Button>
          </div>

          <p className="font-mono text-[9.5px] text-[var(--h-faint)] leading-relaxed text-center">
            Saving automatically recalculates Stele tonnage, Atlas muscle loads,
            72h recovery integrity, and chronological PR medals.
          </p>
        </div>
      </Modal>

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        exercises={exercises}
        alreadyAddedIds={alreadyAddedIds}
        onConfirmSelection={handleAddExercises}
        onCreateExercise={onCreateExercise}
      />
    </>
  );
}
