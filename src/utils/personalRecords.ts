import type { SetEntry, WorkoutExercise, WorkoutSession } from '../types/fitness';
import { formatVolume, formatWeight, isSetValidForCompletion } from './workoutMath';

export type PersonalRecordKind =
  | 'weight'
  | 'est1rm'
  | 'volume'
  | 'reps'
  | 'first';

export interface ExerciseHistoricalBest {
  exerciseId: string;
  bestWeightKg: number;
  bestRepsAtMaxWeight: number;
  bestEst1RmKg: number;
  bestSetVolumeKg: number;
  bestBodyweightReps: number;
}

export interface SetPersonalRecordBadge {
  setId: string;
  exerciseId: string;
  exerciseName: string;
  /** All PR kinds broken by this set (ordered by prestige: weight > est1rm > volume > reps > first) */
  kinds: PersonalRecordKind[];
  /** Primary display kind */
  primaryKind: PersonalRecordKind;
  /** Short pill label, e.g. "WEIGHT PR", "1RM PR", "VOL PR", "REP PR", "1ST PB" */
  shortLabel: string;
  /** Detailed summary, e.g. "105 kg (+5 kg)" or "100 kg × 8 (1st PB)" */
  detailText: string;
  /** Previous best description if beaten, e.g. "Prev 100 kg" */
  previousText: string | null;
  weightKg: number;
  reps: number;
  est1RmKg: number;
  setVolumeKg: number;
  isFirstRecord: boolean;
}

export interface SessionPRSummary {
  /** Map of setId -> PR medal badge to render directly on the winning set rows */
  bySetId: Map<string, SetPersonalRecordBadge>;
  /** Deduplicated list of PR achievements for the session summary modal */
  records: SetPersonalRecordBadge[];
  /** Count of true broken records (beating prior history) */
  brokenCount: number;
  /** Count of first-time exercise benchmarks */
  firstBenchmarkCount: number;
  /** Total medal-earning sets */
  totalMedals: number;
}

export function estimateOneRepMaxKg(weightKg: number, reps: number): number {
  if (!Number.isFinite(weightKg) || weightKg <= 0 || !Number.isFinite(reps) || reps <= 0) {
    return 0;
  }
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + Math.min(reps, 15) / 30) * 10) / 10;
}

/**
 * Builds an all-time historical best map per exerciseId from prior completed workouts.
 */
export function buildExerciseBestMap(
  priorWorkouts: WorkoutSession[],
  excludeWorkoutId?: string,
): Map<string, ExerciseHistoricalBest> {
  const map = new Map<string, ExerciseHistoricalBest>();

  for (const workout of priorWorkouts) {
    if (excludeWorkoutId && workout.id === excludeWorkoutId) continue;
    if (workout.finishedAt === null) continue;

    for (const ex of workout.exercises) {
      for (const s of ex.sets) {
        if (!s.completed || !isSetValidForCompletion(s)) continue;
        const w = Math.max(0, s.weightKg ?? 0);
        const r = Math.max(0, s.reps ?? 0);
        if (r <= 0) continue;

        const est1Rm = estimateOneRepMaxKg(w, r);
        const setVol = Math.round(w * r * 10) / 10;

        const cur = map.get(ex.exerciseId);
        if (!cur) {
          map.set(ex.exerciseId, {
            exerciseId: ex.exerciseId,
            bestWeightKg: w,
            bestRepsAtMaxWeight: w > 0 ? r : 0,
            bestEst1RmKg: est1Rm,
            bestSetVolumeKg: setVol,
            bestBodyweightReps: w === 0 ? r : 0,
          });
        } else {
          if (w > cur.bestWeightKg) {
            cur.bestWeightKg = w;
            cur.bestRepsAtMaxWeight = r;
          } else if (w === cur.bestWeightKg && w > 0 && r > cur.bestRepsAtMaxWeight) {
            cur.bestRepsAtMaxWeight = r;
          }
          if (est1Rm > cur.bestEst1RmKg) {
            cur.bestEst1RmKg = est1Rm;
          }
          if (setVol > cur.bestSetVolumeKg) {
            cur.bestSetVolumeKg = setVol;
          }
          if (w === 0 && r > cur.bestBodyweightReps) {
            cur.bestBodyweightReps = r;
          }
        }
      }
    }
  }

  return map;
}

function formatDeltaKg(delta: number): string {
  const rounded = Math.round(delta * 10) / 10;
  return `+${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} kg`;
}

function buildBadgeFromKinds(
  ex: WorkoutExercise,
  set: SetEntry,
  kinds: PersonalRecordKind[],
  prior: ExerciseHistoricalBest | undefined,
): SetPersonalRecordBadge {
  const w = Math.max(0, set.weightKg ?? 0);
  const r = Math.max(0, set.reps ?? 0);
  const est1Rm = estimateOneRepMaxKg(w, r);
  const setVol = Math.round(w * r * 10) / 10;
  const primaryKind = kinds[0];

  if (primaryKind === 'weight' && prior) {
    const delta = w - prior.bestWeightKg;
    return {
      setId: set.id,
      exerciseId: ex.exerciseId,
      exerciseName: ex.exerciseName,
      kinds,
      primaryKind,
      shortLabel: 'WEIGHT PR',
      detailText: `${formatWeight(w)} kg × ${r} (${formatDeltaKg(delta)})`,
      previousText: `Prev ${formatWeight(prior.bestWeightKg)} kg`,
      weightKg: w,
      reps: r,
      est1RmKg: est1Rm,
      setVolumeKg: setVol,
      isFirstRecord: false,
    };
  }

  if (primaryKind === 'est1rm' && prior) {
    const delta = est1Rm - prior.bestEst1RmKg;
    return {
      setId: set.id,
      exerciseId: ex.exerciseId,
      exerciseName: ex.exerciseName,
      kinds,
      primaryKind,
      shortLabel: '1RM PR',
      detailText: `${formatWeight(est1Rm)} kg e1RM (${formatDeltaKg(delta)})`,
      previousText: `Prev ${formatWeight(prior.bestEst1RmKg)} kg e1RM`,
      weightKg: w,
      reps: r,
      est1RmKg: est1Rm,
      setVolumeKg: setVol,
      isFirstRecord: false,
    };
  }

  if (primaryKind === 'volume' && prior) {
    const delta = setVol - prior.bestSetVolumeKg;
    return {
      setId: set.id,
      exerciseId: ex.exerciseId,
      exerciseName: ex.exerciseName,
      kinds,
      primaryKind,
      shortLabel: 'SET VOL PR',
      detailText: `${formatVolume(setVol)} (+${formatVolume(delta)})`,
      previousText: `Prev ${formatVolume(prior.bestSetVolumeKg)}`,
      weightKg: w,
      reps: r,
      est1RmKg: est1Rm,
      setVolumeKg: setVol,
      isFirstRecord: false,
    };
  }

  if (primaryKind === 'reps' && prior) {
    const prevReps = w === 0 ? prior.bestBodyweightReps : prior.bestRepsAtMaxWeight;
    const delta = r - prevReps;
    return {
      setId: set.id,
      exerciseId: ex.exerciseId,
      exerciseName: ex.exerciseName,
      kinds,
      primaryKind,
      shortLabel: 'REP PR',
      detailText:
        w > 0
          ? `${formatWeight(w)} kg × ${r} (+${delta} ${delta === 1 ? 'rep' : 'reps'})`
          : `${r} reps (+${delta})`,
      previousText: prevReps > 0 ? `Prev ${prevReps} reps` : null,
      weightKg: w,
      reps: r,
      est1RmKg: est1Rm,
      setVolumeKg: setVol,
      isFirstRecord: false,
    };
  }

  return {
    setId: set.id,
    exerciseId: ex.exerciseId,
    exerciseName: ex.exerciseName,
    kinds: ['first'],
    primaryKind: 'first',
    shortLabel: '1ST PB',
    detailText: w > 0 ? `${formatWeight(w)} kg × ${r}` : `${r} reps`,
    previousText: 'Opening benchmark',
    weightKg: w,
    reps: r,
    est1RmKg: est1Rm,
    setVolumeKg: setVol,
    isFirstRecord: true,
  };
}

/**
 * Evaluates an entire workout session against historical bests to identify
 * every set holding a Personal Best (PB) / Personal Record (PR) medal.
 *
 * Within a single exercise in the same session, only the peak winning set for
 * each PR category keeps that category's medal (so progressing 102.5 -> 105 kg
 * upgrades the Weight PR medal onto the 105 kg set cleanly!).
 */
export function evaluateSessionPRs(
  session: WorkoutSession,
  priorWorkouts: WorkoutSession[],
): SessionPRSummary {
  const bestMap = buildExerciseBestMap(priorWorkouts, session.id);
  const bySetId = new Map<string, SetPersonalRecordBadge>();
  const records: SetPersonalRecordBadge[] = [];

  // Group sets by exerciseId in case the same exercise appears twice in one session
  const exercisesById = new Map<string, WorkoutExercise[]>();
  for (const ex of session.exercises) {
    const arr = exercisesById.get(ex.exerciseId) ?? [];
    arr.push(ex);
    exercisesById.set(ex.exerciseId, arr);
  }

  for (const [exerciseId, exList] of exercisesById.entries()) {
    const prior = bestMap.get(exerciseId);

    const validPairs: Array<{ ex: WorkoutExercise; set: SetEntry; w: number; r: number; est1Rm: number; vol: number }> = [];
    for (const ex of exList) {
      for (const s of ex.sets) {
        if (!s.completed || !isSetValidForCompletion(s)) continue;
        const w = Math.max(0, s.weightKg ?? 0);
        const r = Math.max(0, s.reps ?? 0);
        if (r <= 0) continue;
        validPairs.push({
          ex,
          set: s,
          w,
          r,
          est1Rm: estimateOneRepMaxKg(w, r),
          vol: Math.round(w * r * 10) / 10,
        });
      }
    }

    if (validPairs.length === 0) continue;

    // Case A: First time ever recording this exercise -> award 1ST PB medal to the single best set
    if (!prior) {
      const nonWarmups = validPairs.filter((p) => p.set.setType !== 'warmup');
      const candidates = nonWarmups.length > 0 ? nonWarmups : validPairs;
      const top = [...candidates].sort(
        (a, b) =>
          b.est1Rm - a.est1Rm ||
          b.w - a.w ||
          b.vol - a.vol ||
          b.r - a.r,
      )[0];

      const badge = buildBadgeFromKinds(top.ex, top.set, ['first'], undefined);
      bySetId.set(top.set.id, badge);
      records.push(badge);
      continue;
    }

    // Case B: Prior history exists -> find peak winners for each PR category
    const winnersBySetId = new Map<string, { ex: WorkoutExercise; set: SetEntry; kinds: PersonalRecordKind[] }>();

    const addWinner = (
      pair: (typeof validPairs)[number],
      kind: PersonalRecordKind,
    ) => {
      const existing = winnersBySetId.get(pair.set.id);
      if (existing) {
        if (!existing.kinds.includes(kind)) {
          existing.kinds.push(kind);
        }
      } else {
        winnersBySetId.set(pair.set.id, {
          ex: pair.ex,
          set: pair.set,
          kinds: [kind],
        });
      }
    };

    // 1. Weight PR (strictly heavier weight lifted)
    const bestWeightPair = [...validPairs]
      .filter((p) => p.w > prior.bestWeightKg && p.w > 0)
      .sort((a, b) => b.w - a.w || b.r - a.r)[0];
    if (bestWeightPair) {
      addWinner(bestWeightPair, 'weight');
    }

    // 2. Estimated 1RM PR (strength PB)
    const best1RmPair = [...validPairs]
      .filter((p) => p.w > 0 && p.est1Rm > prior.bestEst1RmKg + 0.05)
      .sort((a, b) => b.est1Rm - a.est1Rm || b.w - a.w)[0];
    if (best1RmPair) {
      addWinner(best1RmPair, 'est1rm');
    }

    // 3. Single-Set Volume PR
    const bestVolPair = [...validPairs]
      .filter((p) => p.w > 0 && p.vol > prior.bestSetVolumeKg + 0.05)
      .sort((a, b) => b.vol - a.vol || b.w - a.w)[0];
    if (bestVolPair) {
      addWinner(bestVolPair, 'volume');
    }

    // 4. Rep PR (for bodyweight lifts or more reps at >= prior best weight)
    const bestRepPair = [...validPairs]
      .filter((p) =>
        p.w === 0
          ? prior.bestWeightKg === 0 && p.r > prior.bestBodyweightReps
          : p.w >= prior.bestWeightKg && p.r > prior.bestRepsAtMaxWeight,
      )
      .sort((a, b) => b.r - a.r || b.w - a.w)[0];
    if (bestRepPair) {
      addWinner(bestRepPair, 'reps');
    }

    const kindOrder: PersonalRecordKind[] = ['weight', 'est1rm', 'volume', 'reps', 'first'];

    for (const entry of winnersBySetId.values()) {
      entry.kinds.sort((a, b) => kindOrder.indexOf(a) - kindOrder.indexOf(b));
      const badge = buildBadgeFromKinds(entry.ex, entry.set, entry.kinds, prior);
      bySetId.set(entry.set.id, badge);
      records.push(badge);
    }
  }

  let brokenCount = 0;
  let firstBenchmarkCount = 0;
  for (const r of records) {
    if (r.isFirstRecord) {
      firstBenchmarkCount += 1;
    } else {
      brokenCount += 1;
    }
  }

  return {
    bySetId,
    records,
    brokenCount,
    firstBenchmarkCount,
    totalMedals: records.length,
  };
}

/**
 * Predicts whether marking `targetSet` as completed right now will earn a PB/PR medal.
 * Used to trigger the celebratory `'prMedal'` Forge Audio chime on tap!
 */
export function willCompletingSetEarnPR(
  session: WorkoutSession,
  workoutExerciseId: string,
  targetSetId: string,
  priorWorkouts: WorkoutSession[],
): boolean {
  const simulated: WorkoutSession = {
    ...session,
    exercises: session.exercises.map((ex) => {
      if (ex.id !== workoutExerciseId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) =>
          s.id === targetSetId
            ? { ...s, weightKg: s.weightKg ?? 0, completed: true }
            : s,
        ),
      };
    }),
  };
  const summary = evaluateSessionPRs(simulated, priorWorkouts);
  return summary.bySetId.has(targetSetId);
}

/**
 * Evaluates historical PR summaries for every workout in Stele chronologically,
 * comparing each workout only against workouts completed BEFORE it.
 */
export function buildHistoricalPRSummaryMap(
  completedWorkouts: WorkoutSession[],
): Map<string, SessionPRSummary> {
  const chronological = [...completedWorkouts]
    .filter((w) => w.finishedAt !== null)
    .sort(
      (a, b) =>
        (a.finishedAt ?? a.startedAt) - (b.finishedAt ?? b.startedAt),
    );

  const result = new Map<string, SessionPRSummary>();
  const priorSoFar: WorkoutSession[] = [];

  for (const workout of chronological) {
    result.set(workout.id, evaluateSessionPRs(workout, priorSoFar));
    priorSoFar.push(workout);
  }

  return result;
}
