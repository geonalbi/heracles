import { Search, SlidersHorizontal, X } from 'lucide-react';
import {
  EQUIPMENT_TYPES,
  MUSCLE_GROUPS,
  type EquipmentType,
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
  idPrefix = 'catalog',
}: ExerciseFilterBarProps) {
  const hasFilters =
    query.trim().length > 0 ||
    selectedMuscle !== 'All' ||
    selectedEquipment !== 'All';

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
          className="w-full h-11 pl-9 pr-9 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)] transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="Clear search"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Primary Muscle & Equipment Selectors */}
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="sr-only">Filter by primary muscle group</span>
          <select
            id={`${idPrefix}-muscle-filter`}
            value={selectedMuscle}
            onChange={(e) =>
              onMuscleChange(e.target.value as MuscleGroup | 'All')
            }
            aria-label="Filter by primary muscle group"
            className="w-full h-10 px-2.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[11px] uppercase text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)] cursor-pointer"
          >
            <option value="All">ALL MUSCLES</option>
            {MUSCLE_GROUPS.map((muscle) => (
              <option key={muscle} value={muscle}>
                {muscle.toUpperCase()}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="sr-only">Filter by equipment</span>
          <select
            id={`${idPrefix}-equipment-filter`}
            value={selectedEquipment}
            onChange={(e) =>
              onEquipmentChange(e.target.value as EquipmentType | 'All')
            }
            aria-label="Filter by equipment"
            className="w-full h-10 px-2.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[11px] uppercase text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)] cursor-pointer"
          >
            <option value="All">ALL EQUIPMENT</option>
            {EQUIPMENT_TYPES.map((equipment) => (
              <option key={equipment} value={equipment}>
                {equipment.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Sharp Muscle Filter Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => onMuscleChange('All')}
          className={[
            'px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer shrink-0 border',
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
                'px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer shrink-0 border',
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
            className="text-[var(--h-gold)] font-bold hover:underline cursor-pointer"
          >
            RESET FILTERS
          </button>
        )}
      </div>
    </div>
  );
}
