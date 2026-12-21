import type { WorkoutSession } from '../types/fitness';
import { calculateWorkoutVolume, countCompletedSets } from './workoutMath.ts';

export interface LabourChallenge {
  id: string;
  numeral: string;
  name: string;
  goal: string;
  progress: number;
  target: number;
  unit: string;
  unlocked: boolean;
}

const LEG_MUSCLES = new Set(['Quadriceps', 'Hamstrings', 'Glutes']);
const PUSH_MUSCLES = new Set(['Chest', 'Shoulders', 'Triceps']);
const PULL_MUSCLES = new Set(['Back', 'Biceps', 'Forearms']);

/**
 * Evaluates the Twelve Labours season challenges directly from completed workouts.
 */
export function computeTwelveLabours(
  completedWorkouts: WorkoutSession[],
): { labours: LabourChallenge[]; unlockedCount: number } {
  const valid = completedWorkouts.filter((w) => w.finishedAt !== null);
  const now = Date.now();
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60_000;
  const recent30 = valid.filter((w) => (w.finishedAt ?? w.startedAt) >= thirtyDaysAgo);

  const lifetimeVolume = Math.round(
    valid.reduce((sum, w) => sum + calculateWorkoutVolume(w), 0),
  );
  const recentVolume = Math.round(
    recent30.reduce((sum, w) => sum + calculateWorkoutVolume(w), 0),
  );
  const lifetimeSets = valid.reduce((sum, w) => sum + countCompletedSets(w), 0);

  let legSets30 = 0;
  let pushSets = 0;
  let pullSets = 0;
  let coreSets = 0;
  let maxSessionVol = 0;
  const uniqueExercises = new Set<string>();
  const activeDayKeys = new Set<string>();

  for (const w of valid) {
    const vol = calculateWorkoutVolume(w);
    if (vol > maxSessionVol) maxSessionVol = vol;
    const isRecent = (w.finishedAt ?? w.startedAt) >= thirtyDaysAgo;
    if (isRecent) {
      const d = new Date(w.finishedAt ?? w.startedAt);
      activeDayKeys.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
    }
    for (const ex of w.exercises) {
      uniqueExercises.add(ex.exerciseId);
      const done = ex.sets.filter((s) => s.completed).length;
      if (isRecent && LEG_MUSCLES.has(ex.primaryMuscle)) legSets30 += done;
      if (PUSH_MUSCLES.has(ex.primaryMuscle)) pushSets += done;
      if (PULL_MUSCLES.has(ex.primaryMuscle)) pullSets += done;
      if (ex.primaryMuscle === 'Core') coreSets += done;
    }
  }

  const labours: LabourChallenge[] = [
    {
      id: 'nemean-lion',
      numeral: 'I',
      name: 'Nemean Lion',
      goal: 'Carve 100,000 kg lifetime',
      progress: Math.min(lifetimeVolume, 100_000),
      target: 100_000,
      unit: 'kg',
      unlocked: lifetimeVolume >= 100_000,
    },
    {
      id: 'lernaean-hydra',
      numeral: 'II',
      name: 'Lernaean Hydra',
      goal: 'Log 100 completed sets',
      progress: Math.min(lifetimeSets, 100),
      target: 100,
      unit: 'sets',
      unlocked: lifetimeSets >= 100,
    },
    {
      id: 'ceryneian-hind',
      numeral: 'III',
      name: 'Ceryneian Hind',
      goal: 'Train 12 days in 30 days',
      progress: Math.min(activeDayKeys.size, 12),
      target: 12,
      unit: 'days',
      unlocked: activeDayKeys.size >= 12,
    },
    {
      id: 'erymanthian-boar',
      numeral: 'IV',
      name: 'Erymanthian Boar',
      goal: 'Carve 24 leg sets in 30 days',
      progress: Math.min(legSets30, 24),
      target: 24,
      unit: 'sets',
      unlocked: legSets30 >= 24,
    },
    {
      id: 'augean-stables',
      numeral: 'V',
      name: 'Augean Stables',
      goal: 'Complete 25 total labours',
      progress: Math.min(valid.length, 25),
      target: 25,
      unit: 'labours',
      unlocked: valid.length >= 25,
    },
    {
      id: 'stymphalian-birds',
      numeral: 'VI',
      name: 'Stymphalian Birds',
      goal: 'Master 12 distinct trials',
      progress: Math.min(uniqueExercises.size, 12),
      target: 12,
      unit: 'trials',
      unlocked: uniqueExercises.size >= 12,
    },
    {
      id: 'cretan-bull',
      numeral: 'VII',
      name: 'Cretan Bull',
      goal: 'Hit 8,000 kg in one labour',
      progress: Math.min(Math.round(maxSessionVol), 8_000),
      target: 8_000,
      unit: 'kg',
      unlocked: maxSessionVol >= 8_000,
    },
    {
      id: 'mares-of-diomedes',
      numeral: 'VIII',
      name: 'Mares of Diomedes',
      goal: 'Log 50 push working sets',
      progress: Math.min(pushSets, 50),
      target: 50,
      unit: 'sets',
      unlocked: pushSets >= 50,
    },
    {
      id: 'girdle-of-hippolyta',
      numeral: 'IX',
      name: 'Girdle of Hippolyta',
      goal: 'Log 50 pull working sets',
      progress: Math.min(pullSets, 50),
      target: 50,
      unit: 'sets',
      unlocked: pullSets >= 50,
    },
    {
      id: 'cattle-of-geryon',
      numeral: 'X',
      name: 'Cattle of Geryon',
      goal: 'Move 25,000 kg in 30 days',
      progress: Math.min(recentVolume, 25_000),
      target: 25_000,
      unit: 'kg',
      unlocked: recentVolume >= 25_000,
    },
    {
      id: 'apples-of-hesperides',
      numeral: 'XI',
      name: 'Apples of Hesperides',
      goal: 'Log 20 core / abs sets',
      progress: Math.min(coreSets, 20),
      target: 20,
      unit: 'sets',
      unlocked: coreSets >= 20,
    },
    {
      id: 'cerberus',
      numeral: 'XII',
      name: 'Cerberus',
      goal: 'Complete 50 lifetime labours',
      progress: Math.min(valid.length, 50),
      target: 50,
      unit: 'labours',
      unlocked: valid.length >= 50,
    },
  ];

  return {
    labours,
    unlockedCount: labours.filter((l) => l.unlocked).length,
  };
}
