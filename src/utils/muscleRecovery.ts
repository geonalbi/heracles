import type { MuscleGroup, WorkoutSession } from '../types/fitness';
import { calculateExerciseVolume, isSetValidForCompletion } from './workoutMath';

export type RecoveryState = 'fresh' | 'recovering' | 'fried';

export interface MuscleRecoveryInfo {
  muscle: MuscleGroup;
  state: RecoveryState;
  /** 0 = completely fried, 100 = completely fresh marble */
  integrityPct: number;
  hoursSinceTrained: number | null;
  recentSets72h: number;
  recentVolume72h: number;
  lastExerciseName: string | null;
}

export interface MarbleIntegrityReport {
  byMuscle: Record<MuscleGroup, MuscleRecoveryInfo>;
  friedMuscles: MuscleRecoveryInfo[];
  recoveringMuscles: MuscleRecoveryInfo[];
  freshMuscles: MuscleRecoveryInfo[];
  /** Top recommended muscles to train today (prioritizing neglected major groups) */
  recommendedMuscles: MuscleGroup[];
  overallIntegrityPct: number;
  recentLabours72h: number;
}

export const ANATOMICAL_MUSCLES: readonly MuscleGroup[] = [
  'Chest',
  'Back',
  'Shoulders',
  'Neck',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Biceps',
  'Triceps',
  'Forearms',
  'Calves',
  'Core',
] as const;

const RECOVERY_WINDOW_HOURS = 72;

/**
 * Evaluates 72-hour muscle fatigue / recovery ("Marble Integrity") from completed workouts.
 * - Fried (Molten Crimson): trained within 24h (or heavy >= 6 sets within 34h)
 * - Recovering (Warm Bronze): trained 24h–72h ago
 * - Fresh (Clean Marble): > 72h ago or not trained recently
 */
export function computeMarbleIntegrity(
  completedWorkouts: WorkoutSession[],
  nowMs = Date.now(),
): MarbleIntegrityReport {
  const windowMs = RECOVERY_WINDOW_HOURS * 3600 * 1000;
  const cutoffMs = nowMs - windowMs;

  const accum = new Map<
    MuscleGroup,
    {
      latestMs: number | null;
      sets72h: number;
      volume72h: number;
      lastExerciseName: string | null;
    }
  >();

  for (const m of [...ANATOMICAL_MUSCLES, 'Full Body' as MuscleGroup]) {
    accum.set(m, {
      latestMs: null,
      sets72h: 0,
      volume72h: 0,
      lastExerciseName: null,
    });
  }

  let recentLabours72h = 0;

  for (const workout of completedWorkouts) {
    if (workout.finishedAt === null) continue;
    const ts = workout.finishedAt ?? workout.startedAt;
    if (ts < cutoffMs || ts > nowMs + 60_000) continue;

    recentLabours72h += 1;

    for (const ex of workout.exercises) {
      const validSets = ex.sets.filter(
        (s) => s.completed && isSetValidForCompletion(s),
      ).length;
      if (validSets === 0) continue;

      const vol = calculateExerciseVolume(ex);
      const targets: MuscleGroup[] =
        ex.primaryMuscle === 'Full Body'
          ? ['Back', 'Quadriceps', 'Glutes', 'Shoulders', 'Core']
          : [ex.primaryMuscle];

      for (const muscle of targets) {
        const entry = accum.get(muscle);
        if (!entry) continue;
        const setContribution =
          ex.primaryMuscle === 'Full Body'
            ? Math.max(1, Math.round(validSets * 0.5))
            : validSets;
        entry.sets72h += setContribution;
        entry.volume72h +=
          ex.primaryMuscle === 'Full Body' ? Math.round(vol * 0.3) : vol;
        if (entry.latestMs === null || ts > entry.latestMs) {
          entry.latestMs = ts;
          entry.lastExerciseName = ex.exerciseName;
        }
      }
    }
  }

  const byMuscle = {} as Record<MuscleGroup, MuscleRecoveryInfo>;
  const friedMuscles: MuscleRecoveryInfo[] = [];
  const recoveringMuscles: MuscleRecoveryInfo[] = [];
  const freshMuscles: MuscleRecoveryInfo[] = [];

  for (const muscle of [...ANATOMICAL_MUSCLES, 'Full Body' as MuscleGroup]) {
    const data = accum.get(muscle)!;
    if (data.latestMs === null || data.sets72h === 0) {
      const info: MuscleRecoveryInfo = {
        muscle,
        state: 'fresh',
        integrityPct: 100,
        hoursSinceTrained: null,
        recentSets72h: 0,
        recentVolume72h: 0,
        lastExerciseName: null,
      };
      byMuscle[muscle] = info;
      if (muscle !== 'Full Body') freshMuscles.push(info);
      continue;
    }

    const hoursSince = Math.max(0, (nowMs - data.latestMs) / 3_600_000);
    // Higher recent volume adds slightly more fatigue
    const volumePenalty = Math.min(20, data.sets72h * 2.2);
    const timeRecovery = Math.min(100, (hoursSince / RECOVERY_WINDOW_HOURS) * 100);
    const integrityPct = Math.max(
      8,
      Math.min(98, Math.round(timeRecovery - volumePenalty * (1 - hoursSince / RECOVERY_WINDOW_HOURS))),
    );

    let state: RecoveryState;
    if (hoursSince < 24 || (hoursSince < 34 && data.sets72h >= 6)) {
      state = 'fried';
    } else if (hoursSince < RECOVERY_WINDOW_HOURS) {
      state = 'recovering';
    } else {
      state = 'fresh';
    }

    const info: MuscleRecoveryInfo = {
      muscle,
      state,
      integrityPct: state === 'fresh' ? 100 : integrityPct,
      hoursSinceTrained: Math.round(hoursSince),
      recentSets72h: data.sets72h,
      recentVolume72h: Math.round(data.volume72h),
      lastExerciseName: data.lastExerciseName,
    };

    byMuscle[muscle] = info;
    if (muscle !== 'Full Body') {
      if (state === 'fried') friedMuscles.push(info);
      else if (state === 'recovering') recoveringMuscles.push(info);
      else freshMuscles.push(info);
    }
  }

  const majorOrder: MuscleGroup[] = [
    'Chest',
    'Back',
    'Quadriceps',
    'Glutes',
    'Shoulders',
    'Hamstrings',
    'Biceps',
    'Triceps',
    'Core',
    'Calves',
  ];

  const recommendedMuscles = majorOrder
    .filter((m) => byMuscle[m].state === 'fresh')
    .slice(0, 3);

  const avgIntegrity = Math.round(
    ANATOMICAL_MUSCLES.reduce((sum, m) => sum + byMuscle[m].integrityPct, 0) /
      ANATOMICAL_MUSCLES.length,
  );

  return {
    byMuscle,
    friedMuscles: friedMuscles.sort(
      (a, b) => (a.hoursSinceTrained ?? 0) - (b.hoursSinceTrained ?? 0),
    ),
    recoveringMuscles: recoveringMuscles.sort(
      (a, b) => (a.hoursSinceTrained ?? 0) - (b.hoursSinceTrained ?? 0),
    ),
    freshMuscles,
    recommendedMuscles,
    overallIntegrityPct: avgIntegrity,
    recentLabours72h,
  };
}

export function formatHoursAgo(hours: number | null): string {
  if (hours === null) return '72H+ RESTED';
  if (hours < 1) return 'JUST FORGED';
  if (hours < 24) return `${hours}H AGO`;
  const days = Math.floor(hours / 24);
  const remH = hours % 24;
  return remH > 0 ? `${days}D ${remH}H AGO` : `${days}D AGO`;
}
