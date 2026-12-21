import type { WorkoutSession } from '../types/fitness';

export const FORGOTTEN_SESSION_THRESHOLD_MIN = 240; // 4 hours
export const IDLE_TAIL_THRESHOLD_MIN = 45; // 45m after last logged set
export const IDLE_GAP_THRESHOLD_MIN = 90; // 90m gap between consecutive sets
export const MIN_DURATION_MIN = 1;
export const MAX_EDITABLE_DURATION_MIN = 24 * 60; // 24h manual edit ceiling

const LEAD_IN_KEEP_MAX_MS = 30 * 60_000;
const LEAD_IN_BUFFER_MS = 4 * 60_000;
const ACTIVE_GAP_MAX_MS = 45 * 60_000;
const DEAD_GAP_REPLACEMENT_MS = 3 * 60_000;
const TAIL_KEEP_MAX_MS = 15 * 60_000;
const TAIL_BUFFER_MS = 3 * 60_000;

export type DurationAnomalyReason = 'marathon_elapsed' | 'idle_tail' | 'idle_gap' | null;

export interface WorkoutDurationAnalysis {
  rawMinutes: number;
  isLikelyForgotten: boolean;
  reason: DurationAnomalyReason;
  suggestedMinutes: number;
  source: 'set_timestamps' | 'set_count' | 'elapsed';
  completedSetCount: number;
  summary: string | null;
}

/**
 * Formats a duration in whole minutes as e.g. "45m", "1h 05m", or "46h 12m".
 */
export function formatDurationMinutes(totalMinutes: number): string {
  const clamped = Math.max(0, Math.round(totalMinutes));
  if (clamped < 60) {
    return `${clamped}m`;
  }
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

/**
 * Estimates realistic duration from set count when set timestamps are absent or bunched.
 */
function estimateMinutesFromSetCount(completedSetCount: number): number {
  const raw = 5 + completedSetCount * 3.5;
  const rounded = Math.round(raw / 5) * 5;
  return Math.max(10, Math.min(150, rounded));
}

/**
 * Inspects a workout's elapsed time and per-set `completedAt` timestamps to detect
 * forgotten/left-open sessions (e.g., 46 hours long) and propose a realistic duration.
 */
export function analyzeWorkoutDuration(
  session: WorkoutSession,
  nowMs: number = Date.now(),
): WorkoutDurationAnalysis {
  const endMs = session.finishedAt ?? nowMs;
  const rawMs = Math.max(0, endMs - session.startedAt);
  const rawMinutes = Math.max(1, Math.round(rawMs / 60_000));

  const completedSets = session.exercises.flatMap((ex) =>
    ex.sets.filter((s) => s.completed),
  );
  const completedSetCount = completedSets.length;

  const timestamps = completedSets
    .map((s) => s.completedAt)
    .filter(
      (ts): ts is number =>
        typeof ts === 'number' &&
        Number.isFinite(ts) &&
        ts >= session.startedAt &&
        ts <= endMs,
    )
    .sort((a, b) => a - b);

  // Check if timestamps carry genuine intra-workout timing info
  const spanMs =
    timestamps.length >= 2 ? timestamps[timestamps.length - 1] - timestamps[0] : 0;
  const hasDistinctTimestamps = timestamps.length >= 2 && spanMs >= 60_000;

  let maxIntraGapMs = 0;
  for (let i = 1; i < timestamps.length; i += 1) {
    const gap = timestamps[i] - timestamps[i - 1];
    if (gap > maxIntraGapMs) maxIntraGapMs = gap;
  }

  const tailGapMs =
    timestamps.length > 0 ? Math.max(0, endMs - timestamps[timestamps.length - 1]) : 0;

  let reason: DurationAnomalyReason = null;
  if (rawMinutes > FORGOTTEN_SESSION_THRESHOLD_MIN) {
    reason = 'marathon_elapsed';
  } else if (
    rawMinutes > 60 &&
    timestamps.length > 0 &&
    tailGapMs > IDLE_TAIL_THRESHOLD_MIN * 60_000
  ) {
    reason = 'idle_tail';
  } else if (maxIntraGapMs > IDLE_GAP_THRESHOLD_MIN * 60_000) {
    reason = 'idle_gap';
  }

  const isLikelyForgotten = reason !== null;

  if (!isLikelyForgotten) {
    return {
      rawMinutes,
      isLikelyForgotten: false,
      reason: null,
      suggestedMinutes: rawMinutes,
      source: 'elapsed',
      completedSetCount,
      summary: null,
    };
  }

  // Estimate realistic active time
  let suggestedMinutes: number;
  let source: 'set_timestamps' | 'set_count';

  if (hasDistinctTimestamps) {
    const firstTs = timestamps[0];
    const leadInMs = firstTs - session.startedAt;
    let activeMs = leadInMs <= LEAD_IN_KEEP_MAX_MS ? leadInMs : LEAD_IN_BUFFER_MS;

    for (let i = 1; i < timestamps.length; i += 1) {
      const gap = timestamps[i] - timestamps[i - 1];
      activeMs += gap <= ACTIVE_GAP_MAX_MS ? gap : DEAD_GAP_REPLACEMENT_MS;
    }

    activeMs += tailGapMs <= TAIL_KEEP_MAX_MS ? tailGapMs : TAIL_BUFFER_MS;
    suggestedMinutes = Math.max(5, Math.min(240, Math.round(activeMs / 60_000)));
    source = 'set_timestamps';
  } else {
    suggestedMinutes = estimateMinutesFromSetCount(completedSetCount);
    source = 'set_count';
  }

  const rawLabel = formatDurationMinutes(rawMinutes);
  const sugLabel = formatDurationMinutes(suggestedMinutes);

  let summary: string;
  if (reason === 'idle_tail') {
    summary =
      source === 'set_timestamps'
        ? `${rawLabel} logged, but your last set finished long before sealing — active pace points to ~${sugLabel}.`
        : `${rawLabel} logged with a long idle tail — ${completedSetCount} sets usually take ~${sugLabel}.`;
  } else if (reason === 'idle_gap') {
    summary = `${rawLabel} logged with a long break between sets — active carving time was ~${sugLabel}.`;
  } else {
    summary =
      source === 'set_timestamps'
        ? `${rawLabel} looks forgotten — your set timestamps point to ~${sugLabel}.`
        : `${rawLabel} looks forgotten — based on ${completedSetCount} ${completedSetCount === 1 ? 'set' : 'sets'}, try ~${sugLabel}.`;
  }

  return {
    rawMinutes,
    isLikelyForgotten: true,
    reason,
    suggestedMinutes,
    source,
    completedSetCount,
    summary,
  };
}

/**
 * Returns a copy of `session` with `finishedAt` updated to match `targetMinutes`
 * while keeping `startedAt` anchored (preserving calendar day, streaks & PR order).
 * Out-of-range set `completedAt` timestamps are clamped inside `[startedAt, finishedAt]`
 * so the repaired record remains internally consistent and won't re-trigger alerts.
 */
export function applyWorkoutDuration(
  session: WorkoutSession,
  targetMinutes: number,
): WorkoutSession {
  const clampedMinutes = Math.max(
    MIN_DURATION_MIN,
    Math.min(MAX_EDITABLE_DURATION_MIN, Math.round(targetMinutes)),
  );
  const finishedAt = session.startedAt + clampedMinutes * 60_000;

  return {
    ...session,
    finishedAt,
    exercises: session.exercises.map((ex) => ({
      ...ex,
      sets: ex.sets.map((s) => {
        if (typeof s.completedAt !== 'number' || !Number.isFinite(s.completedAt)) {
          return s;
        }
        const clampedAt = Math.min(finishedAt, Math.max(session.startedAt, s.completedAt));
        return clampedAt === s.completedAt ? s : { ...s, completedAt: clampedAt };
      }),
    })),
  };
}

/**
 * Splits total minutes into `{ hours, minutes }` for h/m numeric inputs.
 */
export function splitDurationMinutes(totalMinutes: number): { hours: number; minutes: number } {
  const clamped = Math.max(MIN_DURATION_MIN, Math.round(totalMinutes));
  return {
    hours: Math.floor(clamped / 60),
    minutes: clamped % 60,
  };
}
