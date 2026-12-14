import {
  CheckCircle2,
  Dices,
  Plus,
  Share2,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import {
  CarvedSteleIcon,
  DoricCodexIcon,
  ForgedAnvilIcon,
  LaurelMedalIcon,
} from '../../components/HeraclesIcons';
import { HeraclesLogo } from '../../components/HeraclesLogo';
import { MarbleIntegrityMap } from '../../components/MarbleIntegrityMap';
import { Modal } from '../../components/Modal';
import { RollingNumber } from '../../components/RollingNumber';
import { UserAvatar } from '../../components/UserAvatar';
import type { UserAccount } from '../../types/auth';
import type {
  ExerciseItem,
  LastExercisePerformance,
  MuscleGroup,
  RestTimerState,
  SetEntry,
  WarScroll,
  WorkoutSession,
} from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { playForgeSound } from '../../utils/forgeAudio';
import { triggerForgeHaptic } from '../../utils/haptics';
import { computeMarbleIntegrity } from '../../utils/muscleRecovery';
import {
  generateChampionTitle,
  generateWorkoutTitle,
  isDefaultWorkoutTitle,
} from '../../utils/mythicTitles';
import {
  buildExerciseBestMap,
  evaluateSessionPRs,
  willCompletingSetEarnPR,
} from '../../utils/personalRecords';
import { generateWarmupRampSets } from '../../utils/prHunter';
import {
  calculateWorkoutVolume,
  countCompletedSets,
  formatTimerSeconds,
  formatVolume,
  formatWorkoutDate,
  isSetValidForCompletion,
  sanitizeWorkoutForFinish,
} from '../../utils/workoutMath';
import { ExercisePickerModal } from '../exercises/ExercisePickerModal';
import { StelePosterModal } from './StelePosterModal';
import { WarScrollsSection } from './WarScrollsSection';
import { WorkoutExerciseCard } from './WorkoutExerciseCard';

interface ActiveWorkoutViewProps {
  currentUser: UserAccount | null;
  activeWorkout: WorkoutSession | null;
  completedWorkouts: WorkoutSession[];
  completedWorkoutsCount: number;
  latestCompletedWorkout: WorkoutSession | null;
  exercises: ExerciseItem[];
  lastPerformanceMap: Map<string, LastExercisePerformance>;
  restTimer: RestTimerState;
  onStartWorkout: () => void;
  onStartFromScroll: (scroll: WarScroll) => void;
  onStartMuscleLabour: (muscle: MuscleGroup) => void;
  onUpdateWorkout: (updater: (prev: WorkoutSession) => WorkoutSession) => void;
  onAddExercises: (selected: ExerciseItem[]) => void;
  onFinishWorkout: (overrideTitle?: string) => Promise<boolean>;
  onDiscardWorkout: () => Promise<void>;
  onCreateExercise: (exercise: ExerciseItem) => Promise<boolean>;
  onOpenRestTimer: () => void;
  onQuickStartRest: (seconds: number) => void;
  onGoToExercises: () => void;
  onGoToHistory: () => void;
  onOpenAccount: () => void;
}

export function ActiveWorkoutView({
  currentUser,
  activeWorkout,
  completedWorkouts,
  completedWorkoutsCount,
  latestCompletedWorkout,
  exercises,
  lastPerformanceMap,
  restTimer,
  onStartWorkout,
  onStartFromScroll,
  onStartMuscleLabour,
  onUpdateWorkout,
  onAddExercises,
  onFinishWorkout,
  onDiscardWorkout,
  onCreateExercise,
  onOpenRestTimer,
  onQuickStartRest,
  onGoToExercises,
  onGoToHistory,
  onOpenAccount,
}: ActiveWorkoutViewProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [discardModalOpen, setDiscardModalOpen] = useState(false);
  const [posterPreviewOpen, setPosterPreviewOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [titleRollCount, setTitleRollCount] = useState(0);
  const [sealTitleDraft, setSealTitleDraft] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const championGender = currentUser?.gender ?? 'neutral';
  const championEpithet = useMemo(
    () => generateChampionTitle(completedWorkouts, 0, championGender).title,
    [completedWorkouts, championGender],
  );
  const marbleIntegrity = useMemo(
    () => computeMarbleIntegrity(completedWorkouts),
    [completedWorkouts],
  );
  const startedAt = activeWorkout?.startedAt ?? null;

  useEffect(() => {
    if (startedAt === null) {
      return;
    }
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  const elapsedSec =
    startedAt === null
      ? 0
      : Math.max(0, Math.floor((nowMs - startedAt) / 1000));

  const alreadyAddedIds = useMemo(
    () => new Set(activeWorkout?.exercises.map((e) => e.exerciseId) ?? []),
    [activeWorkout],
  );

  if (!activeWorkout) {
    const readinessPct = marbleIntegrity.overallIntegrityPct;
    const readinessDotClass =
      readinessPct >= 80
        ? 'bg-[var(--h-done-accent)]'
        : readinessPct >= 50
          ? 'bg-[var(--h-gold)]'
          : 'bg-[var(--h-accent)]';

    return (
      <div className="pb-8">
        {/* Clean Editorial Cover Launcher */}
        <section className="px-5 pt-6 pb-6 bg-[var(--h-surface)] border-b border-[var(--h-rule-soft)]">
          <div className="space-y-5">
            {/* Readiness & Champion Epithet Row */}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--h-band)] font-sans text-xs font-medium text-[var(--h-ink-body)] tabular-nums">
                <span
                  className={`h-2 w-2 rounded-full ${readinessDotClass} shrink-0`}
                />
                Readiness {readinessPct}%
              </span>
              <span className="font-sans text-xs font-semibold text-[var(--h-gold)] truncate">
                {currentUser ? championEpithet : 'HERACLES Logbook'}
              </span>
            </div>

            {/* Cover Masthead */}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold tracking-[-0.01em] text-[var(--h-ink)] leading-[1.06]">
                  Ready to <span className="text-[var(--h-accent)]">train?</span>
                </h1>
                <p className="font-sans text-sm text-[var(--h-muted)] leading-relaxed mt-2 max-w-[245px]">
                  Log sets fast, track personal records, and monitor muscle recovery.
                </p>
              </div>
              <span className="w-[68px] h-[68px] rounded-[22.5%] overflow-hidden border border-[var(--h-rule-strong)] shadow-sm shrink-0 block mt-0.5">
                <HeraclesLogo size={68} framed />
              </span>
            </div>

            {/* Primary Start CTA */}
            <Button
              id="start-workout-btn"
              variant="primary"
              size="lg"
              sound="forgeStart"
              fullWidth
              onClick={() => {
                triggerForgeHaptic('tap');
                onStartWorkout();
              }}
            >
              <ForgedAnvilIcon className="w-5 h-5" />
              Start Workout
            </Button>
          </div>
        </section>

        {/* Twin Overview Cards */}
        <div className="grid grid-cols-2 gap-3 px-4 py-4 border-b border-[var(--h-rule)] bg-[var(--h-canvas)]">
          <button
            type="button"
            onClick={() => {
              playForgeSound('nav');
              onGoToHistory();
            }}
            className="text-left p-4 rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] hover:border-[var(--h-rule-strong)] active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-[var(--h-muted)]">
              <CarvedSteleIcon className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
              Workouts
            </span>
            <p className="font-condensed text-3xl font-extrabold text-[var(--h-ink)] tabular-nums leading-none mt-2">
              {completedWorkoutsCount}
            </p>
            <p className="font-sans text-[11.5px] text-[var(--h-muted)] mt-1.5 truncate">
              {latestCompletedWorkout
                ? `Last ${formatWorkoutDate(latestCompletedWorkout.finishedAt ?? latestCompletedWorkout.startedAt)}`
                : 'No workouts yet'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              playForgeSound('nav');
              onGoToExercises();
            }}
            className="text-left p-4 rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] hover:border-[var(--h-rule-strong)] active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-[var(--h-muted)]">
              <DoricCodexIcon className="w-3.5 h-3.5 text-[var(--h-accent)] shrink-0" />
              Exercises
            </span>
            <p className="font-condensed text-3xl font-extrabold text-[var(--h-ink)] tabular-nums leading-none mt-2">
              {exercises.length}
            </p>
            <p className="font-sans text-[11.5px] text-[var(--h-muted)] mt-1.5 truncate">
              Browse or create custom
            </p>
          </button>
        </div>

        {/* Saved Templates ("War Scrolls") + Curated Pro Presets */}
        <WarScrollsSection
          scopeId={currentUser?.id ?? 'guest'}
          exercises={exercises}
          onStartFromScroll={onStartFromScroll}
          onCreateExercise={onCreateExercise}
        />

        {/* 72-Hour Marble Integrity Muscle Recovery Statue Map */}
        <MarbleIntegrityMap
          completedWorkouts={completedWorkouts}
          onStartMuscleLabour={onStartMuscleLabour}
        />

        {/* Most Recent Workout Card */}
        {latestCompletedWorkout && (
          <section className="px-4 py-4">
            <div className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] p-4 space-y-2">
              <div className="flex items-center justify-between font-sans text-xs">
                <span className="text-[var(--h-muted)] font-medium">
                  Latest workout
                </span>
                <span className="font-mono text-[11px] text-[var(--h-muted)]">
                  {formatWorkoutDate(
                    latestCompletedWorkout.finishedAt ??
                      latestCompletedWorkout.startedAt,
                  )}
                </span>
              </div>
              <p className="font-sans text-base font-bold text-[var(--h-ink)] leading-snug break-words [overflow-wrap:anywhere]">
                {latestCompletedWorkout.title}
              </p>
              <div className="flex items-center gap-4 font-mono text-xs text-[var(--h-muted)] tabular-nums">
                <span>
                  {latestCompletedWorkout.exercises.length}{' '}
                  {latestCompletedWorkout.exercises.length === 1
                    ? 'exercise'
                    : 'exercises'}
                </span>
                <span>
                  {countCompletedSets(latestCompletedWorkout)}{' '}
                  {countCompletedSets(latestCompletedWorkout) === 1
                    ? 'set'
                    : 'sets'}
                </span>
                <span className="text-[var(--h-ink)] font-semibold">
                  {formatVolume(calculateWorkoutVolume(latestCompletedWorkout))}
                </span>
              </div>
            </div>
          </section>
        )}
      </div>
    );
  }

  const totalVolume = calculateWorkoutVolume(activeWorkout);
  const completedSetsCount = countCompletedSets(activeWorkout);
  const totalSetsCount = activeWorkout.exercises.reduce(
    (sum, ex) => sum + ex.sets.length,
    0,
  );
  const validCompletedSetsCount = activeWorkout.exercises.reduce(
    (sum, ex) =>
      sum +
      ex.sets.filter((s) => s.completed && isSetValidForCompletion(s)).length,
    0,
  );
  const uncheckedSetsCount = totalSetsCount - validCompletedSetsCount;

  const handleUpdateSet = (
    workoutExerciseId: string,
    setId: string,
    patch: Partial<SetEntry>,
  ) => {
    onUpdateWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== workoutExerciseId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => {
            if (s.id !== setId) return s;
            const updated: SetEntry = { ...s, ...patch };
            if (updated.completed && !isSetValidForCompletion(updated)) {
              updated.completed = false;
              updated.completedAt = undefined;
            }
            return updated;
          }),
        };
      }),
    }));
  };

  const handleToggleSetComplete = (workoutExerciseId: string, setId: string) => {
    onUpdateWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== workoutExerciseId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => {
            if (s.id !== setId) return s;
            const nextCompleted = !s.completed;
            if (nextCompleted && !isSetValidForCompletion(s)) {
              return s;
            }
            return {
              ...s,
              weightKg: s.weightKg ?? 0,
              completed: nextCompleted,
              completedAt: nextCompleted ? Date.now() : undefined,
            };
          }),
        };
      }),
    }));
  };

  const handleAddSet = (workoutExerciseId: string) => {
    onUpdateWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== workoutExerciseId) return ex;
        const prevSet = ex.sets[ex.sets.length - 1];
        const nextSet: SetEntry = {
          id: `set-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          weightKg: prevSet?.weightKg ?? null,
          reps: prevSet?.reps ?? null,
          setType: 'normal',
          completed: false,
        };
        return {
          ...ex,
          sets: [...ex.sets, nextSet],
        };
      }),
    }));
  };

  const handleDeleteSet = (workoutExerciseId: string, setId: string) => {
    onUpdateWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== workoutExerciseId) return ex;
        if (ex.sets.length <= 1) return ex;
        return {
          ...ex,
          sets: ex.sets.filter((s) => s.id !== setId),
        };
      }),
    }));
  };

  const handleRemoveExercise = (workoutExerciseId: string) => {
    onUpdateWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((ex) => ex.id !== workoutExerciseId),
    }));
  };

  const exerciseBestMap = buildExerciseBestMap(
    completedWorkouts,
    activeWorkout.id,
  );

  const handleAddWarmupRamp = (workoutExerciseId: string) => {
    onUpdateWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== workoutExerciseId) return ex;
        const workingWeight =
          ex.sets.reduce((max, s) => Math.max(max, s.weightKg ?? 0), 0) ||
          lastPerformanceMap.get(ex.exerciseId)?.sets[0]?.weightKg ||
          exerciseBestMap.get(ex.exerciseId)?.bestWeightKg ||
          40;
        const rampSets = generateWarmupRampSets(workingWeight, ex.equipment);
        return {
          ...ex,
          sets: [...rampSets, ...ex.sets],
        };
      }),
    }));
  };

  const handleApplyPRTarget = (
    workoutExerciseId: string,
    weightKg: number,
    reps: number,
  ) => {
    onUpdateWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== workoutExerciseId) return ex;
        const firstUncheckedIdx = ex.sets.findIndex((s) => !s.completed);
        if (firstUncheckedIdx >= 0) {
          return {
            ...ex,
            sets: ex.sets.map((s, idx) =>
              idx === firstUncheckedIdx ? { ...s, weightKg, reps } : s,
            ),
          };
        }
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `set-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
              weightKg,
              reps,
              setType: 'normal',
              completed: false,
            },
          ],
        };
      }),
    }));
  };

  const sessionPRs = evaluateSessionPRs(activeWorkout, completedWorkouts);

  const suggestedTitleInfo = generateWorkoutTitle(
    activeWorkout,
    completedWorkouts,
    titleRollCount,
    championGender,
  );

  const handleRerollActiveTitle = () => {
    const nextRoll = titleRollCount + 1;
    setTitleRollCount(nextRoll);
    const nextSuggestion = generateWorkoutTitle(
      activeWorkout,
      completedWorkouts,
      nextRoll,
      championGender,
    );
    playForgeSound('ironTap');
    onUpdateWorkout((prev) => ({ ...prev, title: nextSuggestion.title }));
  };

  const handleOpenFinishModal = () => {
    const initialTitle = isDefaultWorkoutTitle(activeWorkout.title)
      ? suggestedTitleInfo.title
      : activeWorkout.title;
    setSealTitleDraft(initialTitle);
    setFinishModalOpen(true);
  };

  const handleRerollSealTitle = () => {
    const nextRoll = titleRollCount + 1;
    setTitleRollCount(nextRoll);
    const nextSuggestion = generateWorkoutTitle(
      activeWorkout,
      completedWorkouts,
      nextRoll,
      championGender,
    );
    playForgeSound('ironTap');
    setSealTitleDraft(nextSuggestion.title);
  };

  const handleConfirmFinish = async () => {
    setFinishing(true);
    const finalTitle = sealTitleDraft.trim() || suggestedTitleInfo.title;
    const saved = await onFinishWorkout(finalTitle);
    setFinishing(false);
    if (saved) {
      playForgeSound('seal');
      triggerForgeHaptic('seal');
      setFinishModalOpen(false);
    } else {
      playForgeSound('error');
    }
  };

  return (
    <div className="pb-8">
      {/* Sticky Live Workout Header */}
      <div className="sticky top-0 z-20 bg-[var(--h-surface)]/95 backdrop-blur-md border-b border-[var(--h-rule)]">
        <div className="safe-x py-2.5 flex items-center justify-between gap-2 border-b border-[var(--h-rule-soft)]">
          <div className="flex items-center gap-2 min-w-0">
            {currentUser && (
              <button
                id="workout-header-avatar-btn"
                type="button"
                onClick={() => {
                  playForgeSound('nav');
                  onOpenAccount();
                }}
                aria-label={`Open ${currentUser.displayName} profile`}
                title={`${currentUser.displayName} (@${currentUser.username})`}
                className="relative h-9 w-9 rounded-full flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
              >
                <UserAvatar
                  src={currentUser.avatarUrl}
                  name={currentUser.displayName}
                  role={currentUser.role}
                  status={currentUser.status}
                  size={34}
                />
              </button>
            )}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--h-accent-soft)] shrink-0">
              <span className="h-2 w-2 rounded-full bg-[var(--h-accent)] animate-pulse shrink-0" />
              <span className="font-sans text-xs font-semibold text-[var(--h-accent)] whitespace-nowrap">
                Live
              </span>
            </div>
            {sessionPRs.totalMedals > 0 && (
              <span
                id="live-pr-counter-badge"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--h-gold)] text-[#1a1308] font-sans text-xs font-bold shrink-0 animate-pr-stamp"
              >
                <LaurelMedalIcon className="w-3.5 h-3.5 shrink-0" />
                {sessionPRs.totalMedals}{' '}
                {sessionPRs.brokenCount > 0 ? 'PR' : 'PB'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              id="open-rest-timer-btn"
              type="button"
              onClick={onOpenRestTimer}
              className={[
                'h-10 px-3 rounded-xl border font-mono text-xs font-semibold tabular-nums inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer',
                restTimer.status === 'running'
                  ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)]'
                  : restTimer.status === 'completed'
                    ? 'bg-[var(--h-done-accent)] border-[var(--h-done-accent)] text-[var(--h-done-ink)]'
                    : restTimer.status === 'paused'
                      ? 'bg-[var(--h-gold-bg)] border-[var(--h-gold)] text-[var(--h-gold)]'
                      : 'bg-[var(--h-canvas)] border-[var(--h-rule-strong)] text-[var(--h-ink)] hover:border-[var(--h-ink)]/40',
              ].join(' ')}
              aria-label="Open rest timer"
            >
              <Timer className="w-3.5 h-3.5" />
              {restTimer.status === 'running' || restTimer.status === 'paused'
                ? formatTimerSeconds(restTimer.remainingSec)
                : restTimer.status === 'completed'
                  ? 'Done'
                  : 'Rest'}
            </button>

            <Button
              id="finish-workout-btn"
              variant="success"
              size="md"
              onClick={handleOpenFinishModal}
            >
              Finish
            </Button>
          </div>
        </div>

        {/* Clean 3-Stat Live Telemetry Strip */}
        <div className="grid grid-cols-3 divide-x divide-[var(--h-rule-soft)] bg-[var(--h-canvas)]">
          <div className="px-3 py-2">
            <span className="block font-sans text-[11px] font-medium text-[var(--h-muted)]">
              Duration
            </span>
            <span className="font-mono text-sm font-bold text-[var(--h-ink)] tabular-nums">
              {formatTimerSeconds(elapsedSec)}
            </span>
          </div>

          <div className="px-3 py-2">
            <span className="block font-sans text-[11px] font-medium text-[var(--h-muted)]">
              Volume
            </span>
            <RollingNumber
              value={totalVolume}
              formatter={formatVolume}
              className="font-mono text-sm font-bold text-[var(--h-ink)] tabular-nums truncate block"
            />
          </div>

          <div className="px-3 py-2">
            <span className="block font-sans text-[11px] font-medium text-[var(--h-muted)]">
              Sets
            </span>
            <span className="font-mono text-sm font-bold text-[var(--h-ink)] tabular-nums">
              <RollingNumber value={completedSetsCount} />
              <span className="text-[var(--h-muted)]">/{totalSetsCount}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Editable Session Title & Rest Presets */}
      <div className="safe-x pt-4 pb-3 border-b border-[var(--h-rule)] bg-[var(--h-canvas)] space-y-2.5">
        <div className="flex items-center gap-2">
          <label className="block flex-1 min-w-0">
            <span className="sr-only">Workout title</span>
            <input
              id="workout-title-input"
              type="text"
              maxLength={60}
              value={activeWorkout.title}
              onChange={(e) =>
                onUpdateWorkout((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Workout name..."
              className="w-full min-h-11 bg-transparent font-sans text-xl sm:text-2xl font-bold tracking-[-0.015em] text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none border-b border-transparent focus:border-[var(--h-accent)] pb-1 transition-colors"
            />
          </label>
          <button
            id="reroll-workout-title-btn"
            type="button"
            onClick={handleRerollActiveTitle}
            title="Generate a funny session name from your lifts"
            aria-label="Generate funny workout name"
            className="h-9 px-3 rounded-xl border border-[var(--h-rule-strong)] bg-[var(--h-surface)] hover:border-[var(--h-ink)]/40 active:scale-95 transition-all font-sans text-xs font-semibold text-[var(--h-ink)] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Dices className="w-3.5 h-3.5 text-[var(--h-gold)]" />
            Name
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="font-sans text-xs font-medium text-[var(--h-muted)] mr-1 shrink-0">
            Rest:
          </span>
          {[60, 90, 120, 180].map((sec) => {
            const isActivePreset =
              restTimer.status === 'running' && restTimer.durationSec === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => onQuickStartRest(sec)}
                className={[
                  'h-8 min-w-11 px-2.5 rounded-full border font-mono text-xs font-semibold tabular-nums transition-all active:scale-95 cursor-pointer shrink-0',
                  isActivePreset
                    ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)]'
                    : 'bg-[var(--h-surface)] border-[var(--h-rule-strong)] text-[var(--h-ink)] hover:border-[var(--h-ink)]/40',
                ].join(' ')}
              >
                {sec}s
              </button>
            );
          })}
        </div>
      </div>

      {/* Exercise List */}
      {activeWorkout.exercises.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<ForgedAnvilIcon className="w-6 h-6" />}
            title="No exercises added yet"
            description="Pick exercises from the library to start logging sets and weight."
            action={
              <Button
                id="empty-add-exercise-btn"
                sound="addPlate"
                fullWidth
                onClick={() => setPickerOpen(true)}
              >
                <Plus className="w-4 h-4" />
                Add Exercise
              </Button>
            }
          />
        </div>
      ) : (
        <div className="divide-y divide-[var(--h-rule)]">
          {activeWorkout.exercises.map((ex, idx) => (
            <WorkoutExerciseCard
              key={ex.id}
              index={idx + 1}
              exercise={ex}
              lastPerformance={lastPerformanceMap.get(ex.exerciseId)}
              priorBest={exerciseBestMap.get(ex.exerciseId)}
              prBadgesBySetId={sessionPRs.bySetId}
              willSetEarnPR={(setId) =>
                willCompletingSetEarnPR(
                  activeWorkout,
                  ex.id,
                  setId,
                  completedWorkouts,
                )
              }
              onAddSet={() => handleAddSet(ex.id)}
              onAddWarmupRamp={() => handleAddWarmupRamp(ex.id)}
              onApplyPRTarget={(w, r) => handleApplyPRTarget(ex.id, w, r)}
              onUpdateSet={(setId, patch) =>
                handleUpdateSet(ex.id, setId, patch)
              }
              onToggleSetComplete={(setId) =>
                handleToggleSetComplete(ex.id, setId)
              }
              onDeleteSet={(setId) => handleDeleteSet(ex.id, setId)}
              onRemoveExercise={() => handleRemoveExercise(ex.id)}
            />
          ))}
        </div>
      )}

      {/* Workout Notes */}
      <div className="px-4 py-4 border-t border-[var(--h-rule)] bg-[var(--h-band)]">
        <label
          htmlFor="workout-notes-input"
          className="block font-sans text-xs font-semibold text-[var(--h-muted)] mb-2"
        >
          Notes (optional)
        </label>
        <textarea
          id="workout-notes-input"
          rows={2}
          maxLength={400}
          value={activeWorkout.notes ?? ''}
          onChange={(e) =>
            onUpdateWorkout((prev) => ({ ...prev, notes: e.target.value }))
          }
          placeholder="Bar speed, grip, cues for next time..."
          className="w-full rounded-xl bg-[var(--h-surface)] border border-[var(--h-rule-strong)] p-3 font-sans text-sm text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)] resize-none"
        />
      </div>

      {/* Bottom Session Controls */}
      <div className="px-4 pt-4 space-y-2.5">
        <Button
          id="add-exercise-btn"
          variant="primary"
          size="lg"
          sound="addPlate"
          fullWidth
          onClick={() => setPickerOpen(true)}
        >
          <Plus className="w-5 h-5" />
          Add Exercise
        </Button>

        <Button
          id="discard-workout-btn"
          variant="danger"
          size="md"
          sound="click"
          fullWidth
          onClick={() => setDiscardModalOpen(true)}
        >
          <X className="w-4 h-4" />
          Discard Workout
        </Button>
      </div>

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        exercises={exercises}
        alreadyAddedIds={alreadyAddedIds}
        onConfirmSelection={onAddExercises}
        onCreateExercise={onCreateExercise}
      />

      {/* Finish Workout Confirmation Modal */}
      <Modal
        id="finish-workout-modal"
        open={finishModalOpen}
        onClose={() => setFinishModalOpen(false)}
        title="Finish Workout?"
        subtitle="Save this session to your workout history"
        footer={
          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              sound="dismiss"
              className="flex-1"
              onClick={() => setFinishModalOpen(false)}
            >
              Keep Training
            </Button>
            {validCompletedSetsCount > 0 && (
              <Button
                id="confirm-finish-workout-btn"
                variant="success"
                sound="none"
                className="flex-1"
                disabled={finishing}
                onClick={handleConfirmFinish}
              >
                <CheckCircle2 className="w-4 h-4" />
                {finishing ? 'Saving...' : 'Save Workout'}
              </Button>
            )}
          </div>
        }
      >
        {validCompletedSetsCount === 0 ? (
          <p className="font-sans text-sm text-[var(--h-ink-body)] leading-relaxed">
            No completed sets yet. Check off at least one set with reps before
            saving this workout, or discard it.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Auto-Generated Funny Workout Title Editor */}
            <div className="p-3.5 rounded-2xl border border-[var(--h-rule-strong)] bg-[var(--h-surface)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="seal-workout-title-input"
                  className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[var(--h-gold)]"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  Session Title
                </label>
                <button
                  id="seal-reroll-title-btn"
                  type="button"
                  onClick={handleRerollSealTitle}
                  className="h-8 px-2.5 rounded-lg border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-ink)]/40 active:scale-95 transition-all font-sans text-xs font-medium text-[var(--h-ink)] inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Dices className="w-3.5 h-3.5 text-[var(--h-accent)]" />
                  New Name
                </button>
              </div>
              <input
                id="seal-workout-title-input"
                type="text"
                maxLength={60}
                value={sealTitleDraft}
                onChange={(e) => setSealTitleDraft(e.target.value)}
                placeholder={suggestedTitleInfo.title}
                className="w-full h-11 px-3 rounded-xl bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-sans text-base font-bold text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
              />
              {suggestedTitleInfo.reason && (
                <p className="font-sans text-xs text-[var(--h-muted)] leading-snug break-words">
                  Based on: {suggestedTitleInfo.reason}
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 rounded-2xl border border-[var(--h-rule)] divide-x divide-[var(--h-rule)] bg-[var(--h-surface)] overflow-hidden">
              <div className="p-3 text-center">
                <span className="block font-sans text-[11px] font-medium text-[var(--h-muted)]">
                  Duration
                </span>
                <span className="font-condensed text-2xl font-extrabold text-[var(--h-ink)] tabular-nums mt-0.5 block">
                  {formatTimerSeconds(elapsedSec)}
                </span>
              </div>
              <div className="p-3 text-center">
                <span className="block font-sans text-[11px] font-medium text-[var(--h-muted)]">
                  Volume
                </span>
                <span className="font-condensed text-2xl font-extrabold text-[var(--h-accent)] tabular-nums mt-0.5 block">
                  {formatVolume(totalVolume)}
                </span>
              </div>
              <div className="p-3 text-center">
                <span className="block font-sans text-[11px] font-medium text-[var(--h-muted)]">
                  Sets
                </span>
                <span className="font-condensed text-2xl font-extrabold text-[var(--h-ink)] tabular-nums mt-0.5 block">
                  {validCompletedSetsCount}
                </span>
              </div>
            </div>

            {/* Session Personal Records & Personal Bests Summary */}
            {sessionPRs.totalMedals > 0 && (
              <div
                id="seal-pr-summary-card"
                className="rounded-2xl border border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-sans text-xs font-bold text-[var(--h-gold)]">
                    <LaurelMedalIcon className="w-4 h-4 shrink-0" />
                    {sessionPRs.brokenCount > 0
                      ? 'Personal Records Broken'
                      : 'New Personal Bests'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--h-gold)] text-[#1a1308] font-mono text-[10px] font-bold tabular-nums shrink-0">
                    {sessionPRs.totalMedals}{' '}
                    {sessionPRs.totalMedals === 1 ? 'PR' : 'PRs'}
                  </span>
                </div>

                <ul className="space-y-1.5">
                  {sessionPRs.records.map((rec) => (
                    <li
                      key={rec.setId}
                      className="px-3 py-2 rounded-xl bg-[var(--h-surface)] border border-[var(--h-gold-border)] flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--h-gold)] text-[#1a1308] font-sans text-[10px] font-bold shrink-0">
                            <LaurelMedalIcon className="w-3 h-3 shrink-0" />
                            {rec.shortLabel}
                          </span>
                          <span
                            className={getExerciseNameClass(
                              rec.exerciseName,
                              'compact',
                            )}
                          >
                            {rec.exerciseName}
                          </span>
                        </div>
                        <p className="font-mono text-xs font-semibold text-[var(--h-ink)] tabular-nums">
                          {rec.detailText}
                          {rec.previousText && (
                            <span className="text-[var(--h-muted)] font-normal ml-1.5">
                              · {rec.previousText}
                            </span>
                          )}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {uncheckedSetsCount > 0 && (
              <p className="font-sans text-xs text-[var(--h-gold)] rounded-xl border border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] px-3 py-2.5 leading-relaxed">
                {uncheckedSetsCount}{' '}
                {uncheckedSetsCount === 1
                  ? 'unchecked set will'
                  : 'unchecked sets will'}{' '}
                not be saved.
              </p>
            )}

            <button
              id="seal-preview-poster-btn"
              type="button"
              onClick={() => {
                playForgeSound('click');
                setPosterPreviewOpen(true);
              }}
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-[var(--h-rule-strong)] bg-[var(--h-surface)] hover:border-[var(--h-ink)]/40 active:scale-[0.99] transition-all font-sans text-xs font-semibold text-[var(--h-ink)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[var(--h-accent)]" />
              Preview 9:16 Story Poster
            </button>
          </div>
        )}
      </Modal>

      <StelePosterModal
        open={posterPreviewOpen}
        onClose={() => setPosterPreviewOpen(false)}
        workout={
          posterPreviewOpen
            ? {
                ...sanitizeWorkoutForFinish(activeWorkout, nowMs),
                title: sealTitleDraft.trim() || suggestedTitleInfo.title,
              }
            : null
        }
        prSummary={sessionPRs}
        championName={currentUser?.displayName}
        championEpithet={championEpithet}
        gender={currentUser?.gender ?? 'neutral'}
      />

      {/* Discard Workout Modal */}
      <Modal
        id="discard-workout-modal"
        open={discardModalOpen}
        onClose={() => setDiscardModalOpen(false)}
        title="Discard Workout?"
        subtitle="This active session will be deleted"
        footer={
          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              sound="dismiss"
              className="flex-1"
              onClick={() => setDiscardModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              id="confirm-discard-workout-btn"
              variant="primary"
              sound="remove"
              className="flex-1"
              onClick={async () => {
                await onDiscardWorkout();
                setDiscardModalOpen(false);
              }}
            >
              Discard
            </Button>
          </div>
        }
      >
        <p className="font-sans text-sm text-[var(--h-ink-body)] leading-relaxed">
          All sets logged in this active session will be lost. Your past
          workouts remain untouched.
        </p>
      </Modal>
    </div>
  );
}
