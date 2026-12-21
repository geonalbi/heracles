import {
  LogIn,
  LogOut,
  ShieldCheck,
  Timer,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentType, SVGProps } from 'react';
import { heraclesApi } from './api/heraclesApi';
import { AppSplashScreen } from './components/AppSplashScreen';
import { ErrorBanner } from './components/ErrorBanner';
import {
  AtlasAstrolabeIcon,
  CarvedSteleIcon,
  DoricCodexIcon,
  ForgedAnvilIcon,
  PantheonHelmIcon,
} from './components/HeraclesIcons';
import {
  HeraclesEmoteToast,
  type EmoteToastTone,
  type HeraclesEmoteNotice,
} from './components/HeraclesEmoteToast';
import { HeraclesLogo, type HeraclesMood } from './components/HeraclesLogo';
import { OracleRoastModal } from './components/OracleRoastModal';
import { ThemeModeSwitcher } from './components/ThemeModeSwitcher';
import { UserAvatar } from './components/UserAvatar';
import { SEED_EXERCISES } from './data/seedExercises';
import { AgoraHubView } from './features/agora/AgoraHubView';
import { ExerciseCatalogView } from './features/exercises/ExerciseCatalogView';
import { OnboardingWizardView } from './features/onboarding/OnboardingWizardView';
import { WelcomeGateView } from './features/onboarding/WelcomeGateView';
import { ReportsView } from './features/reports/ReportsView';
import { ActiveWorkoutView } from './features/workouts/ActiveWorkoutView';
import {
  LabourVictoryModal,
  type LabourVictoryData,
} from './features/workouts/LabourVictoryModal';
import { RestTimerSheet } from './features/workouts/RestTimerSheet';
import { StelePosterModal } from './features/workouts/StelePosterModal';
import { useRestTimer } from './features/workouts/useRestTimer';
import { WorkoutHistoryView } from './features/workouts/WorkoutHistoryView';
import {
  createFitnessRepository,
  type FitnessRepository,
} from './storage/fitnessRepository';
import type {
  AgoraSubTab,
  OAuthProviderMeta,
  SessionItem,
  SystemStats,
  UserAccount,
} from './types/auth';
import type {
  AppTab,
  ExerciseItem,
  MuscleGroup,
  RestTimerState,
  WarScroll,
  WorkoutExercise,
  WorkoutSession,
} from './types/fitness';
import {
  playForgeSound,
  setForgeSoundEnabled,
  useForgeSoundEnabled,
} from './utils/forgeAudio';
import {
  generateChampionTitle,
  generateWorkoutTitle,
  isDefaultWorkoutTitle,
} from './utils/mythicTitles';
import {
  buildOracleRedemptionScroll,
  evaluateOracleRoast,
  hasDismissedDailyRoast,
  markDailyRoastDismissed,
  type OracleRoast,
} from './utils/oracleRoast';
import { evaluateSessionPRs } from './utils/personalRecords';
import {
  applyThemeToDocument,
  loadSavedTheme,
  saveTheme,
  type ThemeMode,
} from './utils/theme';
import { applyWorkoutDuration } from './utils/workoutDuration';
import {
  buildLastPerformanceMap,
  calculateWorkoutVolume,
  createId,
  formatTimerSeconds,
  sanitizeWorkoutForFinish,
} from './utils/workoutMath';

function createDefaultWorkoutTitle(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Dawn Labour';
  if (hour < 17) return 'Zenith Labour';
  return 'Dusk Labour';
}

function buildWorkoutExercise(exercise: ExerciseItem): WorkoutExercise {
  return {
    id: createId('wex'),
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    primaryMuscle: exercise.primaryMuscle,
    equipment: exercise.equipment,
    sets: [
      {
        id: createId('set'),
        weightKg: null,
        reps: null,
        setType: 'normal',
        completed: false,
      },
    ],
  };
}

function mergeSeedAndCustomExercises(custom: ExerciseItem[]): ExerciseItem[] {
  const byId = new Map<string, ExerciseItem>();
  for (const ex of SEED_EXERCISES) byId.set(ex.id, ex);
  for (const ex of custom) byId.set(ex.id, ex);
  return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
}

interface BannerMessage {
  text: string;
  tone: 'error' | 'warning';
}

const NAV_STATIONS: Array<{
  id: AppTab;
  code: string;
  roman: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}> = [
  { id: 'workout', code: '01', roman: 'I', label: 'Labour', Icon: ForgedAnvilIcon },
  { id: 'exercises', code: '02', roman: 'II', label: 'Codex', Icon: DoricCodexIcon },
  { id: 'history', code: '03', roman: 'III', label: 'Stele', Icon: CarvedSteleIcon },
  { id: 'reports', code: '04', roman: 'IV', label: 'Atlas', Icon: AtlasAstrolabeIcon },
  { id: 'agora', code: '05', roman: 'V', label: 'Agora', Icon: PantheonHelmIcon },
];

const GUEST_SESSION_KEY = 'heracles_guest_session_active';

function readGuestSessionFlag(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(GUEST_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function writeGuestSessionFlag(active: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (active) {
      window.sessionStorage.setItem(GUEST_SESSION_KEY, '1');
    } else {
      window.sessionStorage.removeItem(GUEST_SESSION_KEY);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export default function App() {
  const repoRef = useRef<FitnessRepository | null>(null);

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadSavedTheme());
  const forgeSoundEnabled = useForgeSoundEnabled();
  const [tab, setTab] = useState<AppTab>('workout');
  const [navSparkTab, setNavSparkTab] = useState<AppTab | null>(null);
  const [agoraSubTab, setAgoraSubTab] = useState<AgoraSubTab>('account');
  const [loading, setLoading] = useState(true);
  const [splashMinElapsed, setSplashMinElapsed] = useState(false);
  const [splashDismissed, setSplashDismissed] = useState(false);
  const [guestMode, setGuestMode] = useState<boolean>(() => readGuestSessionFlag());
  const [banner, setBanner] = useState<BannerMessage | null>(null);
  const [emoteNotice, setEmoteNotice] = useState<HeraclesEmoteNotice | null>(null);
  const emoteTimerRef = useRef<number | null>(null);
  const emoteSeqRef = useRef(0);

  const dismissEmote = useCallback(() => {
    if (emoteTimerRef.current !== null) {
      window.clearTimeout(emoteTimerRef.current);
      emoteTimerRef.current = null;
    }
    setEmoteNotice(null);
  }, []);

  const triggerEmote = useCallback(
    (
      mood: HeraclesMood,
      kicker: string,
      title: string,
      subtitle?: string,
      tone: EmoteToastTone = 'neutral',
      durationMs = 2800,
    ) => {
      if (emoteTimerRef.current !== null) {
        window.clearTimeout(emoteTimerRef.current);
      }
      emoteSeqRef.current += 1;
      setEmoteNotice({
        id: emoteSeqRef.current,
        mood,
        kicker,
        title,
        subtitle,
        tone,
      });
      emoteTimerRef.current = window.setTimeout(() => {
        setEmoteNotice(null);
        emoteTimerRef.current = null;
      }, durationMs);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (emoteTimerRef.current !== null) {
        window.clearTimeout(emoteTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const minDurationMs = prefersReduced ? 220 : 1150;
    const timer = window.setTimeout(() => {
      setSplashMinElapsed(true);
    }, minDurationMs);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (loading || !splashMinElapsed || splashDismissed) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const exitMs = prefersReduced ? 40 : 320;
    const timer = window.setTimeout(() => {
      setSplashDismissed(true);
    }, exitMs);
    return () => window.clearTimeout(timer);
  }, [loading, splashMinElapsed, splashDismissed]);

  const handleToggleForgeSound = useCallback(() => {
    const next = !forgeSoundEnabled;
    setForgeSoundEnabled(next);
    if (next) {
      playForgeSound('ironTap', { force: true });
    }
  }, [forgeSoundEnabled]);

  // Auth, Pantheon & Admin Oracle state
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [oauthProviders, setOAuthProviders] = useState<OAuthProviderMeta[]>([]);
  const [systemStats, setSystemStats] = useState<SystemStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [mythicAiConfigured, setMythicAiConfigured] = useState(false);

  const currentUserRef = useRef<UserAccount | null>(null);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    applyThemeToDocument(themeMode);
  }, [themeMode]);

  const handleChangeTheme = useCallback((next: ThemeMode) => {
    setThemeMode(next);
    saveTheme(next);
  }, []);

  const [exercises, setExercises] = useState<ExerciseItem[]>(SEED_EXERCISES);
  const [activeWorkout, setActiveWorkout] = useState<WorkoutSession | null>(null);
  const [completedWorkouts, setCompletedWorkouts] = useState<WorkoutSession[]>([]);
  const [initialTimerState, setInitialTimerState] = useState<RestTimerState | null>(
    null,
  );
  const [restSheetOpen, setRestSheetOpen] = useState(false);
  const [roastDismissed, setRoastDismissed] = useState(false);
  const [victoryData, setVictoryData] = useState<LabourVictoryData | null>(null);
  const [victoryPosterWorkout, setVictoryPosterWorkout] =
    useState<WorkoutSession | null>(null);

  const reportError = useCallback((err: unknown, fallbackMessage: string) => {
    const message =
      err instanceof Error && err.message ? err.message : fallbackMessage;
    setBanner({ text: message, tone: 'error' });
  }, []);

  const refreshSystemStats = useCallback(async (forceAdmin = false) => {
    if (!forceAdmin && currentUserRef.current?.role !== 'admin') {
      return;
    }
    setStatsLoading(true);
    try {
      const stats = await heraclesApi.getSystemStats();
      setSystemStats(stats);
      setOAuthProviders(stats.providers);
    } catch {
      // Admin stats unavailable or server offline
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadLocalTrainingData = useCallback(async (repo: FitnessRepository) => {
    const [loadedExercises, loadedActive, loadedHistory, loadedTimer, publicCodex] =
      await Promise.all([
        repo.getExercises(),
        repo.getActiveWorkout(),
        repo.getCompletedWorkouts(),
        repo.getRestTimerState(),
        heraclesApi.getPublicCodex().catch(() => ({ customExercises: [] as ExerciseItem[] })),
      ]);

    const localCustoms = loadedExercises.filter((e) => e.isCustom);
    const mergedCustoms = [...publicCodex.customExercises, ...localCustoms];
    setExercises(mergeSeedAndCustomExercises(mergedCustoms));
    setActiveWorkout(loadedActive);
    setCompletedWorkouts(loadedHistory);
    if (loadedTimer) {
      setInitialTimerState(loadedTimer);
    }
    return { loadedActive };
  }, []);

  const loadUserTrainingData = useCallback(async () => {
    const state = await heraclesApi.getTrainingState();
    setExercises(mergeSeedAndCustomExercises(state.customExercises));
    setActiveWorkout(state.activeWorkout);
    setCompletedWorkouts(state.completedWorkouts);
    return { loadedActive: state.activeWorkout };
  }, []);

  const persistRestTimer = useCallback(
    (state: RestTimerState) => {
      const repo = repoRef.current;
      if (!repo) return;
      void repo.saveRestTimerState(state).catch((err) => {
        reportError(err, 'Failed to save rest timer state locally.');
      });
    },
    [reportError],
  );

  const {
    timer: restTimer,
    start: startRestTimer,
    selectPreset: selectRestPreset,
    pause: pauseRestTimer,
    resume: resumeRestTimer,
    reset: resetRestTimer,
    skip: skipRestTimer,
    adjust: adjustRestTimer,
    toggleMute: toggleRestMute,
  } = useRestTimer(initialTimerState, persistRestTimer);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        // Check OAuth redirect query params
        const searchParams = new URLSearchParams(window.location.search);
        const authStatus = searchParams.get('auth');
        const authMessage = searchParams.get('message');
        if (authStatus === 'oauth_error') {
          setBanner({
            text: authMessage || 'OAuth sign-in did not complete.',
            tone: 'error',
          });
          setTab('agora');
          setAgoraSubTab('account');
          window.history.replaceState({}, '', window.location.pathname);
        } else if (authStatus === 'oauth_success') {
          setTab('workout');
          window.history.replaceState({}, '', window.location.pathname);
        }

        const [repoResult, meResult, providersResult] = await Promise.all([
          createFitnessRepository(),
          heraclesApi.getMe().catch(() => null),
          heraclesApi.getOAuthProviders().catch(() => null),
        ]);

        if (cancelled) return;
        repoRef.current = repoResult.repository;

        if (repoResult.warning) {
          setBanner({ text: repoResult.warning, tone: 'warning' });
        }

        if (providersResult) {
          setOAuthProviders(providersResult.providers);
        }

        if (meResult) {
          setMythicAiConfigured(Boolean(meResult.mythicAiConfigured));
        }

        if (meResult?.authenticated && meResult.user) {
          setCurrentUser(meResult.user);
          setSessions(meResult.sessions);
          writeGuestSessionFlag(false);
          setGuestMode(false);
          if (meResult.user.role === 'admin') {
            void heraclesApi
              .getSystemStats()
              .then((stats) => {
                if (!cancelled) {
                  setSystemStats(stats);
                  setOAuthProviders(stats.providers);
                }
              })
              .catch(() => undefined);
          }
          await loadUserTrainingData();
          if (!cancelled && authStatus !== 'oauth_error') {
            setTab('workout');
          }
          const loadedTimer = await repoResult.repository.getRestTimerState();
          if (!cancelled && loadedTimer) {
            setInitialTimerState(loadedTimer);
          }
        } else {
          await loadLocalTrainingData(repoResult.repository);
          if (!cancelled && authStatus !== 'oauth_error') {
            setTab('workout');
          }
        }
      } catch (err) {
        if (!cancelled) {
          reportError(
            err,
            'Local storage could not be initialized. Using temporary in-memory session.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [loadLocalTrainingData, loadUserTrainingData, reportError]);

  const handleAuthenticated = useCallback(
    (user: UserAccount, nextSessions: SessionItem[]) => {
      setCurrentUser(user);
      setSessions(nextSessions);
      writeGuestSessionFlag(false);
      setGuestMode(false);
      setBanner(null);
      setTab('workout');
      triggerEmote(
        'salute',
        'Welcome Back',
        `Hail, ${user.displayName}!`,
        'The Forge is lit and awaiting your iron.',
        'gold',
        2900,
      );
      if (user.role === 'admin') {
        void refreshSystemStats(true);
      } else {
        setSystemStats(null);
      }
      void loadUserTrainingData().catch((err) => {
        reportError(err, 'Could not load your training records from database.');
      });
    },
    [loadUserTrainingData, refreshSystemStats, reportError, triggerEmote],
  );

  const handleOnboardingCompleted = useCallback(
    (updatedUser: UserAccount) => {
      setCurrentUser(updatedUser);
      setTab('workout');
      triggerEmote(
        'salute',
        'Champion Forged',
        `Welcome, ${updatedUser.displayName}!`,
        'Your XII Labours begin now.',
        'gold',
        3000,
      );
    },
    [triggerEmote],
  );

  const handleContinueAsGuest = useCallback(() => {
    writeGuestSessionFlag(true);
    setGuestMode(true);
    setTab('workout');
  }, []);

  const handleReturnToGate = useCallback(() => {
    playForgeSound('nav');
    writeGuestSessionFlag(false);
    setGuestMode(false);
  }, []);

  const handleLoggedOut = useCallback(() => {
    setCurrentUser(null);
    setSessions([]);
    setSystemStats(null);
    writeGuestSessionFlag(false);
    setGuestMode(false);
    setAgoraSubTab('account');
    setTab('workout');
    triggerEmote(
      'peaceOut',
      'Signed Out',
      'Until Next Labour',
      'Rest well, Champion. Your Stele stays carved.',
      'neutral',
      2900,
    );
    const repo = repoRef.current;
    if (repo) {
      void loadLocalTrainingData(repo);
    } else {
      setActiveWorkout(null);
      setCompletedWorkouts([]);
      setExercises(SEED_EXERCISES);
    }
  }, [loadLocalTrainingData, triggerEmote]);

  const handleQuickSignOut = useCallback(async () => {
    try {
      await heraclesApi.logout();
    } catch {
      // ignore network error and clear client state
    }
    handleLoggedOut();
  }, [handleLoggedOut]);

  const lastPerformanceMap = useMemo(
    () => buildLastPerformanceMap(completedWorkouts),
    [completedWorkouts],
  );

  const persistActiveWorkout = useCallback(
    (session: WorkoutSession | null) => {
      if (currentUserRef.current) {
        void heraclesApi.saveActiveWorkout(session).catch((err) => {
          reportError(err, 'Could not sync active labour to database.');
        });
        return;
      }
      const repo = repoRef.current;
      if (!repo) return;
      void repo.saveActiveWorkout(session).catch((err) => {
        reportError(
          err,
          'Could not save active workout to local storage. Changes stay in memory.',
        );
      });
    },
    [reportError],
  );

  const championGender = currentUser?.gender ?? 'neutral';
  const championEpithet = useMemo(
    () => generateChampionTitle(completedWorkouts, 0, championGender).title,
    [completedWorkouts, championGender],
  );

  const handleStartWorkout = useCallback(
    (initialExercises: ExerciseItem[] = []) => {
      const newSession: WorkoutSession = {
        id: createId('workout'),
        title: createDefaultWorkoutTitle(),
        startedAt: Date.now(),
        finishedAt: null,
        exercises: initialExercises.map(buildWorkoutExercise),
      };
      setActiveWorkout(newSession);
      persistActiveWorkout(newSession);
      setTab('workout');
      triggerEmote(
        'warCry',
        'New Labour Begins',
        'Lock In, Champion!',
        'Load the bar and carve your next Stele.',
        'crimson',
        2600,
      );
    },
    [persistActiveWorkout, triggerEmote],
  );

  const handleStartFromScroll = useCallback(
    (scroll: WarScroll) => {
      const workoutExercises: WorkoutExercise[] = scroll.exercises.map((item) => ({
        id: createId('wex'),
        exerciseId: item.exerciseId,
        exerciseName: item.exerciseName,
        primaryMuscle: item.primaryMuscle,
        equipment: item.equipment,
        sets: Array.from({ length: Math.max(1, Math.min(8, item.targetSets)) }, () => ({
          id: createId('set'),
          weightKg: null,
          reps: null,
          setType: 'normal' as const,
          completed: false,
        })),
      }));

      const newSession: WorkoutSession = {
        id: createId('workout'),
        title: scroll.name,
        startedAt: Date.now(),
        finishedAt: null,
        exercises: workoutExercises,
      };
      setActiveWorkout(newSession);
      persistActiveWorkout(newSession);
      setTab('workout');
      triggerEmote(
        'letsCook',
        "Let's Cook",
        scroll.name,
        'Chef Heracles is in the kitchen — fire up the iron.',
        'gold',
        2900,
      );
    },
    [persistActiveWorkout, triggerEmote],
  );

  const handleStartMuscleLabour = useCallback(
    (muscle: MuscleGroup) => {
      const matching = exercises.filter((ex) => ex.primaryMuscle === muscle);
      const preferred = [...matching].sort((a, b) => {
        const aDone = lastPerformanceMap.has(a.id) ? 1 : 0;
        const bDone = lastPerformanceMap.has(b.id) ? 1 : 0;
        return bDone - aDone;
      });
      const picked = preferred.slice(0, 4);
      const workoutExercises: WorkoutExercise[] = picked.map((ex) => ({
        id: createId('wex'),
        exerciseId: ex.id,
        exerciseName: ex.name,
        primaryMuscle: ex.primaryMuscle,
        equipment: ex.equipment,
        sets: Array.from({ length: 3 }, () => ({
          id: createId('set'),
          weightKg: null,
          reps: null,
          setType: 'normal' as const,
          completed: false,
        })),
      }));

      const newSession: WorkoutSession = {
        id: createId('workout'),
        title: createDefaultWorkoutTitle(),
        startedAt: Date.now(),
        finishedAt: null,
        exercises: workoutExercises,
      };
      setActiveWorkout(newSession);
      persistActiveWorkout(newSession);
      setTab('workout');
    },
    [exercises, lastPerformanceMap, persistActiveWorkout],
  );

  const handleProveOracleWrong = useCallback(
    (roast: OracleRoast) => {
      const scroll = buildOracleRedemptionScroll({
        roast,
        completedWorkouts,
        exercises,
        lastPerformanceMap,
      });
      handleStartFromScroll(scroll);
    },
    [completedWorkouts, exercises, lastPerformanceMap, handleStartFromScroll],
  );

  const handleUpdateWorkout = useCallback(
    (updater: (prev: WorkoutSession) => WorkoutSession) => {
      setActiveWorkout((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        persistActiveWorkout(next);
        return next;
      });
    },
    [persistActiveWorkout],
  );

  const handleAddExercisesToWorkout = useCallback(
    (selected: ExerciseItem[]) => {
      if (selected.length === 0) return;

      setActiveWorkout((prev) => {
        if (!prev) {
          const started: WorkoutSession = {
            id: createId('workout'),
            title: createDefaultWorkoutTitle(),
            startedAt: Date.now(),
            finishedAt: null,
            exercises: selected.map(buildWorkoutExercise),
          };
          persistActiveWorkout(started);
          return started;
        }

        const next: WorkoutSession = {
          ...prev,
          exercises: [...prev.exercises, ...selected.map(buildWorkoutExercise)],
        };
        persistActiveWorkout(next);
        return next;
      });
    },
    [persistActiveWorkout],
  );

  const handleAddSingleFromCatalog = useCallback(
    (exercise: ExerciseItem) => {
      playForgeSound('addPlate');
      handleAddExercisesToWorkout([exercise]);
      setTab('workout');
    },
    [handleAddExercisesToWorkout],
  );

  const handleFinishWorkout = useCallback(
    async (
      overrideTitle?: string,
      overrideDurationMin?: number,
    ): Promise<boolean> => {
      if (!activeWorkout) return false;

      let sanitized = sanitizeWorkoutForFinish(activeWorkout, Date.now());
      if (sanitized.exercises.length === 0) {
        setBanner({
          text: 'Complete at least one valid set before saving the workout.',
          tone: 'warning',
        });
        return false;
      }

      if (
        typeof overrideDurationMin === 'number' &&
        Number.isFinite(overrideDurationMin) &&
        overrideDurationMin > 0
      ) {
        sanitized = applyWorkoutDuration(sanitized, overrideDurationMin);
      }

      const trimmedOverride = overrideTitle?.trim() ?? '';
      if (trimmedOverride) {
        sanitized.title = trimmedOverride.slice(0, 60);
      } else if (isDefaultWorkoutTitle(sanitized.title)) {
        sanitized.title = generateWorkoutTitle(
          sanitized,
          completedWorkouts,
          0,
          currentUserRef.current?.gender ?? 'neutral',
        ).title.slice(0, 60);
      }

      if (currentUserRef.current) {
        try {
          await heraclesApi.saveCompletedWorkout(sanitized);
          await heraclesApi.saveActiveWorkout(null);
        } catch (err) {
          reportError(
            err,
            'Could not save completed labour to database. Please try again.',
          );
          return false;
        }
      } else {
        const repo = repoRef.current;
        if (repo) {
          try {
            await repo.saveCompletedWorkout(sanitized);
            await repo.saveActiveWorkout(null);
          } catch (err) {
            reportError(
              err,
              'Could not save completed workout to storage. Please try again.',
            );
            return false;
          }
        }
      }

      const previousLifetimeVolumeKg = completedWorkouts.reduce(
        (sum, w) => sum + calculateWorkoutVolume(w),
        0,
      );
      const sessionVol = calculateWorkoutVolume(sanitized);
      const prSummary = evaluateSessionPRs(sanitized, completedWorkouts);

      setCompletedWorkouts((prev) => [sanitized, ...prev]);
      setActiveWorkout(null);
      skipRestTimer(true);
      setVictoryData({
        workout: sanitized,
        previousLifetimeVolumeKg,
        newLifetimeVolumeKg: previousLifetimeVolumeKg + sessionVol,
        prSummary,
      });
      setTab('history');
      void refreshSystemStats();
      return true;
    },
    [
      activeWorkout,
      completedWorkouts,
      refreshSystemStats,
      reportError,
      skipRestTimer,
    ],
  );

  const handleDiscardWorkout = useCallback(async (): Promise<void> => {
    if (currentUserRef.current) {
      try {
        await heraclesApi.saveActiveWorkout(null);
      } catch (err) {
        reportError(err, 'Could not clear active labour from database.');
      }
    } else {
      const repo = repoRef.current;
      if (repo) {
        try {
          await repo.saveActiveWorkout(null);
        } catch (err) {
          reportError(err, 'Could not clear active workout from storage.');
        }
      }
    }
    setActiveWorkout(null);
    skipRestTimer(true);
    triggerEmote(
      'heartbreak',
      'Labour Abandoned',
      'The Marble Weeps...',
      'Uncarved iron cleared. Return stronger.',
      'crimson',
      3000,
    );
  }, [reportError, skipRestTimer, triggerEmote]);

  const handleCreateExercise = useCallback(
    async (exercise: ExerciseItem): Promise<boolean> => {
      const viewer = currentUserRef.current;
      const stampedExercise: ExerciseItem = viewer
        ? {
            ...exercise,
            createdByUserId: viewer.id,
            forgerName: viewer.displayName,
            forgerUsername: viewer.username,
          }
        : exercise;

      if (viewer) {
        try {
          await heraclesApi.saveCustomExercise(stampedExercise);
        } catch (err) {
          reportError(err, 'Could not save custom trial to database.');
          return false;
        }
      } else {
        const repo = repoRef.current;
        if (repo) {
          try {
            await repo.saveExercise(stampedExercise);
          } catch (err) {
            reportError(err, 'Could not save custom exercise to local storage.');
            return false;
          }
        }
      }
      setExercises((prev) =>
        [...prev, stampedExercise].sort((a, b) => a.name.localeCompare(b.name)),
      );
      void refreshSystemStats();
      triggerEmote(
        'nod',
        'Codex Inscribed',
        stampedExercise.name,
        'New trial forged into the public Codex.',
        'emerald',
        2500,
      );
      return true;
    },
    [refreshSystemStats, reportError, triggerEmote],
  );

  const handleUpdateExercise = useCallback(
    async (updated: ExerciseItem): Promise<boolean> => {
      if (currentUserRef.current) {
        try {
          await heraclesApi.updateCustomExercise(updated);
        } catch (err) {
          reportError(err, 'Could not update forged trial in database.');
          return false;
        }
      } else {
        const repo = repoRef.current;
        if (repo) {
          try {
            await repo.saveExercise(updated);
          } catch (err) {
            reportError(err, 'Could not update custom exercise in local storage.');
            return false;
          }
        }
      }
      setExercises((prev) =>
        prev
          .map((e) => (e.id === updated.id ? { ...e, ...updated } : e))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
      triggerEmote(
        'wink',
        'Codex Revised',
        updated.name,
        'Trial updated in the public Codex.',
        'gold',
        2200,
      );
      return true;
    },
    [reportError, triggerEmote],
  );

  const handleDeleteExercise = useCallback(
    async (exerciseId: string): Promise<void> => {
      if (currentUserRef.current) {
        try {
          await heraclesApi.deleteCustomExercise(exerciseId);
        } catch (err) {
          reportError(err, 'Could not delete custom trial from database.');
          return;
        }
      } else {
        const repo = repoRef.current;
        if (repo) {
          try {
            await repo.deleteExercise(exerciseId);
          } catch (err) {
            reportError(err, 'Could not delete exercise from local storage.');
            return;
          }
        }
      }
      setExercises((prev) => prev.filter((e) => e.id !== exerciseId));
      void refreshSystemStats();
    },
    [refreshSystemStats, reportError],
  );

  const handleUpdateCompletedWorkout = useCallback(
    async (updated: WorkoutSession): Promise<boolean> => {
      if (currentUserRef.current) {
        try {
          await heraclesApi.updateCompletedWorkout(updated);
        } catch (err) {
          reportError(
            err,
            'Could not update carved labour in database. Please try again.',
          );
          return false;
        }
      } else {
        const repo = repoRef.current;
        if (repo) {
          try {
            await repo.saveCompletedWorkout(updated);
          } catch (err) {
            reportError(
              err,
              'Could not update carved workout in local storage. Please try again.',
            );
            return false;
          }
        }
      }
      setCompletedWorkouts((prev) =>
        prev.map((w) => (w.id === updated.id ? updated : w)),
      );
      void refreshSystemStats();
      triggerEmote(
        'wink',
        'Stele Re-Carved',
        updated.title,
        'Updated tonnage, duration & Atlas stats.',
        'gold',
        2200,
      );
      return true;
    },
    [refreshSystemStats, reportError, triggerEmote],
  );

  const handleDeleteCompletedWorkout = useCallback(
    async (workoutId: string): Promise<void> => {
      if (currentUserRef.current) {
        try {
          await heraclesApi.deleteCompletedWorkout(workoutId);
        } catch (err) {
          reportError(err, 'Could not delete labour from database.');
          return;
        }
      } else {
        const repo = repoRef.current;
        if (repo) {
          try {
            await repo.deleteCompletedWorkout(workoutId);
          } catch (err) {
            reportError(err, 'Could not delete workout from history.');
            return;
          }
        }
      }
      setCompletedWorkouts((prev) => prev.filter((w) => w.id !== workoutId));
      void refreshSystemStats();
    },
    [refreshSystemStats, reportError],
  );

  const handleQuickStartRest = useCallback(
    (seconds: number) => {
      selectRestPreset(seconds);
      setRestSheetOpen(true);
    },
    [selectRestPreset],
  );

  const handleOpenRestSheet = useCallback(() => {
    setRestSheetOpen(true);
  }, []);

  const handleCloseRestSheet = useCallback(() => {
    setRestSheetOpen(false);
  }, []);

  const openAgora = useCallback((sub: AgoraSubTab) => {
    playForgeSound('nav');
    setAgoraSubTab(sub);
    setTab('agora');
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, [tab]);

  const showFloatingTimer =
    tab !== 'workout' &&
    (restTimer.status === 'running' ||
      restTimer.status === 'paused' ||
      restTimer.status === 'completed');

  const prevRestStatusRef = useRef(restTimer.status);
  useEffect(() => {
    if (
      prevRestStatusRef.current !== 'completed' &&
      restTimer.status === 'completed'
    ) {
      triggerEmote(
        'lockedIn',
        'Rest Complete',
        'Back Under the Bar!',
        'Time is up — attack the next set.',
        'crimson',
        2600,
      );
    }
    prevRestStatusRef.current = restTimer.status;
  }, [restTimer.status, triggerEmote]);

  const splashOverlay = !splashDismissed ? (
    <AppSplashScreen ready={!loading} exiting={!loading && splashMinElapsed} />
  ) : null;

  const emoteOverlay = (
    <HeraclesEmoteToast notice={emoteNotice} onDismiss={dismissEmote} />
  );

  if (!loading && !currentUser && !guestMode) {
    return (
      <>
        <WelcomeGateView
          providers={oauthProviders}
          themeMode={themeMode}
          hasLocalGuestWorkout={Boolean(activeWorkout) || completedWorkouts.length > 0}
          bannerText={banner?.text ?? null}
          onChangeTheme={handleChangeTheme}
          onAuthenticated={handleAuthenticated}
          onContinueAsGuest={handleContinueAsGuest}
        />
        {emoteOverlay}
        {splashOverlay}
      </>
    );
  }

  if (!loading && currentUser && !currentUser.onboardingCompleted) {
    return (
      <>
        <OnboardingWizardView user={currentUser} onCompleted={handleOnboardingCompleted} />
        {emoteOverlay}
        {splashOverlay}
      </>
    );
  }

  return (
    <div className="min-h-dvh bg-[var(--h-outer)] text-[var(--h-ink)] flex justify-center">
      {emoteOverlay}
      {splashOverlay}
      {/* Creamy Bone Mobile-First Monolith Shell */}
      <div className="w-full max-w-lg min-h-dvh flex flex-col bg-[var(--h-canvas)] sm:border-x sm:border-[var(--h-rule)] relative forge-grain">
        {/* HERACLES Brand Masthead + Compact Identity Strip */}
        {!(tab === 'workout' && activeWorkout) && (
          <>
            <div className="safe-x py-3 border-b border-[var(--h-rule-soft)] bg-[var(--h-surface)] flex items-center justify-between gap-2">
              <button
                id="brand-home-btn"
                type="button"
                onClick={() => {
                  if (tab !== 'workout') {
                    playForgeSound('nav');
                    setTab('workout');
                  }
                }}
                aria-label="HERACLES Home"
                className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer active:scale-[0.98] transition-transform"
              >
                <span className="w-[34px] h-[34px] rounded-[22%] overflow-hidden border border-[var(--h-rule-strong)] group-hover:border-[var(--h-ink)]/50 transition-colors shrink-0 block">
                  <HeraclesLogo size={34} framed />
                </span>
                <span className="font-display text-base sm:text-lg font-extrabold uppercase tracking-[0.06em] text-[var(--h-ink)] leading-none block truncate">
                  HERACLES
                </span>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                {activeWorkout && (
                  <button
                    type="button"
                    onClick={() => {
                      playForgeSound('nav');
                      setTab('workout');
                    }}
                    className="h-8 inline-flex items-center gap-1.5 px-3 rounded-full bg-[var(--h-accent)] text-[var(--h-accent-ink)] font-sans text-xs font-semibold cursor-pointer shrink-0 active:scale-95 transition-transform"
                  >
                    <span className="h-2 w-2 rounded-full bg-[var(--h-surface)] animate-pulse" />
                    Live
                  </button>
                )}
                <ThemeModeSwitcher mode={themeMode} onChange={handleChangeTheme} />
                <button
                  id="header-profile-avatar-btn"
                  type="button"
                  onClick={() => (currentUser ? openAgora('account') : handleReturnToGate())}
                  aria-label={
                    currentUser
                      ? `Open ${currentUser.displayName} account profile`
                      : 'Sign in or create account'
                  }
                  title={
                    currentUser
                      ? `${currentUser.displayName} (@${currentUser.username})`
                      : 'Sign In'
                  }
                  className="relative h-10 w-10 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--h-accent)]"
                >
                  {currentUser ? (
                    <>
                      <UserAvatar
                        src={currentUser.avatarUrl}
                        name={currentUser.displayName}
                        role={currentUser.role}
                        status={currentUser.status}
                        size={36}
                        ring={tab === 'agora'}
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 rounded-full bg-[var(--h-done-accent)] ring-2 ring-[var(--h-surface)]"
                      />
                    </>
                  ) : (
                    <span className="h-9 w-9 rounded-full border border-[var(--h-rule-strong)] bg-[var(--h-band)] flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-ink)] hover:border-[var(--h-accent)] transition-colors">
                      <User className="w-4 h-4" />
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Slim Identity & Quick Controls Strip */}
            <div className="safe-x py-1.5 border-b border-[var(--h-rule)] bg-[var(--h-canvas)] flex items-center justify-between gap-2">
              {currentUser ? (
                <>
                  <button
                    id="identity-strip-account-btn"
                    type="button"
                    onClick={() => openAgora('account')}
                    className="min-h-8 inline-flex items-center gap-1.5 font-sans text-xs text-[var(--h-ink)] hover:text-[var(--h-accent)] transition-colors min-w-0 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[var(--h-muted)] shrink-0" />
                    <span className="font-semibold truncate">@{currentUser.username}</span>
                    {currentUser.role !== 'member' && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[var(--h-band)] text-[10px] font-semibold capitalize text-[var(--h-muted)] shrink-0">
                        {currentUser.role}
                      </span>
                    )}
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      id="identity-strip-sound-btn"
                      type="button"
                      onClick={handleToggleForgeSound}
                      aria-label={
                        forgeSoundEnabled
                          ? 'Mute sound effects'
                          : 'Enable sound effects'
                      }
                      aria-pressed={forgeSoundEnabled}
                      title={
                        forgeSoundEnabled
                          ? 'Sound effects: On'
                          : 'Sound effects: Off'
                      }
                      className={[
                        'h-8 w-8 rounded-full border flex items-center justify-center transition-colors active:scale-95 cursor-pointer shrink-0',
                        forgeSoundEnabled
                          ? 'border-[var(--h-rule-strong)] bg-[var(--h-surface)] text-[var(--h-ink)] hover:border-[var(--h-accent)]'
                          : 'border-[var(--h-rule)] bg-transparent text-[var(--h-faint)] hover:text-[var(--h-ink)]',
                      ].join(' ')}
                    >
                      {forgeSoundEnabled ? (
                        <Volume2 className="w-3.5 h-3.5" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openAgora('pantheon')}
                      className="min-h-8 px-2 font-sans text-xs font-medium text-[var(--h-muted)] hover:text-[var(--h-ink)] cursor-pointer"
                    >
                      Friends
                    </button>
                    <button
                      id="identity-strip-signout-btn"
                      type="button"
                      onClick={() => {
                        playForgeSound('remove');
                        void handleQuickSignOut();
                      }}
                      className="min-h-8 px-2 inline-flex items-center gap-1 font-sans text-xs font-medium text-[var(--h-muted)] hover:text-[var(--h-accent)] cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 font-sans text-xs text-[var(--h-muted)] truncate">
                    <User className="w-3.5 h-3.5 text-[var(--h-faint)] shrink-0" />
                    Guest mode · Local only
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      id="identity-strip-sound-btn"
                      type="button"
                      onClick={handleToggleForgeSound}
                      aria-label={
                        forgeSoundEnabled
                          ? 'Mute sound effects'
                          : 'Enable sound effects'
                      }
                      aria-pressed={forgeSoundEnabled}
                      title={
                        forgeSoundEnabled
                          ? 'Sound effects: On'
                          : 'Sound effects: Off'
                      }
                      className={[
                        'h-8 w-8 rounded-full border flex items-center justify-center transition-colors active:scale-95 cursor-pointer shrink-0',
                        forgeSoundEnabled
                          ? 'border-[var(--h-rule-strong)] bg-[var(--h-surface)] text-[var(--h-ink)] hover:border-[var(--h-accent)]'
                          : 'border-[var(--h-rule)] bg-transparent text-[var(--h-faint)] hover:text-[var(--h-ink)]',
                      ].join(' ')}
                    >
                      {forgeSoundEnabled ? (
                        <Volume2 className="w-3.5 h-3.5" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      id="identity-strip-signin-btn"
                      type="button"
                      onClick={handleReturnToGate}
                      className="h-8 inline-flex items-center gap-1.5 px-3 rounded-full bg-[var(--h-accent)] text-[var(--h-accent-ink)] font-sans text-xs font-semibold hover:bg-[var(--h-accent-hover)] active:scale-95 transition-all cursor-pointer shrink-0"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Sign In
                    </button>
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {/* Non-blocking Alert Tape */}
        {banner && (
          <ErrorBanner
            message={banner.text}
            tone={banner.tone}
            onDismiss={() => setBanner(null)}
          />
        )}

        {/* Main Content */}
        <main
          className={[
            'flex-1',
            showFloatingTimer
              ? 'pb-[calc(8rem+env(safe-area-inset-bottom))]'
              : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))]',
          ].join(' ')}
        >
          {loading ? (
            <div className="p-4 space-y-4" aria-busy="true">
              <div className="h-36 rounded-2xl shimmer-skeleton" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-24 rounded-2xl shimmer-skeleton" />
                <div className="h-24 rounded-2xl shimmer-skeleton" />
              </div>
              <div className="h-44 rounded-2xl shimmer-skeleton" />
            </div>
          ) : (
            <div key={tab} className="animate-step-in">
              {tab === 'workout' ? (
                <ActiveWorkoutView
                  currentUser={currentUser}
                  activeWorkout={activeWorkout}
                  completedWorkouts={completedWorkouts}
                  completedWorkoutsCount={completedWorkouts.length}
                  latestCompletedWorkout={completedWorkouts[0] ?? null}
                  exercises={exercises}
                  lastPerformanceMap={lastPerformanceMap}
                  restTimer={restTimer}
                  onStartWorkout={() => handleStartWorkout([])}
                  onStartFromScroll={handleStartFromScroll}
                  onStartMuscleLabour={handleStartMuscleLabour}
                  onUpdateWorkout={handleUpdateWorkout}
                  onAddExercises={handleAddExercisesToWorkout}
                  onFinishWorkout={handleFinishWorkout}
                  onDiscardWorkout={handleDiscardWorkout}
                  onCreateExercise={handleCreateExercise}
                  onOpenRestTimer={handleOpenRestSheet}
                  onQuickStartRest={handleQuickStartRest}
                  onGoToExercises={() => setTab('exercises')}
                  onGoToHistory={() => setTab('history')}
                  onOpenAccount={() => openAgora('account')}
                  mythicAiConfigured={mythicAiConfigured}
                />
              ) : tab === 'exercises' ? (
                <ExerciseCatalogView
                  exercises={exercises}
                  currentUser={currentUser}
                  completedWorkouts={completedWorkouts}
                  lastPerformanceMap={lastPerformanceMap}
                  hasActiveWorkout={Boolean(activeWorkout)}
                  onCreateExercise={handleCreateExercise}
                  onUpdateExercise={handleUpdateExercise}
                  onDeleteExercise={handleDeleteExercise}
                  onAddToWorkout={handleAddSingleFromCatalog}
                />
              ) : tab === 'history' ? (
                <WorkoutHistoryView
                  workouts={completedWorkouts}
                  exercises={exercises}
                  scopeId={currentUser?.id ?? 'guest'}
                  championName={currentUser?.displayName}
                  championEpithet={championEpithet}
                  gender={championGender}
                  patronPolis={currentUser?.patronPolis ?? 'sparta'}
                  isAuthenticated={Boolean(currentUser)}
                  mythicAiConfigured={mythicAiConfigured}
                  onUpdateWorkout={handleUpdateCompletedWorkout}
                  onDeleteWorkout={handleDeleteCompletedWorkout}
                  onCreateExercise={handleCreateExercise}
                  onStartNewWorkout={() => {
                    if (activeWorkout) {
                      setTab('workout');
                    } else {
                      handleStartWorkout([]);
                    }
                  }}
                />
              ) : tab === 'reports' ? (
                <ReportsView
                  workouts={completedWorkouts}
                  themeMode={themeMode}
                  gender={championGender}
                  onStartMuscleLabour={handleStartMuscleLabour}
                  onStartFromScroll={handleStartFromScroll}
                  onProveOracleWrong={handleProveOracleWrong}
                />
              ) : (
                <AgoraHubView
                  subTab={agoraSubTab}
                  onSubTabChange={setAgoraSubTab}
                  currentUser={currentUser}
                  completedWorkouts={completedWorkouts}
                  sessions={sessions}
                  providers={oauthProviders}
                  systemStats={systemStats}
                  statsLoading={statsLoading}
                  mythicAiConfigured={mythicAiConfigured}
                  onAuthenticated={handleAuthenticated}
                  onUserUpdated={setCurrentUser}
                  onSessionsUpdated={setSessions}
                  onLoggedOut={handleLoggedOut}
                  onRefreshStats={() => void refreshSystemStats()}
                />
              )}
            </div>
          )}
        </main>

        {/* Floating Rest Timer Pill */}
        {showFloatingTimer && (
          <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-full max-w-lg px-4 z-30 pointer-events-none">
            <button
              type="button"
              onClick={handleOpenRestSheet}
              className={[
                'pointer-events-auto relative overflow-hidden w-full min-h-11 px-4 rounded-2xl border shadow-xl shadow-black/25 flex items-center justify-between font-sans text-xs font-semibold cursor-pointer active:scale-[0.99] transition-transform',
                restTimer.status === 'completed'
                  ? 'bg-[var(--h-done-accent)] border-[var(--h-done-accent)] text-[var(--h-done-ink)]'
                  : 'bg-[var(--h-badge-bg)]/95 backdrop-blur-lg border-[var(--h-rule-strong)] text-[var(--h-badge-ink)]',
              ].join(' ')}
            >
              <span className="inline-flex items-center gap-2">
                <Timer className="w-4 h-4 text-[var(--h-accent)]" />
                {restTimer.status === 'completed'
                  ? 'Rest complete'
                  : restTimer.status === 'paused'
                    ? 'Rest paused'
                    : 'Rest timer'}
              </span>
              <span className="font-mono text-sm font-bold tabular-nums">
                {formatTimerSeconds(restTimer.remainingSec)}
              </span>
              {restTimer.durationSec > 0 && restTimer.status !== 'completed' && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 h-[2.5px] bg-[var(--h-accent)] transition-all duration-300"
                  style={{
                    width: `${Math.max(0, Math.min(100, (restTimer.remainingSec / restTimer.durationSec) * 100))}%`,
                  }}
                />
              )}
            </button>
          </div>
        )}

        {/* Native 5-Station Frosted Bottom Tab Bar */}
        <nav
          aria-label="Primary navigation"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-[var(--h-surface)]/88 backdrop-blur-xl border-t border-[var(--h-rule)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] z-30 safe-bottom safe-x-nav"
        >
          <div className="grid grid-cols-5 h-16">
            {NAV_STATIONS.map((station) => {
              const active = tab === station.id;
              const StationIcon = station.Icon;
              const isLiveLabour = station.id === 'workout' && Boolean(activeWorkout);
              return (
                <button
                  key={station.id}
                  id={`nav-tab-${station.id}`}
                  type="button"
                  onClick={() => {
                    if (tab !== station.id) {
                      playForgeSound('nav');
                      setTab(station.id);
                      setNavSparkTab(station.id);
                      window.setTimeout(() => setNavSparkTab(null), 420);
                      if (station.id === 'reports') {
                        triggerEmote(
                          'scholar',
                          'Atlas Chronicles',
                          'Studying Your Iron',
                          'Inspecting consistency, volume & balance.',
                          'gold',
                          2200,
                        );
                      }
                    }
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={[
                    'relative flex flex-col items-center justify-center gap-1 transition-all cursor-pointer px-1 active:scale-95',
                    active
                      ? 'text-[var(--h-accent)]'
                      : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                  ].join(' ')}
                >
                  {/* Top Crimson Keystone Indicator */}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-[2.5px] bg-[var(--h-accent)] rounded-b-sm"
                    />
                  )}

                  <span
                    className={[
                      'relative inline-flex items-center justify-center h-7 w-11 h-btn-stele transition-all duration-200',
                      active ? 'bg-[var(--h-accent-soft)] scale-105' : '',
                      isLiveLabour
                        ? 'ring-1 ring-[var(--h-done-accent)]/60 animate-pulse'
                        : '',
                    ].join(' ')}
                  >
                    <StationIcon className="w-[18px] h-[18px]" />

                    {isLiveLabour && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0.5 right-1.5 h-2 w-2 rounded-full bg-[var(--h-done-accent)] ring-2 ring-[var(--h-surface)]"
                      />
                    )}

                    {station.id === 'agora' && currentUser && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0.5 right-2 h-2 w-2 rounded-full bg-[var(--h-accent)] ring-2 ring-[var(--h-surface)]"
                      />
                    )}

                    {navSparkTab === station.id && (
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-2 -right-1 w-4 h-4 text-[var(--h-gold)] animate-chisel-spark"
                      >
                        <path
                          d="M12 2v4M18 6l-3 3M22 12h-4"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                  </span>

                  <span
                    className={[
                      'font-sans text-[10.5px] leading-none transition-colors',
                      active ? 'font-bold text-[var(--h-ink)]' : 'font-medium',
                    ].join(' ')}
                  >
                    {station.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Global Rest Chronograph Sheet */}
        <RestTimerSheet
          open={restSheetOpen}
          onClose={handleCloseRestSheet}
          timer={restTimer}
          onStart={startRestTimer}
          onSelectPreset={selectRestPreset}
          onPause={pauseRestTimer}
          onResume={resumeRestTimer}
          onReset={resetRestTimer}
          onSkip={skipRestTimer}
          onAdjust={adjustRestTimer}
          onToggleMute={toggleRestMute}
        />

        {/* Cinematic Labour Sealed Victory Stele */}
        <LabourVictoryModal
          victory={victoryData}
          onClose={() => setVictoryData(null)}
          onViewStele={() => {
            setVictoryData(null);
            setTab('history');
          }}
          onCarveStory={(workout) => {
            setVictoryData(null);
            setVictoryPosterWorkout(workout);
          }}
        />

        {/* Post-Victory IG Story Poster Sheet */}
        <StelePosterModal
          open={Boolean(victoryPosterWorkout)}
          onClose={() => setVictoryPosterWorkout(null)}
          workout={victoryPosterWorkout}
          prSummary={
            victoryPosterWorkout
              ? evaluateSessionPRs(
                  victoryPosterWorkout,
                  completedWorkouts.filter((w) => w.id !== victoryPosterWorkout.id),
                )
              : undefined
          }
          championName={currentUser?.displayName}
          championEpithet={championEpithet}
          gender={championGender}
          patronPolis={currentUser?.patronPolis ?? 'sparta'}
          isAuthenticated={Boolean(currentUser)}
          mythicAiConfigured={mythicAiConfigured}
        />

        {/* Daily Atlas & Stele Oracle Roast Pop-up */}
        {(() => {
          const scopeId = currentUser?.id ?? 'guest';
          const dailyRoast =
            !loading &&
            splashDismissed &&
            !activeWorkout &&
            !victoryData &&
            !victoryPosterWorkout &&
            !roastDismissed &&
            !hasDismissedDailyRoast(scopeId)
              ? evaluateOracleRoast(completedWorkouts, championGender)
              : null;
          return (
            <OracleRoastModal
              open={Boolean(dailyRoast)}
              roast={dailyRoast}
              onClose={() => {
                markDailyRoastDismissed(scopeId);
                setRoastDismissed(true);
              }}
              onProveItWrong={(roast) => {
                markDailyRoastDismissed(scopeId);
                setRoastDismissed(true);
                handleProveOracleWrong(roast);
              }}
            />
          );
        })()}
      </div>
    </div>
  );
}
