import { useSyncExternalStore } from 'react';
import type { ChampionGender } from '../types/auth';
import type { MuscleGroup, WorkoutSession } from '../types/fitness';
import {
  calculateExerciseVolume,
  calculateWorkoutVolume,
  countCompletedSets,
  formatVolume,
  isSetValidForCompletion,
} from './workoutMath';

const TITLE_OFFSET_KEY = 'heracles_champion_title_offset';
const TITLE_OFFSET_EVENT = 'heracles-champion-title-offset-change';

type GenderedPool = Record<ChampionGender, readonly string[]>;

function normalizeGender(gender?: ChampionGender | null): ChampionGender {
  if (gender === 'male' || gender === 'female' || gender === 'neutral') {
    return gender;
  }
  return 'neutral';
}

export function getChampionTitleOffset(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(TITLE_OFFSET_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function bumpChampionTitleOffset(): number {
  const next = (getChampionTitleOffset() + 1) % 1000;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TITLE_OFFSET_KEY, String(next));
    } catch {
      // Ignore storage restrictions
    }
    window.dispatchEvent(new CustomEvent(TITLE_OFFSET_EVENT));
  }
  return next;
}

function subscribeTitleOffset(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(TITLE_OFFSET_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(TITLE_OFFSET_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

export function useChampionTitleOffset(): number {
  return useSyncExternalStore(
    subscribeTitleOffset,
    getChampionTitleOffset,
    () => 0,
  );
}

export interface ChampionTitleResult {
  title: string;
  subtitle: string;
  badge: string;
  alternates: string[];
}

export interface WorkoutTitleResult {
  title: string;
  reason: string;
  prHighlights: string[];
  alternates: string[];
}

const DEFAULT_TIME_TITLES = new Set([
  'dawn labour',
  'zenith labour',
  'dusk labour',
  'labour',
  '',
]);

export function isDefaultWorkoutTitle(title: string): boolean {
  return DEFAULT_TIME_TITLES.has(title.trim().toLowerCase());
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickFromPool(
  pool: readonly string[],
  seed: number,
  variantOffset = 0,
): { chosen: string; alternates: string[] } {
  if (pool.length === 0) {
    return { chosen: 'Unforged Iron Labour', alternates: [] };
  }
  const idx = Math.abs(seed + variantOffset) % pool.length;
  const chosen = pool[idx];
  const alternates: string[] = [];
  for (let i = 1; i < pool.length && alternates.length < 4; i += 1) {
    const cand = pool[(idx + i) % pool.length];
    if (cand !== chosen && !alternates.includes(cand)) {
      alternates.push(cand);
    }
  }
  return { chosen, alternates };
}

function uniqueStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item.trim());
  }
  return out;
}

const STARTER_TITLES: GenderedPool = {
  male: [
    'Unforged Spartan Rookie',
    'Chalk-Free Squire',
    'Couch-to-Colosseum Gladiator',
    'Fresh Bronze Recruit',
  ],
  female: [
    'Unforged Amazon Initiate',
    'Chalk-Free Shieldmaiden',
    'Couch-to-Olympus Valkyrie',
    'Rising Athena of Iron',
  ],
  neutral: [
    'Unforged Demigod',
    'Chalk-Free Initiate',
    'Couch-to-Colosseum Rookie',
    'Fresh Marble Slab',
  ],
};

const CHAMPION_MUSCLE_TITLES: Record<MuscleGroup, GenderedPool> = {
  Glutes: {
    male: [
      'Boulder Booty Baron',
      'King of the Glute Bridge',
      'Rear-Guard Centurion',
      'Sir Squats-a-Lot of Olympus',
      'Glute-Bridge Warlord',
    ],
    female: [
      'Glute Goddess of Olympus',
      'Empress of the Peach',
      'Queen of the Hip Thrust',
      'Valkyrie of the Shelf',
      'Aphrodite of Heavy Iron',
    ],
    neutral: [
      'Boulder Booty Champion',
      'Peach-of-Olympus Architect',
      'Rear-Guard Colossus',
      'CEO of Shelf-Building',
      'Glute-Bridge Seismograph',
    ],
  },
  Chest: {
    male: [
      'Armored Chestplate Baron',
      'Lord of the Upper Shelf',
      'Sir Presses-a-Lot',
      'Bronze Boobplate Blacksmith',
      'Pec-Popping Centurion',
    ],
    female: [
      'Shieldmaiden of the Bench',
      'Queen of International Chest Day',
      'Amazon Pressing Empress',
      'Athena of the Barbell',
      'Lady of the Upper Shelf',
    ],
    neutral: [
      'Armored Chestplate Sovereign',
      'Monarch of International Chest Day',
      'Pec-Popping Colossus',
      'Bench-Pressing Architect',
      'Bronze Cuirass Forger',
    ],
  },
  Back: {
    male: [
      'Doorframe-Scraping Warlord',
      'Turtleshell Back Baron',
      'Cobra-Lat King',
      'Human Dorito Centurion',
      'Wingspan Lord of Icarus',
    ],
    female: [
      'Lady of the Lat Spread',
      'Winged Valkyrie of Iron',
      'Cobra-Back Empress',
      'Amazon Rowing Queen',
      'Doorframe-Testing Goddess',
    ],
    neutral: [
      'Human Dorito Architect',
      'Doorframe-Scraping Titan',
      'Cobra-Lat Sovereign',
      'Wingspan of Icarus',
      'Spinal-Armor Colossus',
    ],
  },
  Shoulders: {
    male: [
      'Boulder Shoulder Gladiator',
      '3D Boulder-Delt Warlord',
      'Cannonball-Shoulder Baron',
      'Sideways-Through-Doors King',
      "Atlas's Heaviest Son",
      'Overhead Sky-Pushing Centurion',
    ],
    female: [
      'Boulder Shoulder Valkyrie',
      'Boulder-Delt Goddess',
      'Amazon of the Overhead Press',
      'Cannonball-Shoulder Queen',
      'Valkyrie of 3D Delts',
      'Athena Holding the Sky',
    ],
    neutral: [
      'Boulder Shoulder Gladiator',
      '3D Boulder-Delt Titan',
      'Cannonball-Shoulder Colossus',
      'Sideways-Through-Doors Champion',
      "Atlas's Favorite Apprentice",
      'Overhead Sky-Pusher',
    ],
  },
  Quadriceps: {
    male: [
      'Quadzilla King of Olympus',
      'Tree-Trunk Warlord',
      'Thunder-Thigh Centurion',
      'Denim-Destroying Baron',
      'Lord of the Squat Rack',
    ],
    female: [
      'Quadzilla Queen of Olympus',
      'Valkyrie of the Squat Rack',
      'Thunder-Thigh Empress',
      'Amazon Leg-Day Royalty',
      'Goddess of Heavy Squats',
    ],
    neutral: [
      'Quadzilla of Olympus',
      'Denim-Destroying Colossus',
      'Staircase-Dreading Sovereign',
      'Gravity-Defying Squat Titan',
      'Tree-Trunk Architect',
    ],
  },
  Hamstrings: {
    male: [
      'Posterior-Chain Warlord',
      'RDL-Addicted Gladiator',
      'Hamstring-Steel Centurion',
      'Baron of the Heavy Hinge',
    ],
    female: [
      'Queen of the Heavy RDL',
      'Posterior-Chain Valkyrie',
      'Athena of the Hip Hinge',
      'Empress of Iron Hamstrings',
    ],
    neutral: [
      'Posterior-Chain Phantom',
      'Hamstring-Guitar-String Hero',
      'RDL-Addicted Demigod',
      'Hinge-Powered Menace',
    ],
  },
  Biceps: {
    male: [
      'Sleeve-Ripping Centurion',
      'Curl-Rack Landlord',
      'King of the Gun Show',
      'Peak-Bicep Warlord',
    ],
    female: [
      'Bicep Valkyrie of Olympus',
      'Sleeve-Testing Empress',
      'Queen of the Curl Rack',
      'Amazon Arm-Day Icon',
    ],
    neutral: [
      'Sleeve-Ripping Menace',
      'Curl-Rack Sovereign',
      'Peak-Bicep Cartographer',
      'Sun-Out Guns-Out Oracle',
    ],
  },
  Triceps: {
    male: [
      'Horseshoe-Arm Warlord',
      'Lockout-Obsessed Baron',
      'Dip-Belt Gladiator',
      'Lord of the Heavy Lockout',
    ],
    female: [
      'Horseshoe-Arm Goddess',
      'Lockout-Obsessed Valkyrie',
      'Queen of Heavy Dips',
      'Shieldmaiden of Tricep Steel',
    ],
    neutral: [
      'Horseshoe-Arm Architect',
      'Lockout-Obsessed Sovereign',
      'Two-Thirds-of-the-Arm Legend',
      'Dip-Belt Demigod',
    ],
  },
  Calves: {
    male: [
      'Mythical Calf Baron',
      'Diamond-Calf Gladiator',
      'Tiptoe Warlord of Olympus',
      'Lord of High Insertions',
    ],
    female: [
      'Diamond-Calf Goddess',
      'Mythical Calf Empress',
      'Valkyrie of Steel Calves',
      'Olympian Tiptoe Queen',
    ],
    neutral: [
      'Mythical Calf Haver',
      'Diamond-Calf Unicorn',
      'Tiptoe Titan of Mount Olympus',
      'High-Insertion Defier',
    ],
  },
  Core: {
    male: [
      'Marble-Washboard Gladiator',
      'Six-Pack-in-Stone Baron',
      'Bracing-Belt Optional King',
      'Iron-Core Centurion',
    ],
    female: [
      'Marble-Core Goddess',
      'Sculpted-Steel Valkyrie',
      'Queen of Unbreakable Bracing',
      'Athena of the Iron Core',
    ],
    neutral: [
      'Marble-Washboard Sculptor',
      'Six-Pack-in-Stone Architect',
      'Bracing-Belt Optional Legend',
      'Crunch-Powered Demigod',
    ],
  },
  'Full Body': {
    male: [
      'All-Iron Gladiator King',
      'Twelve-Labours Warlord',
      'Chaos-Lifting Centurion',
      'Swiss-Army Spartan',
    ],
    female: [
      'All-Iron Amazon Empress',
      'Twelve-Labours Valkyrie',
      'Athena of Total Strength',
      'Chaos-Lifting Goddess',
    ],
    neutral: [
      'Chaos-Lifting Polymath',
      'Swiss-Army Demigod',
      'Equal-Opportunity Iron Menace',
      'Twelve-Labours Speedrunner',
    ],
  },
  Forearms: {
    male: [
      'Popeye of Mount Olympus',
      'Iron-Grip Warlord',
      'Jar-Opening Sovereign',
      'Vascular Forearm Gladiator',
      'Crushing-Handshake Baron',
    ],
    female: [
      'Valkyrie of the Steel Grip',
      'Iron-Forearm Goddess',
      'Unbreakable-Grip Empress',
      'Athena of the Crushing Grip',
      'Jar-Opening Queen',
    ],
    neutral: [
      'Popeye of Mount Olympus',
      'Iron-Grip Sovereign',
      'Jar-Opening Champion',
      'Steel-Vice Colossus',
      'Gravity-Holding Legend',
    ],
  },
  Neck: {
    male: [
      'F1-Driver Neck Gladiator',
      'Collar-Splitting Warlord',
      'Unchokeable Iron Baron',
      'Thick-Necked Colossus',
      'Steel-Pillar Centurion',
    ],
    female: [
      'Iron-Collar Valkyrie',
      'F1-Driver Neck Goddess',
      'Unshakeable Crown Empress',
      'Athena of the Steel Pillar',
      'Unbreakable-Neck Amazon',
    ],
    neutral: [
      'F1-Driver Neck Titan',
      'Collar-Splitting Colossus',
      'Unchokeable Iron Legend',
      'Steel-Pillar Champion',
      'Shirt-Collar Destroyer',
    ],
  },
};

const CHAMPION_MUSCLE_BADGES: Record<MuscleGroup, string> = {
  Glutes: 'GLUTE SOVEREIGN',
  Chest: 'CHEST ARMOR',
  Back: 'WINGSPAN TITAN',
  Shoulders: 'BOULDER DELTS',
  Neck: 'IRON COLLAR',
  Quadriceps: 'QUADZILLA',
  Hamstrings: 'POSTERIOR CHAIN',
  Biceps: 'SLEEVE RIPPER',
  Triceps: 'HORSESHOE ARMS',
  Forearms: 'STEEL GRIP',
  Calves: 'CALF UNICORN',
  Core: 'MARBLE CORE',
  'Full Body': 'ALL-IRON POLYMATH',
};

const SPLIT_LEG_TITLES: GenderedPool = {
  male: [
    'Never-Skipped-Leg-Day King',
    'Wheelchair-Out-of-the-Gym Baron',
    'Pants-Splitting Warlord',
    'Lord of Lower-Body Thunder',
  ],
  female: [
    'Leg-Day Goddess of Olympus',
    'Queen Who Never Skips Legs',
    'Lower-Body Valkyrie Empress',
    'Amazon of Heavy Squats',
  ],
  neutral: [
    'Never-Skipped-Leg-Day Legend',
    'Wheelchair-Out-of-the-Gym VIP',
    'Pants-Splitting Colossus',
    'Gravity’s Arch-Nemesis',
  ],
};

const SPLIT_PUSH_TITLES: GenderedPool = {
  male: [
    'Mirror-Muscle Baron',
    'Front-Facing Bronze God',
    'Sir Presses-a-Lot',
    'Armored Torso Warlord',
  ],
  female: [
    'Push-Day Goddess',
    'Shieldmaiden of the Press',
    'Empress of Upper-Body Steel',
    'Athena of the Bench',
  ],
  neutral: [
    'Mirror-Muscle Monarch',
    'Pushing-Problems-Away Pro',
    'Front-Facing Marble Titan',
    'Armored Torso Sovereign',
  ],
};

const SPLIT_PULL_TITLES: GenderedPool = {
  male: [
    'Grip-Strength Warlord',
    'Pull-Up-Bar Landlord',
    'King of Heavy Rows',
    'Back-Day Centurion',
  ],
  female: [
    'Pull-Up-Bar Empress',
    'Valkyrie of Grip Strength',
    'Queen of Heavy Rows',
    'Lady of the Lat Spread',
  ],
  neutral: [
    'Grip-Strength Goblin',
    'Pull-Up-Bar Sovereign',
    'Human Dorito Blueprint',
    'Gravity-Defying Pull Titan',
  ],
};

const SPLIT_ARM_TITLES: GenderedPool = {
  male: [
    'Emergency Gun-Show Baron',
    'Sleeve-Destroying Warlord',
    'King of Curls & Lockouts',
  ],
  female: [
    'Arm-Day Valkyrie',
    'Sleeve-Testing Goddess',
    'Queen of Biceps & Triceps',
  ],
  neutral: [
    'Emergency Gun-Show Director',
    'Sleeve-Destroying Demigod',
    'Biceps & Triceps Tax Collector',
  ],
};

const BALANCED_TITLES: GenderedPool = {
  male: ['Vitruvian Bronze Gladiator', 'Symmetrical Spartan King'],
  female: ['Athena of Balanced Steel', 'Symmetrical Olympian Goddess'],
  neutral: ['Symmetrical Marble Statue', 'Vitruvian Iron Sovereign'],
};

interface MuscleStat {
  muscle: MuscleGroup;
  volumeKg: number;
  sets: number;
  score: number;
}

function tallyMuscles(workouts: WorkoutSession[]): {
  ranked: MuscleStat[];
  totalVolume: number;
  totalSets: number;
} {
  const map = new Map<MuscleGroup, { volumeKg: number; sets: number }>();
  let totalVolume = 0;
  let totalSets = 0;

  for (const w of workouts) {
    for (const ex of w.exercises) {
      const completed = ex.sets.filter((s) => s.completed && isSetValidForCompletion(s));
      const setsToCount = completed.length > 0 ? completed : ex.sets.filter((s) => (s.reps ?? 0) > 0);
      if (setsToCount.length === 0) continue;

      const vol = setsToCount.reduce(
        (sum, s) => sum + (s.weightKg ?? 0) * (s.reps ?? 0),
        0,
      );
      const existing = map.get(ex.primaryMuscle) ?? { volumeKg: 0, sets: 0 };
      existing.volumeKg += vol;
      existing.sets += setsToCount.length;
      map.set(ex.primaryMuscle, existing);
      totalVolume += vol;
      totalSets += setsToCount.length;
    }
  }

  const ranked: MuscleStat[] = Array.from(map.entries())
    .map(([muscle, stat]) => {
      const volShare = totalVolume > 0 ? stat.volumeKg / totalVolume : 0;
      const setShare = totalSets > 0 ? stat.sets / totalSets : 0;
      // Blend sets (65%) and volume (35%) so bodyweight / isolation lovers (glutes, arms, calves)
      // aren't drowned out solely by heavy barbell deadlifts or leg presses.
      const score = setShare * 0.65 + volShare * 0.35;
      return {
        muscle,
        volumeKg: Math.round(stat.volumeKg),
        sets: stat.sets,
        score,
      };
    })
    .sort((a, b) => b.score - a.score || b.sets - a.sets || b.volumeKg - a.volumeKg);

  return { ranked, totalVolume: Math.round(totalVolume), totalSets };
}

interface BestLiftRecord {
  exerciseName: string;
  muscle: MuscleGroup;
  weightKg: number;
  reps: number;
  est1Rm: number;
}

function findBestLiftRecords(workouts: WorkoutSession[]): BestLiftRecord[] {
  const byExercise = new Map<string, BestLiftRecord>();

  for (const w of workouts) {
    for (const ex of w.exercises) {
      for (const s of ex.sets) {
        if (!s.completed || !isSetValidForCompletion(s)) continue;
        const weightKg = s.weightKg ?? 0;
        const reps = s.reps ?? 0;
        if (weightKg <= 0 || reps <= 0) continue;
        const est1Rm =
          reps === 1
            ? weightKg
            : Math.round(weightKg * (1 + Math.min(reps, 15) / 30) * 10) / 10;
        const prev = byExercise.get(ex.exerciseId);
        if (
          !prev ||
          weightKg > prev.weightKg ||
          (weightKg === prev.weightKg && reps > prev.reps)
        ) {
          byExercise.set(ex.exerciseId, {
            exerciseName: ex.exerciseName,
            muscle: ex.primaryMuscle,
            weightKg,
            reps,
            est1Rm,
          });
        }
      }
    }
  }

  return Array.from(byExercise.values()).sort(
    (a, b) => b.weightKg - a.weightKg || b.est1Rm - a.est1Rm,
  );
}

/**
 * Generates a witty, routine-, PR-, and gender-tailored Champion title from Atlas history.
 */
export function generateChampionTitle(
  workouts: WorkoutSession[],
  variantOffset = 0,
  gender: ChampionGender = 'neutral',
): ChampionTitleResult {
  const resolvedGender = normalizeGender(gender);

  if (workouts.length === 0) {
    const starterPool = STARTER_TITLES[resolvedGender];
    const { chosen, alternates } = pickFromPool(starterPool, 7, variantOffset);
    return {
      title: chosen,
      subtitle: 'Carve your first labour to unlock an Atlas-forged Champion title.',
      badge: 'UNFORGED',
      alternates,
    };
  }

  const { ranked, totalVolume, totalSets } = tallyMuscles(workouts);
  const topMuscle = ranked[0];
  const secondMuscle = ranked[1];
  const bestLifts = findBestLiftRecords(workouts);
  const heaviestLift = bestLifts[0] ?? null;

  // Analyze routine habits: time of day, rep range, push/pull/legs split
  let nightSessions = 0;
  let dawnSessions = 0;
  let totalReps = 0;
  let repSetCount = 0;
  let dropSets = 0;

  for (const w of workouts) {
    const hour = new Date(w.finishedAt ?? w.startedAt).getHours();
    if (hour >= 21 || hour < 4) nightSessions += 1;
    if (hour >= 4 && hour < 8) dawnSessions += 1;
    for (const ex of w.exercises) {
      for (const s of ex.sets) {
        if (!s.completed || !isSetValidForCompletion(s)) continue;
        totalReps += s.reps ?? 0;
        repSetCount += 1;
        if (s.setType === 'drop') dropSets += 1;
      }
    }
  }

  const avgReps = repSetCount > 0 ? totalReps / repSetCount : 0;
  const nightRatio = nightSessions / workouts.length;
  const dawnRatio = dawnSessions / workouts.length;

  const muscleShare = (muscles: MuscleGroup[]) =>
    ranked
      .filter((m) => muscles.includes(m.muscle))
      .reduce((sum, m) => sum + m.score, 0);

  const pushShare = muscleShare(['Chest', 'Shoulders', 'Triceps']);
  const pullShare = muscleShare(['Back', 'Biceps']);
  const legShare = muscleShare(['Quadriceps', 'Hamstrings', 'Glutes', 'Calves']);
  const armShare = muscleShare(['Biceps', 'Triceps']);

  const candidatePool: string[] = [];
  let badge = topMuscle ? CHAMPION_MUSCLE_BADGES[topMuscle.muscle] : 'IRON CHAMPION';
  const reasonBits: string[] = [];

  // 1. Dominant muscle specialization (the hero signal!)
  if (topMuscle && (topMuscle.score >= 0.28 || ranked.length === 1)) {
    candidatePool.push(...CHAMPION_MUSCLE_TITLES[topMuscle.muscle][resolvedGender]);
    const pct = Math.round(topMuscle.score * 100);
    reasonBits.push(`${pct}% focus on ${topMuscle.muscle}`);
  } else if (legShare >= 0.52) {
    badge = 'LEG DAY ROYALTY';
    candidatePool.push(...SPLIT_LEG_TITLES[resolvedGender]);
    reasonBits.push(`${Math.round(legShare * 100)}% lower-body dominance`);
  } else if (pushShare >= 0.56) {
    badge =
      resolvedGender === 'female'
        ? 'PUSH EMPRESS'
        : resolvedGender === 'male'
          ? 'PUSH WARLORD'
          : 'PUSH MONARCH';
    candidatePool.push(...SPLIT_PUSH_TITLES[resolvedGender]);
    reasonBits.push(`${Math.round(pushShare * 100)}% push-day workload`);
  } else if (pullShare >= 0.52) {
    badge =
      resolvedGender === 'female'
        ? 'PULL VALKYRIE'
        : resolvedGender === 'male'
          ? 'PULL WARLORD'
          : 'PULL SOVEREIGN';
    candidatePool.push(...SPLIT_PULL_TITLES[resolvedGender]);
    reasonBits.push(`${Math.round(pullShare * 100)}% pull-day workload`);
  } else if (armShare >= 0.42) {
    badge = 'GUN SHOW VIP';
    candidatePool.push(...SPLIT_ARM_TITLES[resolvedGender]);
    reasonBits.push(`${Math.round(armShare * 100)}% arm specialization`);
  } else if (topMuscle) {
    candidatePool.push(
      ...BALANCED_TITLES[resolvedGender],
      ...CHAMPION_MUSCLE_TITLES[topMuscle.muscle][resolvedGender].slice(0, 2),
    );
    reasonBits.push(
      secondMuscle
        ? `Balanced ${topMuscle.muscle} & ${secondMuscle.muscle} builder`
        : `${topMuscle.muscle}-led all-rounder`,
    );
  }

  // 2. PR-driven legendary titles mixed into the pool (and promoted when huge!)
  if (heaviestLift) {
    const lname = heaviestLift.exerciseName.toLowerCase();
    const w = heaviestLift.weightKg;
    if (
      (lname.includes('hip thrust') || lname.includes('glute')) &&
      w >= 80
    ) {
      if (resolvedGender === 'female') {
        candidatePool.unshift('Glute Goddess of Olympus', 'Queen of the Hip Thrust');
      } else if (resolvedGender === 'male') {
        candidatePool.unshift('Boulder Booty Baron', 'King of the Glute Bridge');
      } else {
        candidatePool.unshift('Boulder Booty Champion', 'Glute-Bridge Seismograph');
      }
      reasonBits.push(`PR: ${w} kg ${heaviestLift.exerciseName}`);
    } else if (lname.includes('bench') && w >= 60) {
      if (resolvedGender === 'female') {
        candidatePool.push('Queen of the Bench Press', 'Athena of the Barbell');
      } else if (resolvedGender === 'male') {
        candidatePool.push('Bench-Pressing Warlord', 'Sir Presses-a-Lot');
      } else {
        candidatePool.push('Bench-Pressing Sovereign', 'Armored Chestplate Titan');
      }
      reasonBits.push(`PR: ${w} kg ${heaviestLift.exerciseName}`);
    } else if ((lname.includes('deadlift') || lname.includes('rdl')) && w >= 90) {
      if (resolvedGender === 'female') {
        candidatePool.push('Queen of the Deadlift', 'Floor-Peeling Valkyrie');
      } else if (resolvedGender === 'male') {
        candidatePool.push('Deadlift Warlord', 'Floor-Peeling Gladiator');
      } else {
        candidatePool.push('Floor-Peeling Titan', 'Tectonic Plate Lifter');
      }
      reasonBits.push(`PR: ${w} kg ${heaviestLift.exerciseName}`);
    } else if (lname.includes('squat') && w >= 80) {
      if (resolvedGender === 'female') {
        candidatePool.push('Quadzilla Queen of Olympus', 'Valkyrie of the Squat Rack');
      } else if (resolvedGender === 'male') {
        candidatePool.push('Quadzilla King of Olympus', 'Lord of the Squat Rack');
      } else {
        candidatePool.push('Quadzilla of Olympus', 'Gravity’s Worst Nightmare');
      }
      reasonBits.push(`PR: ${w} kg ${heaviestLift.exerciseName}`);
    } else if (w >= 60) {
      reasonBits.push(`Top PR: ${w} kg ${heaviestLift.exerciseName}`);
    }
  }

  // 3. Quirky training habit flavor titles
  if (workouts.length >= 2 && nightRatio >= 0.45) {
    if (resolvedGender === 'female') {
      candidatePool.push('Midnight Iron Siren', 'Moonlit Valkyrie of the Rack');
    } else if (resolvedGender === 'male') {
      candidatePool.push('Midnight Iron Warlord', 'Nocturnal Gladiator of the Rack');
    } else {
      candidatePool.push('Midnight Iron Goblin', 'Vampire of the Squat Rack');
    }
    reasonBits.push('Night-owl lifter');
  } else if (workouts.length >= 2 && dawnRatio >= 0.45) {
    if (resolvedGender === 'female') {
      candidatePool.push('5AM Dawn Valkyrie', 'Pre-Sunrise Iron Goddess');
    } else if (resolvedGender === 'male') {
      candidatePool.push('5AM Rooster of Olympus', 'Pre-Sunrise Iron Baron');
    } else {
      candidatePool.push('5AM Dawn Grinder', 'Pre-Sunrise Iron Menace');
    }
    reasonBits.push('Early-dawn grinder');
  }

  if (dropSets >= 4) {
    candidatePool.push('Hydra-Drop Masochist', 'Burn-Chasing Pyromancer');
  }

  if (repSetCount >= 10 && avgReps >= 13) {
    candidatePool.push('Eternal Pump Sommelier', 'Lactate-Threshold Enjoyer');
  } else if (
    repSetCount >= 10 &&
    avgReps <= 5.5 &&
    heaviestLift &&
    heaviestLift.weightKg >= 60
  ) {
    candidatePool.push(
      resolvedGender === 'female'
        ? 'Heavy-Metal Iron Empress'
        : resolvedGender === 'male'
          ? 'Heavy-Metal Iron Warlord'
          : 'Low-Rep Heavy-Metal Sovereign',
      'Chalk-Cloud Conjurer',
    );
  }

  if (totalVolume >= 50000) {
    candidatePool.push(
      resolvedGender === 'female'
        ? 'Forklift-Certified Goddess'
        : resolvedGender === 'male'
          ? 'Forklift-Certified Gladiator'
          : 'Forklift-Certified Demigod',
    );
  }

  const deduped = uniqueStrings(candidatePool);
  const seed = hashString(
    `${workouts.length}-${totalSets}-${topMuscle?.muscle ?? 'none'}-${heaviestLift?.weightKg ?? 0}-${resolvedGender}`,
  );
  const { chosen, alternates } = pickFromPool(deduped, seed, variantOffset);

  const subtitle =
    reasonBits.length > 0
      ? reasonBits.slice(0, 2).join(' · ')
      : `${workouts.length} labours · ${formatVolume(totalVolume)} carved`;

  return {
    title: chosen,
    subtitle,
    badge,
    alternates,
  };
}

const WORKOUT_MUSCLE_TITLES: Record<MuscleGroup, GenderedPool> = {
  Chest: {
    male: [
      'Armored Chesticles',
      'Bronze Boobplate Forging',
      'Bouncing Quarters Off Bronze',
      "Sir Presses-a-Lot's Decree",
      'Pec-Popping Symposium',
      'Bench Press Therapy',
      'Upper-Chest Propaganda',
      'Operation: Shelf Life',
    ],
    female: [
      'Shieldmaiden Chestplate Forge',
      'Amazon Pressing Ritual',
      'Bench Press Royalty',
      'Upper-Body Goddess Blitz',
      'Valkyrie Chest Day',
      'Pushing Gravity Aside',
      'Athena Pressing Protocol',
      'Iron Cuirass Session',
    ],
    neutral: [
      'Armored Chestplate Forging',
      'Pec-Popping Symposium',
      'Bench Press Therapy',
      'Operation: Shelf Life',
      'Tectonic Pec-Tonics',
      'Upper-Chest Propaganda',
      'Pushing Gravity Aside',
      'Iron Cuirass Session',
    ],
  },
  Glutes: {
    male: [
      'Boulder Booty Blueprint',
      'Rear-Guard Reinforcement',
      'Operation: Break the Jeans',
      'Glute-Bridge Earthquake',
      'Strictly Cheeky Business',
      'Building a Shelf for Zeus',
      'Seismic Glute Awakening',
    ],
    female: [
      'Goddess-Tier Glute Blueprint',
      'Empress of the Peach Forge',
      'Operation: Break the Leggings',
      'Seismic Glute Awakening',
      'Glute-Bridge Earthquake',
      'Crown of the Shelf',
      'Aphrodite Hip-Thrust Riot',
      'Peach of Olympus Forge',
    ],
    neutral: [
      'Boulder Booty Blueprint',
      'Peach of Olympus Forge',
      'Seismic Glute Awakening',
      'Glute-Bridge Earthquake',
      'Strictly Cheeky Business',
      'Rear-Guard Reinforcement',
      'Building a Shelf for Zeus',
    ],
  },
  Quadriceps: {
    male: [
      'Stairs Are Cancelled Tomorrow',
      'Quadzilla King Summoning',
      'Waddling Out of Olympus',
      'Tree-Trunk Cultivation',
      'Knee-Sleeve War Crimes',
      'Goodbye, Walking Normally',
    ],
    female: [
      'Quadzilla Queen Summoning',
      'Stairs Are Cancelled Tomorrow',
      'Valkyrie Squat-Rack Domination',
      'Leg-Day Goddess Ritual',
      'Goodbye, Walking Normally',
      'Waddling Out of Olympus',
    ],
    neutral: [
      'Stairs Are Cancelled Tomorrow',
      'Quadzilla Summoning Ritual',
      'Waddling Out of Olympus',
      'Goodbye, Walking Normally',
      'Tree-Trunk Cultivation',
      'Knee-Sleeve War Crimes',
    ],
  },
  Hamstrings: {
    male: [
      'Hamstring Guitar Strings',
      'RDL & Emotional Damage',
      'Hinge-Powered Destruction',
      'Posterior Chain Meltdown',
      'Sitting Down Will Hurt',
    ],
    female: [
      'Empress RDL Masterclass',
      'Hamstring Guitar Strings',
      'Hinge-Powered Goddess Shift',
      'Posterior Chain Meltdown',
      'Sitting Down Will Hurt',
    ],
    neutral: [
      'Hamstring Guitar Strings',
      'RDL & Emotional Damage',
      'Hinge-Powered Destruction',
      'Posterior Chain Meltdown',
      'Sitting Down Will Hurt',
    ],
  },
  Back: {
    male: [
      'Human Dorito Construction',
      'Doorframe Clearance Hazard',
      'Rowing Back to Ancient Greece',
      'Wingspan Expansion Project',
      'Lat-Spread Aviation Test',
      'Spinal Armor Foundry',
    ],
    female: [
      'Valkyrie Wingspan Expansion',
      'Sculpted-Back Goddess Shift',
      'Rowing Back to Ancient Greece',
      'Lat-Spread Aviation Test',
      'Amazon Pull-Day Foundry',
      'Doorframe Clearance Hazard',
    ],
    neutral: [
      'Human Dorito Construction',
      'Doorframe Clearance Hazard',
      'Rowing Back to Ancient Greece',
      'Wingspan Expansion Project',
      'Lat-Spread Aviation Test',
      'Spinal Armor Foundry',
    ],
  },
  Shoulders: {
    male: [
      'Boulder-Shoulder Smelting',
      'Cannonball Delt Delivery',
      'Overhead-Pressing the Sky',
      'Lateral-Raise Purgatory',
      '3D-Delt Propaganda',
    ],
    female: [
      'Goddess-Delt Sculpting',
      'Boulder-Shoulder Smelting',
      'Athena Overhead Blitz',
      'Lateral-Raise Purgatory',
      '3D-Delt Royalty',
    ],
    neutral: [
      'Boulder-Shoulder Smelting',
      'Cannonball Delt Delivery',
      'Overhead-Pressing the Sky',
      'Lateral-Raise Purgatory',
      '3D-Delt Propaganda',
    ],
  },
  Biceps: {
    male: [
      'Sleeve-Ripping Ceremony',
      'Strictly Vanity & Curls',
      'Curl-Rack Squatting Rights',
      'Bicep Peak Expedition',
      'Emergency Gun-Show Prep',
    ],
    female: [
      'Valkyrie Curl-Rack Session',
      'Sleeve-Testing Arm Ritual',
      'Bicep Peak Expedition',
      'Strictly Vanity & Curls',
      'Amazon Arm-Day Glow',
    ],
    neutral: [
      'Sleeve-Ripping Ceremony',
      'Strictly Vanity & Curls',
      'Curl-Rack Squatting Rights',
      'Bicep Peak Expedition',
      'Emergency Gun-Show Prep',
    ],
  },
  Triceps: {
    male: [
      'Horseshoe Blacksmithing',
      'Lockout & Loaded',
      'Tricep-Dip Diplomacy',
      'Two-Thirds-of-the-Arm Riot',
    ],
    female: [
      'Horseshoe Goddess Forging',
      'Lockout & Loaded',
      'Valkyrie Tricep-Dip Blitz',
      'Sculpted-Arm Lockout Shift',
    ],
    neutral: [
      'Horseshoe Blacksmithing',
      'Lockout & Loaded',
      'Tricep-Dip Diplomacy',
      'Two-Thirds-of-the-Arm Riot',
    ],
  },
  Calves: {
    male: [
      'Operation: Finally Grow Calves',
      'The Mythical Calf Hunt',
      'Tiptoeing Through Valhalla',
      'Diamond-Calf Manifestation',
    ],
    female: [
      'Diamond-Calf Goddess Shift',
      'Operation: Finally Grow Calves',
      'Olympian Tiptoe Ritual',
      'The Mythical Calf Hunt',
    ],
    neutral: [
      'Operation: Finally Grow Calves',
      'The Mythical Calf Hunt',
      'Tiptoeing Through Valhalla',
      'Diamond-Calf Manifestation',
    ],
  },
  Core: {
    male: [
      'Laughing Will Hurt Tomorrow',
      'Washboard Masonry',
      'Ab-Sculpting & Coughing Pain',
      'Six-Pack-in-Stone Session',
    ],
    female: [
      'Marble-Core Goddess Session',
      'Laughing Will Hurt Tomorrow',
      'Ab-Sculpting & Coughing Pain',
      'Athena Bracing Ritual',
    ],
    neutral: [
      'Laughing Will Hurt Tomorrow',
      'Washboard Masonry',
      'Ab-Sculpting & Coughing Pain',
      'Six-Pack-in-Stone Session',
    ],
  },
  'Full Body': {
    male: [
      'Full-Body Buffet of Pain',
      'Twelve Labours Speedrun',
      'All-Muscles-Invited Chaos',
      'Zero-Mercy Spartan Rampage',
    ],
    female: [
      'Amazon Total-Body Conquest',
      'Twelve Labours Speedrun',
      'Full-Body Goddess Blitz',
      'Zero-Mercy Valkyrie Rampage',
    ],
    neutral: [
      'Full-Body Buffet of Pain',
      'All-Muscles-Invited Chaos',
      'Twelve Labours Speedrun',
      'Zero-Mercy Olympian Rampage',
    ],
  },
  Forearms: {
    male: [
      'Popeye Forearm Smelting',
      'Crushing-Grip Torture',
      'Rolled-Sleeves Propaganda',
      'Pickle-Jar Destruction Protocol',
    ],
    female: [
      'Steel-Grip Goddess Session',
      'Forearm-Pump Perfection',
      'Pickle-Jar Destruction Protocol',
      'Valkyrie Vice-Grip Ritual',
    ],
    neutral: [
      'Popeye Forearm Smelting',
      'Steel-Vice Grip Session',
      'Pickle-Jar Destruction Protocol',
      'Zero-Straps Forearm Siege',
    ],
  },
  Neck: {
    male: [
      'F1-Grid Neck Forging',
      'Collar-Button Extinction',
      'Iron-Pillar Neck Ritual',
      'Unchokeable Spartan Prep',
    ],
    female: [
      'F1-Grid Neck Forging',
      'Steel-Pillar Goddess Session',
      'Crown-Holding Neck Ritual',
      'Unshakeable Valkyrie Prep',
    ],
    neutral: [
      'F1-Grid Neck Forging',
      'Collar-Button Extinction',
      'Iron-Pillar Neck Ritual',
      'Formula-One G-Force Prep',
    ],
  },
};

function detectSessionPRs(
  session: WorkoutSession,
  previousWorkouts: WorkoutSession[],
): string[] {
  const prevBestByExercise = new Map<string, number>();
  for (const w of previousWorkouts) {
    if (w.id === session.id) continue;
    for (const ex of w.exercises) {
      for (const s of ex.sets) {
        if (!s.completed || !isSetValidForCompletion(s)) continue;
        const weight = s.weightKg ?? 0;
        if (weight > (prevBestByExercise.get(ex.exerciseId) ?? 0)) {
          prevBestByExercise.set(ex.exerciseId, weight);
        }
      }
    }
  }

  const hits: string[] = [];
  for (const ex of session.exercises) {
    const prevBest = prevBestByExercise.get(ex.exerciseId);
    if (prevBest === undefined || prevBest <= 0) continue;
    let sessionMax = 0;
    for (const s of ex.sets) {
      if (!s.completed || !isSetValidForCompletion(s)) continue;
      const w = s.weightKg ?? 0;
      if (w > sessionMax) sessionMax = w;
    }
    if (sessionMax > prevBest) {
      hits.push(`${ex.exerciseName} (${sessionMax} kg PR!)`);
    }
  }
  return hits;
}

/**
 * Generates a funny, cheeky (non-explicit), gender-aware workout name tailored to
 * the exact muscles trained, load/tonnage moved, drop sets, time of day, and PRs broken.
 */
export function generateWorkoutTitle(
  session: WorkoutSession,
  previousWorkouts: WorkoutSession[] = [],
  variantOffset = 0,
  gender: ChampionGender = 'neutral',
): WorkoutTitleResult {
  const resolvedGender = normalizeGender(gender);
  const { ranked } = tallyMuscles([session]);
  const totalVolume = calculateWorkoutVolume(session);
  const completedSets = countCompletedSets(session);
  const prHighlights = detectSessionPRs(session, previousWorkouts);
  const endMs = session.finishedAt ?? Date.now();
  const durationMin = Math.max(1, Math.round((endMs - session.startedAt) / 60000));
  const hour = new Date(endMs).getHours();

  let dropSetCount = 0;
  let totalReps = 0;
  let repSets = 0;
  let maxWeight = 0;

  for (const ex of session.exercises) {
    for (const s of ex.sets) {
      const valid = s.completed && isSetValidForCompletion(s);
      if (valid || (completedSets === 0 && (s.reps ?? 0) > 0)) {
        if (s.setType === 'drop') dropSetCount += 1;
        totalReps += s.reps ?? 0;
        repSets += 1;
        if ((s.weightKg ?? 0) > maxWeight) maxWeight = s.weightKg ?? 0;
      }
    }
  }

  const avgReps = repSets > 0 ? totalReps / repSets : 0;
  const top = ranked[0];
  const second = ranked[1];

  const has = (m: MuscleGroup) => ranked.some((r) => r.muscle === m);
  const shareOf = (muscles: MuscleGroup[]) =>
    ranked
      .filter((r) => muscles.includes(r.muscle))
      .reduce((sum, r) => sum + r.score, 0);

  const pushShare = shareOf(['Chest', 'Shoulders', 'Triceps']);
  const pullShare = shareOf(['Back', 'Biceps']);
  const legShare = shareOf(['Quadriceps', 'Hamstrings', 'Glutes', 'Calves']);
  const armShare = shareOf(['Biceps', 'Triceps']);

  const pool: string[] = [];
  const reasons: string[] = [];

  // 1. Primary muscle or classic split combo
  if (!top) {
    // No sets logged yet: inspect assigned exercises' primaryMuscle
    const assignedCounts = new Map<MuscleGroup, number>();
    for (const ex of session.exercises) {
      assignedCounts.set(
        ex.primaryMuscle,
        (assignedCounts.get(ex.primaryMuscle) ?? 0) + 1,
      );
    }
    const topAssigned = Array.from(assignedCounts.entries()).sort(
      (a, b) => b[1] - a[1],
    )[0]?.[0];
    if (topAssigned) {
      pool.push(...WORKOUT_MUSCLE_TITLES[topAssigned][resolvedGender]);
      reasons.push(`${topAssigned} session`);
    } else {
      pool.push(
        'Mysterious Iron Ritual',
        'Unplanned Chaos Labour',
        'Warming Up the Anvil',
      );
      reasons.push('Add trials to personalize');
    }
  } else if (top.score >= 0.48 || ranked.length === 1) {
    // Clear single-muscle domination!
    pool.push(...WORKOUT_MUSCLE_TITLES[top.muscle][resolvedGender]);
    reasons.push(`${top.muscle}-dominant`);
  } else if (has('Chest') && has('Triceps') && pushShare >= 0.72) {
    if (resolvedGender === 'male') {
      pool.push(
        'Armored Chesticles & Horseshoes',
        'Bronze Chestplate & Lockouts',
        'Push-Day Propaganda',
        'Pushing Heavy Things Away',
        'Front-Mirror Dominance',
      );
    } else if (resolvedGender === 'female') {
      pool.push(
        'Shieldmaiden Push & Lockouts',
        'Amazon Upper-Body Blitz',
        'Bench & Tricep Royalty',
        'Pushing Heavy Things Away',
        'Valkyrie Push Protocol',
      );
    } else {
      pool.push(
        'Bronze Chestplate & Lockouts',
        'Push-Day Propaganda',
        'Pushing Heavy Things Away',
        'Armored Upper-Body Blitz',
        'Front-Mirror Dominance',
      );
    }
    reasons.push('Push blitz');
  } else if (has('Back') && has('Biceps') && pullShare >= 0.72) {
    if (resolvedGender === 'female') {
      pool.push(
        'Valkyrie Wingspan & Curls',
        'Back & Bi’s Goddess Oath',
        'Pulling Weight & Taking Names',
        'Amazon Pull-Day Blitz',
        'Grip-Failed-Before-Ego Session',
      );
    } else {
      pool.push(
        'Dorito-Torso & Gun Show',
        'Back & Bi’s Blood Oath',
        'Grip-Failed-Before-Ego Session',
        'Wingspan & Sleeve-Ripping',
        'Pulling Weight & Taking Names',
      );
    }
    reasons.push('Pull blitz');
  } else if (armShare >= 0.68) {
    if (resolvedGender === 'female') {
      pool.push(
        'Valkyrie Arm-Day Ritual',
        'Horseshoes & Mountain Peaks',
        'Strictly Vanity & Curls',
        'Sleeve-Testing Arm Blitz',
        'The Arm-Day Alibi',
      );
    } else {
      pool.push(
        'Sleeve-Ripping Ceremony',
        'Horseshoes & Mountain Peaks',
        'Strictly Vanity & Curls',
        'The Arm-Day Alibi',
        'Emergency Gun-Show Prep',
      );
    }
    reasons.push('Pure arm pump');
  } else if (
    has('Glutes') &&
    (has('Quadriceps') || has('Hamstrings')) &&
    legShare >= 0.7
  ) {
    if (resolvedGender === 'female') {
      pool.push(
        'Goddess Glutes & Quadzilla Day',
        'Empress Lower-Body Conquest',
        'Stairs Are Cancelled Tomorrow',
        'Operation: Break the Leggings',
        'Squat-Rack Royalty',
      );
    } else {
      pool.push(
        'Boulder Booty & Tree-Trunks',
        'Wheelchair-Ready Leg Day',
        'Stairs Are Cancelled Tomorrow',
        'Lower-Body Extinction Event',
        'Squat-Rack Confessional',
      );
    }
    reasons.push('Heavy leg & glute day');
  } else if (legShare >= 0.7) {
    pool.push(
      resolvedGender === 'female'
        ? 'Valkyrie Leg-Day Conquest'
        : 'Wheelchair-Ready Leg Day',
      'Lower-Body Extinction Event',
      'Goodbye, Walking Normally',
      'Gravity Got Humbled Today',
    );
    reasons.push('Leg day');
  } else if (pushShare >= 0.7) {
    pool.push(
      resolvedGender === 'female'
        ? 'Amazon Push-Day Royalty'
        : 'Push-Day Propaganda',
      'Armored Upper-Body Blitz',
      'Pushing Heavy Things Away',
      'Front-Mirror Dominance',
    );
    reasons.push('Upper push');
  } else if (pullShare >= 0.7) {
    pool.push(
      'Pulling Weight & Taking Names',
      resolvedGender === 'female'
        ? 'Valkyrie Wingspan Foundry'
        : 'Human Dorito Construction',
      'Grip-Strength Goblin Shift',
    );
    reasons.push('Upper pull');
  } else {
    pool.push(
      ...WORKOUT_MUSCLE_TITLES[top.muscle][resolvedGender].slice(0, 3),
      ...WORKOUT_MUSCLE_TITLES['Full Body'][resolvedGender].slice(0, 3),
    );
    reasons.push(
      second ? `${top.muscle} + ${second.muscle}` : `${top.muscle} focus`,
    );
  }

  // 2. PR celebration overrides!
  if (prHighlights.length > 0) {
    const musclePrTitle =
      top === undefined
        ? 'New PR & Unreasonable Confidence'
        : top.muscle === 'Chest'
          ? resolvedGender === 'female'
            ? 'PR-Forged Shieldmaiden Press'
            : 'PR-Forged Bronze Chestplate'
          : top.muscle === 'Glutes'
            ? resolvedGender === 'female'
              ? 'Goddess-Grade Glute PR'
              : 'Earthquake-Grade Booty PR'
            : top.muscle === 'Quadriceps' || top.muscle === 'Hamstrings'
              ? 'Gravity Filed a Restraining Order'
              : top.muscle === 'Back'
                ? 'Doorframe-Shattering Back PR'
                : 'New PR & Unreasonable Confidence';
    pool.unshift(musclePrTitle, 'Stele-Breaking PR Rampage');
    reasons.push(
      prHighlights.length === 1
        ? `NEW PR: ${prHighlights[0]}`
        : `${prHighlights.length} NEW PRs!`,
    );
  }

  // 3. Load, intensity & time-of-day flavor
  if (totalVolume >= 10000) {
    pool.push('Forklift-Certified Tonnage', 'Moving a Small Bus by Hand');
    reasons.push(`${formatVolume(totalVolume)} moved`);
  } else if (totalVolume > 0) {
    reasons.push(formatVolume(totalVolume));
  }

  if (dropSetCount >= 2) {
    pool.push('Hydra-Drop Fever Dream', 'Drop-Set Survival Tour');
    reasons.push(`${dropSetCount} drop sets`);
  }

  if (hour >= 21 || hour < 4) {
    const midnightTitle =
      top?.muscle === 'Chest'
        ? resolvedGender === 'male'
          ? 'Midnight Armored Chesticles'
          : resolvedGender === 'female'
            ? 'Midnight Shieldmaiden Press'
            : 'Midnight Armored Chestplate'
        : top?.muscle === 'Glutes'
          ? resolvedGender === 'female'
            ? 'Moonlit Glute Goddess Shift'
            : 'After-Hours Boulder Booty'
          : resolvedGender === 'female'
            ? 'Midnight Valkyrie Iron Shift'
            : 'Midnight Iron Goblin Shift';
    pool.push(midnightTitle, 'After-Hours Pump Conspiracy');
    reasons.push('Late-night grind');
  } else if (hour >= 4 && hour < 7) {
    pool.push(
      resolvedGender === 'female'
        ? '5AM Dawn Valkyrie Raid'
        : '5AM Rooster Raid',
      'Pre-Sunrise Menace Session',
    );
    reasons.push('Dawn raid');
  }

  if (completedSets >= 6 && durationMin <= 25) {
    pool.push('Express Sweat-and-Flee', 'Speedrun to the Protein Shake');
    reasons.push(`${durationMin}m blitz`);
  } else if (durationMin >= 80 && completedSets >= 12) {
    pool.push('I Live at the Gym Now', 'The Never-Ending Olympian Epic');
    reasons.push(`${durationMin}m marathon`);
  } else if (repSets >= 6 && avgReps >= 14) {
    pool.push('Cardio-in-Disguise Pump Fest', 'Skin-Splitting Rep Parade');
  } else if (maxWeight >= 100 && avgReps > 0 && avgReps <= 5.5) {
    pool.push('Heavy-Iron Ego Validation', 'Chalk, Grunts & Gravity');
  }

  const deduped = uniqueStrings(pool);
  const seed = hashString(
    `${session.id}-${top?.muscle ?? 'none'}-${completedSets}-${Math.round(totalVolume)}-${prHighlights.length}-${resolvedGender}`,
  );
  const { chosen, alternates } = pickFromPool(deduped, seed, variantOffset);

  return {
    title: chosen,
    reason: reasons.slice(0, 3).join(' · '),
    prHighlights,
    alternates,
  };
}

/**
 * Helper to compute a concise Champion Title from server-style aggregate data
 * (when full WorkoutSession history isn't loaded client-side, e.g. Pantheon cards).
 */
export function getQuickChampionTitleFromMuscle(
  dominantMuscle: string | null,
  totalLabours: number,
  seedKey: string,
  gender: ChampionGender = 'neutral',
): string {
  const resolvedGender = normalizeGender(gender);
  if (totalLabours === 0) {
    return STARTER_TITLES[resolvedGender][0];
  }
  if (dominantMuscle && dominantMuscle in CHAMPION_MUSCLE_TITLES) {
    const pool = CHAMPION_MUSCLE_TITLES[dominantMuscle as MuscleGroup][resolvedGender];
    return pool[hashString(`${seedKey}-${resolvedGender}`) % pool.length];
  }
  return BALANCED_TITLES[resolvedGender][0];
}

/**
 * Generates a witty, gender-aware epithet tailored specifically to a SINGLE
 * workout session (for Instagram Story / Stele Poster sharing) so an upper-body
 * shoulder-heavy session gets e.g. "Boulder Shoulder Gladiator" even if the
 * Champion's all-time Atlas history focuses on another muscle group.
 */
export function generateSessionStoryEpithet(
  session: WorkoutSession,
  variantOffset = 0,
  gender: ChampionGender = 'neutral',
): ChampionTitleResult {
  const resolvedGender = normalizeGender(gender);
  const { ranked, totalVolume, totalSets } = tallyMuscles([session]);

  if (ranked.length === 0) {
    return generateChampionTitle([session], variantOffset, resolvedGender);
  }

  const topMuscle = ranked[0];
  const secondMuscle = ranked[1];

  const shareOf = (muscles: MuscleGroup[]) =>
    ranked
      .filter((m) => muscles.includes(m.muscle))
      .reduce((sum, m) => sum + m.score, 0);

  const upperShare = shareOf(['Chest', 'Shoulders', 'Back', 'Biceps', 'Triceps']);
  const lowerShare = shareOf(['Quadriceps', 'Hamstrings', 'Glutes', 'Calves']);
  const pushShare = shareOf(['Chest', 'Shoulders', 'Triceps']);
  const pullShare = shareOf(['Back', 'Biceps']);
  const armShare = shareOf(['Biceps', 'Triceps']);

  const candidatePool: string[] = [];
  let badge = CHAMPION_MUSCLE_BADGES[topMuscle.muscle];
  const reasonBits: string[] = [];

  // Highlight upper-body + dominant-muscle emphasis combos first!
  if (upperShare >= 0.65 && topMuscle.muscle === 'Shoulders') {
    badge = 'BOULDER DELTS';
    if (resolvedGender === 'female') {
      candidatePool.push(
        'Boulder Shoulder Valkyrie',
        'Upper-Body Delt Goddess',
        'Cannonball-Shoulder Queen',
        'Athena Holding the Sky',
      );
    } else if (resolvedGender === 'male') {
      candidatePool.push(
        'Boulder Shoulder Gladiator',
        'Upper-Body Delt Warlord',
        'Cannonball-Shoulder Baron',
        'Sideways-Through-Doors King',
      );
    } else {
      candidatePool.push(
        'Boulder Shoulder Gladiator',
        '3D Boulder-Delt Titan',
        'Upper-Body Cannonball Colossus',
        'Sideways-Through-Doors Champion',
      );
    }
    reasonBits.push(`Upper body · ${Math.round(topMuscle.score * 100)}% Shoulders`);
  } else if (upperShare >= 0.65 && topMuscle.muscle === 'Chest') {
    badge = 'CHESTPLATE FORGED';
    candidatePool.push(...CHAMPION_MUSCLE_TITLES.Chest[resolvedGender]);
    reasonBits.push(`Upper body · ${Math.round(topMuscle.score * 100)}% Chest`);
  } else if (upperShare >= 0.65 && topMuscle.muscle === 'Back') {
    badge = 'WINGS OF ICARUS';
    candidatePool.push(...CHAMPION_MUSCLE_TITLES.Back[resolvedGender]);
    reasonBits.push(`Upper body · ${Math.round(topMuscle.score * 100)}% Back`);
  } else if (armShare >= 0.45) {
    badge = 'GUN SHOW VIP';
    candidatePool.push(
      ...CHAMPION_MUSCLE_TITLES[topMuscle.muscle][resolvedGender].slice(0, 3),
      ...SPLIT_ARM_TITLES[resolvedGender],
    );
    reasonBits.push(`${Math.round(armShare * 100)}% Arms focus`);
  } else if (lowerShare >= 0.65 && topMuscle.muscle === 'Glutes') {
    badge = 'GLUTE MONARCH';
    candidatePool.push(...CHAMPION_MUSCLE_TITLES.Glutes[resolvedGender]);
    reasonBits.push(`Lower body · ${Math.round(topMuscle.score * 100)}% Glutes`);
  } else if (topMuscle.score >= 0.25 || ranked.length === 1) {
    candidatePool.push(...CHAMPION_MUSCLE_TITLES[topMuscle.muscle][resolvedGender]);
    reasonBits.push(`${Math.round(topMuscle.score * 100)}% ${topMuscle.muscle} focus`);
  } else if (lowerShare >= 0.55) {
    badge = 'LEG DAY ROYALTY';
    candidatePool.push(...SPLIT_LEG_TITLES[resolvedGender]);
    reasonBits.push(`${Math.round(lowerShare * 100)}% lower-body load`);
  } else if (pushShare >= 0.55) {
    candidatePool.push(...SPLIT_PUSH_TITLES[resolvedGender]);
    reasonBits.push(`${Math.round(pushShare * 100)}% push-day load`);
  } else if (pullShare >= 0.55) {
    candidatePool.push(...SPLIT_PULL_TITLES[resolvedGender]);
    reasonBits.push(`${Math.round(pullShare * 100)}% pull-day load`);
  } else {
    candidatePool.push(
      ...BALANCED_TITLES[resolvedGender],
      ...CHAMPION_MUSCLE_TITLES[topMuscle.muscle][resolvedGender].slice(0, 2),
    );
    reasonBits.push(
      secondMuscle
        ? `${topMuscle.muscle} & ${secondMuscle.muscle} session`
        : `${topMuscle.muscle}-led session`,
    );
  }

  // Mix in remaining dominant-muscle epithets so rerolling stays on-theme
  for (const title of CHAMPION_MUSCLE_TITLES[topMuscle.muscle][resolvedGender]) {
    if (!candidatePool.includes(title)) {
      candidatePool.push(title);
    }
  }
  if (secondMuscle && secondMuscle.score >= 0.2) {
    for (const title of CHAMPION_MUSCLE_TITLES[secondMuscle.muscle][resolvedGender].slice(0, 2)) {
      if (!candidatePool.includes(title)) {
        candidatePool.push(title);
      }
    }
  }

  const seed = hashString(
    `${session.id}-${topMuscle.muscle}-${totalSets}-${Math.round(totalVolume)}-${resolvedGender}`,
  );
  const { chosen, alternates } = pickFromPool(candidatePool, seed, variantOffset);

  return {
    title: chosen,
    subtitle: reasonBits.join(' · ') || 'Tailored to this session',
    badge,
    alternates,
  };
}

export function getDominantExerciseName(session: WorkoutSession): string | null {
  let best: { name: string; vol: number } | null = null;
  for (const ex of session.exercises) {
    const vol = calculateExerciseVolume(ex);
    if (!best || vol > best.vol) {
      best = { name: ex.exerciseName, vol };
    }
  }
  return best?.name ?? null;
}
