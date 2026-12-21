import { ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import {
  CodexSearchVignette,
  ForgeHammerIcon,
} from '../../components/HeraclesIcons';
import { MuscleGlyph } from '../../components/MuscleGlyph';
import type { UserAccount } from '../../types/auth';
import type {
  EquipmentType,
  ExerciseItem,
  LastExercisePerformance,
  MuscleGroup,
  WorkoutSession,
} from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { formatWeight } from '../../utils/workoutMath';
import { CustomExerciseModal } from './CustomExerciseModal';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { ExerciseFilterBar } from './ExerciseFilterBar';

interface ExerciseCatalogViewProps {
  exercises: ExerciseItem[];
  currentUser?: UserAccount | null;
  completedWorkouts?: WorkoutSession[];
  lastPerformanceMap: Map<string, LastExercisePerformance>;
  hasActiveWorkout: boolean;
  onCreateExercise: (exercise: ExerciseItem) => Promise<boolean>;
  onUpdateExercise: (exercise: ExerciseItem) => Promise<boolean>;
  onDeleteExercise: (exerciseId: string) => Promise<void>;
  onAddToWorkout: (exercise: ExerciseItem) => void;
}

export function ExerciseCatalogView({
  exercises,
  currentUser = null,
  completedWorkouts = [],
  lastPerformanceMap,
  hasActiveWorkout,
  onCreateExercise,
  onUpdateExercise,
  onDeleteExercise,
  onAddToWorkout,
}: ExerciseCatalogViewProps) {
  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'All'>('All');
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentType | 'All'>('All');
  const [selectedExercise, setSelectedExercise] = useState<ExerciseItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<ExerciseItem | null>(null);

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

  const canDeleteExercise = (exercise: ExerciseItem | null): boolean => {
    if (!exercise?.isCustom) return false;
    if (!currentUser) {
      // Guest can only delete locally-forged exercises (no server owner)
      return !exercise.createdByUserId;
    }
    return (
      currentUser.role === 'admin' ||
      !exercise.createdByUserId ||
      exercise.createdByUserId === currentUser.id
    );
  };

  return (
    <div className="pb-8">
      {/* Clean Codex Header */}
      <header className="safe-x pt-4 pb-3 border-b border-[var(--h-rule-soft)] bg-[var(--h-surface)] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-sans text-xl font-bold tracking-[-0.015em] text-[var(--h-ink)] leading-tight">
            Movement Codex
          </h1>
          <p className="font-sans text-xs text-[var(--h-muted)] mt-0.5">
            Public Codex · {exercises.length} trials
          </p>
        </div>
        <Button
          id="open-create-exercise-btn"
          size="md"
          shape="seal"
          onClick={() => setCreateOpen(true)}
          className="shrink-0"
        >
          <ForgeHammerIcon className="w-4 h-4" />
          Forge
        </Button>
      </header>

      {/* Search & Filter Band */}
      <div className="safe-x py-3.5 border-b border-[var(--h-rule)] bg-[var(--h-band)]">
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
          idPrefix="catalog"
        />
      </div>

      {/* Codex List */}
      {filtered.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<CodexSearchVignette className="w-10 h-10" />}
            title="No Trials Found"
            description="Widen your filters or forge a custom trial inside the Heracles Codex."
            action={
              <Button fullWidth shape="seal" onClick={() => setCreateOpen(true)}>
                <ForgeHammerIcon className="w-4 h-4" />
                Forge Custom Trial
              </Button>
            }
          />
        </div>
      ) : (
        <ul
          aria-label="Movement Codex list"
          className="divide-y divide-[var(--h-rule-soft)] bg-[var(--h-canvas)]"
        >
          {filtered.map((exercise) => {
            const last = lastPerformanceMap.get(exercise.id);
            const bestLast = last?.sets[0];
            const forgerLabel =
              exercise.forgerName ||
              (exercise.forgerUsername ? `@${exercise.forgerUsername}` : null);
            return (
              <li key={exercise.id}>
                <button
                  type="button"
                  onClick={() => setSelectedExercise(exercise)}
                  className="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--h-hover)] active:bg-[var(--h-hover)] transition-colors cursor-pointer"
                >
                  <MuscleGlyph muscle={exercise.primaryMuscle} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={getExerciseNameClass(exercise.name, 'list')}>
                        {exercise.name}
                      </span>
                      {exercise.isCustom && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--h-gold-bg)] text-[var(--h-gold)] font-sans text-[10px] font-semibold shrink-0">
                          <ForgeHammerIcon className="w-2.5 h-2.5 shrink-0" />
                          {forgerLabel ? `Forged by ${forgerLabel}` : 'Forged'}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 font-sans text-xs text-[var(--h-muted)]">
                      <span>{exercise.primaryMuscle}</span>
                      <span className="text-[var(--h-faint)]">·</span>
                      <span>{exercise.equipment}</span>
                      {bestLast && (
                        <>
                          <span className="text-[var(--h-faint)]">·</span>
                          <span className="font-mono text-[11px] text-[var(--h-ink-body)] tabular-nums">
                            Last {formatWeight(bestLast.weightKg)}×{bestLast.reps}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--h-faint)] shrink-0" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <ExerciseDetailModal
        exercise={selectedExercise}
        completedWorkouts={completedWorkouts}
        lastPerformance={
          selectedExercise ? lastPerformanceMap.get(selectedExercise.id) : undefined
        }
        hasActiveWorkout={hasActiveWorkout}
        onClose={() => setSelectedExercise(null)}
        onAddToWorkout={onAddToWorkout}
        onEditCustom={
          canDeleteExercise(selectedExercise)
            ? (ex) => {
                setEditingExercise(ex);
                setCreateOpen(true);
              }
            : undefined
        }
        onDeleteCustom={
          canDeleteExercise(selectedExercise) ? onDeleteExercise : undefined
        }
      />

      <CustomExerciseModal
        key={editingExercise?.id ?? 'new-custom-ex'}
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setEditingExercise(null);
        }}
        existingNames={exercises.map((e) => e.name)}
        initialExercise={editingExercise}
        onSave={editingExercise ? onUpdateExercise : onCreateExercise}
      />
    </div>
  );
}
