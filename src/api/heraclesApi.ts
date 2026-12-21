import type {
  ChampionGender,
  ExperienceLevel,
  LifterProgressSummary,
  OAuthProviderMeta,
  PantheonReactionItem,
  PantheonReactionKind,
  PatronPolis,
  PolisLeaderboardEntry,
  PrimaryGoal,
  ProfileVisibility,
  SessionItem,
  SystemStats,
  UnitPreference,
  UserAccount,
  UserRole,
  UserStatus,
} from '../types/auth';
import type { ExerciseItem, WorkoutSession } from '../types/fitness';

export class ApiRequestError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function apiFetch<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    accept: 'application/json',
  };
  let body: string | undefined;
  if (options.body !== undefined) {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  const res = await fetch(path, {
    method: options.method ?? 'GET',
    credentials: 'include',
    headers,
    body,
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    const message =
      typeof data.error === 'string' && data.error
        ? data.error
        : `Request failed (${res.status})`;
    const fieldErrors =
      data.fieldErrors && typeof data.fieldErrors === 'object'
        ? (data.fieldErrors as Record<string, string>)
        : {};
    throw new ApiRequestError(message, res.status, fieldErrors);
  }

  return data as T;
}

export interface AuthResponse {
  user: UserAccount;
  sessions: SessionItem[];
}

export interface MeResponse {
  authenticated: boolean;
  user: UserAccount | null;
  sessions: SessionItem[];
  mythicAiConfigured?: boolean;
}

export interface UsersListFilters {
  search?: string;
  role?: string;
  goal?: string;
  provider?: string;
  status?: string;
  scope?: 'all' | 'friends' | 'public';
  visibility?: 'all' | 'public' | 'private';
  sort?: 'newest' | 'active' | 'name';
}

export interface TrainingStateResponse {
  activeWorkout: WorkoutSession | null;
  completedWorkouts: WorkoutSession[];
  customExercises: ExerciseItem[];
}

export const heraclesApi = {
  getMe(): Promise<MeResponse> {
    return apiFetch<MeResponse>('/api/auth/me');
  },

  register(payload: {
    email: string;
    username: string;
    displayName: string;
    password: string;
    profileVisibility?: ProfileVisibility;
    unitPreference?: UnitPreference;
    experienceLevel?: ExperienceLevel;
    primaryGoal?: PrimaryGoal;
    gender?: ChampionGender;
    bodyweight?: number | null;
    bio?: string;
    onboardingCompleted?: boolean;
  }): Promise<AuthResponse> {
    return apiFetch<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: payload,
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return apiFetch<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: payload,
    });
  },

  logout(): Promise<{ ok: boolean }> {
    return apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  logoutAll(
    includeCurrent = false,
  ): Promise<{ ok: boolean; revokedCount: number; sessions: SessionItem[] }> {
    const query = includeCurrent ? '?includeCurrent=true' : '';
    return apiFetch(`/api/auth/logout-all${query}`, { method: 'POST' });
  },

  revokeSession(
    sessionId: string,
  ): Promise<{ ok: boolean; revokedCurrent: boolean; sessions: SessionItem[] }> {
    return apiFetch(`/api/auth/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  },

  updateMe(payload: {
    displayName?: string;
    username?: string;
    avatarUrl?: string | null;
    profileVisibility?: ProfileVisibility;
    unitPreference?: UnitPreference;
    experienceLevel?: ExperienceLevel;
    primaryGoal?: PrimaryGoal;
    gender?: ChampionGender;
    patronPolis?: PatronPolis;
    bodyweight?: number | null;
    age?: number | null;
    heightCm?: number | null;
    address?: string;
    hobbies?: string;
    socialLinks?: Record<string, string | null | undefined>;
    bio?: string;
    onboardingCompleted?: boolean;
  }): Promise<{ user: UserAccount }> {
    return apiFetch<{ user: UserAccount }>('/api/auth/me', {
      method: 'PATCH',
      body: payload,
    });
  },

  exportMyData(): Promise<Record<string, unknown>> {
    return apiFetch<Record<string, unknown>>('/api/auth/export');
  },

  deleteMyAccount(payload: {
    confirm: string;
    currentPassword?: string;
  }): Promise<{ ok: boolean; deleted: boolean }> {
    return apiFetch<{ ok: boolean; deleted: boolean }>('/api/auth/me', {
      method: 'DELETE',
      body: payload,
    });
  },

  forgeMythicAvatar(payload: {
    imageDataUrl: string;
    archetype: 'heracles' | 'athena' | 'ares' | 'apollo';
  }): Promise<{ avatarDataUrl: string; remainingToday: number }> {
    return apiFetch<{ avatarDataUrl: string; remainingToday: number }>(
      '/api/auth/me/mythic-avatar',
      {
        method: 'POST',
        body: payload,
      },
    );
  },

  paintMythicSteleArt(payload: {
    title: string;
    muscles: string[];
    volumeKg: number;
    polis: PatronPolis;
    style: 'marble' | 'vase';
  }): Promise<{ artDataUrl: string; remainingToday: number }> {
    return apiFetch<{ artDataUrl: string; remainingToday: number }>(
      '/api/workouts/mythic-art',
      {
        method: 'POST',
        body: payload,
      },
    );
  },

  rotateFriendCode(): Promise<{ user: UserAccount }> {
    return apiFetch<{ user: UserAccount }>('/api/auth/me/friend-code/rotate', {
      method: 'POST',
    });
  },

  addFriendByCode(
    friendCode: string,
  ): Promise<{ friend: UserAccount; alreadyFriends: boolean }> {
    return apiFetch('/api/friends/add', {
      method: 'POST',
      body: { friendCode },
    });
  },

  removeFriend(friendId: string): Promise<{ ok: boolean }> {
    return apiFetch(`/api/friends/${encodeURIComponent(friendId)}`, {
      method: 'DELETE',
    });
  },

  getUserProgress(
    userId: string,
  ): Promise<{ progress: LifterProgressSummary }> {
    return apiFetch(`/api/users/${encodeURIComponent(userId)}/progress`);
  },

  changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{
    ok: boolean;
    revokedOtherSessions: number;
    sessions: SessionItem[];
  }> {
    return apiFetch('/api/auth/change-password', {
      method: 'POST',
      body: payload,
    });
  },

  getOAuthProviders(): Promise<{
    appOrigin: string;
    providers: OAuthProviderMeta[];
  }> {
    return apiFetch('/api/auth/oauth/providers');
  },

  listUsers(filters: UsersListFilters = {}): Promise<{
    users: UserAccount[];
    total: number;
    viewerRole: UserRole | null;
  }> {
    const params = new URLSearchParams();
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    if (filters.role && filters.role !== 'all') params.set('role', filters.role);
    if (filters.goal && filters.goal !== 'all') params.set('goal', filters.goal);
    if (filters.provider && filters.provider !== 'all') {
      params.set('provider', filters.provider);
    }
    if (filters.status && filters.status !== 'all') {
      params.set('status', filters.status);
    }
    if (filters.scope && filters.scope !== 'all') {
      params.set('scope', filters.scope);
    }
    if (filters.visibility && filters.visibility !== 'all') {
      params.set('visibility', filters.visibility);
    }
    if (filters.sort) params.set('sort', filters.sort);
    const qs = params.toString();
    return apiFetch(`/api/users${qs ? `?${qs}` : ''}`);
  },

  adminCreateUser(payload: {
    email: string;
    username: string;
    displayName: string;
    password?: string;
    role: UserRole;
    status: UserStatus;
    profileVisibility?: ProfileVisibility;
    unitPreference?: UnitPreference;
    experienceLevel?: ExperienceLevel;
    primaryGoal?: PrimaryGoal;
    bodyweight?: number | null;
    bio?: string;
  }): Promise<{ user: UserAccount }> {
    return apiFetch('/api/users', { method: 'POST', body: payload });
  },

  adminUpdateUser(
    userId: string,
    payload: {
      role?: UserRole;
      status?: UserStatus;
      displayName?: string;
      primaryGoal?: PrimaryGoal;
      experienceLevel?: ExperienceLevel;
    },
  ): Promise<{ user: UserAccount; revokedSessions: number }> {
    return apiFetch(`/api/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  getSystemStats(): Promise<SystemStats> {
    return apiFetch<SystemStats>('/api/system/stats');
  },

  // Public community Codex + user-owned training data
  getPublicCodex(): Promise<{ customExercises: ExerciseItem[] }> {
    return apiFetch<{ customExercises: ExerciseItem[] }>('/api/training/codex');
  },

  getTrainingState(): Promise<TrainingStateResponse> {
    return apiFetch<TrainingStateResponse>('/api/training/state');
  },

  saveActiveWorkout(session: WorkoutSession | null): Promise<{ ok: boolean }> {
    return apiFetch('/api/training/active-workout', {
      method: 'PUT',
      body: { session },
    });
  },

  saveCompletedWorkout(session: WorkoutSession): Promise<{ ok: boolean }> {
    return apiFetch('/api/training/workouts', {
      method: 'POST',
      body: { session },
    });
  },

  updateCompletedWorkout(session: WorkoutSession): Promise<{ ok: boolean }> {
    return apiFetch(`/api/training/workouts/${encodeURIComponent(session.id)}`, {
      method: 'PUT',
      body: { session },
    });
  },

  deleteCompletedWorkout(workoutId: string): Promise<{ ok: boolean }> {
    return apiFetch(`/api/training/workouts/${encodeURIComponent(workoutId)}`, {
      method: 'DELETE',
    });
  },

  saveCustomExercise(exercise: ExerciseItem): Promise<{ ok: boolean }> {
    return apiFetch('/api/training/exercises', {
      method: 'POST',
      body: { exercise },
    });
  },

  updateCustomExercise(exercise: ExerciseItem): Promise<{ ok: boolean }> {
    return apiFetch(
      `/api/training/exercises/${encodeURIComponent(exercise.id)}`,
      {
        method: 'PUT',
        body: { exercise },
      },
    );
  },

  deleteCustomExercise(exerciseId: string): Promise<{ ok: boolean }> {
    return apiFetch(
      `/api/training/exercises/${encodeURIComponent(exerciseId)}`,
      { method: 'DELETE' },
    );
  },

  getPolisLeaderboard(): Promise<{ leaderboard: PolisLeaderboardEntry[] }> {
    return apiFetch('/api/polis/leaderboard');
  },

  sendPantheonReaction(
    targetUserId: string,
    kind: PantheonReactionKind,
  ): Promise<{ ok: boolean; id: string; kind: PantheonReactionKind; createdAt: string }> {
    return apiFetch('/api/friends/react', {
      method: 'POST',
      body: { targetUserId, kind },
    });
  },

  getPantheonReactions(): Promise<{
    reactions: PantheonReactionItem[];
    unseenCount: number;
  }> {
    return apiFetch('/api/friends/reactions');
  },

  markPantheonReactionsSeen(): Promise<{ ok: boolean; seenAt: string }> {
    return apiFetch('/api/friends/reactions/seen', { method: 'POST' });
  },
};
