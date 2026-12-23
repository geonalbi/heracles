import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { HeraclesMood } from '../../src/components/HeraclesLogo.ts';
import type { WorkoutSession } from '../../src/types/fitness.ts';
import {
  detectExercisePlateau,
  getExercise1RMTrend,
  getNextSetSuggestion,
  getRecommendedRestSec,
} from '../../src/utils/exerciseProgression.ts';
import { buildHeraclesLottie } from '../../src/utils/heraclesLottie.ts';
import { computeTwelveLabours } from '../../src/utils/twelveLabours.ts';
import {
  analyzeWorkoutDuration,
  applyWorkoutDuration,
  formatDurationMinutes,
  splitDurationMinutes,
} from '../../src/utils/workoutDuration.ts';
import {
  enqueueOfflineMutation,
  flushOfflineQueue,
  isRetryableOfflineError,
  readOfflineQueue,
} from '../../src/storage/offlineQueue.ts';

const ALL_MOODS: HeraclesMood[] = [
  'default',
  'smirk',
  'judge',
  'wink',
  'strain',
  'flex',
  'clockIt',
  'letsCook',
  'lockedIn',
  'aura',
  'sideEye',
  'nod',
  'warCry',
  'heartbreak',
  'beastMode',
  'salute',
  'peaceOut',
  'scholar',
  'loading',
];

function makeWorkout(overrides: Partial<WorkoutSession> = {}): WorkoutSession {
  const startedAt = overrides.startedAt ?? Date.now() - 60 * 60_000;
  return {
    id: overrides.id ?? 'w-1',
    title: overrides.title ?? 'Dawn Labour',
    startedAt,
    finishedAt: overrides.finishedAt === undefined ? startedAt + 55 * 60_000 : overrides.finishedAt,
    notes: overrides.notes,
    exercises: overrides.exercises ?? [],
  };
}

function hasExpressionKey(node: unknown): boolean {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node)) {
    return node.some((item) => hasExpressionKey(item));
  }
  const rec = node as Record<string, unknown>;
  if (typeof rec.x === 'string' && rec.x.includes('$bm_rt')) {
    return true;
  }
  return Object.values(rec).some((val) => hasExpressionKey(val));
}

describe('workoutDuration utilities', () => {
  it('formats minutes cleanly across short, exact hour, and multi-day durations', () => {
    assert.equal(formatDurationMinutes(45), '45m');
    assert.equal(formatDurationMinutes(60), '1h');
    assert.equal(formatDurationMinutes(65), '1h 05m');
    assert.equal(formatDurationMinutes(46 * 60 + 56), '46h 56m');
    assert.deepEqual(splitDurationMinutes(125), { hours: 2, minutes: 5 });
  });

  it('detects forgotten 46h marathon session and repairs timestamps inside bounds', () => {
    const start = Date.UTC(2026, 11, 18, 9, 0, 0);
    const forgottenEnd = start + (46 * 60 + 56) * 60_000;
    const workout = makeWorkout({
      startedAt: start,
      finishedAt: forgottenEnd,
      exercises: [
        {
          id: 'ex-1',
          exerciseId: 'barbell-bench',
          exerciseName: 'Barbell Bench Press',
          primaryMuscle: 'Chest',
          equipment: 'Barbell',
          sets: [
            { id: 's1', weightKg: 80, reps: 8, setType: 'normal', completed: true, completedAt: start + 10 * 60_000 },
            { id: 's2', weightKg: 85, reps: 6, setType: 'normal', completed: true, completedAt: start + 22 * 60_000 },
            { id: 's3', weightKg: 85, reps: 6, setType: 'normal', completed: true, completedAt: start + 38 * 60_000 },
          ],
        },
      ],
    });

    const analysis = analyzeWorkoutDuration(workout);
    assert.equal(analysis.isLikelyForgotten, true);
    assert.equal(analysis.reason, 'marathon_elapsed');
    assert.equal(analysis.source, 'set_timestamps');
    assert.ok(analysis.suggestedMinutes >= 35 && analysis.suggestedMinutes <= 50);

    const repaired = applyWorkoutDuration(workout, 45);
    assert.equal(repaired.startedAt, start);
    assert.equal(repaired.finishedAt, start + 45 * 60_000);
    assert.equal(analyzeWorkoutDuration(repaired).isLikelyForgotten, false);
  });

  it('does not flag a normal 55-minute workout', () => {
    const start = Date.UTC(2026, 11, 20, 10, 0, 0);
    const workout = makeWorkout({
      startedAt: start,
      finishedAt: start + 55 * 60_000,
      exercises: [
        {
          id: 'ex-1',
          exerciseId: 'sq',
          exerciseName: 'Back Squat',
          primaryMuscle: 'Quadriceps',
          equipment: 'Barbell',
          sets: [
            { id: 's1', weightKg: 100, reps: 5, setType: 'normal', completed: true, completedAt: start + 20 * 60_000 },
            { id: 's2', weightKg: 100, reps: 5, setType: 'normal', completed: true, completedAt: start + 48 * 60_000 },
          ],
        },
      ],
    });
    const analysis = analyzeWorkoutDuration(workout);
    assert.equal(analysis.isLikelyForgotten, false);
    assert.equal(analysis.reason, null);
  });
});

describe('exerciseProgression utilities', () => {
  it('recommends rest durations tailored to compound vs isolation lifts', () => {
    assert.equal(getRecommendedRestSec('Barbell Back Squat', 'Quadriceps', 'Barbell'), 180);
    assert.equal(getRecommendedRestSec('Barbell Bench Press', 'Chest', 'Barbell'), 150);
    assert.equal(getRecommendedRestSec('Cable Lateral Raise', 'Shoulders', 'Cable'), 90);
    assert.equal(getRecommendedRestSec('Plank Hold', 'Core', 'Bodyweight'), 60);
  });

  it('suggests progressive overload reps below 10 and weight bump at 10+', () => {
    const repBump = getNextSetSuggestion(
      { workoutDate: Date.now(), sets: [{ weightKg: 80, reps: 6 }] },
      0,
      'Barbell',
    );
    assert.deepEqual(repBump, { weightKg: 80, reps: 7, label: '80×7' });

    const weightBump = getNextSetSuggestion(
      { workoutDate: Date.now(), sets: [{ weightKg: 80, reps: 10 }] },
      0,
      'Barbell',
    );
    assert.deepEqual(weightBump, { weightKg: 82.5, reps: 10, label: '82.5×10' });
  });

  it('detects a 3-session plateau and computes 1RM sparkline points', () => {
    const now = Date.now();
    const sessions: WorkoutSession[] = [0, 1, 2].map((daysAgo) =>
      makeWorkout({
        id: `plat-${daysAgo}`,
        startedAt: now - daysAgo * 86_400_000 - 3600_000,
        finishedAt: now - daysAgo * 86_400_000,
        exercises: [
          {
            id: `e-${daysAgo}`,
            exerciseId: 'bench',
            exerciseName: 'Bench Press',
            primaryMuscle: 'Chest',
            equipment: 'Barbell',
            sets: [
              { id: `s-${daysAgo}`, weightKg: 100, reps: 5, setType: 'normal', completed: true },
            ],
          },
        ],
      }),
    );

    const plateau = detectExercisePlateau('bench', sessions);
    assert.deepEqual(plateau, { weightKg: 100, reps: 5, streak: 3 });

    const trend = getExercise1RMTrend('bench', sessions, 8);
    assert.equal(trend.length, 3);
    assert.ok(trend[0].est1rmKg > 115 && trend[0].est1rmKg < 118);
  });
});

describe('twelveLabours evaluation', () => {
  it('returns 12 locked labours for an empty logbook', () => {
    const result = computeTwelveLabours([]);
    assert.equal(result.labours.length, 12);
    assert.equal(result.unlockedCount, 0);
  });

  it('unlocks volume and set milestones from completed workouts', () => {
    const now = Date.now();
    const heavy = makeWorkout({
      id: 'heavy-1',
      startedAt: now - 7200_000,
      finishedAt: now,
      exercises: [
        {
          id: 'ex-1',
          exerciseId: 'dl',
          exerciseName: 'Deadlift',
          primaryMuscle: 'Back',
          equipment: 'Barbell',
          sets: Array.from({ length: 100 }, (_, i) => ({
            id: `s-${i}`,
            weightKg: 200,
            reps: 6,
            setType: 'normal' as const,
            completed: true,
          })),
        },
      ],
    });

    const result = computeTwelveLabours([heavy]);
    assert.ok(result.unlockedCount >= 2);
    assert.equal(result.labours.find((l) => l.id === 'nemean-lion')?.unlocked, true);
    assert.equal(result.labours.find((l) => l.id === 'lernaean-hydra')?.unlocked, true);
  });
});

describe('heraclesLottie rig invariants', () => {
  it('builds valid expression-free Lottie animations for all 19 moods with fixed round-ball eyeball', () => {
    for (const mood of ALL_MOODS) {
      const anim = buildHeraclesLottie(mood, {
        canvas: '#F4EFE6',
        ink: '#12100E',
        crimson: '#B81D2C',
        gold: '#C89B3C',
      }) as {
        v: string;
        w: number;
        h: number;
        layers: Array<{
          nm?: string;
          ks?: Record<string, { a?: number; k?: unknown }>;
          shapes?: Array<{
            nm?: string;
            it?: Array<{ ty?: string; ks?: { a?: number; k?: unknown }; s?: { k?: unknown }; p?: { k?: unknown } }>;
          }>;
        }>;
      };

      assert.equal(anim.w, 100, `mood ${mood} width must be 100`);
      assert.equal(anim.h, 100, `mood ${mood} height must be 100`);
      assert.ok(Array.isArray(anim.layers) && anim.layers.length >= 4, `mood ${mood} missing layers`);
      assert.equal(hasExpressionKey(anim), false, `mood ${mood} must contain zero Lottie expressions for LottieLight`);

      // Eyeball layer must strictly stay a static round 4x4 circle at (60.5, 42.2)
      const eyeLayer = anim.layers.find((l) => l.nm === 'Eyeball' || l.nm === 'Eye');
      if (eyeLayer?.shapes) {
        const ellipse = eyeLayer.shapes
          .flatMap((g) => g.it ?? [])
          .find((item) => item.ty === 'el');
        assert.ok(ellipse, `mood ${mood} Eyeball must remain an ellipse`);
        assert.deepEqual(ellipse.s?.k, [4, 4], `mood ${mood} Eyeball must stay 4x4 round ball`);
        assert.deepEqual(ellipse.p?.k, [60.5, 42.2], `mood ${mood} Eyeball position must stay fixed`);
      }

      // Shape keyframes in clockIt must not share mutated vertex/tangent array references
      if (mood === 'clockIt') {
        const seenArrays = new Set<object>();
        for (const layer of anim.layers) {
          for (const g of layer.shapes ?? []) {
            for (const item of g.it ?? []) {
              if (item.ty === 'sh' && item.ks?.a === 1 && Array.isArray(item.ks.k)) {
                for (const kf of item.ks.k as Array<{ s?: Array<{ v?: object; i?: object; o?: object }> }>) {
                  const shape = kf.s?.[0];
                  if (shape?.v && shape.i && shape.o) {
                    assert.equal(seenArrays.has(shape.v), false, 'clockIt keyframe v array must be deep-cloned');
                    assert.equal(seenArrays.has(shape.i), false, 'clockIt keyframe i array must be deep-cloned');
                    assert.equal(seenArrays.has(shape.o), false, 'clockIt keyframe o array must be deep-cloned');
                    seenArrays.add(shape.v);
                    seenArrays.add(shape.i);
                    seenArrays.add(shape.o);
                  }
                }
              }
            }
          }
        }
      }
    }
  });
});

describe('offlineQueue coalescing and error handling', () => {
  function installMockWindow() {
    const store = new Map<string, string>();
    const prevWindow = (globalThis as { window?: unknown }).window;
    const prevNavigator = (globalThis as { navigator?: unknown }).navigator;
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => {
            store.set(k, v);
          },
          removeItem: (k: string) => {
            store.delete(k);
          },
        },
      },
    });
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { onLine: true },
    });
    return () => {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        Object.defineProperty(globalThis, 'window', {
          configurable: true,
          value: prevWindow,
        });
      }
      if (prevNavigator === undefined) {
        delete (globalThis as { navigator?: unknown }).navigator;
      } else {
        Object.defineProperty(globalThis, 'navigator', {
          configurable: true,
          value: prevNavigator,
        });
      }
    };
  }

  it('classifies retryable vs permanent HTTP errors', () => {
    assert.equal(isRetryableOfflineError(new TypeError('Failed to fetch')), true);
    assert.equal(isRetryableOfflineError({ status: 503 }), true);
    assert.equal(isRetryableOfflineError({ status: 429 }), true);
    assert.equal(isRetryableOfflineError({ status: 408 }), true);
    assert.equal(isRetryableOfflineError({ status: 401 }), true);
    assert.equal(isRetryableOfflineError({ status: 400 }), false);
    assert.equal(isRetryableOfflineError({ status: 404 }), false);
    assert.equal(isRetryableOfflineError({ status: 409 }), false);
  });

  it('coalesces duplicate workout and custom exercise mutations by ID', () => {
    const restore = installMockWindow();
    try {
      const w1 = makeWorkout({ id: 'w-10', title: 'First' });
      const w1Updated = makeWorkout({ id: 'w-10', title: 'Updated' });
      enqueueOfflineMutation('u1', { kind: 'save_completed', session: w1 });
      enqueueOfflineMutation('u1', { kind: 'save_completed', session: w1Updated });
      assert.equal(readOfflineQueue('u1').length, 1);

      const ex = {
        id: 'ex-99',
        name: 'Incline Cable Fly',
        primaryMuscle: 'Chest' as const,
        equipment: 'Cable' as const,
        movementPattern: 'Isolation' as const,
        isCustom: true,
      };
      enqueueOfflineMutation('u1', { kind: 'save_exercise', exercise: ex });
      enqueueOfflineMutation('u1', {
        kind: 'update_exercise',
        exercise: { ...ex, name: 'Low-to-High Fly' },
      });
      enqueueOfflineMutation('u1', {
        kind: 'update_exercise',
        exercise: { ...ex, name: 'Final Fly' },
      });
      assert.equal(readOfflineQueue('u1').length, 3);

      enqueueOfflineMutation('u1', { kind: 'delete_exercise', exerciseId: 'ex-99' });
      const remaining = readOfflineQueue('u1');
      assert.equal(remaining.length, 2);
      assert.equal(remaining[1].kind, 'delete_exercise');
    } finally {
      restore();
    }
  });

  it('drops permanent 4xx errors without wedging subsequent mutations and keeps retryable errors', async () => {
    const restore = installMockWindow();
    try {
      enqueueOfflineMutation('u2', {
        kind: 'update_completed',
        session: makeWorkout({ id: 'bad-404' }),
      });
      enqueueOfflineMutation('u2', {
        kind: 'save_completed',
        session: makeWorkout({ id: 'good-1' }),
      });
      enqueueOfflineMutation('u2', {
        kind: 'save_completed',
        session: makeWorkout({ id: 'flaky-503' }),
      });
      enqueueOfflineMutation('u2', {
        kind: 'save_completed',
        session: makeWorkout({ id: 'after-503' }),
      });

      const result = await flushOfflineQueue('u2', async (mutation) => {
        if (mutation.kind === 'update_completed' && mutation.session.id === 'bad-404') {
          throw { status: 404, message: 'Not found' };
        }
        if (mutation.kind === 'save_completed' && mutation.session.id === 'flaky-503') {
          throw { status: 503, message: 'Service unavailable' };
        }
      });

      assert.deepEqual(result, { flushed: 1, remaining: 2, dropped: 1 });
      const queued = readOfflineQueue('u2');
      assert.equal(queued.length, 2);
      assert.equal(
        queued[0].kind === 'save_completed' ? queued[0].session.id : null,
        'flaky-503',
      );
    } finally {
      restore();
    }
  });
});
