import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  generateFriendCode,
  generateOpaqueToken,
  hashPassword,
  hashSessionToken,
  maskEmail,
  slugifyUsernameCandidate,
} from './security.ts';
import type {
  AuditEvent,
  LifterProgressSummary,
  LinkedProviderSummary,
  OAuthAccountRow,
  OAuthProvider,
  PublicUser,
  SessionRow,
  UserRow,
} from './types.ts';

export const DEMO_ACCOUNTS = [
  {
    email: 'heracles@olympus.gym',
    username: 'heracles',
    displayName: 'Heracles of Thebes',
    role: 'admin' as const,
    profileVisibility: 'public' as const,
    unitPreference: 'kg' as const,
    experienceLevel: 'advanced' as const,
    primaryGoal: 'powerlifting' as const,
    bodyweight: 102.5,
    bio: 'Keeper of the Twelve Labours. Heavy barbell compounds and obsidian discipline.',
    demoProviders: ['google'] as OAuthProvider[],
  },
  {
    email: 'chiron@olympus.gym',
    username: 'chiron.coach',
    displayName: 'Chiron Pelion',
    role: 'coach' as const,
    profileVisibility: 'public' as const,
    unitPreference: 'kg' as const,
    experienceLevel: 'advanced' as const,
    primaryGoal: 'strength' as const,
    bodyweight: 88,
    bio: 'Strength architect & programming mentor for Olympian lifters.',
    demoProviders: ['apple'] as OAuthProvider[],
  },
  {
    email: 'atalanta@olympus.gym',
    username: 'atalanta',
    displayName: 'Atalanta Arcadia',
    role: 'member' as const,
    profileVisibility: 'public' as const,
    unitPreference: 'lb' as const,
    experienceLevel: 'intermediate' as const,
    primaryGoal: 'hypertrophy' as const,
    bodyweight: 142,
    bio: 'Chasing explosive lower-body strength and lean hypertrophy blocks.',
    demoProviders: ['google', 'meta'] as OAuthProvider[],
  },
  {
    email: 'milo@olympus.gym',
    username: 'milo.croton',
    displayName: 'Milo of Croton',
    role: 'member' as const,
    profileVisibility: 'private' as const,
    unitPreference: 'kg' as const,
    experienceLevel: 'beginner' as const,
    primaryGoal: 'general' as const,
    bodyweight: 81.5,
    bio: 'Progressive overload one calf at a time. Building an unbroken weekly streak.',
    demoProviders: [] as OAuthProvider[],
  },
] as const;

export const DEMO_PASSWORD = 'Olympus123';

export function openDatabase(dbPath: string): DatabaseSync {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA busy_timeout = 5000;');

  applyMigrations(db);
  return db;
}

export function generateUniqueFriendCode(db: DatabaseSync): string {
  const existsStmt = db.prepare('SELECT 1 FROM users WHERE friend_code = ?');
  for (let i = 0; i < 32; i += 1) {
    const code = generateFriendCode();
    if (!existsStmt.get(code)) return code;
  }
  return `HRC-${randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

export function applyMigrations(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      email_verified INTEGER NOT NULL DEFAULT 0,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      display_name TEXT NOT NULL,
      password_hash TEXT,
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'coach', 'admin')),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
      profile_visibility TEXT NOT NULL DEFAULT 'public' CHECK (profile_visibility IN ('public', 'private')),
      friend_code TEXT UNIQUE,
      unit_preference TEXT NOT NULL DEFAULT 'kg' CHECK (unit_preference IN ('lb', 'kg')),
      experience_level TEXT NOT NULL DEFAULT 'intermediate' CHECK (experience_level IN ('beginner', 'intermediate', 'advanced')),
      primary_goal TEXT NOT NULL DEFAULT 'strength' CHECK (primary_goal IN ('hypertrophy', 'strength', 'powerlifting', 'general')),
      bodyweight REAL,
      bio TEXT NOT NULL DEFAULT '',
      last_login_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
    CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
    CREATE INDEX IF NOT EXISTS idx_users_goal ON users(primary_goal);
    CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_users_last_login_at ON users(last_login_at DESC);

    CREATE TABLE IF NOT EXISTS friendships (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      friend_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE (user_id, friend_id)
    );

    CREATE INDEX IF NOT EXISTS idx_friendships_user_id ON friendships(user_id);
    CREATE INDEX IF NOT EXISTS idx_friendships_friend_id ON friendships(friend_id);

    CREATE TABLE IF NOT EXISTS oauth_accounts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider TEXT NOT NULL CHECK (provider IN ('apple', 'google', 'meta')),
      provider_user_id TEXT NOT NULL,
      provider_email TEXT,
      created_at TEXT NOT NULL,
      UNIQUE (provider, provider_user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_oauth_accounts_user_id ON oauth_accounts(user_id);
    CREATE INDEX IF NOT EXISTS idx_oauth_accounts_provider ON oauth_accounts(provider);

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      user_agent TEXT NOT NULL DEFAULT '',
      ip_address TEXT NOT NULL DEFAULT '',
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS oauth_states (
      state TEXT PRIMARY KEY,
      provider TEXT NOT NULL CHECK (provider IN ('apple', 'google', 'meta')),
      code_verifier TEXT,
      nonce TEXT,
      link_user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_oauth_states_expires_at ON oauth_states(expires_at);

    CREATE TABLE IF NOT EXISTS auth_audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      event TEXT NOT NULL CHECK (event IN (
        'register',
        'login_success',
        'login_failed',
        'logout',
        'password_changed',
        'oauth_login',
        'admin_created_user',
        'admin_updated_user'
      )),
      ip_address TEXT NOT NULL DEFAULT '',
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON auth_audit_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON auth_audit_logs(created_at DESC);

    CREATE TABLE IF NOT EXISTS workouts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      finished_at INTEGER,
      notes TEXT,
      exercises_json TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_workouts_user_active ON workouts(user_id, is_active);
    CREATE INDEX IF NOT EXISTS idx_workouts_user_finished ON workouts(user_id, finished_at DESC);

    CREATE TABLE IF NOT EXISTS user_exercises (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      primary_muscle TEXT NOT NULL,
      secondary_muscles_json TEXT NOT NULL DEFAULT '[]',
      equipment TEXT NOT NULL,
      instructions TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_user_exercises_user_id ON user_exercises(user_id);
  `);

  // Safe forward migration for existing SQLite databases created before visibility/friend_code
  const cols = db
    .prepare('PRAGMA table_info(users)')
    .all() as unknown as Array<{ name: string }>;
  const colNames = new Set(cols.map((c) => c.name));

  if (!colNames.has('profile_visibility')) {
    db.exec(
      "ALTER TABLE users ADD COLUMN profile_visibility TEXT NOT NULL DEFAULT 'public';",
    );
  }
  if (!colNames.has('friend_code')) {
    db.exec('ALTER TABLE users ADD COLUMN friend_code TEXT;');
  }

  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_users_visibility ON users(profile_visibility);',
  );
  db.exec(
    'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_friend_code ON users(friend_code);',
  );

  // Backfill any rows missing a secret friend_code
  const missingCodes = db
    .prepare("SELECT id FROM users WHERE friend_code IS NULL OR friend_code = ''")
    .all() as unknown as Array<{ id: string }>;
  if (missingCodes.length > 0) {
    const updateStmt = db.prepare('UPDATE users SET friend_code = ? WHERE id = ?');
    for (const row of missingCodes) {
      updateStmt.run(generateUniqueFriendCode(db), row.id);
    }
  }
}

export function seedDemoUsersIfEmpty(db: DatabaseSync): boolean {
  const countRow = db.prepare('SELECT COUNT(*) AS count FROM users').get() as
    | { count: number }
    | undefined;
  if ((countRow?.count ?? 0) > 0) return false;

  const now = Date.now();
  const passwordHash = hashPassword(DEMO_PASSWORD);

  const insertUser = db.prepare(`
    INSERT INTO users (
      id, email, email_verified, username, display_name, password_hash,
      role, status, profile_visibility, friend_code, unit_preference, experience_level, primary_goal,
      bodyweight, bio, last_login_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertOAuth = db.prepare(`
    INSERT INTO oauth_accounts (id, user_id, provider, provider_user_id, provider_email, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertWorkout = db.prepare(`
    INSERT INTO workouts (
      id, user_id, title, started_at, finished_at, notes, exercises_json,
      is_demo, is_active, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
  `);

  DEMO_ACCOUNTS.forEach((account, index) => {
    const userId = randomUUID();
    const createdIso = new Date(now - (30 - index * 5) * 86_400_000).toISOString();
    const lastLoginIso = new Date(now - (index + 1) * 3_600_000 * 6).toISOString();

    insertUser.run(
      userId,
      account.email,
      1,
      account.username,
      account.displayName,
      passwordHash,
      account.role,
      account.profileVisibility,
      generateUniqueFriendCode(db),
      account.unitPreference,
      account.experienceLevel,
      account.primaryGoal,
      account.bodyweight,
      account.bio,
      lastLoginIso,
      createdIso,
      createdIso,
    );

    for (const provider of account.demoProviders) {
      insertOAuth.run(
        randomUUID(),
        userId,
        provider,
        `demo_${provider}_${account.username}`,
        account.email,
        createdIso,
      );
    }

    const workoutStart = now - (index + 2) * 86_400_000;
    const workoutFinish = workoutStart + 52 * 60_000;
    const sampleExercises = [
      {
        id: `wex-seed-${index}-1`,
        exerciseId: 'ex-barbell-bench-press',
        exerciseName: 'Bench Press (Barbell)',
        primaryMuscle: 'Chest',
        equipment: 'Barbell',
        sets: [
          {
            id: `set-seed-${index}-1`,
            weightKg: 80 + (3 - index) * 10,
            reps: 6,
            setType: 'normal',
            completed: true,
            completedAt: workoutStart + 12 * 60_000,
          },
          {
            id: `set-seed-${index}-2`,
            weightKg: 85 + (3 - index) * 10,
            reps: 5,
            setType: 'normal',
            completed: true,
            completedAt: workoutStart + 18 * 60_000,
          },
        ],
      },
      {
        id: `wex-seed-${index}-2`,
        exerciseId: 'ex-barbell-back-squat',
        exerciseName: 'Back Squat (Barbell)',
        primaryMuscle: 'Quadriceps',
        equipment: 'Barbell',
        sets: [
          {
            id: `set-seed-${index}-3`,
            weightKg: 100 + (3 - index) * 15,
            reps: 5,
            setType: 'normal',
            completed: true,
            completedAt: workoutStart + 35 * 60_000,
          },
        ],
      },
    ];

    insertWorkout.run(
      randomUUID(),
      userId,
      index % 2 === 0
        ? 'Nemean Push — Chest & Shoulders'
        : 'Pillars of Heracles — Lower Body',
      workoutStart,
      workoutFinish,
      'Seeded inaugural labour linked to lifter profile.',
      JSON.stringify(sampleExercises),
      createdIso,
      createdIso,
    );

    recordAuditEvent(db, {
      userId,
      event: 'register',
      ipAddress: '127.0.0.1',
      metadata: { seeded: true, role: account.role },
      createdAt: createdIso,
    });
  });

  return true;
}

export function recordAuditEvent(
  db: DatabaseSync,
  params: {
    userId: string | null;
    event: AuditEvent;
    ipAddress?: string;
    metadata?: Record<string, unknown>;
    createdAt?: string;
  },
): void {
  db.prepare(`
    INSERT INTO auth_audit_logs (id, user_id, event, ip_address, metadata, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    randomUUID(),
    params.userId,
    params.event,
    params.ipAddress ?? '',
    JSON.stringify(params.metadata ?? {}),
    params.createdAt ?? new Date().toISOString(),
  );
}

export function createUserSession(
  db: DatabaseSync,
  params: {
    userId: string;
    userAgent: string;
    ipAddress: string;
    ttlDays: number;
  },
): { sessionId: string; rawToken: string; expiresAt: string; maxAgeSec: number } {
  const sessionId = randomUUID();
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashSessionToken(rawToken);
  const now = Date.now();
  const maxAgeSec = params.ttlDays * 24 * 60 * 60;
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + maxAgeSec * 1000).toISOString();

  db.prepare(`
    INSERT INTO sessions (id, user_id, token_hash, user_agent, ip_address, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    sessionId,
    params.userId,
    tokenHash,
    params.userAgent.slice(0, 255),
    params.ipAddress.slice(0, 64),
    expiresAt,
    createdAt,
  );

  return { sessionId, rawToken, expiresAt, maxAgeSec };
}

export function findSessionByRawToken(
  db: DatabaseSync,
  rawToken: string,
): { session: SessionRow; user: UserRow } | null {
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  const session = db
    .prepare('SELECT * FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as SessionRow | undefined;

  if (!session) return null;

  if (Date.parse(session.expires_at) <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(session.id);
    return null;
  }

  const user = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(session.user_id) as UserRow | undefined;

  if (!user || user.status === 'suspended') {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(session.id);
    return null;
  }

  return { session, user };
}

export function getLinkedOAuthAccounts(
  db: DatabaseSync,
  userId: string,
): OAuthAccountRow[] {
  return db
    .prepare('SELECT * FROM oauth_accounts WHERE user_id = ? ORDER BY created_at ASC')
    .all(userId) as unknown as OAuthAccountRow[];
}

export function getUserWorkoutCount(db: DatabaseSync, userId: string): number {
  const row = db
    .prepare(
      'SELECT COUNT(*) AS count FROM workouts WHERE user_id = ? AND is_active = 0',
    )
    .get(userId) as { count: number } | undefined;
  return row?.count ?? 0;
}

export function getFriendIds(db: DatabaseSync, userId: string): Set<string> {
  const rows = db
    .prepare('SELECT friend_id FROM friendships WHERE user_id = ?')
    .all(userId) as unknown as Array<{ friend_id: string }>;
  return new Set(rows.map((r) => r.friend_id));
}

export function areFriends(
  db: DatabaseSync,
  userIdA: string,
  userIdB: string,
): boolean {
  const row = db
    .prepare('SELECT 1 FROM friendships WHERE user_id = ? AND friend_id = ?')
    .get(userIdA, userIdB);
  return Boolean(row);
}

export function formatPublicUser(
  user: UserRow,
  options: {
    viewer: UserRow | null;
    oauthAccounts: OAuthAccountRow[];
    workoutsCount: number;
    isFriend?: boolean;
    includeAccountDetails?: boolean;
  },
): PublicUser {
  const isSelf = options.viewer !== null && options.viewer.id === user.id;
  const canSeeFullEmail =
    options.viewer !== null &&
    (options.viewer.role === 'admin' || isSelf);

  const providers = Array.from(
    new Set(options.oauthAccounts.map((acc) => acc.provider)),
  );

  const linkedDetails: LinkedProviderSummary[] | undefined =
    options.includeAccountDetails
      ? options.oauthAccounts.map((acc) => ({
          provider: acc.provider,
          providerEmail:
            acc.provider_email && !canSeeFullEmail
              ? maskEmail(acc.provider_email)
              : acc.provider_email,
          linkedAt: acc.created_at,
        }))
      : undefined;

  return {
    id: user.id,
    email: canSeeFullEmail ? user.email : maskEmail(user.email),
    emailMasked: !canSeeFullEmail,
    emailVerified: Boolean(user.email_verified),
    username: user.username,
    displayName: user.display_name,
    hasPassword: Boolean(user.password_hash),
    role: user.role,
    status: user.status,
    profileVisibility: user.profile_visibility || 'public',
    ...(isSelf ? { friendCode: user.friend_code } : {}),
    isFriend: Boolean(options.isFriend),
    unitPreference: user.unit_preference,
    experienceLevel: user.experience_level,
    primaryGoal: user.primary_goal,
    bodyweight: user.bodyweight,
    bio: user.bio,
    providers,
    ...(linkedDetails ? { oauthAccounts: linkedDetails } : {}),
    workoutsCount: options.workoutsCount,
    lastLoginAt: user.last_login_at,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

function getHeraclesRankForServer(totalLabours: number): {
  tier: string;
  title: string;
} {
  if (totalLabours >= 120) return { tier: 'XII', title: 'Immortal of Olympus' };
  if (totalLabours >= 90) return { tier: 'XI', title: 'Bearer of Atlas' };
  if (totalLabours >= 60) return { tier: 'IX', title: 'Tamer of Cerberus' };
  if (totalLabours >= 30) return { tier: 'VI', title: 'Breaker of the Hydra' };
  if (totalLabours >= 12) return { tier: 'III', title: 'Slayer of Nemea' };
  return { tier: 'I', title: 'Initiate of Thebes' };
}

export function computeUserProgressSummary(
  db: DatabaseSync,
  user: UserRow,
): LifterProgressSummary {
  const rows = db
    .prepare(
      'SELECT id, title, started_at, finished_at, exercises_json FROM workouts WHERE user_id = ? AND is_active = 0 ORDER BY COALESCE(finished_at, started_at) DESC',
    )
    .all(user.id) as unknown as Array<{
    id: string;
    title: string;
    started_at: number;
    finished_at: number | null;
    exercises_json: string;
  }>;

  let totalVolumeKg = 0;
  let totalSets = 0;
  const muscleVolume = new Map<string, number>();

  const recentLabours: LifterProgressSummary['recentLabours'] = [];

  for (const row of rows) {
    let workoutVolume = 0;
    let workoutSets = 0;
    try {
      const exercises = JSON.parse(row.exercises_json) as Array<{
        primaryMuscle?: string;
        sets?: Array<{
          weightKg?: number | null;
          reps?: number | null;
          completed?: boolean;
        }>;
      }>;
      for (const ex of exercises) {
        let exVol = 0;
        for (const s of ex.sets || []) {
          if (s.completed && typeof s.reps === 'number' && s.reps > 0) {
            workoutSets += 1;
            const w = typeof s.weightKg === 'number' && s.weightKg > 0 ? s.weightKg : 0;
            exVol += w * s.reps;
          }
        }
        workoutVolume += exVol;
        if (ex.primaryMuscle && exVol > 0) {
          muscleVolume.set(
            ex.primaryMuscle,
            (muscleVolume.get(ex.primaryMuscle) || 0) + exVol,
          );
        }
      }
    } catch {
      // ignore malformed json
    }

    totalVolumeKg += workoutVolume;
    totalSets += workoutSets;

    if (recentLabours.length < 5) {
      const finishedAt = row.finished_at ?? row.started_at;
      const durationMin = Math.max(
        1,
        Math.round((finishedAt - row.started_at) / 60_000),
      );
      recentLabours.push({
        id: row.id,
        title: row.title,
        finishedAt,
        volumeKg: Math.round(workoutVolume),
        setsCount: workoutSets,
        durationMin,
      });
    }
  }

  let dominantMuscle: string | null = null;
  let maxMuscleVol = 0;
  for (const [muscle, vol] of muscleVolume.entries()) {
    if (vol > maxMuscleVol) {
      maxMuscleVol = vol;
      dominantMuscle = muscle;
    }
  }

  const rank = getHeraclesRankForServer(rows.length);

  return {
    userId: user.id,
    displayName: user.display_name,
    username: user.username,
    unitPreference: user.unit_preference,
    rankTier: rank.tier,
    rankTitle: rank.title,
    totalLabours: rows.length,
    totalVolumeKg: Math.round(totalVolumeKg),
    totalSets,
    dominantMuscle,
    recentLabours,
  };
}

export function generateUniqueUsername(db: DatabaseSync, seed: string): string {
  const base = slugifyUsernameCandidate(seed);
  const existsStmt = db.prepare('SELECT 1 FROM users WHERE username = ?');
  if (!existsStmt.get(base)) return base;

  for (let i = 1; i <= 999; i += 1) {
    const suffix = String(i);
    const candidate = `${base.slice(0, 24 - suffix.length)}${suffix}`;
    if (!existsStmt.get(candidate)) return candidate;
  }

  return `lifter_${randomUUID().slice(0, 8)}`;
}

export function cleanupExpiredTokens(db: DatabaseSync): void {
  const nowIso = new Date().toISOString();
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(nowIso);
  db.prepare('DELETE FROM oauth_states WHERE expires_at <= ?').run(nowIso);
}
