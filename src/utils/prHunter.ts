import type {
  EquipmentType,
  LastExercisePerformance,
  SetEntry,
  WorkoutExercise,
} from '../types/fitness';
import {
  estimateOneRepMaxKg,
  type ExerciseHistoricalBest,
} from './personalRecords';
import { createId, formatWeight } from './workoutMath';

export interface PRHunterTarget {
  /** Primary short headline shown on the card, e.g. "102.5 kg × 1  OR  100 kg × 9" */
  headline: string;
  /** Which PR(s) it unlocks */
  unlocksLabel: string;
  /** Suggested quick-fill weight & reps for beating the record */
  suggestedWeightKg: number;
  suggestedReps: number;
  /** True if the Champion already broke a PR for this exercise in the current session */
  alreadyCrushedToday: boolean;
}

function getSmartIncrementKg(equipment: EquipmentType, currentWeight: number): number {
  if (equipment === 'Dumbbell' || equipment === 'Kettlebell') {
    return currentWeight >= 20 ? 2 : 1;
  }
  if (equipment === 'Cable') {
    return 2.5;
  }
  if (equipment === 'Barbell' || equipment === 'EZ Bar') {
    return 2.5;
  }
  return currentWeight >= 40 ? 2.5 : 1.25;
}

/**
 * Computes the exact weight or rep target needed on the next set to trigger
 * a Gold PR Medal against the Champion's historical best for this exercise.
 */
export function computePRHunterTarget(
  exercise: WorkoutExercise,
  priorBest: ExerciseHistoricalBest | undefined,
  lastPerformance: LastExercisePerformance | undefined,
  hasPRInSession: boolean,
): PRHunterTarget | null {
  if (!priorBest) {
    return null;
  }

  // Bodyweight-only history (weight === 0)
  if (priorBest.bestWeightKg <= 0) {
    if (priorBest.bestBodyweightReps <= 0) return null;
    const nextReps = priorBest.bestBodyweightReps + 1;
    return {
      headline: `HIT ${nextReps}+ REPS`,
      unlocksLabel: 'REP PR MEDAL',
      suggestedWeightKg: 0,
      suggestedReps: nextReps,
      alreadyCrushedToday: hasPRInSession,
    };
  }

  const inc = getSmartIncrementKg(exercise.equipment, priorBest.bestWeightKg);
  const weightPRKg = Math.round((priorBest.bestWeightKg + inc) * 100) / 100;

  // Determine a realistic working weight to compute the Rep / 1RM PR alternative
  const activeWeight =
    exercise.sets.find((s) => !s.completed && (s.weightKg ?? 0) > 0)?.weightKg ??
    lastPerformance?.sets[0]?.weightKg ??
    priorBest.bestWeightKg;

  // Find smallest integer reps (1..20) at `activeWeight` that beats bestEst1RmKg or bestRepsAtMaxWeight
  let repTarget: number | null = null;
  if (activeWeight > 0) {
    for (let r = 1; r <= 20; r += 1) {
      const e1rm = estimateOneRepMaxKg(activeWeight, r);
      const beats1Rm = e1rm > priorBest.bestEst1RmKg + 0.05;
      const beatsRepsAtTop =
        activeWeight >= priorBest.bestWeightKg &&
        r > priorBest.bestRepsAtMaxWeight;
      if (beats1Rm || beatsRepsAtTop) {
        repTarget = r;
        break;
      }
    }
  }

  const parts: string[] = [];
  parts.push(`${formatWeight(weightPRKg)} kg × 1+`);
  if (repTarget !== null) {
    parts.push(`${formatWeight(activeWeight)} kg × ${repTarget}`);
  }

  return {
    headline: parts.join('  OR  '),
    unlocksLabel: repTarget !== null ? 'GOLD PR MEDAL' : 'WEIGHT PR MEDAL',
    suggestedWeightKg: repTarget !== null ? activeWeight : weightPRKg,
    suggestedReps: repTarget ?? Math.max(1, priorBest.bestRepsAtMaxWeight),
    alreadyCrushedToday: hasPRInSession,
  };
}

export interface PlateSpec {
  weightKg: number;
  label: string;
  color: string;
  textColor: string;
  heightPct: number;
  widthPx: number;
}

export const OLYMPIC_PLATES_KG: readonly PlateSpec[] = [
  { weightKg: 25, label: '25', color: '#c81e32', textColor: '#f7f3ee', heightPct: 100, widthPx: 18 },
  { weightKg: 20, label: '20', color: '#1f4e99', textColor: '#f7f3ee', heightPct: 96, widthPx: 16 },
  { weightKg: 15, label: '15', color: '#c48f1d', textColor: '#141112', heightPct: 86, widthPx: 15 },
  { weightKg: 10, label: '10', color: '#1c7c45', textColor: '#f7f3ee', heightPct: 76, widthPx: 14 },
  { weightKg: 5, label: '5', color: '#e8dfd5', textColor: '#141112', heightPct: 62, widthPx: 12 },
  { weightKg: 2.5, label: '2.5', color: '#2b2527', textColor: '#f2ece6', heightPct: 50, widthPx: 10 },
  { weightKg: 1.25, label: '1.25', color: '#7a706b', textColor: '#f7f3ee', heightPct: 40, widthPx: 9 },
] as const;

export interface BarbellPlateBreakdown {
  targetWeightKg: number;
  barWeightKg: number;
  achievableWeightKg: number;
  perSideKg: number;
  platesPerSide: PlateSpec[];
  groupedCounts: Array<{ plate: PlateSpec; count: number }>;
  remainderKg: number;
}

export function calculateBarbellPlates(
  targetWeightKg: number,
  barWeightKg = 20,
  include25Kg = false,
): BarbellPlateBreakdown {
  const safeTarget = Number.isFinite(targetWeightKg) ? Math.max(0, targetWeightKg) : 0;
  const safeBar = Number.isFinite(barWeightKg) ? Math.max(0, barWeightKg) : 20;

  if (safeTarget <= safeBar) {
    return {
      targetWeightKg: safeTarget,
      barWeightKg: safeBar,
      achievableWeightKg: safeBar,
      perSideKg: 0,
      platesPerSide: [],
      groupedCounts: [],
      remainderKg: 0,
    };
  }

  const availablePlates = include25Kg
    ? OLYMPIC_PLATES_KG
    : OLYMPIC_PLATES_KG.filter((p) => p.weightKg !== 25);

  let remainingPerSide = (safeTarget - safeBar) / 2;
  const platesPerSide: PlateSpec[] = [];
  const groupedCounts: Array<{ plate: PlateSpec; count: number }> = [];

  for (const plate of availablePlates) {
    const count = Math.floor((remainingPerSide + 0.0001) / plate.weightKg);
    if (count > 0) {
      groupedCounts.push({ plate, count });
      for (let i = 0; i < count; i += 1) {
        platesPerSide.push(plate);
      }
      remainingPerSide = Math.max(0, remainingPerSide - count * plate.weightKg);
    }
  }

  const loadedPerSide = platesPerSide.reduce((sum, p) => sum + p.weightKg, 0);
  const achievableWeightKg = Math.round((safeBar + loadedPerSide * 2) * 100) / 100;
  const remainderKg = Math.round(remainingPerSide * 2 * 100) / 100;

  return {
    targetWeightKg: safeTarget,
    barWeightKg: safeBar,
    achievableWeightKg,
    perSideKg: Math.round(loadedPerSide * 100) / 100,
    platesPerSide,
    groupedCounts,
    remainderKg,
  };
}

function roundToPlateStep(weightKg: number, step = 2.5): number {
  if (weightKg <= 0) return 0;
  return Math.max(step, Math.round(weightKg / step) * step);
}

/**
 * Builds a classic 3-step progressive "Kindle Warmup Ramp" (50%×8, 70%×5, 85%×2)
 * based on the Champion's target working weight.
 */
export function generateWarmupRampSets(
  workingWeightKg: number,
  equipment: EquipmentType,
): SetEntry[] {
  const step = equipment === 'Dumbbell' || equipment === 'Kettlebell' ? 2 : 2.5;
  const safeWork = Number.isFinite(workingWeightKg) && workingWeightKg > 0
    ? workingWeightKg
    : 40;

  const tiers = [
    { pct: 0.5, reps: 8 },
    { pct: 0.7, reps: 5 },
    { pct: 0.85, reps: 2 },
  ];

  return tiers.map((tier) => ({
    id: createId('set'),
    weightKg: roundToPlateStep(safeWork * tier.pct, step),
    reps: tier.reps,
    setType: 'warmup',
    completed: false,
  }));
}
