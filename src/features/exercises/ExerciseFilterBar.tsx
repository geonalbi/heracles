import { Crosshair, Dumbbell, Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo } from 'react';
import {
  HeraclesSelect,
  type SelectOption,
} from '../../components/HeraclesSelect';
import {
  EQUIPMENT_TYPES,
  MUSCLE_GROUPS,
  type EquipmentType,
  type ExerciseItem,
  type MuscleGroup,
} from '../../types/fitness';

interface ExerciseFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  selectedMuscle: MuscleGroup | 'All';
  onMuscleChange: (muscle: MuscleGroup | 'All') => void;
  selectedEquipment: EquipmentType | 'All';
  onEquipmentChange: (equipment: EquipmentType | 'All') => void;
  resultCount: number;
  totalCount: number;
  exercises?: ExerciseItem[];
  idPrefix?: string;
}

export function ExerciseFilterBar({
  query,
  onQueryChange,
  selectedMuscle,
  onMuscleChange,
  selectedEquipment,
  onEquipmentChange,
  resultCount,
  totalCount,
  exercises,
  idPrefix = 'catalog',
}: ExerciseFilterBarProps) {
  const hasFilters =
    query.trim().length > 0 ||
    selectedMuscle !== 'All' ||
    selectedEquipment !== 'All';

  const muscleOptions = useMemo<SelectOption<MuscleGroup | 'All'>[]>(() => {
    const counts = new Map<string, number>();
    if (exercises) {
      for (const ex of exercises) {
        if (selectedEquipment !== 'All' && ex.equipment !== selectedEquipment) {
          continue;
        }
        counts.set(ex.primaryMuscle, (counts.get(ex.primaryMuscle) ?? 0) + 1);
      }
    }
    const allCount = exercises
      ? Array.from(counts.values()).reduce((sum, n) => sum + n, 0)
      : totalCount;

    return [
      {
        value: 'All',
        label: 'All Muscles',
        triggerLabel: 'All',
        badge: String(allCount),
        description: 'Full Movement Codex',
      },
      ...MUSCLE_GROUPS.map((muscle) => ({
        value: muscle,
        label: muscle,
        badge: exercises ? String(counts.get(muscle) ?? 0) : undefined,
      })),
    ];
  }, [exercises, selectedEquipment, totalCount]);

  const equipmentOptions = useMemo<SelectOption<EquipmentType | 'All'>[]>(() => {
    const counts = new Map<string, number>();
    if (exercises) {
      for (const ex of exercises) {
        if (selectedMuscle !== 'All' && ex.primaryMuscle !== selectedMuscle) {
          continue;
        }
        counts.set(ex.equipment, (counts.get(ex.equipment) ?? 0) + 1);
      }
    }
    const allCount = exercises
      ? Array.from(counts.values()).reduce((sum, n) => sum + n, 0)
      : totalCount;

    return [
      {
        value: 'All',
        label: 'All Equipment',
        triggerLabel: 'All',
        badge: String(allCount),
        description: 'Every Implement & Machine',
      },
      ...EQUIPMENT_TYPES.map((equipment) => ({
        value: equipment,
        label: equipment,
        badge: exercises ? String(counts.get(equipment) ?? 0) : undefined,
      })),
    ];
  }, [exercises, selectedMuscle, totalCount]);

  const handleReset = () => {
    onQueryChange('');
    onMuscleChange('All');
    onEquipmentChange('All');
  };

  return (
    <div className="space-y-2.5">
      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--h-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id={`${idPrefix}-search-input`}
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="SEARCH CODEX OF TRIALS..."
          aria-label="Search exercises by name"
          className="w-full h-11 pl-9 pr-11 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)] transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="Clear search"
            className="absolute right-0.5 top-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-ink)] active:scale-90 transition-transform cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Primary Muscle & Equipment Pop-Up Selectors */}
      <div className="grid grid-cols-2 gap-2">
        <HeraclesSelect
          id={`${idPrefix}-muscle-filter`}
          value={selectedMuscle}
          onChange={onMuscleChange}
          options={muscleOptions}
          ariaLabel="Filter by primary muscle group"
          sheetTitle="Target Muscle"
          sheetSubtitle="CHOOSE PRIMARY MUSCLE GROUP"
          presentation="sheet"
          columns={2}
          prefixLabel="MUSCLE"
          icon={<Crosshair className="w-3.5 h-3.5" />}
        />

        <HeraclesSelect
          id={`${idPrefix}-equipment-filter`}
          value={selectedEquipment}
          onChange={onEquipmentChange}
          options={equipmentOptions}
          ariaLabel="Filter by equipment"
          sheetTitle="Equipment"
          sheetSubtitle="CHOOSE IMPLEMENT OR MACHINE"
          presentation="sheet"
          columns={2}
          prefixLabel="GEAR"
          icon={<Dumbbell className="w-3.5 h-3.5" />}
        />
      </div>

      {/* Quick 1-Tap Muscle Filter Rail */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => onMuscleChange('All')}
          className={[
            'min-h-9 min-w-11 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-150 active:scale-95 cursor-pointer shrink-0 border',
            selectedMuscle === 'All'
              ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)]'
              : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)] hover:text-[var(--h-ink)]',
          ].join(' ')}
        >
          ALL
        </button>
        {MUSCLE_GROUPS.map((muscle) => {
          const active = selectedMuscle === muscle;
          return (
            <button
              key={muscle}
              type="button"
              onClick={() => onMuscleChange(active ? 'All' : muscle)}
              className={[
                'min-h-9 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-150 active:scale-95 cursor-pointer shrink-0 border',
                active
                  ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)]'
                  : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)] hover:text-[var(--h-ink)]',
              ].join(' ')}
            >
              {muscle}
            </button>
          );
        })}
      </div>

      {/* Telemetry Count & Reset */}
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--h-muted)] pt-0.5">
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <SlidersHorizontal className="w-3 h-3 text-[var(--h-accent)]" />
          {resultCount} / {totalCount} TRIALS
        </span>
        {hasFilters && (
          <button
            type="button"
            onClick={handleReset}
            className="text-[var(--h-gold)] font-bold hover:underline active:scale-95 transition-transform cursor-pointer"
          >
            RESET FILTERS
          </button>
        )}
      </div>
    </div>
  );
}
