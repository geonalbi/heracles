import { useCallback, useEffect, useRef, useState } from 'react';
import type { RestTimerState } from '../../types/fitness';

export const REST_PRESETS_SEC = [60, 90, 120, 180] as const;

const DEFAULT_TIMER_STATE: RestTimerState = {
  durationSec: 90,
  remainingSec: 90,
  endTimeMs: null,
  status: 'idle',
  muted: false,
};

function playCompletionChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [880, 1174.66]; // A5 -> D6 clean two-tone chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);

      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.35);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore autoplay or Web Audio restrictions gracefully
  }

  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([160, 80, 160]);
    }
  } catch {
    // Ignore vibration errors
  }
}

function hydrateTimerState(saved: RestTimerState | null): RestTimerState {
  if (!saved) return DEFAULT_TIMER_STATE;
  if (saved.status === 'running' && saved.endTimeMs !== null) {
    const remaining = Math.ceil((saved.endTimeMs - Date.now()) / 1000);
    if (remaining <= 0) {
      return {
        ...saved,
        remainingSec: 0,
        endTimeMs: null,
        status: 'completed',
      };
    }
    return {
      ...saved,
      remainingSec: remaining,
    };
  }
  return saved;
}

export function useRestTimer(
  initialState: RestTimerState | null,
  onPersist: (state: RestTimerState) => void,
) {
  const [timer, setTimer] = useState<RestTimerState>(() =>
    hydrateTimerState(initialState),
  );
  const initializedRef = useRef(false);
  const chimePlayedForEndMsRef = useRef<number | null>(null);

  // Hydrate once async storage loads
  useEffect(() => {
    if (initialState && !initializedRef.current) {
      initializedRef.current = true;
      setTimer(hydrateTimerState(initialState));
    }
  }, [initialState]);

  const updateAndPersist = useCallback(
    (updater: (prev: RestTimerState) => RestTimerState) => {
      setTimer((prev) => {
        const next = updater(prev);
        onPersist(next);
        return next;
      });
    },
    [onPersist],
  );

  // Timestamp-accurate ticker + visibility sync
  useEffect(() => {
    if (timer.status !== 'running' || timer.endTimeMs === null) {
      return;
    }

    const targetEnd = timer.endTimeMs;

    const syncNow = () => {
      const remaining = Math.ceil((targetEnd - Date.now()) / 1000);
      if (remaining <= 0) {
        if (chimePlayedForEndMsRef.current !== targetEnd) {
          chimePlayedForEndMsRef.current = targetEnd;
          if (!timer.muted) {
            playCompletionChime();
          }
        }
        setTimer((prev) => {
          if (prev.status !== 'running') return prev;
          const completed: RestTimerState = {
            ...prev,
            remainingSec: 0,
            endTimeMs: null,
            status: 'completed',
          };
          onPersist(completed);
          return completed;
        });
      } else {
        setTimer((prev) =>
          prev.remainingSec === remaining ? prev : { ...prev, remainingSec: remaining },
        );
      }
    };

    syncNow();
    const intervalId = window.setInterval(syncNow, 250);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [timer.status, timer.endTimeMs, timer.muted, onPersist]);

  const start = useCallback(
    (seconds?: number) => {
      updateAndPersist((prev) => {
        const dur = seconds ?? prev.durationSec;
        const clamped = Math.max(5, Math.min(3600, dur));
        const endTimeMs = Date.now() + clamped * 1000;
        return {
          ...prev,
          durationSec: clamped,
          remainingSec: clamped,
          endTimeMs,
          status: 'running',
        };
      });
    },
    [updateAndPersist],
  );

  const selectPreset = useCallback(
    (seconds: number) => {
      start(seconds);
    },
    [start],
  );

  const pause = useCallback(() => {
    updateAndPersist((prev) => {
      if (prev.status !== 'running' || prev.endTimeMs === null) return prev;
      const remaining = Math.max(
        1,
        Math.ceil((prev.endTimeMs - Date.now()) / 1000),
      );
      return {
        ...prev,
        remainingSec: remaining,
        endTimeMs: null,
        status: 'paused',
      };
    });
  }, [updateAndPersist]);

  const resume = useCallback(() => {
    updateAndPersist((prev) => {
      if (prev.status !== 'paused') return prev;
      const rem = Math.max(1, prev.remainingSec);
      return {
        ...prev,
        remainingSec: rem,
        endTimeMs: Date.now() + rem * 1000,
        status: 'running',
      };
    });
  }, [updateAndPersist]);

  const reset = useCallback(() => {
    updateAndPersist((prev) => ({
      ...prev,
      remainingSec: prev.durationSec,
      endTimeMs: null,
      status: 'idle',
    }));
  }, [updateAndPersist]);

  const skip = useCallback(() => {
    updateAndPersist((prev) => ({
      ...prev,
      remainingSec: prev.durationSec,
      endTimeMs: null,
      status: 'idle',
    }));
  }, [updateAndPersist]);

  const adjust = useCallback(
    (deltaSec: number) => {
      updateAndPersist((prev) => {
        if (prev.status === 'running' && prev.endTimeMs !== null) {
          const currentRem = Math.max(
            0,
            Math.ceil((prev.endTimeMs - Date.now()) / 1000),
          );
          const nextRem = Math.max(5, Math.min(3600, currentRem + deltaSec));
          return {
            ...prev,
            durationSec: Math.max(prev.durationSec, nextRem),
            remainingSec: nextRem,
            endTimeMs: Date.now() + nextRem * 1000,
          };
        }
        const base = prev.status === 'paused' ? prev.remainingSec : prev.durationSec;
        const nextVal = Math.max(5, Math.min(3600, base + deltaSec));
        return {
          ...prev,
          durationSec: prev.status === 'paused' ? Math.max(prev.durationSec, nextVal) : nextVal,
          remainingSec: nextVal,
          status: prev.status === 'completed' ? 'idle' : prev.status,
        };
      });
    },
    [updateAndPersist],
  );

  const toggleMute = useCallback(() => {
    updateAndPersist((prev) => ({
      ...prev,
      muted: !prev.muted,
    }));
  }, [updateAndPersist]);

  return {
    timer,
    start,
    selectPreset,
    pause,
    resume,
    reset,
    skip,
    adjust,
    toggleMute,
  };
}
