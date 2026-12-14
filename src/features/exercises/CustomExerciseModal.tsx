import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { HeraclesSelect } from '../../components/HeraclesSelect';
import { Modal } from '../../components/Modal';
import {
  EQUIPMENT_TYPES,
  MUSCLE_GROUPS,
  type EquipmentType,
  type ExerciseItem,
  type MuscleGroup,
} from '../../types/fitness';
import { playForgeSound } from '../../utils/forgeAudio';
import { createId } from '../../utils/workoutMath';

const MUSCLE_SELECT_OPTIONS = MUSCLE_GROUPS.map((m) => ({ value: m, label: m }));
const EQUIPMENT_SELECT_OPTIONS = EQUIPMENT_TYPES.map((eq) => ({
  value: eq,
  label: eq,
}));

interface CustomExerciseModalProps {
  open: boolean;
  onClose: () => void;
  existingNames: string[];
  initialExercise?: ExerciseItem | null;
  onSave: (exercise: ExerciseItem) => Promise<boolean>;
}

export function CustomExerciseModal({
  open,
  onClose,
  existingNames,
  initialExercise = null,
  onSave,
}: CustomExerciseModalProps) {
  const isEditing = Boolean(initialExercise);
  const [name, setName] = useState(initialExercise?.name ?? '');
  const [primaryMuscle, setPrimaryMuscle] = useState<MuscleGroup>(
    initialExercise?.primaryMuscle ?? 'Chest',
  );
  const [equipment, setEquipment] = useState<EquipmentType>(
    initialExercise?.equipment ?? 'Dumbbell',
  );
  const [secondaryMuscles, setSecondaryMuscles] = useState<MuscleGroup[]>(
    initialExercise?.secondaryMuscles ?? [],
  );
  const [instructions, setInstructions] = useState(
    initialExercise?.instructions ?? '',
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setName(initialExercise?.name ?? '');
    setPrimaryMuscle(initialExercise?.primaryMuscle ?? 'Chest');
    setEquipment(initialExercise?.equipment ?? 'Dumbbell');
    setSecondaryMuscles(initialExercise?.secondaryMuscles ?? []);
    setInstructions(initialExercise?.instructions ?? '');
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const toggleSecondary = (muscle: MuscleGroup) => {
    if (muscle === primaryMuscle) return;
    playForgeSound('click');
    setSecondaryMuscles((prev) =>
      prev.includes(muscle)
        ? prev.filter((m) => m !== muscle)
        : [...prev, muscle],
    );
  };

  const handlePrimaryChange = (next: MuscleGroup) => {
    setPrimaryMuscle(next);
    setSecondaryMuscles((prev) => prev.filter((m) => m !== next));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      playForgeSound('error');
      setError('Enter a trial name (at least 2 characters).');
      return;
    }

    const originalNormalized = initialExercise?.name.trim().toLowerCase() ?? null;
    const duplicate = existingNames.some((n) => {
      const candidate = n.trim().toLowerCase();
      if (originalNormalized && candidate === originalNormalized) return false;
      return candidate === trimmedName.toLowerCase();
    });
    if (duplicate) {
      playForgeSound('error');
      setError('A trial with this name already exists in the Codex.');
      return;
    }

    setError(null);
    setSaving(true);

    const savedExercise: ExerciseItem = {
      ...(initialExercise ?? {
        id: createId('custom-ex'),
        isCustom: true,
        createdAt: Date.now(),
      }),
      name: trimmedName,
      primaryMuscle,
      secondaryMuscles,
      equipment,
      instructions:
        instructions.trim() ||
        'Perform with controlled tempo and full range of motion.',
      isCustom: true,
    };

    const ok = await onSave(savedExercise);
    setSaving(false);
    if (ok) {
      playForgeSound('seal');
      resetForm();
      onClose();
    } else {
      playForgeSound('error');
    }
  };

  return (
    <Modal
      id="custom-exercise-modal"
      open={open}
      onClose={handleClose}
      title={isEditing ? 'Re-Forge Trial' : 'Forge Custom Trial'}
      subtitle={
        isEditing
          ? 'AMEND YOUR INSCRIPTION IN THE PUBLIC CODEX'
          : 'INSCRIBE A NEW TRIAL INTO THE CODEX'
      }
      footer={
        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            sound="dismiss"
            onClick={handleClose}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            id="save-custom-exercise-btn"
            type="submit"
            form="custom-exercise-form"
            sound="none"
            disabled={saving}
            className="flex-1"
          >
            {saving
              ? isEditing
                ? 'Saving...'
                : 'Forging...'
              : isEditing
                ? 'Save Changes'
                : 'Forge Trial'}
          </Button>
        </div>
      }
    >
      <form
        id="custom-exercise-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        {error && (
          <div className="px-3 py-2.5 bg-[var(--h-danger-bg)] border-l-4 border-l-[var(--h-accent)] font-mono text-[11px] text-[var(--h-danger-ink)]">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="custom-exercise-name"
            className="block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] mb-1.5"
          >
            TRIAL NAME *
          </label>
          <input
            id="custom-exercise-name"
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g., Landmine Press"
            className="w-full h-11 px-3 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] border-b-2 font-mono text-base sm:text-sm text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="custom-exercise-muscle"
              className="block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] mb-1.5"
            >
              PRIMARY MUSCLE *
            </label>
            <HeraclesSelect
              id="custom-exercise-muscle"
              value={primaryMuscle}
              onChange={handlePrimaryChange}
              options={MUSCLE_SELECT_OPTIONS}
              ariaLabel="Primary muscle group"
              sheetTitle="Primary Muscle"
              sheetSubtitle="SELECT PRIMARY TARGET"
              presentation="sheet"
              columns={2}
              className="h-11"
            />
          </div>

          <div>
            <label
              htmlFor="custom-exercise-equipment"
              className="block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] mb-1.5"
            >
              EQUIPMENT *
            </label>
            <HeraclesSelect
              id="custom-exercise-equipment"
              value={equipment}
              onChange={setEquipment}
              options={EQUIPMENT_SELECT_OPTIONS}
              ariaLabel="Equipment type"
              sheetTitle="Equipment"
              sheetSubtitle="SELECT IMPLEMENT OR MACHINE"
              presentation="sheet"
              columns={2}
              className="h-11"
            />
          </div>
        </div>

        <div>
          <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] mb-2">
            SECONDARY ARMOR (OPTIONAL)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {MUSCLE_GROUPS.filter((m) => m !== primaryMuscle).map((muscle) => {
              const selected = secondaryMuscles.includes(muscle);
              return (
                <button
                  key={muscle}
                  type="button"
                  onClick={() => toggleSecondary(muscle)}
                  className={[
                    'px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-all duration-150 active:scale-95 cursor-pointer border',
                    selected
                      ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)]'
                      : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                  ].join(' ')}
                >
                  {muscle}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="custom-exercise-instructions"
            className="block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] mb-1.5"
          >
            EXECUTION DOCTRINE (OPTIONAL)
          </label>
          <textarea
            id="custom-exercise-instructions"
            rows={3}
            maxLength={500}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Setup position, cues, or tempo notes..."
            className="w-full p-3 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)] resize-none"
          />
        </div>
      </form>
    </Modal>
  );
}
