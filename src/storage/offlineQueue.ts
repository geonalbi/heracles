import type { ExerciseItem, WorkoutSession } from '../types/fitness';

export type OfflineMutation =
  | { id: string; kind: 'save_active'; session: WorkoutSession | null; createdAt: number }
  | { id: string; kind: 'save_completed'; session: WorkoutSession; createdAt: number }
  | { id: string; kind: 'update_completed'; session: WorkoutSession; createdAt: number }
  | { id: string; kind: 'delete_completed'; workoutId: string; createdAt: number }
  | { id: string; kind: 'save_exercise'; exercise: ExerciseItem; createdAt: number }
  | { id: string; kind: 'update_exercise'; exercise: ExerciseItem; createdAt: number }
  | { id: string; kind: 'delete_exercise'; exerciseId: string; createdAt: number };

type OfflineMutationInput =
  | { kind: 'save_active'; session: WorkoutSession | null }
  | { kind: 'save_completed'; session: WorkoutSession }
  | { kind: 'update_completed'; session: WorkoutSession }
  | { kind: 'delete_completed'; workoutId: string }
  | { kind: 'save_exercise'; exercise: ExerciseItem }
  | { kind: 'update_exercise'; exercise: ExerciseItem }
  | { kind: 'delete_exercise'; exerciseId: string };

const QUEUE_KEY_PREFIX = 'heracles_offline_queue_v1:';

function getKey(scopeId: string): string {
  return `${QUEUE_KEY_PREFIX}${scopeId}`;
}

export function readOfflineQueue(scopeId: string): OfflineMutation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getKey(scopeId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as OfflineMutation[]) : [];
  } catch {
    return [];
  }
}

function writeOfflineQueue(scopeId: string, items: OfflineMutation[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(getKey(scopeId));
    } else {
      window.localStorage.setItem(getKey(scopeId), JSON.stringify(items));
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function enqueueOfflineMutation(
  scopeId: string,
  mutation: OfflineMutationInput,
): OfflineMutation[] {
  const existing = readOfflineQueue(scopeId);
  const next: OfflineMutation = {
    ...mutation,
    id: `oq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
  };

  // Coalesce repeated mutations targeting the same record for efficiency
  let merged = existing;
  if (mutation.kind === 'save_active') {
    merged = existing.filter((m) => m.kind !== 'save_active');
  } else if (mutation.kind === 'save_completed') {
    merged = existing.filter(
      (m) =>
        !(
          (m.kind === 'save_completed' || m.kind === 'update_completed') &&
          m.session.id === mutation.session.id
        ),
    );
  } else if (mutation.kind === 'update_completed') {
    merged = existing.filter(
      (m) => !(m.kind === 'update_completed' && m.session.id === mutation.session.id),
    );
  } else if (mutation.kind === 'delete_completed') {
    merged = existing.filter(
      (m) =>
        !(
          (m.kind === 'save_completed' || m.kind === 'update_completed') &&
          m.session.id === mutation.workoutId
        ),
    );
  } else if (mutation.kind === 'save_exercise') {
    merged = existing.filter(
      (m) =>
        !(
          (m.kind === 'save_exercise' || m.kind === 'update_exercise') &&
          m.exercise.id === mutation.exercise.id
        ),
    );
  } else if (mutation.kind === 'update_exercise') {
    merged = existing.filter(
      (m) => !(m.kind === 'update_exercise' && m.exercise.id === mutation.exercise.id),
    );
  } else if (mutation.kind === 'delete_exercise') {
    merged = existing.filter(
      (m) =>
        !(
          (m.kind === 'save_exercise' || m.kind === 'update_exercise') &&
          m.exercise.id === mutation.exerciseId
        ),
    );
  }

  const result = [...merged, next].slice(-50);
  writeOfflineQueue(scopeId, result);
  return result;
}

export async function flushOfflineQueue(
  scopeId: string,
  executor: (mutation: OfflineMutation) => Promise<void>,
): Promise<{ flushed: number; remaining: number; dropped: number }> {
  const queue = readOfflineQueue(scopeId);
  if (queue.length === 0) return { flushed: 0, remaining: 0, dropped: 0 };

  let flushed = 0;
  let dropped = 0;
  const remaining: OfflineMutation[] = [];

  for (let i = 0; i < queue.length; i += 1) {
    const item = queue[i];
    try {
      await executor(item);
      flushed += 1;
    } catch (err) {
      if (isRetryableOfflineError(err)) {
        // Preserve this and subsequent mutations in order for retry once back online
        remaining.push(...queue.slice(i));
        break;
      }
      // Drop permanent 4xx client errors (e.g. 400/404/409) so one bad item cannot wedge later syncs
      dropped += 1;
    }
  }

  writeOfflineQueue(scopeId, remaining);
  return { flushed, remaining: remaining.length, dropped };
}

export function isLikelyNetworkError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (err instanceof TypeError) return true;
  if (err instanceof Error && /failed to fetch|network|load failed/i.test(err.message)) {
    return true;
  }
  return false;
}

export function isRetryableOfflineError(err: unknown): boolean {
  if (isLikelyNetworkError(err)) return true;
  if (err && typeof err === 'object' && 'status' in err) {
    const status = (err as { status?: unknown }).status;
    if (typeof status === 'number') {
      if (status >= 500 || status === 401 || status === 408 || status === 429) {
        return true;
      }
      if (status >= 400 && status < 500) {
        return false;
      }
    }
  }
  return true;
}
