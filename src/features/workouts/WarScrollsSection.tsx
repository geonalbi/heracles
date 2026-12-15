import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { SpearheadIcon, WaxScrollIcon } from '../../components/HeraclesIcons';
import {
  PRO_WAR_SCROLLS,
  deleteCustomWarScroll,
  saveCustomWarScroll,
  useCustomWarScrolls,
} from '../../data/warScrollPresets';
import type { ExerciseItem, WarScroll } from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { playForgeSound } from '../../utils/forgeAudio';
import { triggerForgeHaptic } from '../../utils/haptics';
import { WarScrollBuilderModal } from './WarScrollBuilderModal';

interface WarScrollsSectionProps {
  scopeId: string;
  exercises: ExerciseItem[];
  onStartFromScroll: (scroll: WarScroll) => void;
  onCreateExercise: (exercise: ExerciseItem) => Promise<boolean>;
}

export function WarScrollsSection({
  scopeId,
  exercises,
  onStartFromScroll,
  onCreateExercise,
}: WarScrollsSectionProps) {
  const customScrolls = useCustomWarScrolls(scopeId);
  const [tab, setTab] = useState<'presets' | 'custom'>(() =>
    customScrolls.length > 0 ? 'custom' : 'presets',
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);

  const visibleScrolls = tab === 'custom' ? customScrolls : PRO_WAR_SCROLLS;

  const handleSaveNewScroll = (scroll: WarScroll) => {
    saveCustomWarScroll(scopeId, scroll);
    setTab('custom');
  };

  return (
    <section
      id="war-scrolls-section"
      className="bg-[var(--h-surface)] px-4 py-4 space-y-3"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-sans text-base font-bold text-[var(--h-ink)] leading-snug inline-flex items-center gap-2">
            <WaxScrollIcon className="w-4 h-4 text-[var(--h-gold)] shrink-0" />
            War Scrolls
          </h2>
          <p className="font-sans text-xs text-[var(--h-muted)]">
            One-tap workout templates
          </p>
        </div>

        <button
          id="create-war-scroll-btn"
          type="button"
          onClick={() => {
            playForgeSound('click');
            setBuilderOpen(true);
          }}
          className="h-9 px-3 rounded-xl border border-[var(--h-rule-strong)] bg-[var(--h-canvas)] hover:border-[var(--h-ink)]/40 active:scale-95 transition-all font-sans text-xs font-semibold text-[var(--h-ink)] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-[var(--h-accent)]" />
          New
        </button>
      </div>

      {/* Pro Presets vs My Scrolls Switcher */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-[var(--h-rule)] bg-[var(--h-band)]">
        <button
          id="war-scrolls-tab-presets"
          type="button"
          onClick={() => {
            playForgeSound('nav');
            setTab('presets');
          }}
          className={[
            'py-2 px-2 rounded-lg font-sans text-xs font-semibold transition-all cursor-pointer',
            tab === 'presets'
              ? 'bg-[var(--h-surface)] text-[var(--h-ink)] shadow-sm'
              : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
          ].join(' ')}
        >
          Presets ({PRO_WAR_SCROLLS.length})
        </button>
        <button
          id="war-scrolls-tab-custom"
          type="button"
          onClick={() => {
            playForgeSound('nav');
            setTab('custom');
          }}
          className={[
            'py-2 px-2 rounded-lg font-sans text-xs font-semibold transition-all cursor-pointer',
            tab === 'custom'
              ? 'bg-[var(--h-surface)] text-[var(--h-ink)] shadow-sm'
              : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
          ].join(' ')}
        >
          My Scrolls ({customScrolls.length})
        </button>
      </div>

      {/* Scrolls Horizontal Snap Deck */}
      {visibleScrolls.length === 0 ? (
        <div className="p-5 rounded-2xl border border-dashed border-[var(--h-rule-strong)] bg-[var(--h-canvas)] text-center space-y-3">
          <p className="font-sans text-xs text-[var(--h-muted)] leading-relaxed max-w-xs mx-auto">
            No custom scrolls saved yet. Forge your own split or save any
            completed labour from your Stele.
          </p>
          <button
            type="button"
            onClick={() => {
              playForgeSound('click');
              setBuilderOpen(true);
            }}
            className="h-9 px-3.5 rounded-xl bg-[var(--h-accent)] text-[var(--h-accent-ink)] font-sans text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
          >
            <Plus className="w-3.5 h-3.5" />
            Create War Scroll
          </button>
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1 no-scrollbar -mx-1 px-1">
          {visibleScrolls.map((scroll) => {
            const expanded = expandedId === scroll.id;
            const totalTargetSets = scroll.exercises.reduce(
              (sum, e) => sum + e.targetSets,
              0,
            );
            return (
              <article
                key={scroll.id}
                data-war-scroll-id={scroll.id}
                className="snap-start shrink-0 w-[82%] sm:w-[72%] rounded-2xl border border-[var(--h-rule)] bg-[var(--h-canvas)] overflow-hidden flex flex-col justify-between"
              >
                <div className="p-3.5 flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playForgeSound('click');
                      setExpandedId(expanded ? null : scroll.id);
                    }}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <h3 className="font-sans text-[15px] font-bold text-[var(--h-ink)] leading-snug break-words">
                      {scroll.name}
                    </h3>
                    <p className="font-sans text-xs text-[var(--h-muted)] mt-0.5 tabular-nums">
                      {scroll.tag} · {scroll.exercises.length} exercises · {totalTargetSets} sets
                    </p>
                    {scroll.description && (
                      <p className="font-sans text-xs text-[var(--h-muted)] leading-snug mt-1">
                        {scroll.description}
                      </p>
                    )}
                    <span className="inline-flex items-center gap-1 font-sans text-xs font-medium text-[var(--h-accent)] mt-2">
                      {expanded ? 'Hide exercises' : 'Preview exercises'}
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                      />
                    </span>
                  </button>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <button
                      id={`launch-scroll-${scroll.id}`}
                      type="button"
                      onClick={() => {
                        playForgeSound('forgeStart');
                        triggerForgeHaptic('tap');
                        onStartFromScroll(scroll);
                      }}
                      className="h-9 px-3.5 rounded-xl bg-[var(--h-accent)] hover:bg-[var(--h-accent-hover)] text-[var(--h-accent-ink)] font-sans text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                    >
                      <SpearheadIcon className="w-3 h-3" />
                      Start
                    </button>

                    {!scroll.isPreset && (
                      <button
                        type="button"
                        onClick={() => {
                          playForgeSound('remove');
                          deleteCustomWarScroll(scopeId, scroll.id);
                        }}
                        aria-label={`Delete ${scroll.name}`}
                        className="h-8 w-8 rounded-lg border border-[var(--h-rule)] bg-[var(--h-band)] hover:border-[var(--h-accent)] text-[var(--h-muted)] hover:text-[var(--h-accent)] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {expanded && (
                  <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[var(--h-rule-soft)] bg-[var(--h-band)] space-y-2 animate-fade-in">
                    {scroll.exercises.map((ex, i) => (
                      <div
                        key={`${scroll.id}-${ex.exerciseId}-${i}`}
                        className="flex items-start justify-between gap-2"
                      >
                        <div className="flex items-baseline gap-1.5 min-w-0 flex-1">
                          <span className="font-mono text-xs font-bold text-[var(--h-accent)] tabular-nums shrink-0">
                            {ex.targetSets}×
                          </span>
                          <span
                            className={getExerciseNameClass(
                              ex.exerciseName,
                              'compact',
                            )}
                          >
                            {ex.exerciseName}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-[var(--h-muted)] shrink-0 mt-0.5 tabular-nums">
                          {ex.targetReps ? `${ex.targetReps} reps` : ex.primaryMuscle}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <WarScrollBuilderModal
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        exercises={exercises}
        onCreateExercise={onCreateExercise}
        onSaveScroll={handleSaveNewScroll}
      />
    </section>
  );
}
