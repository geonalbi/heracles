import { ChevronRight, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ForgeMosaicGrid } from '../../components/ForgeMosaicGrid';
import {
  LaurelMedalIcon,
  SpearheadIcon,
  SteleChiselVignette,
} from '../../components/HeraclesIcons';
import { MeanderRule } from '../../components/MeanderRule';
import type { ChampionGender, PatronPolis } from '../../types/auth';
import type { ExerciseItem, MuscleGroup, WorkoutSession } from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { buildHistoricalPRSummaryMap } from '../../utils/personalRecords';
import {
  analyzeWorkoutDuration,
  applyWorkoutDuration,
} from '../../utils/workoutDuration';
import {
  calculateWorkoutVolume,
  countCompletedSets,
  formatVolume,
  formatWorkoutDate,
  formatWorkoutDuration,
  formatWorkoutTime,
} from '../../utils/workoutMath';
import { WorkoutDetailModal } from './WorkoutDetailModal';
import { WorkoutEditModal } from './WorkoutEditModal';

interface WorkoutHistoryViewProps {
  workouts: WorkoutSession[];
  exercises: ExerciseItem[];
  scopeId?: string;
  championName?: string;
  championEpithet?: string;
  gender?: ChampionGender;
  patronPolis?: PatronPolis;
  unlockedLaboursCount?: number;
  isAuthenticated?: boolean;
  mythicAiConfigured?: boolean;
  onUpdateWorkout: (updated: WorkoutSession) => Promise<boolean>;
  onDeleteWorkout: (workoutId: string) => Promise<void>;
  onCreateExercise: (exercise: ExerciseItem) => Promise<boolean>;
  onStartNewWorkout: () => void;
}

export function WorkoutHistoryView({
  workouts,
  exercises,
  scopeId = 'guest',
  championName,
  championEpithet,
  gender = 'neutral',
  patronPolis = 'sparta',
  unlockedLaboursCount,
  isAuthenticated = false,
  mythicAiConfigured = false,
  onUpdateWorkout,
  onDeleteWorkout,
  onCreateExercise,
  onStartNewWorkout,
}: WorkoutHistoryViewProps) {
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(
    null,
  );
  const [editingWorkoutId, setEditingWorkoutId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'All'>('All');

  const selectedWorkout = useMemo(
    () =>
      selectedWorkoutId
        ? (workouts.find((w) => w.id === selectedWorkoutId) ?? null)
        : null,
    [workouts, selectedWorkoutId],
  );

  const editingWorkout = useMemo(
    () =>
      editingWorkoutId
        ? (workouts.find((w) => w.id === editingWorkoutId) ?? null)
        : null,
    [workouts, editingWorkoutId],
  );

  const prSummaryMap = useMemo(
    () => buildHistoricalPRSummaryMap(workouts),
    [workouts],
  );

  const availableMuscles = useMemo(() => {
    const counts = new Map<MuscleGroup, number>();
    for (const w of workouts) {
      const seen = new Set<MuscleGroup>();
      for (const ex of w.exercises) {
        if (!seen.has(ex.primaryMuscle)) {
          seen.add(ex.primaryMuscle);
          counts.set(ex.primaryMuscle, (counts.get(ex.primaryMuscle) ?? 0) + 1);
        }
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([m]) => m);
  }, [workouts]);

  const filteredWorkouts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workouts.filter((w) => {
      if (
        muscleFilter !== 'All' &&
        !w.exercises.some((ex) => ex.primaryMuscle === muscleFilter)
      ) {
        return false;
      }
      if (!q) return true;
      if (w.title.toLowerCase().includes(q)) return true;
      if (w.notes?.toLowerCase().includes(q)) return true;
      return w.exercises.some(
        (ex) =>
          ex.exerciseName.toLowerCase().includes(q) ||
          ex.primaryMuscle.toLowerCase().includes(q),
      );
    });
  }, [workouts, searchQuery, muscleFilter]);

  const lifetimeVolume = workouts.reduce(
    (sum, w) => sum + calculateWorkoutVolume(w),
    0,
  );

  const visibleWorkouts = filteredWorkouts.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredWorkouts.length - visibleWorkouts.length);
  const hasFilters = searchQuery.trim().length > 0 || muscleFilter !== 'All';

  return (
    <div className="pb-8 animate-tab-enter">
      {/* Clean Stele Header */}
      <header className="px-4 pt-4 pb-3 border-b border-[var(--h-rule-soft)] bg-[var(--h-surface)]">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="font-sans text-xl font-bold tracking-[-0.015em] text-[var(--h-ink)] leading-tight">
            Stele Chronicle
          </h1>
          <span className="font-mono text-xs font-semibold text-[var(--h-muted)] tabular-nums">
            {hasFilters
              ? `${filteredWorkouts.length} / ${workouts.length}`
              : `${workouts.length} ${workouts.length === 1 ? 'labour' : 'labours'}`}
          </span>
        </div>
        {workouts.length > 0 && (
          <p className="font-sans text-xs text-[var(--h-muted)] mt-1 tabular-nums">
            Total tonnage:{' '}
            <strong className="font-mono text-[var(--h-ink)]">
              {formatVolume(lifetimeVolume)}
            </strong>
          </p>
        )}
      </header>
      <MeanderRule pattern="wave" />

      {workouts.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<SteleChiselVignette className="w-10 h-10" />}
            title="Stele Uncarved"
            description="Complete your first labour to carve duration, tonnage, and personal records into stone."
            action={
              <Button fullWidth shape="tabula" onClick={onStartNewWorkout}>
                <SpearheadIcon className="w-4 h-4" />
                Begin First Labour
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="px-4 pt-4 space-y-3">
            <ForgeMosaicGrid workouts={workouts} />

            {/* Instant Search & Muscle Filter Chips */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--h-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="stele-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(25);
                  }}
                  placeholder="Search labours, trials, or notes..."
                  aria-label="Search Stele history"
                  className="w-full h-10 pl-9 pr-9 rounded-xl bg-[var(--h-surface)] border border-[var(--h-rule)] font-sans text-sm sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="h-7 w-7 rounded-full absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-ink)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {availableMuscles.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => {
                      setMuscleFilter('All');
                      setVisibleCount(25);
                    }}
                    className={[
                      'h-7 px-2.5 rounded-full border font-sans text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0',
                      muscleFilter === 'All'
                        ? 'bg-[var(--h-ink)] border-[var(--h-ink)] text-[var(--h-canvas)]'
                        : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                    ].join(' ')}
                  >
                    All
                  </button>
                  {availableMuscles.map((muscle) => (
                    <button
                      key={muscle}
                      type="button"
                      onClick={() => {
                        setMuscleFilter(muscle);
                        setVisibleCount(25);
                      }}
                      className={[
                        'h-7 px-2.5 rounded-full border font-sans text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0',
                        muscleFilter === muscle
                          ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)]'
                          : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                      ].join(' ')}
                    >
                      {muscle}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div
            className="p-4 space-y-5"
            aria-label="Completed labours list"
          >
            {visibleWorkouts.length === 0 ? (
              <div className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] p-6 text-center space-y-2">
                <p className="font-sans text-sm font-bold text-[var(--h-ink)]">
                  No matching labours found
                </p>
                <p className="font-sans text-xs text-[var(--h-muted)]">
                  Try clearing your search or selecting a different muscle group.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setMuscleFilter('All');
                  }}
                  className="mt-1 px-3 py-1.5 rounded-lg border border-[var(--h-rule-strong)] bg-[var(--h-band)] font-sans text-xs font-semibold text-[var(--h-ink)] cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            ) : null}
            {(() => {
              const groups: { monthLabel: string; items: typeof visibleWorkouts }[] = [];
              for (const workout of visibleWorkouts) {
                const ts = workout.finishedAt ?? workout.startedAt;
                const monthLabel = new Date(ts).toLocaleDateString('en-US', {
                  month: 'long',
                  year: 'numeric',
                });
                const last = groups[groups.length - 1];
                if (last && last.monthLabel === monthLabel) {
                  last.items.push(workout);
                } else {
                  groups.push({ monthLabel, items: [workout] });
                }
              }

              return groups.map((group) => (
                <section key={group.monthLabel} className="space-y-3">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <h3 className="font-sans text-[11px] font-bold uppercase tracking-wider text-[var(--h-muted)]">
                      {group.monthLabel}
                    </h3>
                    <span className="font-mono text-[10px] font-semibold text-[var(--h-faint)] tabular-nums">
                      {group.items.length}{' '}
                      {group.items.length === 1 ? 'labour' : 'labours'}
                    </span>
                  </div>

                  <div className="pl-5 ml-1.5 border-l-2 border-[var(--h-rule)] space-y-3">
                    {group.items.map((workout) => {
                      const volume = calculateWorkoutVolume(workout);
                      const completedSets = countCompletedSets(workout);
                      const timestamp = workout.finishedAt ?? workout.startedAt;
                      const prSummary = prSummaryMap.get(workout.id);
                      const hasPR = Boolean(prSummary && prSummary.totalMedals > 0);
                      const musclePills = Array.from(
                        new Set(workout.exercises.map((ex) => ex.primaryMuscle)),
                      ).slice(0, 3);

                      return (
                        <div key={workout.id} className="relative">
                          <span
                            aria-hidden="true"
                            className={[
                              'absolute -left-[27px] top-5 w-3 h-3 rounded-full ring-4 ring-[var(--h-canvas)]',
                              hasPR
                                ? 'bg-[var(--h-gold)] shadow-[0_0_8px_rgba(212,175,55,0.45)]'
                                : 'bg-[var(--h-accent)]',
                            ].join(' ')}
                          />
                          <article className="bento-card rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] hover:border-[var(--h-rule-strong)] transition-colors overflow-hidden">
                            <button
                              type="button"
                              onClick={() => setSelectedWorkoutId(workout.id)}
                              className="w-full text-left p-4 space-y-3 cursor-pointer"
                            >
                              {/* Top Row */}
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <h2 className="font-sans text-base font-bold text-[var(--h-ink)] leading-snug break-words [overflow-wrap:anywhere]">
                                    {workout.title}
                                  </h2>
                                  <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-1">
                                    <p className="font-mono text-[11px] text-[var(--h-muted)]">
                                      {formatWorkoutDate(timestamp)} ·{' '}
                                      {formatWorkoutTime(timestamp)}
                                    </p>
                                    {prSummary && prSummary.totalMedals > 0 && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--h-gold-bg)] text-[var(--h-gold)] font-sans text-[10px] font-bold tabular-nums">
                                        <LaurelMedalIcon className="w-3 h-3 shrink-0" />
                                        {prSummary.totalMedals}{' '}
                                        {prSummary.brokenCount > 0
                                          ? prSummary.totalMedals === 1
                                            ? 'PR'
                                            : 'PRs'
                                          : prSummary.totalMedals === 1
                                            ? 'PB'
                                            : 'PBs'}
                                      </span>
                                    )}
                                  </div>
                                  {musclePills.length > 0 && (
                                    <div className="flex items-center flex-wrap gap-1.5 mt-2">
                                      {musclePills.map((muscle) => (
                                        <span
                                          key={muscle}
                                          className="px-2 py-0.5 rounded-full bg-[var(--h-band)] border border-[var(--h-rule-soft)] font-sans text-[10px] font-semibold text-[var(--h-muted)]"
                                        >
                                          {muscle}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <ChevronRight className="w-4 h-4 text-[var(--h-faint)] mt-1 shrink-0" />
                              </div>

                              {/* Clean Metrics Strip */}
                              <div className="grid grid-cols-3 rounded-xl bg-[var(--h-band)] divide-x divide-[var(--h-rule-soft)] tabular-nums">
                                <div className="px-3 py-2">
                                  <span className="font-sans text-[10.5px] text-[var(--h-muted)] block">
                                    Forge Time
                                  </span>
                                  {(() => {
                                    const durationCheck = analyzeWorkoutDuration(workout);
                                    return (
                                      <span
                                        className={[
                                          'font-mono text-xs font-bold inline-flex items-center gap-1',
                                          durationCheck.isLikelyForgotten
                                            ? 'text-[var(--h-gold)]'
                                            : 'text-[var(--h-ink)]',
                                        ].join(' ')}
                                      >
                                        {formatWorkoutDuration(
                                          workout.startedAt,
                                          workout.finishedAt,
                                        )}
                                        {durationCheck.isLikelyForgotten && (
                                          <span className="font-sans text-[9.5px] font-bold uppercase tracking-wide opacity-90">
                                            · Fix
                                          </span>
                                        )}
                                      </span>
                                    );
                                  })()}
                                </div>
                                <div className="px-3 py-2">
                                  <span className="font-sans text-[10.5px] text-[var(--h-muted)] block">
                                    Tonnage
                                  </span>
                                  <span className="font-mono text-xs font-bold text-[var(--h-ink)]">
                                    {formatVolume(volume)}
                                  </span>
                                </div>
                                <div className="px-3 py-2">
                                  <span className="font-sans text-[10.5px] text-[var(--h-muted)] block">
                                    Sets
                                  </span>
                                  <span className="font-mono text-xs font-bold text-[var(--h-ink)]">
                                    {completedSets}
                                  </span>
                                </div>
                              </div>

                              {/* Movement Summary Lines */}
                              <div className="space-y-1.5 pt-0.5">
                                {workout.exercises.slice(0, 4).map((ex) => (
                                  <div
                                    key={ex.id}
                                    className="flex items-start justify-between gap-2.5"
                                  >
                                    <div className="flex items-baseline gap-1.5 min-w-0 flex-1">
                                      <span className="font-mono text-xs text-[var(--h-muted)] tabular-nums font-semibold shrink-0">
                                        {ex.sets.length}×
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
                                    <span className="font-sans text-[11px] text-[var(--h-muted)] shrink-0 mt-0.5">
                                      {ex.primaryMuscle}
                                    </span>
                                  </div>
                                ))}
                                {workout.exercises.length > 4 && (
                                  <p className="font-sans text-xs text-[var(--h-muted)] pt-0.5">
                                    +{workout.exercises.length - 4} more exercises
                                  </p>
                                )}
                              </div>
                            </button>
                          </article>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ));
            })()}
          </div>

          {remainingCount > 0 && (
            <div className="px-4 pt-1">
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => setVisibleCount((c) => c + 25)}
              >
                Show {Math.min(25, remainingCount)} More ({remainingCount} remaining)
              </Button>
            </div>
          )}
        </>
      )}

      <WorkoutDetailModal
        workout={editingWorkout ? null : selectedWorkout}
        prSummary={
          selectedWorkout ? prSummaryMap.get(selectedWorkout.id) : undefined
        }
        scopeId={scopeId}
        championName={championName}
        championEpithet={championEpithet}
        gender={gender}
        patronPolis={patronPolis}
        unlockedLaboursCount={unlockedLaboursCount}
        isAuthenticated={isAuthenticated}
        mythicAiConfigured={mythicAiConfigured}
        onClose={() => setSelectedWorkoutId(null)}
        onEdit={
          selectedWorkout
            ? () => setEditingWorkoutId(selectedWorkout.id)
            : undefined
        }
        onQuickFixDuration={(w, targetMinutes) =>
          onUpdateWorkout(applyWorkoutDuration(w, targetMinutes))
        }
        onDelete={onDeleteWorkout}
      />

      {editingWorkout && (
        <WorkoutEditModal
          key={editingWorkout.id}
          workout={editingWorkout}
          allWorkouts={workouts}
          exercises={exercises}
          gender={gender}
          onClose={() => setEditingWorkoutId(null)}
          onSave={onUpdateWorkout}
          onCreateExercise={onCreateExercise}
        />
      )}
    </div>
  );
}
