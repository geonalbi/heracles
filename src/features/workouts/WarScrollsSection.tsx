import { ChevronDown, Play, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { WaxScrollIcon } from '../../components/HeraclesIcons';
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
      className="border-b border-[var(--h-rule)] bg-[var(--h-canvas)] px-4 py-4 space-y-3"
    >
      {/* Section Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[var(--h-gold)]">
            <WaxScrollIcon className="w-3.5 h-3.5 shrink-0" />
            WAR SCROLLS · 1-TAP TEMPLATES
          </span>
          <h2 className="font-display text-base sm:text-lg font-extrabold uppercase tracking-[0.02em] text-[var(--h-ink)] leading-snug mt-0.5">
            Battle Blueprints
          </h2>
        </div>

        <button
          id="create-war-scroll-btn"
          type="button"
          onClick={() => {
            playForgeSound('click');
            setBuilderOpen(true);
          }}
          className="min-h-9 px-2.5 py-1.5 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] hover:border-[var(--h-accent)] hover:text-[var(--h-accent)] active:scale-95 transition-all font-mono text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--h-ink)] inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-[var(--h-accent)]" />
          New Scroll
        </button>
      </div>

      {/* Pro Presets vs My Scrolls Switcher */}
      <div className="grid grid-cols-2 gap-1 p-1 border border-[var(--h-rule-strong)] bg-[var(--h-surface)]">
        <button
          id="war-scrolls-tab-presets"
          type="button"
          onClick={() => {
            playForgeSound('nav');
            setTab('presets');
          }}
          className={[
            'py-2 px-2 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] transition-colors cursor-pointer',
            tab === 'presets'
              ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
              : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
          ].join(' ')}
        >
          Pro Presets ({PRO_WAR_SCROLLS.length})
        </button>
        <button
          id="war-scrolls-tab-custom"
          type="button"
          onClick={() => {
            playForgeSound('nav');
            setTab('custom');
          }}
          className={[
            'py-2 px-2 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] transition-colors cursor-pointer',
            tab === 'custom'
              ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
              : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
          ].join(' ')}
        >
          My Scrolls ({customScrolls.length})
        </button>
      </div>

      {/* Scrolls List */}
      {visibleScrolls.length === 0 ? (
        <div className="p-4 border border-dashed border-[var(--h-rule-strong)] bg-[var(--h-surface)] text-center space-y-2.5">
          <p className="font-sans text-xs text-[var(--h-muted)] leading-relaxed max-w-xs mx-auto">
            No custom War Scrolls saved yet. Forge your own split or save any
            completed Labour from your Stele archive.
          </p>
          <button
            type="button"
            onClick={() => {
              playForgeSound('click');
              setBuilderOpen(true);
            }}
            className="min-h-9 px-3 py-1.5 bg-[var(--h-accent)] text-[var(--h-accent-ink)] font-mono text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer chamfer-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Create First Scroll
          </button>
        </div>
      ) : (
        <div className="space-y-2">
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
                className="border border-[var(--h-rule-strong)] bg-[var(--h-surface)] stone-slab"
              >
                <div className="p-3 flex items-start justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playForgeSound('click');
                      setExpandedId(expanded ? null : scroll.id);
                    }}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-1.5 py-0.5 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] font-mono text-[8.5px] font-extrabold uppercase tracking-wider text-[var(--h-gold)]">
                        {scroll.tag}
                      </span>
                      <span className="font-mono text-[9.5px] text-[var(--h-muted)] tabular-nums uppercase">
                        {scroll.exercises.length} TRIALS · {totalTargetSets} SETS
                      </span>
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.02em] text-[var(--h-ink)] leading-snug mt-1 break-words">
                      {scroll.name}
                    </h3>
                    {scroll.description && (
                      <p className="font-sans text-[12px] text-[var(--h-muted)] leading-snug mt-1">
                        {scroll.description}
                      </p>
                    )}
                    <span className="inline-flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[var(--h-accent)] mt-1.5">
                      {expanded ? 'Hide Trials' : 'Preview Trials'}
                      <ChevronDown
                        className={`w-3 h-3 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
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
                      className="min-h-9 px-3 py-1.5 bg-[var(--h-accent)] hover:bg-[var(--h-accent-hover)] text-[var(--h-accent-ink)] font-condensed text-xs font-extrabold uppercase tracking-[0.12em] inline-flex items-center gap-1 active:scale-95 transition-all cursor-pointer chamfer-sm"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Forge
                    </button>

                    {!scroll.isPreset && (
                      <button
                        type="button"
                        onClick={() => {
                          playForgeSound('remove');
                          deleteCustomWarScroll(scopeId, scroll.id);
                        }}
                        aria-label={`Delete ${scroll.name}`}
                        className="h-8 w-8 border border-[var(--h-rule)] bg-[var(--h-band)] hover:border-[var(--h-accent)] text-[var(--h-muted)] hover:text-[var(--h-accent)] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {expanded && (
                  <div className="px-3 pb-3 pt-2 border-t border-[var(--h-rule-soft)] bg-[var(--h-band)] space-y-1.5 animate-fade-in">
                    {scroll.exercises.map((ex, i) => (
                      <div
                        key={`${scroll.id}-${ex.exerciseId}-${i}`}
                        className="flex items-start justify-between gap-2"
                      >
                        <div className="flex items-baseline gap-1.5 min-w-0 flex-1">
                          <span className="font-mono text-[10px] font-extrabold text-[var(--h-accent)] tabular-nums shrink-0">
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
                        <span className="font-mono text-[9px] uppercase text-[var(--h-muted)] shrink-0 mt-0.5 tabular-nums">
                          {ex.targetReps ? `${ex.targetReps} REPS` : ex.primaryMuscle}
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
