import { Minus, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import type {
  ExerciseItem,
  WarScroll,
  WarScrollExercise,
} from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { playForgeSound } from '../../utils/forgeAudio';
import { createId } from '../../utils/workoutMath';
import { ExercisePickerModal } from '../exercises/ExercisePickerModal';

interface WarScrollBuilderModalProps {
  open: boolean;
  onClose: () => void;
  exercises: ExerciseItem[];
  onCreateExercise: (exercise: ExerciseItem) => Promise<boolean>;
  onSaveScroll: (scroll: WarScroll) => void;
}

export function WarScrollBuilderModal({
  open,
  onClose,
  exercises,
  onCreateExercise,
  onSaveScroll,
}: WarScrollBuilderModalProps) {
  const [name, setName] = useState('');
  const [tag, setTag] = useState('CUSTOM SPLIT');
  const [selected, setSelected] = useState<WarScrollExercise[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setTag('CUSTOM SPLIT');
    setSelected([]);
    setError(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleAddFromPicker = (picked: ExerciseItem[]) => {
    setSelected((prev) => {
      const existingIds = new Set(prev.map((x) => x.exerciseId));
      const added: WarScrollExercise[] = picked
        .filter((ex) => !existingIds.has(ex.id))
        .map((ex) => ({
          exerciseId: ex.id,
          exerciseName: ex.name,
          primaryMuscle: ex.primaryMuscle,
          equipment: ex.equipment,
          targetSets: 3,
          targetReps: '8-12',
        }));
      return [...prev, ...added];
    });
    setError(null);
  };

  const updateSets = (exerciseId: string, delta: number) => {
    playForgeSound('click');
    setSelected((prev) =>
      prev.map((item) =>
        item.exerciseId === exerciseId
          ? { ...item, targetSets: Math.max(1, Math.min(8, item.targetSets + delta)) }
          : item,
      ),
    );
  };

  const removeItem = (exerciseId: string) => {
    playForgeSound('remove');
    setSelected((prev) => prev.filter((item) => item.exerciseId !== exerciseId));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      playForgeSound('error');
      setError('Give your War Scroll a name (at least 2 characters).');
      return;
    }
    if (selected.length === 0) {
      playForgeSound('error');
      setError('Add at least 1 trial to your War Scroll.');
      return;
    }

    const scroll: WarScroll = {
      id: createId('scroll'),
      name: trimmedName,
      tag: tag.trim().toUpperCase() || 'CUSTOM SPLIT',
      description: `${selected.length} trials · ${selected.reduce((s, x) => s + x.targetSets, 0)} target sets`,
      isPreset: false,
      createdAt: Date.now(),
      exercises: selected,
    };

    playForgeSound('seal');
    onSaveScroll(scroll);
    reset();
    onClose();
  };

  return (
    <>
      <Modal
        id="war-scroll-builder-modal"
        open={open}
        onClose={handleClose}
        title="Forge War Scroll"
        subtitle="SAVE A REUSABLE 1-TAP WORKOUT TEMPLATE"
        footer={
          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              sound="dismiss"
              className="flex-1"
              onClick={handleClose}
            >
              Cancel
            </Button>
            <Button
              id="save-war-scroll-btn"
              type="submit"
              form="war-scroll-builder-form"
              sound="none"
              className="flex-1"
            >
              Inscribe Scroll
            </Button>
          </div>
        }
      >
        <form
          id="war-scroll-builder-form"
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {error && (
            <div className="px-3 py-2 bg-[var(--h-accent-soft)] border-l-4 border-l-[var(--h-accent)] font-mono text-[11px] text-[var(--h-ink)]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="war-scroll-name-input"
                className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
              >
                SCROLL NAME *
              </label>
              <input
                id="war-scroll-name-input"
                type="text"
                maxLength={50}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g., Heavy Push Day"
                className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
              />
            </div>

            <div>
              <label
                htmlFor="war-scroll-tag-input"
                className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
              >
                SPLIT TAG
              </label>
              <input
                id="war-scroll-tag-input"
                type="text"
                maxLength={24}
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="PUSH / UPPER / GLUTES"
                className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs uppercase text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]">
                ASSIGNED TRIALS ({selected.length})
              </span>
              <Button
                id="scroll-builder-add-exercises-btn"
                variant="secondary"
                size="sm"
                sound="addPlate"
                onClick={() => setPickerOpen(true)}
              >
                <Plus className="w-3.5 h-3.5" />
                Add Trials
              </Button>
            </div>

            {selected.length === 0 ? (
              <div className="p-4 border border-dashed border-[var(--h-rule-strong)] bg-[var(--h-band)] text-center font-mono text-[10.5px] text-[var(--h-muted)]">
                Tap &ldquo;Add Trials&rdquo; to pick movements from the Codex.
              </div>
            ) : (
              <ul className="divide-y divide-[var(--h-rule-soft)] border border-[var(--h-rule)] bg-[var(--h-surface)]">
                {selected.map((item) => (
                  <li
                    key={item.exerciseId}
                    className="px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <span
                        className={getExerciseNameClass(
                          item.exerciseName,
                          'compact',
                        )}
                      >
                        {item.exerciseName}
                      </span>
                      <span className="block font-mono text-[9px] uppercase text-[var(--h-muted)] mt-0.5">
                        {item.primaryMuscle} / {item.equipment}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateSets(item.exerciseId, -1)}
                        aria-label={`Decrease target sets for ${item.exerciseName}`}
                        className="h-8 w-8 border border-[var(--h-rule-strong)] bg-[var(--h-band)] flex items-center justify-center text-[var(--h-ink)] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-10 text-center font-mono text-[10px] font-extrabold text-[var(--h-ink)] tabular-nums">
                        {item.targetSets} SET{item.targetSets === 1 ? '' : 'S'}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateSets(item.exerciseId, 1)}
                        aria-label={`Increase target sets for ${item.exerciseName}`}
                        className="h-8 w-8 border border-[var(--h-rule-strong)] bg-[var(--h-band)] flex items-center justify-center text-[var(--h-ink)] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.exerciseId)}
                        aria-label={`Remove ${item.exerciseName}`}
                        className="h-8 w-8 border border-transparent hover:border-[var(--h-rule-strong)] flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-accent)] cursor-pointer ml-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </form>
      </Modal>

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        exercises={exercises}
        alreadyAddedIds={new Set(selected.map((s) => s.exerciseId))}
        onConfirmSelection={handleAddFromPicker}
        onCreateExercise={onCreateExercise}
      />
    </>
  );
}
