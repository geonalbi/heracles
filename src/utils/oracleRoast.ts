import type { ChampionGender } from '../types/auth';
import type { MuscleGroup, WorkoutSession } from '../types/fitness';
import { isSetValidForCompletion } from './workoutMath';

export interface OracleRoast {
  id: string;
  badge: string;
  title: string;
  roast: string;
  statPill: string;
  prescription: string;
  tone: 'crimson' | 'gold' | 'emerald';
}

const LEG_MUSCLES = new Set<MuscleGroup>([
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Calves',
]);

const UPPER_MUSCLES = new Set<MuscleGroup>([
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Forearms',
  'Neck',
]);

const DAY_MS = 86_400_000;

function pickHonorific(gender: ChampionGender): {
  royalty: string;
  bro: string;
} {
  if (gender === 'female') {
    return { royalty: 'Queen', bro: 'Valkyrie' };
  }
  if (gender === 'male') {
    return { royalty: 'King', bro: 'Bro' };
  }
  return { royalty: 'Champion', bro: 'Titan' };
}

/**
 * Inspects a Champion's carved Stele workouts & Atlas muscle distribution
 * and generates a sharp, funny roast (or grudging respect if well-rounded).
 */
export function evaluateOracleRoast(
  completedWorkouts: WorkoutSession[],
  gender: ChampionGender = 'neutral',
  nowMs = Date.now(),
): OracleRoast | null {
  if (completedWorkouts.length === 0) {
    return null;
  }

  const { royalty, bro } = pickHonorific(gender);

  let totalSets = 0;
  let legSets = 0;
  let upperSets = 0;
  let chestSets = 0;
  let armSets = 0;
  let backSets = 0;
  let latestWorkoutMs = 0;
  let latestLegMs: number | null = null;
  let sessionsLast7Days = 0;

  for (const workout of completedWorkouts) {
    const ts = workout.finishedAt ?? workout.startedAt;
    if (ts > latestWorkoutMs) latestWorkoutMs = ts;
    if (nowMs - ts <= 7 * DAY_MS) {
      sessionsLast7Days += 1;
    }

    let workoutHasLegs = false;
    for (const ex of workout.exercises) {
      const valid = ex.sets.filter(
        (s) => s.completed && isSetValidForCompletion(s),
      ).length;
      if (valid === 0) continue;

      totalSets += valid;
      if (ex.primaryMuscle === 'Full Body') {
        legSets += Math.ceil(valid / 2);
        upperSets += Math.floor(valid / 2);
        workoutHasLegs = true;
      } else if (LEG_MUSCLES.has(ex.primaryMuscle)) {
        legSets += valid;
        workoutHasLegs = true;
      } else if (UPPER_MUSCLES.has(ex.primaryMuscle)) {
        upperSets += valid;
      }

      if (ex.primaryMuscle === 'Chest') chestSets += valid;
      if (ex.primaryMuscle === 'Back') backSets += valid;
      if (ex.primaryMuscle === 'Biceps' || ex.primaryMuscle === 'Forearms') {
        armSets += valid;
      }
    }

    if (workoutHasLegs && (latestLegMs === null || ts > latestLegMs)) {
      latestLegMs = ts;
    }
  }

  if (totalSets === 0) {
    return null;
  }

  const daysSinceLastWorkout = Math.max(
    0,
    Math.floor((nowMs - latestWorkoutMs) / DAY_MS),
  );
  const daysSinceLastLeg =
    latestLegMs === null
      ? null
      : Math.max(0, Math.floor((nowMs - latestLegMs) / DAY_MS));
  const avgSets = totalSets / completedWorkouts.length;

  // 1. Zero leg sets across multiple workouts
  if (completedWorkouts.length >= 2 && legSets === 0) {
    return {
      id: 'zero-leg-days',
      badge: 'LEG DAY MIA',
      title: 'Zero Leg Sets Detected',
      roast: `${royalty}, your upper body is applying for a building permit while your legs are still running on dial-up. Even flamingos are judging your lower half.`,
      statPill: `0 LEG SETS · ${upperSets} UPPER SETS`,
      prescription:
        'Carve at least 4 sets of Squats, RDLs, or Leg Press before the Oracle revokes your gym pass.',
      tone: 'crimson',
    };
  }

  // 2. Skipped leg day for 10+ days
  if (daysSinceLastLeg !== null && daysSinceLastLeg >= 10) {
    return {
      id: `skipped-legs-${daysSinceLastLeg}`,
      badge: 'SKIPPED LEG DAY',
      title: `${daysSinceLastLeg} Days Without Leg Day`,
      roast: `It has been ${daysSinceLastLeg} days since your quads saw iron, ${bro}. At this rate, a brisk walk up two flights of stairs counts as a compound PR.`,
      statPill: `LAST LEG LABOUR: ${daysSinceLastLeg}D AGO`,
      prescription:
        'Tap Quadriceps or Hamstrings on the Marble Integrity statue and pay your iron tax.',
      tone: 'crimson',
    };
  }

  // 3. Extreme Johnny Bravo / Dorito ratio (4:1+ upper vs lower)
  if (legSets > 0 && upperSets >= legSets * 4 && upperSets >= 12) {
    const ratio = Math.round(upperSets / legSets);
    return {
      id: `dorito-ratio-${ratio}`,
      badge: 'DORITO RATIO',
      title: `${ratio}:1 Upper-to-Lower Ratio`,
      roast: `Built like a majestic upside-down Dorito. Your bench press has a mortgage while the squat rack is filed under "mythology".`,
      statPill: `${upperSets} UPPER vs ${legSets} LEG SETS`,
      prescription:
        'Throw in a heavy Lower Body War Scroll this week to balance the marble.',
      tone: 'crimson',
    };
  }

  // 4. Long layoff (7+ days without training)
  if (daysSinceLastWorkout >= 7) {
    return {
      id: `rusting-iron-${daysSinceLastWorkout}`,
      badge: 'RUST ALERT',
      title: `${daysSinceLastWorkout} Days Off the Iron`,
      roast: `Your barbells filed a missing persons report, ${royalty}. Dust off the chalk before the gym spiders claim your favorite bench.`,
      statPill: `LAST LABOUR: ${daysSinceLastWorkout}D AGO`,
      prescription: 'Start a quick 20-minute Labour today—momentum beats perfection.',
      tone: 'gold',
    };
  }

  // 5. Chest monopoly (>= 42% of all sets)
  if (totalSets >= 6 && chestSets / totalSets >= 0.42) {
    const pct = Math.round((chestSets / totalSets) * 100);
    return {
      id: `chest-monopoly-${pct}`,
      badge: 'CHEST MONOPOLY',
      title: 'Pectoral Dictatorship',
      roast: `${pct}% of your entire Stele is Chest, ${bro}. Every day is International Chest Day until your shoulders roll forward into another dimension.`,
      statPill: `${chestSets}/${totalSets} SETS ON CHEST`,
      prescription:
        backSets < chestSets
          ? 'Pull something heavy today—rows and pulldowns are begging for a turn.'
          : 'Mix in some rear delts and lower-body work before your t-shirts sue you.',
      tone: 'gold',
    };
  }

  // 6. Bicep / Arm intervention (>= 30% of all sets)
  if (totalSets >= 6 && armSets / totalSets >= 0.3) {
    const pct = Math.round((armSets / totalSets) * 100);
    return {
      id: `curl-intervention-${pct}`,
      badge: 'CURL INTERVENTION',
      title: 'Mirror-Muscle Addict',
      roast: `${pct}% of your sets are curls and forearms. If bicep peaks paid rent, you'd own half of Athens—unfortunately, compound lifts still exist.`,
      statPill: `${armSets}/${totalSets} ARM SETS`,
      prescription: 'Earn those curls after a heavy Back or Leg compound.',
      tone: 'gold',
    };
  }

  // 7. Speedrun / low-volume sessions
  if (completedWorkouts.length >= 2 && avgSets <= 3) {
    return {
      id: 'gym-tourist',
      badge: 'GYM TOURIST',
      title: `${avgSets.toFixed(1)} Sets Per Session`,
      roast: `Averaging ${avgSets.toFixed(1)} sets per Labour. Did you actually train, or just scan in to check the mirror lighting and sip pre-workout?`,
      statPill: `AVG ${avgSets.toFixed(1)} SETS / LABOUR`,
      prescription: 'Add 2–3 extra working sets on your main lift next session.',
      tone: 'gold',
    };
  }

  // 8. Overtraining maniac (6+ sessions in 7 days)
  if (sessionsLast7Days >= 6) {
    return {
      id: `cns-sos-${sessionsLast7Days}`,
      badge: 'CNS SOS',
      title: `${sessionsLast7Days} Labours in 7 Days`,
      roast: `${sessionsLast7Days} sessions in a single week—even Heracles took a nap between slaying hydras. Your central nervous system is waving a white flag.`,
      statPill: `${sessionsLast7Days} LABOURS / 7 DAYS`,
      prescription: 'Take a real rest day so your marble actually rebuilds stronger.',
      tone: 'gold',
    };
  }

  // 9. Grudging respect fallback
  return {
    id: 'oracle-stumped',
    badge: 'ORACLE STUMPED',
    title: 'Suspiciously Well-Rounded',
    roast: `Legs trained, back working, zero obvious excuses. Honestly, ${royalty}, the Oracle is mildly annoyed it can't find a weak spot to roast today.`,
    statPill: `${completedWorkouts.length} LABOURS · ${legSets} LEG SETS`,
    prescription: 'Keep carving PRs—the Oracle will be watching for any skipped leg days.',
    tone: 'emerald',
  };
}

export function getTodayRoastKey(scopeId: string): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${scopeId}:${yyyy}-${mm}-${dd}`;
}

export function hasDismissedDailyRoast(scopeId: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return (
      window.localStorage.getItem('heracles_oracle_roast_dismissed') ===
      getTodayRoastKey(scopeId)
    );
  } catch {
    return false;
  }
}

export function markDailyRoastDismissed(scopeId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      'heracles_oracle_roast_dismissed',
      getTodayRoastKey(scopeId),
    );
  } catch {
    // Ignore storage quota errors
  }
}
