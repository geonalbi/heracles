import type {
  EquipmentType,
  LastExercisePerformance,
  MuscleGroup,
  WarScroll,
  WorkoutSession,
} from '../types/fitness';
import { createId, formatWeight } from './workoutMath.ts';

const COMPOUND_KEYWORDS = [
  'squat',
  'deadlift',
  'bench',
  'press',
  'row',
  'pull-up',
  'pullup',
  'chin-up',
  'chinup',
  'dip',
  'lunge',
  'hip thrust',
  'rdl',
  'clean',
  'snatch',
  'thruster',
];

const HEAVY_LOWER_KEYWORDS = ['squat', 'deadlift', 'rdl', 'hip thrust', 'leg press'];

/**
 * Smart rest timer duration in seconds based on movement type & equipment.
 */
export function getRecommendedRestSec(
  exerciseName: string,
  primaryMuscle: MuscleGroup,
  equipment: EquipmentType,
): number {
  const lower = exerciseName.toLowerCase();
  const isHeavyLower = HEAVY_LOWER_KEYWORDS.some((k) => lower.includes(k));
  const isCompound = COMPOUND_KEYWORDS.some((k) => lower.includes(k));

  if (equipment === 'Barbell' && isHeavyLower) return 180;
  if (equipment === 'Barbell' && isCompound) return 150;
  if (isCompound) return 120;
  if (primaryMuscle === 'Core' || primaryMuscle === 'Forearms' || primaryMuscle === 'Neck') {
    return 60;
  }
  return 90;
}

export interface NextSetSuggestion {
  weightKg: number;
  reps: number;
  label: string;
}

/**
 * Suggests a realistic progressive overload target from the matching previous set.
 */
export function getNextSetSuggestion(
  lastPerformance: LastExercisePerformance | undefined,
  setIndex: number,
  equipment: EquipmentType,
): NextSetSuggestion | null {
  if (!lastPerformance || lastPerformance.sets.length === 0) return null;
  const prev =
    lastPerformance.sets[setIndex] ??
    lastPerformance.sets[lastPerformance.sets.length - 1];
  if (!prev || prev.reps <= 0) return null;

  const isBodyweight = equipment === 'Bodyweight' || prev.weightKg <= 0;
  const increment = equipment === 'Barbell' ? 2.5 : equipment === 'Dumbbell' ? 2 : 2.5;

  if (isBodyweight || prev.reps < 10) {
    const nextReps = prev.reps + 1;
    return {
      weightKg: prev.weightKg,
      reps: nextReps,
      label: isBodyweight
        ? `${nextReps} reps`
        : `${formatWeight(prev.weightKg)}×${nextReps}`,
    };
  }

  const nextWeight = Math.round((prev.weightKg + increment) * 10) / 10;
  return {
    weightKg: nextWeight,
    reps: prev.reps,
    label: `${formatWeight(nextWeight)}×${prev.reps}`,
  };
}

export interface PlateauInfo {
  weightKg: number;
  reps: number;
  streak: number;
}

/**
 * Detects when an exercise hits the exact same top working weight & reps
 * across 3+ consecutive completed sessions.
 */
export function detectExercisePlateau(
  exerciseId: string,
  completedWorkouts: WorkoutSession[],
): PlateauInfo | null {
  const ordered = [...completedWorkouts]
    .filter((w) => w.finishedAt !== null)
    .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt));

  const tops: Array<{ weightKg: number; reps: number }> = [];
  for (const w of ordered) {
    const ex = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;
    const working = ex.sets.filter(
      (s) => s.completed && s.setType === 'normal' && (s.reps ?? 0) > 0,
    );
    if (working.length === 0) continue;
    const best = working.reduce((acc, s) => {
      const wKg = s.weightKg ?? 0;
      const r = s.reps ?? 0;
      const accKg = acc.weightKg ?? 0;
      const accR = acc.reps ?? 0;
      if (wKg > accKg || (wKg === accKg && r > accR)) return s;
      return acc;
    });
    tops.push({ weightKg: best.weightKg ?? 0, reps: best.reps ?? 0 });
    if (tops.length >= 6) break;
  }

  if (tops.length < 3) return null;
  const latest = tops[0];
  let streak = 1;
  for (let i = 1; i < tops.length; i += 1) {
    if (tops[i].weightKg === latest.weightKg && tops[i].reps === latest.reps) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak >= 3 ? { weightKg: latest.weightKg, reps: latest.reps, streak } : null;
}

export interface SparklinePoint {
  dateMs: number;
  est1rmKg: number;
  topWeightKg: number;
  topReps: number;
}

/**
 * Computes estimated 1RM progression points for an exercise across its last `maxPoints` sessions.
 */
export function getExercise1RMTrend(
  exerciseId: string,
  completedWorkouts: WorkoutSession[],
  maxPoints = 8,
): SparklinePoint[] {
  const ordered = [...completedWorkouts]
    .filter((w) => w.finishedAt !== null)
    .sort((a, b) => (a.finishedAt ?? a.startedAt) - (b.finishedAt ?? b.startedAt));

  const points: SparklinePoint[] = [];
  for (const w of ordered) {
    const ex = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;
    let best1rm = 0;
    let topWeightKg = 0;
    let topReps = 0;
    for (const s of ex.sets) {
      if (!s.completed || (s.reps ?? 0) <= 0) continue;
      const wt = s.weightKg ?? 0;
      const reps = s.reps ?? 0;
      const e1rm =
        wt <= 0
          ? reps
          : reps === 1
            ? wt
            : Math.round(wt * (1 + Math.min(reps, 15) / 30) * 10) / 10;
      if (e1rm > best1rm) {
        best1rm = e1rm;
        topWeightKg = wt;
        topReps = reps;
      }
    }
    if (best1rm > 0) {
      points.push({
        dateMs: w.finishedAt ?? w.startedAt,
        est1rmKg: best1rm,
        topWeightKg,
        topReps,
      });
    }
  }

  return points.slice(-maxPoints);
}

export interface DeloadRecommendation {
  recommended: boolean;
  reason: string;
  recentSessions: number;
  scroll: WarScroll;
}

/**
 * Builds an auto-generated Deload War Scroll at ~65% of the champion's recent weights.
 */
export function buildDeloadScroll(
  completedWorkouts: WorkoutSession[],
): DeloadRecommendation | null {
  const valid = [...completedWorkouts]
    .filter((w) => w.finishedAt !== null && w.exercises.length > 0)
    .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt));

  if (valid.length === 0) return null;

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60_000;
  const recent = valid.filter((w) => (w.finishedAt ?? w.startedAt) >= thirtyDaysAgo);
  const recommended = recent.length >= 12;

  // Gather up to 5 most frequently trained recent exercises
  const freq = new Map<
    string,
    {
      count: number;
      exerciseId: string;
      exerciseName: string;
      primaryMuscle: MuscleGroup;
      equipment: EquipmentType;
      lastWeightKg: number;
      lastReps: number;
    }
  >();

  for (const w of valid.slice(0, 8)) {
    for (const ex of w.exercises) {
      const working = ex.sets.filter((s) => s.completed && s.setType === 'normal');
      const sample = working[0] ?? ex.sets[0];
      const existing = freq.get(ex.exerciseId);
      if (existing) {
        existing.count += 1;
      } else {
        freq.set(ex.exerciseId, {
          count: 1,
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          primaryMuscle: ex.primaryMuscle,
          equipment: ex.equipment,
          lastWeightKg: sample?.weightKg ?? 0,
          lastReps: sample?.reps ?? 10,
        });
      }
    }
  }

  const picked = Array.from(freq.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  if (picked.length === 0) return null;

  const scroll: WarScroll = {
    id: createId('scroll-deload'),
    name: 'Deload Scroll (65%)',
    tag: 'Recovery',
    description: 'Active recovery · ~65% load, crisp technique & fresh joints',
    isPreset: false,
    createdAt: Date.now(),
    exercises: picked.map((p) => {
      const rawDeload = p.lastWeightKg * 0.65;
      const roundedKg =
        p.equipment === 'Bodyweight' || p.lastWeightKg <= 0
          ? 0
          : Math.max(2.5, Math.round(rawDeload / 2.5) * 2.5);
      const reps = Math.min(12, Math.max(6, p.lastReps));
      return {
        exerciseId: p.exerciseId,
        exerciseName: p.exerciseName,
        primaryMuscle: p.primaryMuscle,
        equipment: p.equipment,
        targetSets: 2,
        targetReps: roundedKg > 0 ? `${reps} @ ~${formatWeight(roundedKg)}kg` : `${reps}`,
      };
    }),
  };

  return {
    recommended,
    reason: recommended
      ? `${recent.length} labours carved in 30 days — ideal window for a light recovery scroll.`
      : 'Use anytime your joints feel heavy or after a tough training block.',
    recentSessions: recent.length,
    scroll,
  };
}
