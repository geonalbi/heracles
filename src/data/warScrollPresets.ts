import { useSyncExternalStore } from 'react';
import type { WarScroll, WorkoutSession } from '../types/fitness';
import { createId } from '../utils/workoutMath';
import { SEED_EXERCISES } from './seedExercises';

const SEED_BY_ID = new Map(SEED_EXERCISES.map((ex) => [ex.id, ex]));

function scrollEx(exerciseId: string, targetSets: number, targetReps: string) {
  const found = SEED_BY_ID.get(exerciseId);
  if (!found) return null;
  return {
    exerciseId: found.id,
    exerciseName: found.name,
    primaryMuscle: found.primaryMuscle,
    equipment: found.equipment,
    targetSets,
    targetReps,
  };
}

function buildPreset(
  id: string,
  name: string,
  tag: string,
  description: string,
  items: Array<[string, number, string]>,
): WarScroll {
  return {
    id,
    name,
    tag,
    description,
    isPreset: true,
    createdAt: 0,
    exercises: items
      .map(([exId, sets, reps]) => scrollEx(exId, sets, reps))
      .filter((x): x is NonNullable<typeof x> => x !== null),
  };
}

/**
 * Curated Pro War Scrolls ready for 1-tap launch.
 */
export const PRO_WAR_SCROLLS: readonly WarScroll[] = [
  buildPreset(
    'preset-sbl-upper',
    'SBL Upper // Biomechanics',
    'SBL HYPERTROPHY',
    'High-stability, lengthened-partial upper body split inspired by modern SBL & Keenan Malloy programming.',
    [
      ['seed-incline-smith-press', 3, '6-10'],
      ['seed-keenan-flaps', 3, '8-12'],
      ['seed-chest-supported-tbar-row', 3, '6-10'],
      ['seed-cuffed-cable-lateral-raise', 3, '10-15'],
      ['seed-bayesian-cable-curl', 3, '8-12'],
      ['seed-cuffed-cross-body-tricep-extension', 3, '8-12'],
    ],
  ),
  buildPreset(
    'preset-glute-blueprint',
    'Boulder Booty Blueprint',
    'GLUTE & POSTERIOR',
    'Heavy hip-hinge, maximal glute shortening, and unilateral stability for serious shelf architecture.',
    [
      ['seed-hip-thrust-barbell', 4, '6-10'],
      ['seed-romanian-deadlift-barbell', 3, '6-10'],
      ['seed-glute-biased-smith-split-squat', 3, '8-12'],
      ['seed-45-degree-glute-extension', 3, '10-15'],
      ['seed-seated-hip-abduction', 3, '12-15'],
      ['seed-cable-glute-kickback', 2, '12-15'],
    ],
  ),
  buildPreset(
    'preset-olympian-push',
    'Armored Chestplate Push',
    'PUSH POWERBUILD',
    'Heavy barbell pressing paired with deep-stretch pec flyes, boulder delts, and overhead tricep lockouts.',
    [
      ['seed-bench-press-barbell', 4, '5-8'],
      ['seed-incline-dumbbell-press', 3, '8-10'],
      ['seed-pec-deck-flye', 3, '10-12'],
      ['seed-seated-dumbbell-shoulder-press', 3, '6-10'],
      ['seed-machine-lateral-raise', 3, '12-15'],
      ['seed-katana-tricep-extension', 3, '10-12'],
    ],
  ),
  buildPreset(
    'preset-dorito-pull',
    'Human Dorito Pull',
    'PULL WINGSPAN',
    'Iliac lats, upper-back thickness, Kelso traps, and peak-contraction preacher curls.',
    [
      ['seed-weighted-chin-up', 3, '6-10'],
      ['seed-chest-supported-upper-back-row', 3, '8-10'],
      ['seed-single-arm-iliac-lat-pulldown', 3, '10-12'],
      ['seed-kelso-shrugs', 3, '10-15'],
      ['seed-reverse-pec-deck', 3, '12-15'],
      ['seed-preacher-curl-machine', 3, '8-12'],
    ],
  ),
  buildPreset(
    'preset-quadzilla-lower',
    'Quadzilla Lower',
    'LEGS & CORE',
    'Deep knee-flexion squats, hamstring curls, straight-leg calves, and hanging leg raises.',
    [
      ['seed-pendulum-squat', 3, '6-10'],
      ['seed-leg-press', 3, '8-12'],
      ['seed-seated-leg-curl', 3, '8-12'],
      ['seed-leg-extension', 3, '10-15'],
      ['seed-standing-calf-raise', 4, '10-15'],
      ['seed-hanging-leg-raise', 3, '10-15'],
    ],
  ),
];

const STORAGE_KEY_PREFIX = 'heracles_war_scrolls_v1_';
const SCROLLS_CHANGE_EVENT = 'heracles-war-scrolls-change';

let cachedScope = '';
let cachedRaw: string | null = null;
let cachedParsed: WarScroll[] = [];

function getKey(scopeId: string): string {
  return `${STORAGE_KEY_PREFIX}${scopeId || 'guest'}`;
}

export function loadCustomWarScrolls(scopeId: string): WarScroll[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getKey(scopeId));
    if (scopeId === cachedScope && raw === cachedRaw) {
      return cachedParsed;
    }
    cachedScope = scopeId;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = [];
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedParsed = Array.isArray(parsed) ? (parsed as WarScroll[]) : [];
    return cachedParsed;
  } catch {
    return [];
  }
}

export function saveCustomWarScroll(scopeId: string, scroll: WarScroll): void {
  if (typeof window === 'undefined') return;
  const existing = loadCustomWarScrolls(scopeId);
  const next = [scroll, ...existing.filter((item) => item.id !== scroll.id)];
  try {
    window.localStorage.setItem(getKey(scopeId), JSON.stringify(next));
    cachedScope = scopeId;
    cachedRaw = JSON.stringify(next);
    cachedParsed = next;
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(SCROLLS_CHANGE_EVENT));
}

export function deleteCustomWarScroll(scopeId: string, scrollId: string): void {
  if (typeof window === 'undefined') return;
  const existing = loadCustomWarScrolls(scopeId);
  const next = existing.filter((item) => item.id !== scrollId);
  try {
    window.localStorage.setItem(getKey(scopeId), JSON.stringify(next));
    cachedScope = scopeId;
    cachedRaw = JSON.stringify(next);
    cachedParsed = next;
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(SCROLLS_CHANGE_EVENT));
}

function subscribeWarScrolls(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(SCROLLS_CHANGE_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(SCROLLS_CHANGE_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

export function useCustomWarScrolls(scopeId: string): WarScroll[] {
  return useSyncExternalStore(
    subscribeWarScrolls,
    () => loadCustomWarScrolls(scopeId),
    () => [],
  );
}

/**
 * Converts a completed or active WorkoutSession into a reusable Custom War Scroll!
 */
export function buildWarScrollFromWorkout(workout: WorkoutSession): WarScroll {
  return {
    id: createId('scroll'),
    name: workout.title.trim() || 'Forged Split',
    tag: 'CUSTOM SCROLL',
    description: `Saved from ${workout.exercises.length} trials`,
    isPreset: false,
    createdAt: Date.now(),
    exercises: workout.exercises.map((ex) => ({
      exerciseId: ex.exerciseId,
      exerciseName: ex.exerciseName,
      primaryMuscle: ex.primaryMuscle,
      equipment: ex.equipment,
      targetSets: Math.max(1, Math.min(8, ex.sets.length)),
    })),
  };
}
