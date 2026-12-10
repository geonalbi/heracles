import { generateMockWorkoutSimulation } from '../data/mockSimulationData';
import { SEED_EXERCISES } from '../data/seedExercises';
import type {
  ExerciseItem,
  RestTimerState,
  WorkoutSession,
} from '../types/fitness';

export interface FitnessRepository {
  readonly backend: 'indexeddb' | 'localstorage';
  init(): Promise<void>;
  getExercises(): Promise<ExerciseItem[]>;
  saveExercise(exercise: ExerciseItem): Promise<void>;
  deleteExercise(exerciseId: string): Promise<void>;
  getActiveWorkout(): Promise<WorkoutSession | null>;
  saveActiveWorkout(session: WorkoutSession | null): Promise<void>;
  getCompletedWorkouts(): Promise<WorkoutSession[]>;
  saveCompletedWorkout(session: WorkoutSession): Promise<void>;
  saveCompletedWorkoutsBatch(sessions: WorkoutSession[]): Promise<void>;
  deleteCompletedWorkout(workoutId: string): Promise<void>;
  clearDemoWorkouts(): Promise<void>;
  getRestTimerState(): Promise<RestTimerState | null>;
  saveRestTimerState(state: RestTimerState | null): Promise<void>;
}

export class StorageOperationError extends Error {
  readonly causeError?: unknown;

  constructor(message: string, causeError?: unknown) {
    super(message);
    this.name = 'StorageOperationError';
    this.causeError = causeError;
  }
}

const DB_NAME = 'ironlog_fitness_db';
const DB_VERSION = 1;
const STORE_EXERCISES = 'exercises';
const STORE_WORKOUTS = 'workouts';
const STORE_APP_STATE = 'app_state';

const KEY_ACTIVE_WORKOUT = 'active_workout';
const KEY_REST_TIMER = 'rest_timer';
const KEY_SEEDED = 'seeded_exercises_v1';
const KEY_DEMO_SEEDED = 'seeded_demo_simulation_v1';

interface AppStateRecord {
  key: string;
  value: unknown;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () =>
      reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

function sortExercises(list: ExerciseItem[]): ExerciseItem[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

function sortWorkoutsNewestFirst(list: WorkoutSession[]): WorkoutSession[] {
  return [...list].sort(
    (a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt),
  );
}

export class IndexedDbFitnessRepository implements FitnessRepository {
  readonly backend = 'indexeddb' as const;
  private dbPromise: Promise<IDBDatabase> | null = null;

  private openDatabase(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      return Promise.reject(
        new StorageOperationError('IndexedDB is not supported in this browser.'),
      );
    }

    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      try {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_EXERCISES)) {
            db.createObjectStore(STORE_EXERCISES, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(STORE_WORKOUTS)) {
            db.createObjectStore(STORE_WORKOUTS, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(STORE_APP_STATE)) {
            db.createObjectStore(STORE_APP_STATE, { keyPath: 'key' });
          }
        };

        request.onsuccess = () => {
          const db = request.result;
          db.onversionchange = () => {
            db.close();
            this.dbPromise = null;
          };
          resolve(db);
        };

        request.onerror = () => {
          this.dbPromise = null;
          reject(
            new StorageOperationError(
              'Could not open local workout database.',
              request.error,
            ),
          );
        };

        request.onblocked = () => {
          this.dbPromise = null;
          reject(
            new StorageOperationError(
              'Local database upgrade is blocked by another open tab.',
            ),
          );
        };
      } catch (err) {
        this.dbPromise = null;
        reject(
          new StorageOperationError(
            'Unable to access browser IndexedDB storage.',
            err,
          ),
        );
      }
    });

    return this.dbPromise;
  }

  async init(): Promise<void> {
    const db = await this.openDatabase();
    try {
      const readTx = db.transaction(
        [STORE_APP_STATE, STORE_EXERCISES, STORE_WORKOUTS],
        'readonly',
      );
      const seededRecord = (await requestToPromise(
        readTx.objectStore(STORE_APP_STATE).get(KEY_SEEDED),
      )) as AppStateRecord | undefined;
      const demoSeededRecord = (await requestToPromise(
        readTx.objectStore(STORE_APP_STATE).get(KEY_DEMO_SEEDED),
      )) as AppStateRecord | undefined;
      const existingExerciseCount = await requestToPromise(
        readTx.objectStore(STORE_EXERCISES).count(),
      );
      const existingWorkoutCount = await requestToPromise(
        readTx.objectStore(STORE_WORKOUTS).count(),
      );
      await transactionDone(readTx);

      const needExercises =
        seededRecord?.value !== true || existingExerciseCount === 0;
      const needDemoSeed =
        demoSeededRecord?.value !== true && existingWorkoutCount === 0;

      if (!needExercises && !needDemoSeed) {
        return;
      }

      const writeTx = db.transaction(
        [STORE_EXERCISES, STORE_WORKOUTS, STORE_APP_STATE],
        'readwrite',
      );

      if (needExercises) {
        const exerciseStore = writeTx.objectStore(STORE_EXERCISES);
        for (const item of SEED_EXERCISES) {
          const existing = await requestToPromise(exerciseStore.get(item.id));
          if (!existing) {
            exerciseStore.put(item);
          }
        }
        writeTx.objectStore(STORE_APP_STATE).put({ key: KEY_SEEDED, value: true });
      }

      if (needDemoSeed) {
        const workoutStore = writeTx.objectStore(STORE_WORKOUTS);
        const demoSessions = generateMockWorkoutSimulation();
        for (const session of demoSessions) {
          workoutStore.put(session);
        }
        writeTx
          .objectStore(STORE_APP_STATE)
          .put({ key: KEY_DEMO_SEEDED, value: true });
      }

      await transactionDone(writeTx);
    } catch (err) {
      throw new StorageOperationError(
        'Failed to initialize exercise catalog in local database.',
        err,
      );
    }
  }

  async getExercises(): Promise<ExerciseItem[]> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction(STORE_EXERCISES, 'readonly');
      const items = (await requestToPromise(
        tx.objectStore(STORE_EXERCISES).getAll(),
      )) as ExerciseItem[];
      await transactionDone(tx);
      return sortExercises(items);
    } catch (err) {
      throw new StorageOperationError('Failed to load exercises from storage.', err);
    }
  }

  async saveExercise(exercise: ExerciseItem): Promise<void> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction(STORE_EXERCISES, 'readwrite');
      tx.objectStore(STORE_EXERCISES).put(exercise);
      await transactionDone(tx);
    } catch (err) {
      throw new StorageOperationError('Failed to save exercise to storage.', err);
    }
  }

  async deleteExercise(exerciseId: string): Promise<void> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction(STORE_EXERCISES, 'readwrite');
      tx.objectStore(STORE_EXERCISES).delete(exerciseId);
      await transactionDone(tx);
    } catch (err) {
      throw new StorageOperationError('Failed to delete exercise from storage.', err);
    }
  }

  async getActiveWorkout(): Promise<WorkoutSession | null> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction(STORE_APP_STATE, 'readonly');
      const record = (await requestToPromise(
        tx.objectStore(STORE_APP_STATE).get(KEY_ACTIVE_WORKOUT),
      )) as AppStateRecord | undefined;
      await transactionDone(tx);
      return (record?.value as WorkoutSession | undefined) ?? null;
    } catch (err) {
      throw new StorageOperationError(
        'Failed to restore active workout session.',
        err,
      );
    }
  }

  async saveActiveWorkout(session: WorkoutSession | null): Promise<void> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction(STORE_APP_STATE, 'readwrite');
      const store = tx.objectStore(STORE_APP_STATE);
      if (session === null) {
        store.delete(KEY_ACTIVE_WORKOUT);
      } else {
        store.put({ key: KEY_ACTIVE_WORKOUT, value: session });
      }
      await transactionDone(tx);
    } catch (err) {
      throw new StorageOperationError(
        'Could not persist active workout changes. Your session stays in memory.',
        err,
      );
    }
  }

  async getCompletedWorkouts(): Promise<WorkoutSession[]> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction(STORE_WORKOUTS, 'readonly');
      const workouts = (await requestToPromise(
        tx.objectStore(STORE_WORKOUTS).getAll(),
      )) as WorkoutSession[];
      await transactionDone(tx);
      return sortWorkoutsNewestFirst(workouts);
    } catch (err) {
      throw new StorageOperationError(
        'Failed to load completed workouts from storage.',
        err,
      );
    }
  }

  async saveCompletedWorkout(session: WorkoutSession): Promise<void> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction(STORE_WORKOUTS, 'readwrite');
      tx.objectStore(STORE_WORKOUTS).put(session);
      await transactionDone(tx);
    } catch (err) {
      throw new StorageOperationError(
        'Failed to save completed workout to history.',
        err,
      );
    }
  }

  async saveCompletedWorkoutsBatch(sessions: WorkoutSession[]): Promise<void> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction([STORE_WORKOUTS, STORE_APP_STATE], 'readwrite');
      const store = tx.objectStore(STORE_WORKOUTS);
      for (const session of sessions) {
        store.put(session);
      }
      tx.objectStore(STORE_APP_STATE).put({ key: KEY_DEMO_SEEDED, value: true });
      await transactionDone(tx);
    } catch (err) {
      throw new StorageOperationError(
        'Failed to save simulated workouts to storage.',
        err,
      );
    }
  }

  async deleteCompletedWorkout(workoutId: string): Promise<void> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction(STORE_WORKOUTS, 'readwrite');
      tx.objectStore(STORE_WORKOUTS).delete(workoutId);
      await transactionDone(tx);
    } catch (err) {
      throw new StorageOperationError(
        'Failed to delete workout from history.',
        err,
      );
    }
  }

  async clearDemoWorkouts(): Promise<void> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction([STORE_WORKOUTS, STORE_APP_STATE], 'readwrite');
      const store = tx.objectStore(STORE_WORKOUTS);
      const all = (await requestToPromise(store.getAll())) as WorkoutSession[];
      for (const item of all) {
        if (item.isDemo) {
          store.delete(item.id);
        }
      }
      tx.objectStore(STORE_APP_STATE).put({ key: KEY_DEMO_SEEDED, value: true });
      await transactionDone(tx);
    } catch (err) {
      throw new StorageOperationError(
        'Failed to clear demo workouts from storage.',
        err,
      );
    }
  }

  async getRestTimerState(): Promise<RestTimerState | null> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction(STORE_APP_STATE, 'readonly');
      const record = (await requestToPromise(
        tx.objectStore(STORE_APP_STATE).get(KEY_REST_TIMER),
      )) as AppStateRecord | undefined;
      await transactionDone(tx);
      return (record?.value as RestTimerState | undefined) ?? null;
    } catch (err) {
      throw new StorageOperationError('Failed to restore rest timer state.', err);
    }
  }

  async saveRestTimerState(state: RestTimerState | null): Promise<void> {
    const db = await this.openDatabase();
    try {
      const tx = db.transaction(STORE_APP_STATE, 'readwrite');
      const store = tx.objectStore(STORE_APP_STATE);
      if (state === null) {
        store.delete(KEY_REST_TIMER);
      } else {
        store.put({ key: KEY_REST_TIMER, value: state });
      }
      await transactionDone(tx);
    } catch (err) {
      throw new StorageOperationError('Failed to persist rest timer state.', err);
    }
  }
}

const LS_PREFIX = 'ironlog_v1_';

/**
 * Fallback repository backed by localStorage when IndexedDB is unavailable
 * (e.g. strict privacy modes or restricted WebViews).
 */
export class LocalStorageFitnessRepository implements FitnessRepository {
  readonly backend = 'localstorage' as const;

  private readJson<T>(key: string, fallback: T): T {
    try {
      const raw = window.localStorage.getItem(LS_PREFIX + key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch (err) {
      throw new StorageOperationError(
        `Failed to read "${key}" from browser storage.`,
        err,
      );
    }
  }

  private writeJson(key: string, value: unknown): void {
    try {
      if (value === null) {
        window.localStorage.removeItem(LS_PREFIX + key);
      } else {
        window.localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
      }
    } catch (err) {
      throw new StorageOperationError(
        'Could not save data to browser storage (quota exceeded or blocked).',
        err,
      );
    }
  }

  async init(): Promise<void> {
    const seeded = this.readJson<boolean>(KEY_SEEDED, false);
    const existing = this.readJson<ExerciseItem[]>(STORE_EXERCISES, []);
    if (!seeded || existing.length === 0) {
      const byId = new Map<string, ExerciseItem>();
      for (const item of SEED_EXERCISES) byId.set(item.id, item);
      for (const item of existing) byId.set(item.id, item);
      this.writeJson(STORE_EXERCISES, Array.from(byId.values()));
      this.writeJson(KEY_SEEDED, true);
    }

    const demoSeeded = this.readJson<boolean>(KEY_DEMO_SEEDED, false);
    const existingWorkouts = this.readJson<WorkoutSession[]>(STORE_WORKOUTS, []);
    if (!demoSeeded && existingWorkouts.length === 0) {
      const demoSessions = generateMockWorkoutSimulation();
      this.writeJson(STORE_WORKOUTS, demoSessions);
      this.writeJson(KEY_DEMO_SEEDED, true);
    }
  }

  async getExercises(): Promise<ExerciseItem[]> {
    return sortExercises(this.readJson<ExerciseItem[]>(STORE_EXERCISES, []));
  }

  async saveExercise(exercise: ExerciseItem): Promise<void> {
    const current = this.readJson<ExerciseItem[]>(STORE_EXERCISES, []);
    const next = current.filter((e) => e.id !== exercise.id);
    next.push(exercise);
    this.writeJson(STORE_EXERCISES, next);
  }

  async deleteExercise(exerciseId: string): Promise<void> {
    const current = this.readJson<ExerciseItem[]>(STORE_EXERCISES, []);
    this.writeJson(
      STORE_EXERCISES,
      current.filter((e) => e.id !== exerciseId),
    );
  }

  async getActiveWorkout(): Promise<WorkoutSession | null> {
    return this.readJson<WorkoutSession | null>(KEY_ACTIVE_WORKOUT, null);
  }

  async saveActiveWorkout(session: WorkoutSession | null): Promise<void> {
    this.writeJson(KEY_ACTIVE_WORKOUT, session);
  }

  async getCompletedWorkouts(): Promise<WorkoutSession[]> {
    return sortWorkoutsNewestFirst(
      this.readJson<WorkoutSession[]>(STORE_WORKOUTS, []),
    );
  }

  async saveCompletedWorkout(session: WorkoutSession): Promise<void> {
    const current = this.readJson<WorkoutSession[]>(STORE_WORKOUTS, []);
    const next = current.filter((w) => w.id !== session.id);
    next.push(session);
    this.writeJson(STORE_WORKOUTS, next);
  }

  async saveCompletedWorkoutsBatch(sessions: WorkoutSession[]): Promise<void> {
    const current = this.readJson<WorkoutSession[]>(STORE_WORKOUTS, []);
    const byId = new Map<string, WorkoutSession>();
    for (const item of current) byId.set(item.id, item);
    for (const item of sessions) byId.set(item.id, item);
    this.writeJson(STORE_WORKOUTS, Array.from(byId.values()));
    this.writeJson(KEY_DEMO_SEEDED, true);
  }

  async deleteCompletedWorkout(workoutId: string): Promise<void> {
    const current = this.readJson<WorkoutSession[]>(STORE_WORKOUTS, []);
    this.writeJson(
      STORE_WORKOUTS,
      current.filter((w) => w.id !== workoutId),
    );
  }

  async clearDemoWorkouts(): Promise<void> {
    const current = this.readJson<WorkoutSession[]>(STORE_WORKOUTS, []);
    this.writeJson(
      STORE_WORKOUTS,
      current.filter((w) => !w.isDemo),
    );
    this.writeJson(KEY_DEMO_SEEDED, true);
  }

  async getRestTimerState(): Promise<RestTimerState | null> {
    return this.readJson<RestTimerState | null>(KEY_REST_TIMER, null);
  }

  async saveRestTimerState(state: RestTimerState | null): Promise<void> {
    this.writeJson(KEY_REST_TIMER, state);
  }
}

/**
 * Bootstraps IndexedDB first, transparently falling back to localStorage
 * if IndexedDB fails to open or initialize.
 */
export async function createFitnessRepository(): Promise<{
  repository: FitnessRepository;
  warning: string | null;
}> {
  const idbRepo = new IndexedDbFitnessRepository();
  try {
    await idbRepo.init();
    return { repository: idbRepo, warning: null };
  } catch {
    const lsRepo = new LocalStorageFitnessRepository();
    try {
      await lsRepo.init();
      return {
        repository: lsRepo,
        warning:
          'IndexedDB was unavailable; using browser local storage fallback instead.',
      };
    } catch (fallbackErr) {
      throw new StorageOperationError(
        'Local storage is unavailable. Changes cannot be persisted in this browser session.',
        fallbackErr,
      );
    }
  }
}
