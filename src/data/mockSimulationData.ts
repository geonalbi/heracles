import type {
  ExerciseItem,
  SetEntry,
  WorkoutExercise,
  WorkoutSession,
} from '../types/fitness';
import { SEED_EXERCISES } from './seedExercises';

interface ExerciseTemplate {
  exerciseId: string;
  baseWeightKg: number;
  yearlyGainKg: number;
  workingSets: number;
  repRange: [number, number];
  includeWarmup?: boolean;
  includeDropSet?: boolean;
}

interface SplitTemplate {
  title: string;
  notesPool: string[];
  exercises: ExerciseTemplate[];
}

const SPLIT_TEMPLATES: SplitTemplate[] = [
  {
    title: 'Nemean Push — Chest & Shoulders',
    notesPool: [
      'Heavy iron moved clean on top pressing sets.',
      'Controlled 2s descent on bench; locked out with authority.',
      'Shoulders forged solid; zero wasted reps.',
    ],
    exercises: [
      {
        exerciseId: 'seed-bench-press-barbell',
        baseWeightKg: 72.5,
        yearlyGainKg: 22.5,
        workingSets: 3,
        repRange: [6, 8],
        includeWarmup: true,
      },
      {
        exerciseId: 'seed-incline-dumbbell-press',
        baseWeightKg: 26,
        yearlyGainKg: 10,
        workingSets: 3,
        repRange: [8, 10],
      },
      {
        exerciseId: 'seed-overhead-press-barbell',
        baseWeightKg: 42.5,
        yearlyGainKg: 15,
        workingSets: 3,
        repRange: [6, 8],
      },
      {
        exerciseId: 'seed-lateral-raise-dumbbell',
        baseWeightKg: 10,
        yearlyGainKg: 4,
        workingSets: 3,
        repRange: [12, 15],
        includeDropSet: true,
      },
      {
        exerciseId: 'seed-tricep-pushdown-cable',
        baseWeightKg: 25,
        yearlyGainKg: 12.5,
        workingSets: 3,
        repRange: [10, 12],
      },
    ],
  },
  {
    title: 'Hydra Pull — Back & Biceps',
    notesPool: [
      'Iron grip held through every heavy pull.',
      'Cut one set down, came back stronger on the next.',
      'Back thickness and lats locked in cleanly.',
    ],
    exercises: [
      {
        exerciseId: 'seed-deadlift-barbell',
        baseWeightKg: 115,
        yearlyGainKg: 40,
        workingSets: 3,
        repRange: [5, 6],
        includeWarmup: true,
      },
      {
        exerciseId: 'seed-lat-pulldown',
        baseWeightKg: 55,
        yearlyGainKg: 17.5,
        workingSets: 3,
        repRange: [8, 11],
      },
      {
        exerciseId: 'seed-seated-cable-row',
        baseWeightKg: 52.5,
        yearlyGainKg: 17.5,
        workingSets: 3,
        repRange: [9, 12],
      },
      {
        exerciseId: 'seed-face-pull',
        baseWeightKg: 20,
        yearlyGainKg: 7.5,
        workingSets: 3,
        repRange: [14, 16],
      },
      {
        exerciseId: 'seed-ez-bar-curl',
        baseWeightKg: 27.5,
        yearlyGainKg: 10,
        workingSets: 3,
        repRange: [8, 11],
        includeDropSet: true,
      },
    ],
  },
  {
    title: 'Pillars of Heracles — Lower Body',
    notesPool: [
      'Deep squat position held steady under heavy load.',
      'Hamstrings stretched and driven hard on RDLs.',
      'Brutal leg trial—walked out stronger.',
    ],
    exercises: [
      {
        exerciseId: 'seed-back-squat-barbell',
        baseWeightKg: 95,
        yearlyGainKg: 35,
        workingSets: 3,
        repRange: [5, 8],
        includeWarmup: true,
      },
      {
        exerciseId: 'seed-romanian-deadlift-barbell',
        baseWeightKg: 75,
        yearlyGainKg: 27.5,
        workingSets: 3,
        repRange: [8, 10],
      },
      {
        exerciseId: 'seed-leg-press',
        baseWeightKg: 150,
        yearlyGainKg: 55,
        workingSets: 3,
        repRange: [10, 12],
      },
      {
        exerciseId: 'seed-lying-leg-curl',
        baseWeightKg: 40,
        yearlyGainKg: 15,
        workingSets: 3,
        repRange: [10, 12],
      },
      {
        exerciseId: 'seed-standing-calf-raise',
        baseWeightKg: 60,
        yearlyGainKg: 25,
        workingSets: 3,
        repRange: [12, 15],
      },
    ],
  },
  {
    title: 'Olympian Forge — Upper & Core',
    notesPool: [
      'Relentless volume with 90s recovery intervals.',
      'Crisp contractions across chest, back, and arms.',
      'Finished strong with weighted core work.',
    ],
    exercises: [
      {
        exerciseId: 'seed-machine-chest-press',
        baseWeightKg: 65,
        yearlyGainKg: 22.5,
        workingSets: 3,
        repRange: [8, 12],
      },
      {
        exerciseId: 'seed-barbell-row',
        baseWeightKg: 62.5,
        yearlyGainKg: 20,
        workingSets: 3,
        repRange: [8, 10],
        includeWarmup: true,
      },
      {
        exerciseId: 'seed-seated-dumbbell-shoulder-press',
        baseWeightKg: 20,
        yearlyGainKg: 8,
        workingSets: 3,
        repRange: [8, 11],
      },
      {
        exerciseId: 'seed-hammer-curl-dumbbell',
        baseWeightKg: 14,
        yearlyGainKg: 6,
        workingSets: 3,
        repRange: [10, 12],
      },
      {
        exerciseId: 'seed-skullcrusher-ez-bar',
        baseWeightKg: 25,
        yearlyGainKg: 10,
        workingSets: 3,
        repRange: [10, 12],
      },
      {
        exerciseId: 'seed-cable-crunch',
        baseWeightKg: 35,
        yearlyGainKg: 15,
        workingSets: 3,
        repRange: [14, 18],
      },
    ],
  },
];

/** Deterministic PRNG (Mulberry32) so mock simulation is consistent and reproducible. */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundToPlate(weightKg: number): number {
  return Math.max(2.5, Math.round(weightKg / 2.5) * 2.5);
}

/**
 * Generates a realistic 12-month gym workout simulation spanning Jan 1 of the current year
 * up to today, featuring progressive overload, deload dips, warmup/drop sets, and varied schedules.
 */
export function generateMockWorkoutSimulation(
  referenceNowMs: number = Date.now(),
): WorkoutSession[] {
  const rand = createSeededRandom(20261207);
  const exerciseMap = new Map<string, ExerciseItem>(
    SEED_EXERCISES.map((ex) => [ex.id, ex]),
  );

  const now = new Date(referenceNowMs);
  const targetYear = now.getFullYear();
  const startOfYear = new Date(targetYear, 0, 2, 18, 0, 0, 0);
  // End yesterday evening so user can still log today's workout naturally
  const endCutoffMs = referenceNowMs - 6 * 60 * 60 * 1000;

  const sessions: WorkoutSession[] = [];
  const totalSpanMs = Math.max(1, endCutoffMs - startOfYear.getTime());

  // Preferred training weekdays: Mon (1), Tue (2), Thu (4), Sat (6) with natural variance
  const preferredDays = new Set([1, 2, 4, 6]);
  let splitIdx = 0;
  let sessionCounter = 0;

  for (
    let cursor = new Date(startOfYear.getTime());
    cursor.getTime() <= endCutoffMs;
    cursor.setDate(cursor.getDate() + 1)
  ) {
    const dow = cursor.getDay();
    const month = cursor.getMonth(); // 0..11
    const dayOfMonth = cursor.getDate();

    // Realistic seasonal rhythm (slightly lower in August vacation, strong autumn/winter)
    const attendanceChance =
      month === 7 ? 0.62 : month === 3 ? 0.78 : preferredDays.has(dow) ? 0.84 : 0.1;

    if (rand() > attendanceChance) {
      continue;
    }

    // Avoid training 3 consecutive days in a row
    if (sessions.length >= 2) {
      const prev1 = sessions[sessions.length - 1].startedAt;
      const prev2 = sessions[sessions.length - 2].startedAt;
      if (
        cursor.getTime() - prev1 < 36 * 3600 * 1000 &&
        prev1 - prev2 < 36 * 3600 * 1000
      ) {
        continue;
      }
    }

    sessionCounter += 1;
    const template = SPLIT_TEMPLATES[splitIdx % SPLIT_TEMPLATES.length];
    splitIdx += 1;

    const progress = Math.min(
      1,
      Math.max(0, (cursor.getTime() - startOfYear.getTime()) / totalSpanMs),
    );
    // Occasional deload week (every ~9th week)
    const isDeload = Math.floor(dayOfMonth / 7) === 3 && month % 3 === 1;
    const deloadFactor = isDeload ? 0.85 : 1;

    const workoutHour = dow === 6 || dow === 0 ? 10 + Math.floor(rand() * 3) : 17 + Math.floor(rand() * 3);
    const workoutMin = Math.floor(rand() * 50);
    const startedDate = new Date(
      cursor.getFullYear(),
      cursor.getMonth(),
      cursor.getDate(),
      workoutHour,
      workoutMin,
      0,
      0,
    );
    const startedAt = startedDate.getTime();
    const durationMin = Math.round(44 + rand() * 26);
    const finishedAt = startedAt + durationMin * 60 * 1000;

    const workoutExercises: WorkoutExercise[] = [];

    template.exercises.forEach((tpl, exIdx) => {
      const catalogItem = exerciseMap.get(tpl.exerciseId);
      if (!catalogItem) return;

      const dailyVariance = (rand() - 0.45) * 3.5;
      const workingWeight = roundToPlate(
        (tpl.baseWeightKg + tpl.yearlyGainKg * progress + dailyVariance) *
          deloadFactor,
      );

      const sets: SetEntry[] = [];

      if (tpl.includeWarmup) {
        sets.push({
          id: `demo-set-${sessionCounter}-${exIdx}-w`,
          weightKg: roundToPlate(workingWeight * 0.55),
          reps: 10,
          setType: 'warmup',
          completed: true,
          completedAt: startedAt + (exIdx * 8 + 1) * 60 * 1000,
        });
      }

      const [minRep, maxRep] = tpl.repRange;
      for (let s = 0; s < tpl.workingSets; s += 1) {
        const fatigueDrop = s === tpl.workingSets - 1 && rand() > 0.5 ? 1 : 0;
        const reps = Math.max(
          minRep,
          Math.min(
            maxRep,
            Math.round(minRep + rand() * (maxRep - minRep)) - fatigueDrop,
          ),
        );
        sets.push({
          id: `demo-set-${sessionCounter}-${exIdx}-${s}`,
          weightKg: workingWeight,
          reps,
          setType: 'normal',
          completed: true,
          completedAt: startedAt + (exIdx * 8 + s * 2 + 3) * 60 * 1000,
        });
      }

      if (tpl.includeDropSet && !isDeload && rand() > 0.45) {
        sets.push({
          id: `demo-set-${sessionCounter}-${exIdx}-d`,
          weightKg: roundToPlate(workingWeight * 0.72),
          reps: maxRep + 2,
          setType: 'drop',
          completed: true,
          completedAt: startedAt + (exIdx * 8 + 9) * 60 * 1000,
        });
      }

      workoutExercises.push({
        id: `demo-wex-${sessionCounter}-${exIdx}`,
        exerciseId: catalogItem.id,
        exerciseName: catalogItem.name,
        primaryMuscle: catalogItem.primaryMuscle,
        equipment: catalogItem.equipment,
        sets,
      });
    });

    const note =
      rand() > 0.55
        ? isDeload
          ? 'Deload session — lighter loads, crisp bar path and recovery focus.'
          : template.notesPool[Math.floor(rand() * template.notesPool.length)]
        : undefined;

    sessions.push({
      id: `demo-workout-${targetYear}-${String(sessionCounter).padStart(3, '0')}`,
      title: template.title,
      startedAt,
      finishedAt,
      notes: note,
      exercises: workoutExercises,
      isDemo: true,
    });
  }

  return sessions.sort(
    (a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt),
  );
}
