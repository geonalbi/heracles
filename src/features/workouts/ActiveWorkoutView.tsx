import {
  CheckCircle2,
  Clock,
  Plus,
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
  HeraldWingIcon,
  LaurelMedalIcon,
  OlympianTorchIcon,
  OracleEyeIcon,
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
import { computeWeeklyStreak } from '../../utils/forgeStreak';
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
import { detectExercisePlateau } from '../../utils/exerciseProgression';
import {
  FORGOTTEN_SESSION_THRESHOLD_MIN,
  MAX_EDITABLE_DURATION_MIN,
  MIN_DURATION_MIN,
  analyzeWorkoutDuration,
  applyWorkoutDuration,
  formatDurationMinutes,
  splitDurationMinutes,
} from '../../utils/workoutDuration';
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
  onFinishWorkout: (overrideTitle?: string, overrideDurationMin?: number) => Promise<boolean>;
  onDiscardWorkout: () => Promise<void>;
  onCreateExercise: (exercise: ExerciseItem) => Promise<boolean>;
  onOpenRestTimer: () => void;
  onQuickStartRest: (seconds: number) => void;
  onGoToExercises: () => void;
  onGoToHistory: () => void;
  onOpenAccount: () => void;
  mythicAiConfigured?: boolean;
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
  mythicAiConfigured = false,
}: ActiveWorkoutViewProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [discardModalOpen, setDiscardModalOpen] = useState(false);
  const [posterPreviewOpen, setPosterPreviewOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [sealTitleDraft, setSealTitleDraft] = useState('');
  const [sealDurationMin, setSealDurationMin] = useState<number>(30);
  const [sealDurationEdited, setSealDurationEdited] = useState(false);
  const [highlightedExerciseId, setHighlightedExerciseId] = useState<string | null>(null);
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
  const weeklyStreak = useMemo(
    () => computeWeeklyStreak(completedWorkouts),
    [completedWorkouts],
  );
  const sessionBenchmarks = useMemo(() => {
    const vols = completedWorkouts
      .map((w) => calculateWorkoutVolume(w))
      .filter((v) => v > 0);
    if (vols.length === 0) {
      return { avgKg: 3500, bestKg: 0, hasHistory: false };
    }
    const sum = vols.reduce((acc, v) => acc + v, 0);
    return {
      avgKg: Math.max(500, Math.round(sum / vols.length)),
      bestKg: Math.max(...vols),
      hasHistory: true,
    };
  }, [completedWorkouts]);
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
    const readinessRingColor =
      readinessPct >= 80
        ? 'var(--h-done-accent)'
        : readinessPct >= 50
          ? 'var(--h-gold)'
          : 'var(--h-accent)';
    const ringR = 24;
    const ringCirc = 2 * Math.PI * ringR;
    const ringOffset = ringCirc * (1 - Math.max(0, Math.min(100, readinessPct)) / 100);

    return (
      <div className="px-4 pt-4 pb-8 space-y-4">
        {/* Hero Bento Card */}
        <section className="bento-card relative overflow-hidden rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] p-5 space-y-5">
          {/* Readiness Ring & Champion Epithet Row */}
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                <svg
                  viewBox="0 0 56 56"
                  className="w-full h-full -rotate-90"
                  aria-label={`Marble readiness ${readinessPct}%`}
                >
                  <circle
                    cx="28"
                    cy="28"
                    r={ringR}
                    fill="none"
                    stroke="var(--h-band)"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="28"
                    cy="28"
                    r={ringR}
                    fill="none"
                    stroke={readinessRingColor}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute font-mono text-[11px] font-bold text-[var(--h-ink)] tabular-nums">
                  {readinessPct}%
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-sans text-[11px] font-semibold text-[var(--h-muted)]">
                    Marble Readiness
                  </span>
                  <span
                    id="launcher-streak-torch"
                    className={[
                      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono text-[10px] font-bold tabular-nums',
                      weeklyStreak.currentWeeks > 0
                        ? 'bg-[var(--h-gold-bg)] border-[var(--h-gold-border)] text-[var(--h-gold-ink)]'
                        : 'bg-[var(--h-band)] border-[var(--h-rule-soft)] text-[var(--h-muted)]',
                    ].join(' ')}
                  >
                    <OlympianTorchIcon
                      className={[
                        'w-3 h-3 shrink-0',
                        weeklyStreak.currentWeeks > 0
                          ? 'text-[var(--h-accent)]'
                          : 'text-[var(--h-faint)]',
                      ].join(' ')}
                    />
                    {weeklyStreak.currentWeeks > 0
                      ? `${weeklyStreak.currentWeeks}w`
                      : 'Ignite'}
                  </span>
                </div>
                <span className="font-sans text-xs font-bold text-[var(--h-gold)] truncate block mt-0.5">
                  {currentUser ? championEpithet : 'HERACLES Forge'}
                </span>
              </div>
            </div>

            <span className="w-12 h-12 rounded-[22.5%] overflow-hidden border border-[var(--h-rule-strong)] shadow-sm shrink-0 block">
              <HeraclesLogo size={48} framed />
            </span>
          </div>

          {/* Cover Masthead */}
          <div className="relative">
            <h1 className="font-display text-[26px] sm:text-[30px] font-extrabold tracking-[-0.015em] text-[var(--h-ink)] leading-[1.08]">
              Forge Your{' '}
              <span className="text-[var(--h-accent)]">Next Labour</span>
            </h1>
            <p className="font-sans text-[13px] text-[var(--h-muted)] leading-relaxed mt-1.5">
              Carve every set into stone. Track raw tonnage, hunt live PR
              medals, and monitor 72h Marble Integrity.
            </p>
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
            Begin New Labour
          </Button>
        </section>

        {/* Bento Overview Grid */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              playForgeSound('nav');
              onGoToHistory();
            }}
            className="bento-card text-left p-4 rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] hover:border-[var(--h-rule-strong)] active:scale-[0.98] transition-all cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-[var(--h-muted)]">
              <CarvedSteleIcon className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
              Stele
            </span>
            <p className="font-condensed text-3xl font-extrabold text-[var(--h-ink)] tabular-nums leading-none mt-2">
              {completedWorkoutsCount}
            </p>
            <p className="font-sans text-[11px] text-[var(--h-muted)] mt-1.5 truncate">
              {latestCompletedWorkout
                ? `Last ${formatWorkoutDate(latestCompletedWorkout.finishedAt ?? latestCompletedWorkout.startedAt)}`
                : 'Stele uncarved'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              playForgeSound('nav');
              onGoToExercises();
            }}
            className="bento-card text-left p-4 rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] hover:border-[var(--h-rule-strong)] active:scale-[0.98] transition-all cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-[var(--h-muted)]">
              <DoricCodexIcon className="w-3.5 h-3.5 text-[var(--h-accent)] shrink-0" />
              Codex
            </span>
            <p className="font-condensed text-3xl font-extrabold text-[var(--h-ink)] tabular-nums leading-none mt-2">
              {exercises.length}
            </p>
            <p className="font-sans text-[11px] text-[var(--h-muted)] mt-1.5 truncate">
              Browse or forge trials
            </p>
          </button>

          {latestCompletedWorkout && (
            <button
              type="button"
              onClick={() => {
                playForgeSound('nav');
                onGoToHistory();
              }}
              className="bento-card col-span-2 text-left rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] hover:border-[var(--h-rule-strong)] active:scale-[0.99] transition-all p-4 space-y-2 cursor-pointer"
            >
              <div className="flex items-center justify-between font-sans text-xs">
                <span className="text-[var(--h-muted)] font-medium">
                  Last Carved Labour
                </span>
                <span className="font-mono text-[11px] text-[var(--h-muted)]">
                  {formatWorkoutDate(
                    latestCompletedWorkout.finishedAt ??
                      latestCompletedWorkout.startedAt,
                  )}
                </span>
              </div>
              <p className="font-sans text-[15px] font-bold text-[var(--h-ink)] leading-snug break-words [overflow-wrap:anywhere]">
                {latestCompletedWorkout.title}
              </p>
              <div className="flex items-center gap-4 font-mono text-xs text-[var(--h-muted)] tabular-nums">
                <span>
                  {latestCompletedWorkout.exercises.length}{' '}
                  {latestCompletedWorkout.exercises.length === 1
                    ? 'trial'
                    : 'trials'}
                </span>
                <span>
                  {countCompletedSets(latestCompletedWorkout)}{' '}
                  {countCompletedSets(latestCompletedWorkout) === 1
                    ? 'set'
                    : 'sets'}
                </span>
                <span className="text-[var(--h-accent)] font-semibold">
                  {formatVolume(calculateWorkoutVolume(latestCompletedWorkout))}
                </span>
              </div>
            </button>
          )}
        </div>

        {/* Saved Templates ("War Scrolls") + Curated Pro Presets */}
        <div className="bento-card rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] overflow-hidden">
          <WarScrollsSection
            scopeId={currentUser?.id ?? 'guest'}
            exercises={exercises}
            onStartFromScroll={onStartFromScroll}
            onCreateExercise={onCreateExercise}
          />
        </div>

        {/* 72-Hour Marble Integrity Muscle Recovery Statue Map */}
        <div className="bento-card rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] overflow-hidden">
          <MarbleIntegrityMap
            completedWorkouts={completedWorkouts}
            onStartMuscleLabour={onStartMuscleLabour}
          />
        </div>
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
    let jumpTargetId: string | null = null;
    const currentIdx = activeWorkout.exercises.findIndex((e) => e.id === workoutExerciseId);
    const currentEx = currentIdx >= 0 ? activeWorkout.exercises[currentIdx] : null;
    const currentSet = currentEx?.sets.find((s) => s.id === setId);
    const willComplete = Boolean(
      currentSet && !currentSet.completed && isSetValidForCompletion(currentSet),
    );

    if (willComplete && currentEx?.supersetGroup) {
      const group = currentEx.supersetGroup;
      const total = activeWorkout.exercises.length;
      for (let offset = 1; offset < total; offset += 1) {
        const candidate = activeWorkout.exercises[(currentIdx + offset) % total];
        if (
          candidate.supersetGroup === group &&
          candidate.sets.some((s) => !s.completed)
        ) {
          jumpTargetId = candidate.id;
          break;
        }
      }
    }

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

    if (jumpTargetId) {
      setHighlightedExerciseId(jumpTargetId);
      window.setTimeout(() => {
        const el = document.querySelector(`[data-exercise-card-id="${jumpTargetId}"]`);
        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 90);
      window.setTimeout(() => {
        setHighlightedExerciseId((prev) => (prev === jumpTargetId ? null : prev));
      }, 1150);
    }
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
    0,
    championGender,
  );

  const durationAnalysis = analyzeWorkoutDuration(activeWorkout, nowMs);
  const effectiveSealDurationMin = sealDurationEdited
    ? sealDurationMin
    : durationAnalysis.rawMinutes;
  const sealDurationParts = splitDurationMinutes(effectiveSealDurationMin);

  const setSealDurationSafely = (nextMinutes: number) => {
    const clamped = Math.max(
      MIN_DURATION_MIN,
      Math.min(MAX_EDITABLE_DURATION_MIN, Math.round(nextMinutes)),
    );
    setSealDurationMin(clamped);
    setSealDurationEdited(true);
  };

  const handleMoveExercise = (workoutExerciseId: string, direction: -1 | 1) => {
    onUpdateWorkout((prev) => {
      const idx = prev.exercises.findIndex((e) => e.id === workoutExerciseId);
      const nextIdx = idx + direction;
      if (idx === -1 || nextIdx < 0 || nextIdx >= prev.exercises.length) return prev;
      const reordered = [...prev.exercises];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(nextIdx, 0, moved);
      return { ...prev, exercises: reordered };
    });
  };

  const handleToggleSuperset = (workoutExerciseId: string) => {
    onUpdateWorkout((prev) => {
      const idx = prev.exercises.findIndex((e) => e.id === workoutExerciseId);
      if (idx === -1) return prev;
      const curr = prev.exercises[idx];
      const groups = ['A', 'B', 'C'] as const;
      let nextGroup: string | undefined;
      if (!curr.supersetGroup) {
        nextGroup = prev.exercises[idx - 1]?.supersetGroup ?? 'A';
      } else {
        const gIdx = groups.indexOf(curr.supersetGroup as (typeof groups)[number]);
        nextGroup = gIdx >= 0 && gIdx < groups.length - 1 ? groups[gIdx + 1] : undefined;
      }
      return {
        ...prev,
        exercises: prev.exercises.map((e, i) => {
          if (i === idx) return { ...e, supersetGroup: nextGroup };
          if (nextGroup && !curr.supersetGroup && i === idx + 1 && !e.supersetGroup) {
            return { ...e, supersetGroup: nextGroup };
          }
          return e;
        }),
      };
    });
  };

  const hasPlateau = activeWorkout.exercises.some((ex) =>
    Boolean(detectExercisePlateau(ex.exerciseId, completedWorkouts)),
  );

  const handleOpenFinishModal = () => {
    const initialTitle = isDefaultWorkoutTitle(activeWorkout.title)
      ? suggestedTitleInfo.title
      : activeWorkout.title;
    const analysis = analyzeWorkoutDuration(activeWorkout, Date.now());
    setSealTitleDraft(initialTitle);
    setSealDurationMin(analysis.rawMinutes);
    setSealDurationEdited(false);
    setFinishModalOpen(true);
  };

  const handleConfirmFinish = async () => {
    setFinishing(true);
    const finalTitle = sealTitleDraft.trim() || suggestedTitleInfo.title;
    const saved = await onFinishWorkout(
      finalTitle,
      sealDurationEdited ? sealDurationMin : undefined,
    );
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
      {/* Sticky Live Forge Header */}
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
                Forge Live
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
              Seal
            </Button>
          </div>
        </div>

        {/* Clean 3-Stat Live Telemetry Strip */}
        {(() => {
          const heatRatio =
            sessionBenchmarks.avgKg > 0
              ? totalVolume / sessionBenchmarks.avgKg
              : 0;
          const heatPct = Math.min(100, Math.round(heatRatio * 100));
          const isPeak =
            sessionBenchmarks.hasHistory &&
            sessionBenchmarks.bestKg > 0 &&
            totalVolume > sessionBenchmarks.bestKg;
          const isMolten = isPeak || heatRatio >= 1;
          const isCrimson = !isMolten && heatRatio >= 0.55;
          const heatBarGradient = isMolten
            ? 'linear-gradient(90deg, #B87333 0%, #D91E36 45%, #F4C259 100%)'
            : isCrimson
              ? 'linear-gradient(90deg, #B87333 0%, #D91E36 100%)'
              : 'linear-gradient(90deg, #8D531C 0%, #C68642 100%)';

          return (
            <>
              <div className="grid grid-cols-3 divide-x divide-[var(--h-rule-soft)] bg-[var(--h-canvas)]">
                <div className="px-3 py-2">
                  <span className="block font-sans text-[11px] font-medium text-[var(--h-muted)]">
                    Forge Time
                  </span>
                  <span
                    className={[
                      'font-mono text-sm font-bold tabular-nums',
                      elapsedSec >= FORGOTTEN_SESSION_THRESHOLD_MIN * 60
                        ? 'text-[var(--h-gold)]'
                        : 'text-[var(--h-ink)]',
                    ].join(' ')}
                  >
                    {formatTimerSeconds(elapsedSec)}
                  </span>
                </div>

                <div className="px-3 py-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-sans text-[11px] font-medium text-[var(--h-muted)]">
                      Tonnage
                    </span>
                    {totalVolume > 0 && (
                      <span
                        className={[
                          'font-mono text-[9.5px] font-bold tabular-nums',
                          isMolten
                            ? 'text-[var(--h-gold)]'
                            : isCrimson
                              ? 'text-[var(--h-accent)]'
                              : 'text-[#B87333]',
                        ].join(' ')}
                      >
                        {isPeak
                          ? 'PEAK'
                          : isMolten
                            ? 'MOLTEN'
                            : `${heatPct}%`}
                      </span>
                    )}
                  </div>
                  <RollingNumber
                    value={totalVolume}
                    formatter={formatVolume}
                    className="font-mono text-sm font-bold text-[var(--h-ink)] tabular-nums truncate block"
                  />
                </div>

                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="block font-sans text-[11px] font-medium text-[var(--h-muted)]">
                      Sets
                    </span>
                    <span className="font-mono text-sm font-bold text-[var(--h-ink)] tabular-nums">
                      <RollingNumber value={completedSetsCount} />
                      <span className="text-[var(--h-muted)]">/{totalSetsCount}</span>
                    </span>
                  </div>
                  <span
                    title={
                      isPeak || isMolten
                        ? 'Forge Strain: Peak'
                        : sessionPRs.totalMedals > 0
                          ? 'Aura +1000: PR Broken'
                          : completedSetsCount >= 3
                            ? "Chef Heracles: Let's Cook"
                            : completedSetsCount > 0
                              ? 'Locked In'
                              : 'Forge Mood: Stoic'
                    }
                    className="rounded-[22%] overflow-hidden border border-[var(--h-rule-strong)] shrink-0"
                  >
                    <HeraclesLogo
                      size={32}
                      framed
                      mood={
                        isPeak || isMolten
                          ? 'strain'
                          : sessionPRs.totalMedals > 0
                            ? 'flex'
                            : hasPlateau
                              ? 'judge'
                              : completedSetsCount >= 3
                                ? 'letsCook'
                                : completedSetsCount > 0
                                  ? 'lockedIn'
                                  : 'default'
                      }
                    />
                  </span>
                </div>
              </div>

              {/* Razor-Thin Live Forge Heat Bar (Bronze -> Crimson -> Molten Gold) */}
              <div
                id="live-forge-heat-bar"
                aria-label={`Session forge heat ${heatPct}%`}
                className="h-[3px] w-full bg-[var(--h-band)] overflow-hidden"
              >
                <div
                  className={[
                    'h-full transition-all duration-500 ease-out',
                    isMolten ? 'forge-ember-pulse' : '',
                  ].join(' ')}
                  style={{
                    width: `${totalVolume > 0 ? Math.max(6, heatPct) : 0}%`,
                    background: heatBarGradient,
                  }}
                />
              </div>
            </>
          );
        })()}

        {(restTimer.status === 'running' || restTimer.status === 'paused') &&
          restTimer.durationSec > 0 && (
            <div className="h-[3px] w-full bg-[var(--h-band)] overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.max(0, Math.min(100, (restTimer.remainingSec / restTimer.durationSec) * 100))}%`,
                  backgroundColor:
                    restTimer.status === 'paused'
                      ? 'var(--h-gold)'
                      : 'var(--h-accent)',
                }}
              />
            </div>
          )}
      </div>

      {/* Editable Labour Title & Rest Presets */}
      <div className="safe-x pt-4 pb-3 border-b border-[var(--h-rule)] bg-[var(--h-canvas)] space-y-2.5">
        <label className="block min-w-0">
          <span className="sr-only">Labour title</span>
          <input
            id="workout-title-input"
            type="text"
            maxLength={60}
            value={activeWorkout.title}
            onChange={(e) =>
              onUpdateWorkout((prev) => ({ ...prev, title: e.target.value }))
            }
            placeholder="Labour title..."
            className="w-full min-h-11 bg-transparent font-sans text-xl sm:text-2xl font-bold tracking-[-0.015em] text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none border-b border-transparent focus:border-[var(--h-accent)] pb-1 transition-colors"
          />
        </label>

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

      {/* Forgotten-Session Safety Net (Live 3h+ Reminder) */}
      {elapsedSec >= 3 * 3600 && (
        <div
          id="live-forgotten-session-banner"
          className="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] flex flex-wrap items-center justify-between gap-2"
        >
          <p className="font-sans text-xs text-[var(--h-ink)] leading-snug">
            <strong className="text-[var(--h-gold)]">Still carving</strong> or did you forget to seal this session?
          </p>
          <button
            type="button"
            onClick={handleOpenFinishModal}
            className="px-3 py-1.5 rounded-lg bg-[var(--h-gold)] text-[#1a1308] font-mono text-[10px] font-extrabold uppercase tracking-wider cursor-pointer active:scale-95 transition shrink-0"
          >
            Seal &amp; Adjust
          </button>
        </div>
      )}

      {/* Trials Ledger */}
      {activeWorkout.exercises.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<ForgedAnvilIcon className="w-6 h-6" />}
            title="No Trials Assigned"
            description="Summon movements from the Codex to begin carving sets and iron tonnage."
            action={
              <Button
                id="empty-add-exercise-btn"
                sound="addPlate"
                fullWidth
                onClick={() => setPickerOpen(true)}
              >
                <Plus className="w-4 h-4" />
                Summon Trial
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
              plateau={detectExercisePlateau(ex.exerciseId, completedWorkouts)}
              highlighted={highlightedExerciseId === ex.id}
              canMoveUp={idx > 0}
              canMoveDown={idx < activeWorkout.exercises.length - 1}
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
              onQuickStartRest={onQuickStartRest}
              onToggleSuperset={() => handleToggleSuperset(ex.id)}
              onMoveUp={() => handleMoveExercise(ex.id, -1)}
              onMoveDown={() => handleMoveExercise(ex.id, 1)}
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

      {/* Champion Notes */}
      <div className="px-4 py-4 border-t border-[var(--h-rule)] bg-[var(--h-band)]">
        <label
          htmlFor="workout-notes-input"
          className="block font-sans text-xs font-semibold text-[var(--h-muted)] mb-2"
        >
          Champion&apos;s Notes (optional)
        </label>
        <textarea
          id="workout-notes-input"
          rows={2}
          maxLength={400}
          value={activeWorkout.notes ?? ''}
          onChange={(e) =>
            onUpdateWorkout((prev) => ({ ...prev, notes: e.target.value }))
          }
          placeholder="Bar speed, grip, cues for next labour..."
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
          Add Trial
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
          Abandon Labour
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

      {/* Seal Labour Confirmation Modal */}
      <Modal
        id="finish-workout-modal"
        open={finishModalOpen}
        onClose={() => setFinishModalOpen(false)}
        title="Seal This Labour?"
        subtitle="Inscribe this labour onto your Stele"
        footer={
          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              sound="dismiss"
              className="flex-1"
              onClick={() => setFinishModalOpen(false)}
            >
              Return to Forge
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
                {finishing ? 'Carving...' : 'Inscribe Labour'}
              </Button>
            )}
          </div>
        }
      >
        {validCompletedSetsCount === 0 ? (
          <p className="font-sans text-sm text-[var(--h-ink-body)] leading-relaxed">
            No completed sets yet. Check off at least one set with reps before
            inscribing this labour onto your Stele, or abandon it.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Auto-Forged Stele Title Editor */}
            <div className="p-3.5 rounded-2xl border border-[var(--h-rule-strong)] bg-[var(--h-surface)] space-y-2">
              <label
                htmlFor="seal-workout-title-input"
                className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[var(--h-gold)]"
              >
                <OracleEyeIcon className="w-3.5 h-3.5 shrink-0" />
                Stele Title
              </label>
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
                  Forged from: {suggestedTitleInfo.reason}
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 rounded-2xl border border-[var(--h-rule)] divide-x divide-[var(--h-rule)] bg-[var(--h-surface)] overflow-hidden">
              <div className="p-3 text-center">
                <span className="block font-sans text-[11px] font-medium text-[var(--h-muted)]">
                  Forge Time
                </span>
                <span
                  className={[
                    'font-condensed text-2xl font-extrabold tabular-nums mt-0.5 block',
                    !sealDurationEdited && durationAnalysis.isLikelyForgotten
                      ? 'text-[var(--h-gold)]'
                      : 'text-[var(--h-ink)]',
                  ].join(' ')}
                >
                  {sealDurationEdited
                    ? formatDurationMinutes(sealDurationMin)
                    : formatTimerSeconds(elapsedSec)}
                </span>
              </div>
              <div className="p-3 text-center">
                <span className="block font-sans text-[11px] font-medium text-[var(--h-muted)]">
                  Tonnage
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

            {/* Editable Forge Time + Smart Forgotten-Session Catch */}
            <div className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-sans text-xs font-bold text-[var(--h-ink)]">
                  <Clock className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
                  Adjust Forge Time
                </span>
                {sealDurationEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      playForgeSound('ironTap');
                      setSealDurationEdited(false);
                      setSealDurationMin(durationAnalysis.rawMinutes);
                    }}
                    className="font-mono text-[10px] font-semibold text-[var(--h-muted)] hover:text-[var(--h-ink)] cursor-pointer"
                  >
                    Reset to live
                  </button>
                )}
              </div>

              {durationAnalysis.isLikelyForgotten && (
                <div
                  id="seal-duration-anomaly-banner"
                  className="px-3 py-2 rounded-xl bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <p className="font-sans text-[11.5px] leading-snug text-[var(--h-ink)] flex items-start gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0 mt-0.5" />
                    <span>{durationAnalysis.summary}</span>
                  </p>
                  <button
                    id="seal-apply-suggested-duration-btn"
                    type="button"
                    onClick={() => {
                      playForgeSound('ironTap');
                      setSealDurationSafely(durationAnalysis.suggestedMinutes);
                    }}
                    className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[var(--h-gold)] text-[#1a1308] font-mono text-[10px] font-extrabold uppercase tracking-wider cursor-pointer hover:opacity-90 active:scale-95 transition"
                  >
                    Use {formatDurationMinutes(durationAnalysis.suggestedMinutes)}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-1.5 items-end">
                <label className="block">
                  <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--h-muted)] mb-1">
                    Hours
                  </span>
                  <input
                    id="seal-duration-hours"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={24}
                    step={1}
                    value={sealDurationParts.hours}
                    onChange={(e) => {
                      const h = Number.parseInt(e.target.value, 10);
                      const safeH = Number.isFinite(h) ? Math.max(0, Math.min(24, h)) : 0;
                      setSealDurationSafely(safeH * 60 + sealDurationParts.minutes);
                    }}
                    className="w-full h-10 px-2.5 rounded-xl bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs font-bold text-[var(--h-ink)] tabular-nums focus:outline-none focus:border-[var(--h-accent)]"
                  />
                </label>

                <label className="block">
                  <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--h-muted)] mb-1">
                    Minutes
                  </span>
                  <input
                    id="seal-duration-minutes"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={59}
                    step={1}
                    value={sealDurationParts.minutes}
                    onChange={(e) => {
                      const m = Number.parseInt(e.target.value, 10);
                      const safeM = Number.isFinite(m) ? Math.max(0, Math.min(59, m)) : 0;
                      setSealDurationSafely(sealDurationParts.hours * 60 + safeM);
                    }}
                    className="w-full h-10 px-2.5 rounded-xl bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs font-bold text-[var(--h-ink)] tabular-nums focus:outline-none focus:border-[var(--h-accent)]"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    playForgeSound('ironTap');
                    setSealDurationSafely(effectiveSealDurationMin - 15);
                  }}
                  aria-label="Subtract 15 minutes"
                  className="h-10 px-2.5 rounded-xl border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-accent)] font-mono text-[10.5px] font-bold text-[var(--h-ink)] tabular-nums cursor-pointer"
                >
                  -15m
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playForgeSound('ironTap');
                    setSealDurationSafely(effectiveSealDurationMin + 15);
                  }}
                  aria-label="Add 15 minutes"
                  className="h-10 px-2.5 rounded-xl border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-accent)] font-mono text-[10.5px] font-bold text-[var(--h-ink)] tabular-nums cursor-pointer"
                >
                  +15m
                </button>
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
                      ? 'Personal Records Shattered'
                      : 'New Personal Bests'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--h-gold)] text-[#1a1308] font-mono text-[10px] font-bold tabular-nums shrink-0 animate-pr-spark">
                    {sessionPRs.totalMedals}{' '}
                    {sessionPRs.totalMedals === 1 ? 'Medal' : 'Medals'}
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
                be left uncarved from the Stele.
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
              <HeraldWingIcon className="w-4 h-4 text-[var(--h-accent)]" />
              Preview 9:16 Stele Story Poster
            </button>
          </div>
        )}
      </Modal>

      <StelePosterModal
        open={posterPreviewOpen}
        onClose={() => setPosterPreviewOpen(false)}
        workout={
          posterPreviewOpen
            ? (() => {
                const base = {
                  ...sanitizeWorkoutForFinish(activeWorkout, nowMs),
                  title: sealTitleDraft.trim() || suggestedTitleInfo.title,
                };
                return sealDurationEdited
                  ? applyWorkoutDuration(base, sealDurationMin)
                  : base;
              })()
            : null
        }
        prSummary={sessionPRs}
        championName={currentUser?.displayName}
        championEpithet={championEpithet}
        gender={currentUser?.gender ?? 'neutral'}
        patronPolis={currentUser?.patronPolis ?? 'sparta'}
        isAuthenticated={Boolean(currentUser)}
        mythicAiConfigured={mythicAiConfigured}
      />

      {/* Abandon Labour Modal */}
      <Modal
        id="discard-workout-modal"
        open={discardModalOpen}
        onClose={() => setDiscardModalOpen(false)}
        title="Abandon Active Labour?"
        subtitle="Uncarved sets in this session will be lost"
        footer={
          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              sound="dismiss"
              className="flex-1"
              onClick={() => setDiscardModalOpen(false)}
            >
              Return to Forge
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
              Abandon Labour
            </Button>
          </div>
        }
      >
        <div className="flex items-center gap-3.5">
          <span className="rounded-[22%] overflow-hidden border border-[var(--h-accent-border)] shadow-sm shrink-0">
            <HeraclesLogo size={54} framed mood="sideEye" />
          </span>
          <p className="font-sans text-sm text-[var(--h-ink-body)] leading-relaxed">
            All sets logged in this active session will be lost. Your inscribed
            Stele remains untouched.
          </p>
        </div>
      </Modal>
    </div>
  );
}
