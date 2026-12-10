import type {
  LastExercisePerformance,
  SetEntry,
  WorkoutExercise,
  WorkoutSession,
} from '../types/fitness';

/**
 * Generates a collision-resistant local ID without external packages.
 */
export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Validates whether a set can be marked completed or counted on finish.
 * Weight may be 0 (e.g. bodyweight exercises), while reps must be a positive integer.
 */
export function isSetValidForCompletion(set: SetEntry): boolean {
  const validWeight =
    set.weightKg === null ||
    (typeof set.weightKg === 'number' &&
      Number.isFinite(set.weightKg) &&
      set.weightKg >= 0);
  const validReps =
    typeof set.reps === 'number' &&
    Number.isFinite(set.reps) &&
    Number.isInteger(set.reps) &&
    set.reps > 0;
  return validWeight && validReps;
}

/**
 * Computes total training volume (sum of weightKg * reps) across all completed sets.
 */
export function calculateExerciseVolume(exercise: WorkoutExercise): number {
  return exercise.sets.reduce((acc, set) => {
    if (!set.completed) return acc;
    const weight =
      typeof set.weightKg === 'number' && Number.isFinite(set.weightKg) && set.weightKg > 0
        ? set.weightKg
        : 0;
    const reps =
      typeof set.reps === 'number' && Number.isFinite(set.reps) && set.reps > 0
        ? set.reps
        : 0;
    return acc + weight * reps;
  }, 0);
}

export function calculateWorkoutVolume(workout: WorkoutSession): number {
  return workout.exercises.reduce(
    (sum, ex) => sum + calculateExerciseVolume(ex),
    0,
  );
}

export function countCompletedSets(workout: WorkoutSession): number {
  return workout.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
    0,
  );
}

export function formatVolume(volumeKg: number): string {
  if (!Number.isFinite(volumeKg) || volumeKg <= 0) return '0 kg';
  const rounded = Math.round(volumeKg * 10) / 10;
  return `${rounded.toLocaleString('en-US')} kg`;
}

export function formatWeight(weightKg: number | null): string {
  if (weightKg === null || !Number.isFinite(weightKg)) return '0';
  return Number.isInteger(weightKg) ? String(weightKg) : weightKg.toFixed(1).replace(/\.0$/, '');
}

/**
 * Formats a duration in seconds into `MM:SS` or `H:MM:SS` for timers and headers.
 */
export function formatTimerSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Human-friendly duration label for history cards (e.g., "52m", "1h 14m", "< 1m").
 */
export function formatWorkoutDuration(startedAt: number, finishedAt: number | null): string {
  const end = finishedAt ?? Date.now();
  const totalSec = Math.max(0, Math.floor((end - startedAt) / 1000));
  if (totalSec < 60) {
    return totalSec === 0 ? '0m' : `${totalSec}s`;
  }
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  return `${minutes}m`;
}

export function formatWorkoutDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatWorkoutTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Builds a map of exerciseId -> most recent completed performance across completed workouts.
 * Expects `completedWorkouts` to contain sessions with finishedAt !== null.
 */
export function buildLastPerformanceMap(
  completedWorkouts: WorkoutSession[],
): Map<string, LastExercisePerformance> {
  const sorted = [...completedWorkouts]
    .filter((w) => w.finishedAt !== null)
    .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt));

  const map = new Map<string, LastExercisePerformance>();

  for (const workout of sorted) {
    for (const exercise of workout.exercises) {
      if (map.has(exercise.exerciseId)) continue;
      const completedSets = exercise.sets
        .filter((s) => s.completed && isSetValidForCompletion(s))
        .map((s) => ({
          weightKg: s.weightKg ?? 0,
          reps: s.reps ?? 0,
          setType: s.setType,
        }));

      if (completedSets.length > 0) {
        map.set(exercise.exerciseId, {
          workoutId: workout.id,
          workoutDate: workout.finishedAt ?? workout.startedAt,
          sets: completedSets,
        });
      }
    }
  }

  return map;
}

/**
 * Returns a sanitized completed workout containing only valid completed sets
 * and exercises that have at least one completed set.
 */
export function sanitizeWorkoutForFinish(
  session: WorkoutSession,
  finishedAt: number,
): WorkoutSession {
  const cleanedExercises: WorkoutExercise[] = [];

  for (const exercise of session.exercises) {
    const validCompletedSets = exercise.sets
      .filter((s) => s.completed && isSetValidForCompletion(s))
      .map((s) => ({
        ...s,
        weightKg: s.weightKg !== null && Number.isFinite(s.weightKg) ? Math.max(0, s.weightKg) : 0,
        reps: s.reps !== null && Number.isFinite(s.reps) ? Math.max(1, Math.round(s.reps)) : 1,
        completed: true,
        completedAt: s.completedAt ?? finishedAt,
      }));

    if (validCompletedSets.length > 0) {
      cleanedExercises.push({
        ...exercise,
        notes: exercise.notes?.trim() || undefined,
        sets: validCompletedSets,
      });
    }
  }

  return {
    ...session,
    title: session.title.trim() || 'Workout Session',
    notes: session.notes?.trim() || undefined,
    finishedAt,
    exercises: cleanedExercises,
  };
}
