import { Check, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { MuscleGlyph } from '../../components/MuscleGlyph';
import type {
  EquipmentType,
  ExerciseItem,
  MuscleGroup,
} from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { playForgeSound } from '../../utils/forgeAudio';
import { CustomExerciseModal } from './CustomExerciseModal';
import { ExerciseFilterBar } from './ExerciseFilterBar';

interface ExercisePickerModalProps {
  open: boolean;
  onClose: () => void;
  exercises: ExerciseItem[];
  alreadyAddedIds: Set<string>;
  onConfirmSelection: (selected: ExerciseItem[]) => void;
  onCreateExercise: (exercise: ExerciseItem) => Promise<boolean>;
}

export function ExercisePickerModal({
  open,
  onClose,
  exercises,
  alreadyAddedIds,
  onConfirmSelection,
  onCreateExercise,
}: ExercisePickerModalProps) {
  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'All'>('All');
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentType | 'All'>('All');
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (selectedMuscle !== 'All' && ex.primaryMuscle !== selectedMuscle) {
        return false;
      }
      if (selectedEquipment !== 'All' && ex.equipment !== selectedEquipment) {
        return false;
      }
      if (normalized) {
        const hay =
          `${ex.name} ${ex.primaryMuscle} ${ex.equipment} ${ex.forgerName ?? ''} ${ex.forgerUsername ?? ''}`.toLowerCase();
        return hay.includes(normalized);
      }
      return true;
    });
  }, [exercises, query, selectedMuscle, selectedEquipment]);

  const togglePick = (id: string) => {
    playForgeSound('click');
    setPickedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleClose = () => {
    setPickedIds([]);
    setQuery('');
    setSelectedMuscle('All');
    setSelectedEquipment('All');
    onClose();
  };

  const handleConfirm = () => {
    const byId = new Map(exercises.map((e) => [e.id, e]));
    const selected = pickedIds
      .map((id) => byId.get(id))
      .filter((e): e is ExerciseItem => Boolean(e));
    if (selected.length > 0) {
      onConfirmSelection(selected);
    }
    handleClose();
  };

  const handleCreateAndSelect = async (newExercise: ExerciseItem): Promise<boolean> => {
    const ok = await onCreateExercise(newExercise);
    if (ok) {
      setPickedIds((prev) => [...prev, newExercise.id]);
    }
    return ok;
  };

  return (
    <>
      <Modal
        id="exercise-picker-modal"
        open={open}
        onClose={handleClose}
        title="Summon Trials"
        subtitle="SELECT MOVEMENTS FOR THIS LABOUR"
        maxHeightClass="max-h-[92dvh]"
        footer={
          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              size="md"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="w-4 h-4" />
              Forge
            </Button>
            <Button
              id="confirm-add-exercises-btn"
              sound="addPlate"
              fullWidth
              disabled={pickedIds.length === 0}
              onClick={handleConfirm}
            >
              {pickedIds.length === 0
                ? 'Select Trials'
                : `Summon ${pickedIds.length} ${pickedIds.length === 1 ? 'Trial' : 'Trials'}`}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <ExerciseFilterBar
            query={query}
            onQueryChange={setQuery}
            selectedMuscle={selectedMuscle}
            onMuscleChange={setSelectedMuscle}
            selectedEquipment={selectedEquipment}
            onEquipmentChange={setSelectedEquipment}
            resultCount={filtered.length}
            totalCount={exercises.length}
            exercises={exercises}
            idPrefix="picker"
          />

          <ul className="divide-y divide-[var(--h-rule-soft)] bg-[var(--h-surface)] border border-[var(--h-rule)]">
            {filtered.length === 0 ? (
              <li className="px-4 py-8 text-center font-mono text-[11px] uppercase text-[var(--h-muted)]">
                No trials match. Tap &ldquo;Forge&rdquo; below to inscribe one.
              </li>
            ) : (
              filtered.map((exercise) => {
                const selected = pickedIds.includes(exercise.id);
                const inWorkout = alreadyAddedIds.has(exercise.id);
                return (
                  <li key={exercise.id}>
                    <button
                      type="button"
                      onClick={() => togglePick(exercise.id)}
                      className={[
                        'w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 transition-all duration-150 active:scale-[0.99] cursor-pointer border-l-2',
                        selected
                          ? 'bg-[var(--h-accent-soft)] border-l-[var(--h-accent)]'
                          : 'border-l-transparent hover:bg-[var(--h-band)]',
                      ].join(' ')}
                    >
                      <MuscleGlyph muscle={exercise.primaryMuscle} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className={getExerciseNameClass(exercise.name, 'list')}>
                            {exercise.name}
                          </span>
                          {exercise.isCustom && (
                            <span className="font-mono text-[8.5px] font-extrabold uppercase px-1.5 py-0.5 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] text-[var(--h-gold)] shrink-0">
                              {exercise.forgerName
                                ? `BY ${exercise.forgerName}`
                                : exercise.forgerUsername
                                  ? `BY @${exercise.forgerUsername}`
                                  : 'FORGED'}
                            </span>
                          )}
                          {inWorkout && (
                            <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 bg-[var(--h-band)] border border-[var(--h-rule-strong)] text-[var(--h-muted)] shrink-0">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[10px] uppercase text-[var(--h-muted)] mt-1">
                          {exercise.primaryMuscle} / {exercise.equipment}
                        </p>
                      </div>
                      <span
                        className={[
                          'h-6 w-6 mt-0.5 flex items-center justify-center border transition-all duration-150 shrink-0',
                          selected
                            ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)]'
                            : 'border-[var(--h-rule-strong)] bg-[var(--h-band)] text-transparent',
                        ].join(' ')}
                      >
                        {selected && (
                          <Check className="w-4 h-4 stroke-[3] animate-pop-check" />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </Modal>

      <CustomExerciseModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        existingNames={exercises.map((e) => e.name)}
        onSave={handleCreateAndSelect}
      />
    </>
  );
}
