import { useSyncExternalStore } from 'react';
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

const CHAMPION_MUSCLE_TITLES: Record<MuscleGroup, readonly string[]> = {
  Glutes: [
    'Boulder Booty Champion',
    'Peach-of-Olympus Architect',
    'Rear-Guard Colossus',
    'CEO of Shelf-Building',
    'Glute-Bridge Seismograph',
  ],
  Chest: [
    'Armored Chestplate Sovereign',
    'Pec-Popping Centurion',
    'Monarch of International Chest Day',
    'Bronze Boobplate Blacksmith',
    'Lord of the Upper Shelf',
  ],
  Back: [
    'Human Dorito Architect',
    'Doorframe-Scraping Titan',
    'Cobra-Lat Sovereign',
    'Wingspan of Icarus',
    'Turtleshell Back Warlord',
  ],
  Shoulders: [
    '3D Boulder-Delt Titan',
    'Cannonball-Shoulder Colossus',
    'Sideways-Through-Doors Champion',
    "Atlas's Favorite Apprentice",
    'Overhead Sky-Pusher',
  ],
  Quadriceps: [
    'Quadzilla of Olympus',
    'Denim-Destroying Colossus',
    'Thunder-Thigh Centurion',
    'Staircase-Dreading Sovereign',
    'Tree-Trunk Warlord',
  ],
  Hamstrings: [
    'Posterior-Chain Phantom',
    'Hamstring-Guitar-String Hero',
    'RDL-Addicted Demigod',
    'Hinge-Powered Menace',
  ],
  Biceps: [
    'Sleeve-Ripping Menace',
    'Curl-Rack Landlord',
    'Peak-Bicep Cartographer',
    'Sun-Out Guns-Out Oracle',
  ],
  Triceps: [
    'Horseshoe-Arm Architect',
    'Lockout-Obsessed Warlord',
    'Two-Thirds-of-the-Arm Sovereign',
    'Dip-Belt Demigod',
  ],
  Calves: [
    'Mythical Calf Haver',
    'Diamond-Calf Unicorn',
    'Tiptoe Titan of Mount Olympus',
    'High-Insertion Defier',
  ],
  Core: [
    'Marble-Washboard Sculptor',
    'Six-Pack-in-Stone Architect',
    'Bracing-Belt Optional Legend',
    'Crunch-Powered Demigod',
  ],
  'Full Body': [
    'Chaos-Lifting Polymath',
    'Swiss-Army Demigod',
    'Equal-Opportunity Iron Menace',
    'Twelve-Labours Speedrunner',
  ],
};

const CHAMPION_MUSCLE_BADGES: Record<MuscleGroup, string> = {
  Glutes: 'GLUTE SOVEREIGN',
  Chest: 'CHEST ARMOR',
  Back: 'WINGSPAN TITAN',
  Shoulders: 'BOULDER DELTS',
  Quadriceps: 'QUADZILLA',
  Hamstrings: 'POSTERIOR CHAIN',
  Biceps: 'SLEEVE RIPPER',
  Triceps: 'HORSESHOE ARMS',
  Calves: 'CALF UNICORN',
  Core: 'MARBLE CORE',
  'Full Body': 'ALL-IRON POLYMATH',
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
 * Generates a witty, routine- and PR-driven Champion title from Atlas history.
 */
export function generateChampionTitle(
  workouts: WorkoutSession[],
  variantOffset = 0,
): ChampionTitleResult {
  if (workouts.length === 0) {
    const starterPool = [
      'Unforged Demigod',
      'Chalk-Free Initiate',
      'Couch-to-Colosseum Rookie',
      'Fresh Marble Slab',
    ];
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
    candidatePool.push(...CHAMPION_MUSCLE_TITLES[topMuscle.muscle]);
    const pct = Math.round(topMuscle.score * 100);
    reasonBits.push(`${pct}% focus on ${topMuscle.muscle}`);
  } else if (legShare >= 0.52) {
    badge = 'LEG DAY ROYALTY';
    candidatePool.push(
      'Never-Skipped-Leg-Day Legend',
      'Wheelchair-Out-of-the-Gym VIP',
      'Pants-Splitting Colossus',
      'Gravity’s Arch-Nemesis',
    );
    reasonBits.push(`${Math.round(legShare * 100)}% lower-body dominance`);
  } else if (pushShare >= 0.56) {
    badge = 'PUSH MONARCH';
    candidatePool.push(
      'Mirror-Muscle Monarch',
      'Pushing-Problems-Away Pro',
      'Front-Facing Marble God',
      'Armored Torso Aristocrat',
    );
    reasonBits.push(`${Math.round(pushShare * 100)}% push-day workload`);
  } else if (pullShare >= 0.52) {
    badge = 'PULL WARLORD';
    candidatePool.push(
      'Grip-Strength Goblin',
      'Pull-Up-Bar Landlord',
      'Human Dorito Blueprint',
      'Gravity-Defying Pull Sovereign',
    );
    reasonBits.push(`${Math.round(pullShare * 100)}% pull-day workload`);
  } else if (armShare >= 0.42) {
    badge = 'GUN SHOW VIP';
    candidatePool.push(
      'Emergency Gun-Show Director',
      'Sleeve-Destroying Demigod',
      'Biceps & Triceps Tax Collector',
    );
    reasonBits.push(`${Math.round(armShare * 100)}% arm specialization`);
  } else if (topMuscle) {
    candidatePool.push(
      'Symmetrical Marble Statue',
      'Vitruvian Iron Sovereign',
      ...CHAMPION_MUSCLE_TITLES[topMuscle.muscle].slice(0, 2),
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
      candidatePool.unshift('Boulder Booty Champion', 'Glute-Bridge Seismograph');
      reasonBits.push(`PR: ${w} kg ${heaviestLift.exerciseName}`);
    } else if (lname.includes('bench') && w >= 80) {
      candidatePool.push('Bench-Pressing Warlord', 'Armored Chestplate Sovereign');
      reasonBits.push(`PR: ${w} kg ${heaviestLift.exerciseName}`);
    } else if ((lname.includes('deadlift') || lname.includes('rdl')) && w >= 100) {
      candidatePool.push('Floor-Peeling Titan', 'Tectonic Plate Lifter');
      reasonBits.push(`PR: ${w} kg ${heaviestLift.exerciseName}`);
    } else if (lname.includes('squat') && w >= 90) {
      candidatePool.push('Quadzilla of Olympus', 'Gravity’s Worst Nightmare');
      reasonBits.push(`PR: ${w} kg ${heaviestLift.exerciseName}`);
    } else if (w >= 60) {
      reasonBits.push(`Top PR: ${w} kg ${heaviestLift.exerciseName}`);
    }
  }

  // 3. Quirky training habit flavor titles
  if (workouts.length >= 2 && nightRatio >= 0.45) {
    candidatePool.push('Midnight Iron Goblin', 'Vampire of the Squat Rack');
    reasonBits.push('Night-owl lifter');
  } else if (workouts.length >= 2 && dawnRatio >= 0.45) {
    candidatePool.push('5AM Rooster of Olympus', 'Pre-Sunrise Iron Menace');
    reasonBits.push('Early-dawn grinder');
  }

  if (dropSets >= 4) {
    candidatePool.push('Hydra-Drop Masochist', 'Burn-Chasing Pyromancer');
  }

  if (repSetCount >= 10 && avgReps >= 13) {
    candidatePool.push('Eternal Pump Sommelier', 'Lactate-Threshold Enjoyer');
  } else if (repSetCount >= 10 && avgReps <= 5.5 && heaviestLift && heaviestLift.weightKg >= 60) {
    candidatePool.push('Chalk-Cloud Conjurer', 'Low-Rep Heavy-Metal Sovereign');
  }

  if (totalVolume >= 50000) {
    candidatePool.push('Forklift-Certified Demigod');
  }

  const deduped = uniqueStrings(candidatePool);
  const seed = hashString(
    `${workouts.length}-${totalSets}-${topMuscle?.muscle ?? 'none'}-${heaviestLift?.weightKg ?? 0}`,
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

const WORKOUT_MUSCLE_TITLES: Record<MuscleGroup, readonly string[]> = {
  Chest: [
    'Armored Chesticles',
    'Bronze Boobplate Forging',
    'Pec-Popping Symposium',
    'Operation: Shelf Life',
    'Tectonic Pec-Tonics',
    'Bench Press Therapy',
    'Bouncing Quarters Off Bronze',
    'Upper-Chest Propaganda',
  ],
  Glutes: [
    'Boulder Booty Blueprint',
    'Operation: Break the Jeans',
    'Seismic Glute Awakening',
    'Peach of Olympus Forge',
    'Strictly Cheeky Business',
    'Glute-Bridge Earthquake',
    'Rear-Guard Reinforcement',
    'Building a Shelf for Zeus',
  ],
  Quadriceps: [
    'Stairs Are Cancelled Tomorrow',
    'Quadzilla Summoning Ritual',
    'Waddling Out of Olympus',
    'Goodbye, Walking Normally',
    'Tree-Trunk Cultivation',
    'Knee-Sleeve War Crimes',
  ],
  Hamstrings: [
    'Hamstring Guitar Strings',
    'RDL & Emotional Damage',
    'Hinge-Powered Destruction',
    'Posterior Chain Meltdown',
    'Sitting Down Will Hurt',
  ],
  Back: [
    'Human Dorito Construction',
    'Doorframe Clearance Hazard',
    'Rowing Back to Ancient Greece',
    'Wingspan Expansion Project',
    'Lat-Spread Aviation Test',
    'Spinal Armor Foundry',
  ],
  Shoulders: [
    'Boulder-Shoulder Smelting',
    'Cannonball Delt Delivery',
    'Overhead-Pressing the Sky',
    'Lateral-Raise Purgatory',
    '3D-Delt Propaganda',
  ],
  Biceps: [
    'Sleeve-Ripping Ceremony',
    'Strictly Vanity & Curls',
    'Curl-Rack Squatting Rights',
    'Bicep Peak Expedition',
    'Emergency Gun-Show Prep',
  ],
  Triceps: [
    'Horseshoe Blacksmithing',
    'Lockout & Loaded',
    'Tricep-Dip Diplomacy',
    'Two-Thirds-of-the-Arm Riot',
  ],
  Calves: [
    'Operation: Finally Grow Calves',
    'The Mythical Calf Hunt',
    'Tiptoeing Through Valhalla',
    'Diamond-Calf Manifestation',
  ],
  Core: [
    'Laughing Will Hurt Tomorrow',
    'Washboard Masonry',
    'Ab-Sculpting & Coughing Pain',
    'Six-Pack-in-Stone Session',
  ],
  'Full Body': [
    'Full-Body Buffet of Pain',
    'All-Muscles-Invited Chaos',
    'Twelve Labours Speedrun',
    'Zero-Mercy Olympian Rampage',
  ],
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
 * Generates a funny, cheeky (non-explicit) workout name tailored to the exact
 * muscles trained, load/tonnage moved, drop sets, time of day, and PRs broken.
 */
export function generateWorkoutTitle(
  session: WorkoutSession,
  previousWorkouts: WorkoutSession[] = [],
  variantOffset = 0,
): WorkoutTitleResult {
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
      pool.push(...WORKOUT_MUSCLE_TITLES[topAssigned]);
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
    // Clear single-muscle domination! (e.g. heavy Chest -> "Armored Chesticles", Glutes -> "Boulder Booty Blueprint")
    pool.push(...WORKOUT_MUSCLE_TITLES[top.muscle]);
    reasons.push(`${top.muscle}-dominant`);
  } else if (has('Chest') && has('Triceps') && pushShare >= 0.72) {
    pool.push(
      'Armored Chesticles & Horseshoes',
      'Push-Day Propaganda',
      'Pushing Heavy Things Away',
      'Bronze Chestplate & Lockouts',
      'Front-Mirror Dominance',
    );
    reasons.push('Push blitz');
  } else if (has('Back') && has('Biceps') && pullShare >= 0.72) {
    pool.push(
      'Dorito-Torso & Gun Show',
      'Back & Bi’s Blood Oath',
      'Grip-Failed-Before-Ego Session',
      'Wingspan & Sleeve-Ripping',
      'Pulling Weight & Taking Names',
    );
    reasons.push('Pull blitz');
  } else if (armShare >= 0.68) {
    pool.push(
      'Sleeve-Ripping Ceremony',
      'Horseshoes & Mountain Peaks',
      'Strictly Vanity & Curls',
      'The Arm-Day Alibi',
      'Emergency Gun-Show Prep',
    );
    reasons.push('Pure arm pump');
  } else if (has('Glutes') && (has('Quadriceps') || has('Hamstrings')) && legShare >= 0.7) {
    pool.push(
      'Boulder Booty & Tree-Trunks',
      'Wheelchair-Ready Leg Day',
      'Stairs Are Cancelled Tomorrow',
      'Lower-Body Extinction Event',
      'Squat-Rack Confessional',
    );
    reasons.push('Heavy leg & glute day');
  } else if (legShare >= 0.7) {
    pool.push(
      'Wheelchair-Ready Leg Day',
      'Lower-Body Extinction Event',
      'Goodbye, Walking Normally',
      'Gravity Got Humbled Today',
    );
    reasons.push('Leg day');
  } else if (pushShare >= 0.7) {
    pool.push(
      'Push-Day Propaganda',
      'Armored Upper-Body Blitz',
      'Pushing Heavy Things Away',
      'Front-Mirror Dominance',
    );
    reasons.push('Upper push');
  } else if (pullShare >= 0.7) {
    pool.push(
      'Pulling Weight & Taking Names',
      'Human Dorito Construction',
      'Grip-Strength Goblin Shift',
    );
    reasons.push('Upper pull');
  } else {
    pool.push(
      ...WORKOUT_MUSCLE_TITLES[top.muscle].slice(0, 3),
      'Full-Body Buffet of Pain',
      'All-Muscles-Invited Chaos',
      'Twelve Labours Speedrun',
    );
    reasons.push(
      second ? `${top.muscle} + ${second.muscle}` : `${top.muscle} focus`,
    );
  }

  // 2. PR celebration overrides!
  if (prHighlights.length > 0) {
    pool.unshift(
      top === undefined
        ? 'New PR & Unreasonable Confidence'
        : top.muscle === 'Chest'
          ? 'PR-Forged Bronze Chestplate'
          : top.muscle === 'Glutes'
            ? 'Earthquake-Grade Booty PR'
            : top.muscle === 'Quadriceps' || top.muscle === 'Hamstrings'
              ? 'Gravity Filed a Restraining Order'
              : top.muscle === 'Back'
                ? 'Doorframe-Shattering Back PR'
                : 'New PR & Unreasonable Confidence',
      'Stele-Breaking PR Rampage',
    );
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
    pool.push(
      top?.muscle === 'Chest'
        ? 'Midnight Armored Chesticles'
        : top?.muscle === 'Glutes'
          ? 'After-Hours Boulder Booty'
          : 'Midnight Iron Goblin Shift',
      'After-Hours Pump Conspiracy',
    );
    reasons.push('Late-night grind');
  } else if (hour >= 4 && hour < 7) {
    pool.push('5AM Rooster Raid', 'Pre-Sunrise Menace Session');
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
    `${session.id}-${top?.muscle ?? 'none'}-${completedSets}-${Math.round(totalVolume)}-${prHighlights.length}`,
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
): string {
  if (totalLabours === 0) return 'Unforged Demigod';
  if (dominantMuscle && dominantMuscle in CHAMPION_MUSCLE_TITLES) {
    const pool = CHAMPION_MUSCLE_TITLES[dominantMuscle as MuscleGroup];
    return pool[hashString(seedKey) % pool.length];
  }
  return 'Vitruvian Iron Sovereign';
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
