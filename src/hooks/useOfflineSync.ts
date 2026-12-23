import { useCallback, useEffect, useRef, useState } from 'react';
import { heraclesApi } from '../api/heraclesApi';
import {
  flushOfflineQueue,
  readOfflineQueue,
  type OfflineMutation,
} from '../storage/offlineQueue';

async function executeOfflineMutation(mutation: OfflineMutation): Promise<void> {
  switch (mutation.kind) {
    case 'save_active':
      await heraclesApi.saveActiveWorkout(mutation.session);
      return;
    case 'save_completed':
      await heraclesApi.saveCompletedWorkout(mutation.session);
      return;
    case 'update_completed':
      await heraclesApi.updateCompletedWorkout(mutation.session);
      return;
    case 'delete_completed':
      await heraclesApi.deleteCompletedWorkout(mutation.workoutId);
      return;
    case 'save_exercise':
      await heraclesApi.saveCustomExercise(mutation.exercise);
      return;
    case 'update_exercise':
      await heraclesApi.updateCustomExercise(mutation.exercise);
      return;
    case 'delete_exercise':
      await heraclesApi.deleteCustomExercise(mutation.exerciseId);
      return;
  }
}

export function useOfflineSync(
  userId: string | null,
  onFlushed?: (count: number) => void,
) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [, setQueueVersion] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const inFlightRef = useRef(false);

  const pendingCount = userId ? readOfflineQueue(userId).length : 0;

  const refreshCount = useCallback(() => {
    setQueueVersion((v) => v + 1);
  }, []);

  const flushNow = useCallback(async () => {
    if (inFlightRef.current) return;
    if (!userId || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      refreshCount();
      return;
    }
    const existing = readOfflineQueue(userId);
    if (existing.length === 0) {
      refreshCount();
      return;
    }
    inFlightRef.current = true;
    setSyncing(true);
    try {
      const result = await flushOfflineQueue(userId, executeOfflineMutation);
      refreshCount();
      if (result.flushed > 0 && onFlushed) {
        onFlushed(result.flushed);
      }
    } finally {
      inFlightRef.current = false;
      setSyncing(false);
    }
  }, [userId, onFlushed, refreshCount]);

  useEffect(() => {
    if (!userId || !isOnline) return;
    if (readOfflineQueue(userId).length === 0) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void flushNow();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [userId, isOnline, flushNow]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      setIsOnline(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline, pendingCount, syncing, refreshCount, flushNow };
}
