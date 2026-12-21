import { createClient, type Client as LibsqlClient, type InValue } from '@libsql/client/http';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  generateFriendCode,
  generateOpaqueToken,
  hashSessionToken,
  isValidChampionGender,
  maskEmail,
  slugifyUsernameCandidate,
} from './security.ts';
import {
  PATRON_POLISES,
  type AuditEvent,
  type LifterProgressSummary,
  type LinkedProviderSummary,
  type OAuthAccountRow,
  type PatronPolis,
  type PublicUser,
  type SessionRow,
  type UserRow,
} from './types.ts';

function isValidPatronPolis(value: unknown): value is PatronPolis {
  return (
    typeof value === 'string' &&
    (PATRON_POLISES as readonly string[]).includes(value)
  );
}

export type SqlArg = string | number | null | Uint8Array;

export interface DbClient {
  readonly engine: string;
  readonly locationLabel: string;
  readonly isRemote: boolean;
  get<T = Record<string, unknown>>(
    sql: string,
    ...args: SqlArg[]
  ): Promise<T | undefined>;
  all<T = Record<string, unknown>>(sql: string, ...args: SqlArg[]): Promise<T[]>;
  run(sql: string, ...args: SqlArg[]): Promise<{ changes: number }>;
  execMultiple(statements: string[]): Promise<void>;
  batch(statements: Array<{ sql: string; args?: SqlArg[] }>): Promise<void>;
  close(): Promise<void>;
}

export interface OpenDatabaseOptions {
  dbPath?: string;
  tursoDatabaseUrl?: string;
  tursoAuthToken?: string;
}

export function normalizeTursoUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('libsql://')) {
    return `https://${trimmed.slice('libsql://'.length)}`;
  }
  return trimmed;
}

function getSafeHostLabel(rawUrl: string): string {
  try {
    const parsed = new URL(normalizeTursoUrl(rawUrl));
    return parsed.host || 'turso.io';
  } catch {
    return 'turso.io';
  }
}

function mapLibsqlRow<T>(
  columns: string[],
  row: Record<string, unknown>,
): T {
  const obj: Record<string, unknown> = {};
  for (const col of columns) {
    const val = row[col];
    obj[col] = typeof val === 'bigint' ? Number(val) : val;
  }
  return obj as T;
}

export function createTursoDbClient(
  rawUrl: string,
  authToken?: string,
  customClient?: LibsqlClient,
): DbClient {
  const url = normalizeTursoUrl(rawUrl);
  const client =
    customClient ??
    createClient({
      url,
      authToken: authToken?.trim() || undefined,
    });

  return {
    engine: 'Turso (libSQL Cloud SQLite)',
    locationLabel: getSafeHostLabel(rawUrl),
    isRemote: true,

    async get<T = Record<string, unknown>>(
      sql: string,
      ...args: SqlArg[]
    ): Promise<T | undefined> {
      const rs = await client.execute({
        sql,
        args: args as InValue[],
      });
      if (rs.rows.length === 0) return undefined;
      return mapLibsqlRow<T>(
        rs.columns,
        rs.rows[0] as unknown as Record<string, unknown>,
      );
    },

    async all<T = Record<string, unknown>>(
      sql: string,
      ...args: SqlArg[]
    ): Promise<T[]> {
      const rs = await client.execute({
        sql,
        args: args as InValue[],
      });
      return rs.rows.map((row) =>
        mapLibsqlRow<T>(rs.columns, row as unknown as Record<string, unknown>),
      );
    },

    async run(sql: string, ...args: SqlArg[]): Promise<{ changes: number }> {
      const rs = await client.execute({
        sql,
        args: args as InValue[],
      });
      return { changes: Number(rs.rowsAffected ?? 0) };
    },

    async execMultiple(statements: string[]): Promise<void> {
      const cleaned = statements.map((s) => s.trim()).filter(Boolean);
      if (cleaned.length === 0) return;
      await client.batch(cleaned, 'write');
    },

    async batch(
      statements: Array<{ sql: string; args?: SqlArg[] }>,
    ): Promise<void> {
      if (statements.length === 0) return;
      await client.batch(
        statements.map((s) => ({
          sql: s.sql,
          args: (s.args ?? []) as InValue[],
        })),
        'write',
      );
    },

    async close(): Promise<void> {
      client.close();
    },
  };
}

export function createLocalSqliteClient(dbPath: string): DbClient {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    sqlite.exec('PRAGMA journal_mode = WAL;');
  }
  sqlite.exec('PRAGMA busy_timeout = 5000;');

  return {
    engine: 'SQLite (node:sqlite WAL)',
    locationLabel: dbPath === ':memory:' ? ':memory:' : path.basename(dbPath),
    isRemote: false,

    async get<T = Record<string, unknown>>(
      sql: string,
      ...args: SqlArg[]
    ): Promise<T | undefined> {
      return sqlite.prepare(sql).get(...args) as T | undefined;
    },

    async all<T = Record<string, unknown>>(
      sql: string,
      ...args: SqlArg[]
    ): Promise<T[]> {
      return sqlite.prepare(sql).all(...args) as unknown as T[];
    },

    async run(sql: string, ...args: SqlArg[]): Promise<{ changes: number }> {
      const info = sqlite.prepare(sql).run(...args);
      return { changes: Number(info.changes ?? 0) };
    },

    async execMultiple(statements: string[]): Promise<void> {
      for (const stmt of statements) {
        const trimmed = stmt.trim();
        if (trimmed) {
          sqlite.exec(trimmed);
        }
      }
    },

    async batch(
      statements: Array<{ sql: string; args?: SqlArg[] }>,
    ): Promise<void> {
      if (statements.length === 0) return;
      sqlite.exec('BEGIN');
      try {
        for (const stmt of statements) {
          sqlite.prepare(stmt.sql).run(...(stmt.args ?? []));
        }
        sqlite.exec('COMMIT');
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },

    async close(): Promise<void> {
      sqlite.close();
    },
  };
}

export async function openDatabase(
  input: string | OpenDatabaseOptions,
): Promise<DbClient> {
  const opts: OpenDatabaseOptions =
    typeof input === 'string' ? { dbPath: input } : input;

  const tursoUrl = (opts.tursoDatabaseUrl || '').trim();
  const db = tursoUrl
    ? createTursoDbClient(tursoUrl, opts.tursoAuthToken)
    : createLocalSqliteClient(opts.dbPath || ':memory:');

  await applyMigrations(db);
  return db;
}

export async function generateUniqueFriendCode(db: DbClient): Promise<string> {
  for (let i = 0; i < 32; i += 1) {
    const code = generateFriendCode();
    const existing = await db.get(
      'SELECT 1 FROM users WHERE friend_code = ?',
      code,
    );
    if (!existing) return code;
  }
  return `HRC-${randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    email_verified INTEGER NOT NULL DEFAULT 0,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name TEXT NOT NULL,
    avatar_url TEXT,
    password_hash TEXT,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'coach', 'admin')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
    profile_visibility TEXT NOT NULL DEFAULT 'public' CHECK (profile_visibility IN ('public', 'private')),
    friend_code TEXT UNIQUE,
    unit_preference TEXT NOT NULL DEFAULT 'kg' CHECK (unit_preference IN ('lb', 'kg')),
    experience_level TEXT NOT NULL DEFAULT 'intermediate' CHECK (experience_level IN ('beginner', 'intermediate', 'advanced')),
    primary_goal TEXT NOT NULL DEFAULT 'strength' CHECK (primary_goal IN ('hypertrophy', 'strength', 'powerlifting', 'general')),
    gender TEXT NOT NULL DEFAULT 'neutral' CHECK (gender IN ('male', 'female', 'neutral')),
    patron_polis TEXT NOT NULL DEFAULT 'sparta',
    bodyweight REAL,
    age INTEGER,
    height_cm REAL,
    address TEXT NOT NULL DEFAULT '',
    hobbies TEXT NOT NULL DEFAULT '',
    social_links_json TEXT NOT NULL DEFAULT '{}',
    bio TEXT NOT NULL DEFAULT '',
    onboarding_completed INTEGER NOT NULL DEFAULT 0,
    last_login_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)',
  'CREATE INDEX IF NOT EXISTS idx_users_status ON users(status)',
  'CREATE INDEX IF NOT EXISTS idx_users_goal ON users(primary_goal)',
  'CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC)',
  'CREATE INDEX IF NOT EXISTS idx_users_last_login_at ON users(last_login_at DESC)',
  `CREATE TABLE IF NOT EXISTS friendships (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    friend_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    UNIQUE (user_id, friend_id)
  )`,
  'CREATE INDEX IF NOT EXISTS idx_friendships_user_id ON friendships(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_friendships_friend_id ON friendships(friend_id)',
  `CREATE TABLE IF NOT EXISTS pantheon_reactions (
    id TEXT PRIMARY KEY,
    from_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('salute', 'flex', 'clockIt')),
    seen_at TEXT,
    created_at TEXT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS idx_pantheon_reactions_to_user ON pantheon_reactions(to_user_id, created_at DESC)',
  'CREATE INDEX IF NOT EXISTS idx_pantheon_reactions_from_user ON pantheon_reactions(from_user_id, created_at DESC)',
  `CREATE TABLE IF NOT EXISTS oauth_accounts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('apple', 'google', 'meta')),
    provider_user_id TEXT NOT NULL,
    provider_email TEXT,
    created_at TEXT NOT NULL,
    UNIQUE (provider, provider_user_id)
  )`,
  'CREATE INDEX IF NOT EXISTS idx_oauth_accounts_user_id ON oauth_accounts(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_oauth_accounts_provider ON oauth_accounts(provider)',
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    user_agent TEXT NOT NULL DEFAULT '',
    ip_address TEXT NOT NULL DEFAULT '',
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at)',
  `CREATE TABLE IF NOT EXISTS oauth_states (
    state TEXT PRIMARY KEY,
    provider TEXT NOT NULL CHECK (provider IN ('apple', 'google', 'meta')),
    code_verifier TEXT,
    nonce TEXT,
    link_user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS idx_oauth_states_expires_at ON oauth_states(expires_at)',
  `CREATE TABLE IF NOT EXISTS auth_audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    event TEXT NOT NULL CHECK (event IN (
      'register',
      'login_success',
      'login_failed',
      'logout',
      'password_changed',
      'oauth_login',
      'data_exported',
      'account_deleted',
      'admin_created_user',
      'admin_updated_user'
    )),
    ip_address TEXT NOT NULL DEFAULT '',
    metadata TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON auth_audit_logs(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON auth_audit_logs(created_at DESC)',
  `CREATE TABLE IF NOT EXISTS workouts (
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
  )`,
  'CREATE INDEX IF NOT EXISTS idx_workouts_user_active ON workouts(user_id, is_active)',
  'CREATE INDEX IF NOT EXISTS idx_workouts_user_finished ON workouts(user_id, finished_at DESC)',
  `CREATE TABLE IF NOT EXISTS user_exercises (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    primary_muscle TEXT NOT NULL,
    secondary_muscles_json TEXT NOT NULL DEFAULT '[]',
    equipment TEXT NOT NULL,
    instructions TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS idx_user_exercises_user_id ON user_exercises(user_id)',
];

export async function applyMigrations(db: DbClient): Promise<void> {
  await db.execMultiple(SCHEMA_STATEMENTS);

  // Safe forward migration for existing SQLite / Turso databases
  const cols = await db.all<{ name: string }>('PRAGMA table_info(users)');
  const colNames = new Set(cols.map((c) => c.name));

  const alterStmts: string[] = [];
  if (!colNames.has('profile_visibility')) {
    alterStmts.push(
      "ALTER TABLE users ADD COLUMN profile_visibility TEXT NOT NULL DEFAULT 'public'",
    );
  }
  if (!colNames.has('friend_code')) {
    alterStmts.push('ALTER TABLE users ADD COLUMN friend_code TEXT');
  }
  if (!colNames.has('avatar_url')) {
    alterStmts.push('ALTER TABLE users ADD COLUMN avatar_url TEXT');
  }
  if (!colNames.has('age')) {
    alterStmts.push('ALTER TABLE users ADD COLUMN age INTEGER');
  }
  if (!colNames.has('height_cm')) {
    alterStmts.push('ALTER TABLE users ADD COLUMN height_cm REAL');
  }
  if (!colNames.has('address')) {
    alterStmts.push("ALTER TABLE users ADD COLUMN address TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has('hobbies')) {
    alterStmts.push("ALTER TABLE users ADD COLUMN hobbies TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has('social_links_json')) {
    alterStmts.push(
      "ALTER TABLE users ADD COLUMN social_links_json TEXT NOT NULL DEFAULT '{}'",
    );
  }
  if (!colNames.has('gender')) {
    alterStmts.push(
      "ALTER TABLE users ADD COLUMN gender TEXT NOT NULL DEFAULT 'neutral'",
    );
  }
  if (!colNames.has('patron_polis')) {
    alterStmts.push(
      "ALTER TABLE users ADD COLUMN patron_polis TEXT NOT NULL DEFAULT 'sparta'",
    );
  }
  if (!colNames.has('onboarding_completed')) {
    alterStmts.push(
      'ALTER TABLE users ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 1',
    );
  }
  alterStmts.push(
    'CREATE INDEX IF NOT EXISTS idx_users_visibility ON users(profile_visibility)',
    'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_friend_code ON users(friend_code)',
  );
  await db.execMultiple(alterStmts);

  // Migrate pre-existing pantheon_reactions tables that lacked seen_at
  try {
    const rxCols = await db.all<{ name: string }>('PRAGMA table_info(pantheon_reactions)');
    const rxNames = new Set(rxCols.map((c) => c.name));
    if (rxCols.length > 0 && !rxNames.has('seen_at')) {
      await db.run('ALTER TABLE pantheon_reactions ADD COLUMN seen_at TEXT');
    }
  } catch {
    // Table will already match schema on fresh databases
  }

  // Backfill any rows missing a secret friend_code
  const missingCodes = await db.all<{ id: string }>(
    "SELECT id FROM users WHERE friend_code IS NULL OR friend_code = ''",
  );
  if (missingCodes.length > 0) {
    for (const row of missingCodes) {
      const code = await generateUniqueFriendCode(db);
      await db.run('UPDATE users SET friend_code = ? WHERE id = ?', code, row.id);
    }
  }

  // Re-categorize existing forged forearm exercises saved under Biceps
  // before Forearms was added as a dedicated muscle group.
  await db.run(
    `UPDATE user_exercises
     SET primary_muscle = 'Forearms'
     WHERE primary_muscle = 'Biceps'
       AND (
         LOWER(name) LIKE '%wrist%'
         OR LOWER(name) LIKE '%forearm%'
         OR LOWER(name) LIKE '%brachioradialis%'
         OR (LOWER(name) LIKE '%reverse%' AND LOWER(name) LIKE '%curl%')
         OR LOWER(name) LIKE '%grip%'
         OR LOWER(name) LIKE '%farmer%'
       )`,
  );

  // Upgrade existing auth_audit_logs CHECK constraint to allow data_exported & account_deleted
  const auditMeta = await db.get<{ sql: string | null }>(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'auth_audit_logs'",
  );
  if (auditMeta?.sql && !auditMeta.sql.includes("'account_deleted'")) {
    await db.execMultiple([
      `CREATE TABLE IF NOT EXISTS auth_audit_logs_v2 (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        event TEXT NOT NULL CHECK (event IN (
          'register',
          'login_success',
          'login_failed',
          'logout',
          'password_changed',
          'oauth_login',
          'data_exported',
          'account_deleted',
          'admin_created_user',
          'admin_updated_user'
        )),
        ip_address TEXT NOT NULL DEFAULT '',
        metadata TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL
      )`,
      'INSERT OR IGNORE INTO auth_audit_logs_v2 (id, user_id, event, ip_address, metadata, created_at) SELECT id, user_id, event, ip_address, metadata, created_at FROM auth_audit_logs',
      'DROP TABLE auth_audit_logs',
      'ALTER TABLE auth_audit_logs_v2 RENAME TO auth_audit_logs',
      'CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON auth_audit_logs(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON auth_audit_logs(created_at DESC)',
    ]);
  }
}

export async function recordAuditEvent(
  db: DbClient,
  params: {
    userId: string | null;
    event: AuditEvent;
    ipAddress?: string;
    metadata?: Record<string, unknown>;
    createdAt?: string;
  },
): Promise<void> {
  await db.run(
    `INSERT INTO auth_audit_logs (id, user_id, event, ip_address, metadata, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    randomUUID(),
    params.userId,
    params.event,
    params.ipAddress ?? '',
    JSON.stringify(params.metadata ?? {}),
    params.createdAt ?? new Date().toISOString(),
  );
}

export async function createUserSession(
  db: DbClient,
  params: {
    userId: string;
    userAgent: string;
    ipAddress: string;
    ttlDays: number;
  },
): Promise<{
  sessionId: string;
  rawToken: string;
  expiresAt: string;
  maxAgeSec: number;
}> {
  const sessionId = randomUUID();
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashSessionToken(rawToken);
  const now = Date.now();
  const maxAgeSec = params.ttlDays * 24 * 60 * 60;
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + maxAgeSec * 1000).toISOString();

  await db.run(
    `INSERT INTO sessions (id, user_id, token_hash, user_agent, ip_address, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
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

export async function findSessionByRawToken(
  db: DbClient,
  rawToken: string,
): Promise<{ session: SessionRow; user: UserRow } | null> {
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  const session = await db.get<SessionRow>(
    'SELECT * FROM sessions WHERE token_hash = ?',
    tokenHash,
  );

  if (!session) return null;

  if (Date.parse(session.expires_at) <= Date.now()) {
    await db.run('DELETE FROM sessions WHERE id = ?', session.id);
    return null;
  }

  const user = await db.get<UserRow>(
    'SELECT * FROM users WHERE id = ?',
    session.user_id,
  );

  if (!user || user.status === 'suspended') {
    await db.run('DELETE FROM sessions WHERE id = ?', session.id);
    return null;
  }

  return { session, user };
}

export async function getLinkedOAuthAccounts(
  db: DbClient,
  userId: string,
): Promise<OAuthAccountRow[]> {
  return db.all<OAuthAccountRow>(
    'SELECT * FROM oauth_accounts WHERE user_id = ? ORDER BY created_at ASC',
    userId,
  );
}

export async function getUserWorkoutCount(
  db: DbClient,
  userId: string,
): Promise<number> {
  const row = await db.get<{ count: number }>(
    'SELECT COUNT(*) AS count FROM workouts WHERE user_id = ? AND is_active = 0',
    userId,
  );
  return Number(row?.count ?? 0);
}

export async function getFriendIds(
  db: DbClient,
  userId: string,
): Promise<Set<string>> {
  const rows = await db.all<{ friend_id: string }>(
    'SELECT friend_id FROM friendships WHERE user_id = ?',
    userId,
  );
  return new Set(rows.map((r) => r.friend_id));
}

export async function areFriends(
  db: DbClient,
  userIdA: string,
  userIdB: string,
): Promise<boolean> {
  const row = await db.get(
    'SELECT 1 FROM friendships WHERE user_id = ? AND friend_id = ?',
    userIdA,
    userIdB,
  );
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
    options.viewer !== null && (options.viewer.role === 'admin' || isSelf);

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

  let parsedSocials: PublicUser['socialLinks'] = {};
  if (user.social_links_json) {
    try {
      const raw = JSON.parse(user.social_links_json) as Record<string, unknown>;
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        const clean: Record<string, string> = {};
        for (const [k, v] of Object.entries(raw)) {
          if (typeof v === 'string' && v.trim()) {
            clean[k] = v.trim();
          }
        }
        parsedSocials = clean as PublicUser['socialLinks'];
      }
    } catch {
      parsedSocials = {};
    }
  }

  return {
    id: user.id,
    email: canSeeFullEmail ? user.email : maskEmail(user.email),
    emailMasked: !canSeeFullEmail,
    emailVerified: Boolean(user.email_verified),
    username: user.username,
    displayName: user.display_name,
    avatarUrl: user.avatar_url ?? null,
    hasPassword: Boolean(user.password_hash),
    role: user.role,
    status: user.status,
    profileVisibility: user.profile_visibility || 'public',
    ...(isSelf ? { friendCode: user.friend_code } : {}),
    isFriend: Boolean(options.isFriend),
    unitPreference: user.unit_preference,
    experienceLevel: user.experience_level,
    primaryGoal: user.primary_goal,
    gender: isValidChampionGender(user.gender) ? user.gender : 'neutral',
    patronPolis: isValidPatronPolis(user.patron_polis)
      ? user.patron_polis
      : 'sparta',
    bodyweight: user.bodyweight,
    age: user.age ?? null,
    heightCm: user.height_cm ?? null,
    address: user.address ?? '',
    hobbies: user.hobbies ?? '',
    socialLinks: parsedSocials,
    bio: user.bio,
    onboardingCompleted: Boolean(user.onboarding_completed),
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

export async function computeUserProgressSummary(
  db: DbClient,
  user: UserRow,
): Promise<LifterProgressSummary> {
  const rows = await db.all<{
    id: string;
    title: string;
    started_at: number;
    finished_at: number | null;
    exercises_json: string;
  }>(
    'SELECT id, title, started_at, finished_at, exercises_json FROM workouts WHERE user_id = ? AND is_active = 0 ORDER BY COALESCE(finished_at, started_at) DESC',
    user.id,
  );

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
            const w =
              typeof s.weightKg === 'number' && s.weightKg > 0 ? s.weightKg : 0;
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

export async function generateUniqueUsername(
  db: DbClient,
  seed: string,
): Promise<string> {
  const base = slugifyUsernameCandidate(seed);
  if (!(await db.get('SELECT 1 FROM users WHERE username = ?', base))) {
    return base;
  }

  for (let i = 1; i <= 999; i += 1) {
    const suffix = String(i);
    const candidate = `${base.slice(0, 24 - suffix.length)}${suffix}`;
    if (!(await db.get('SELECT 1 FROM users WHERE username = ?', candidate))) {
      return candidate;
    }
  }

  return `lifter_${randomUUID().slice(0, 8)}`;
}

export async function cleanupExpiredTokens(db: DbClient): Promise<void> {
  const nowIso = new Date().toISOString();
  await db.run('DELETE FROM sessions WHERE expires_at <= ?', nowIso);
  await db.run('DELETE FROM oauth_states WHERE expires_at <= ?', nowIso);
}
