import type { Client as LibsqlClient } from '@libsql/client/http';
import assert from 'node:assert/strict';
import { createHmac, generateKeyPairSync, randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { describe, it } from 'node:test';
import { createHeraclesServer } from './app.ts';
import {
  createTursoDbClient,
  type DbClient,
  generateUniqueFriendCode,
  normalizeTursoUrl,
  openDatabase,
  recordAuditEvent,
} from './db.ts';
import { loadServerConfig } from './env.ts';
import type { FetchLike } from './oauth.ts';
import {
  ActionRateLimiter,
  hashPassword,
  SESSION_COOKIE_NAME,
} from './security.ts';
import type { OAuthProvider, ServerConfig } from './types.ts';

const DEMO_PASSWORD = 'TestPassword123';

const TEST_FIXTURE_ACCOUNTS = [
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
    bio: 'Test admin fixture account.',
    providers: ['google'] as OAuthProvider[],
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
    bio: 'Test coach fixture account.',
    providers: ['apple'] as OAuthProvider[],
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
    bio: 'Test public member fixture account.',
    providers: ['google', 'meta'] as OAuthProvider[],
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
    bio: 'Test private member fixture account.',
    providers: [] as OAuthProvider[],
  },
] as const;

async function seedTestFixtureUsers(db: DbClient): Promise<void> {
  const now = Date.now();
  const passwordHash = hashPassword(DEMO_PASSWORD);
  const insertUserSql = `
    INSERT INTO users (
      id, email, email_verified, username, display_name, password_hash,
      role, status, profile_visibility, friend_code, unit_preference, experience_level, primary_goal,
      bodyweight, bio, last_login_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  const insertOAuthSql = `
    INSERT INTO oauth_accounts (id, user_id, provider, provider_user_id, provider_email, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  const insertWorkoutSql = `
    INSERT INTO workouts (
      id, user_id, title, started_at, finished_at, notes, exercises_json,
      is_demo, is_active, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)
  `;

  for (let index = 0; index < TEST_FIXTURE_ACCOUNTS.length; index++) {
    const account = TEST_FIXTURE_ACCOUNTS[index];
    const userId = randomUUID();
    const createdIso = new Date(now - (30 - index * 5) * 86_400_000).toISOString();
    const friendCode = await generateUniqueFriendCode(db);
    await db.run(
      insertUserSql,
      userId,
      account.email,
      1,
      account.username,
      account.displayName,
      passwordHash,
      account.role,
      account.profileVisibility,
      friendCode,
      account.unitPreference,
      account.experienceLevel,
      account.primaryGoal,
      account.bodyweight,
      account.bio,
      createdIso,
      createdIso,
      createdIso,
    );
    for (const provider of account.providers) {
      await db.run(
        insertOAuthSql,
        randomUUID(),
        userId,
        provider,
        `test_${provider}_${account.username}`,
        account.email,
        createdIso,
      );
    }
    const workoutStart = now - (index + 2) * 86_400_000;
    const workoutFinish = workoutStart + 45 * 60_000;
    await db.run(
      insertWorkoutSql,
      randomUUID(),
      userId,
      'Fixture Training Session',
      workoutStart,
      workoutFinish,
      'Test fixture workout.',
      JSON.stringify([
        {
          id: `wex-fixture-${index}-1`,
          exerciseId: 'seed-bench-press-barbell',
          exerciseName: 'Bench Press (Barbell)',
          primaryMuscle: 'Chest',
          equipment: 'Barbell',
          sets: [
            {
              id: `set-fixture-${index}-1`,
              weightKg: 80,
              reps: 6,
              setType: 'normal',
              completed: true,
              completedAt: workoutStart + 10 * 60_000,
            },
          ],
        },
      ]),
      createdIso,
      createdIso,
    );
    await recordAuditEvent(db, {
      userId,
      event: 'register',
      ipAddress: '127.0.0.1',
      metadata: { fixture: true, role: account.role },
      createdAt: createdIso,
    });
  }
}

interface TestClient {
  baseUrl: string;
  request: (
    path: string,
    init?: {
      method?: string;
      headers?: Record<string, string>;
      body?: unknown;
      rawBody?: string;
      cookie?: string;
    },
  ) => Promise<{
    status: number;
    headers: Headers;
    json: Record<string, unknown>;
    setCookie: string;
    cookiePair: string;
  }>;
  close: () => Promise<void>;
  db: DbClient;
}

function extractCookiePair(setCookieHeader: string | null): string {
  if (!setCookieHeader) return '';
  const firstPart = setCookieHeader.split(';')[0]?.trim() || '';
  return firstPart;
}

async function createTestHarness(options?: {
  configOverrides?: Partial<ServerConfig>;
  fetchFn?: FetchLike;
  seedDemo?: boolean;
  registerRateLimiter?: ActionRateLimiter;
  codexRateLimiter?: ActionRateLimiter;
}): Promise<TestClient> {
  const db = await openDatabase(':memory:');
  if (options?.seedDemo !== false) {
    await seedTestFixtureUsers(db);
  }
  const config = loadServerConfig({
    dbPath: ':memory:',
    tursoDatabaseUrl: '',
    tursoAuthToken: '',
    appOrigin: 'http://localhost:5173',
    isProduction: false,
    googleClientId: '',
    googleClientSecret: '',
    appleClientId: '',
    appleTeamId: '',
    appleKeyId: '',
    applePrivateKey: '',
    metaAppId: '',
    metaAppSecret: '',
    ...options?.configOverrides,
  });

  const { server } = createHeraclesServer({
    db,
    config,
    fetchFn: options?.fetchFn,
    registerRateLimiter: options?.registerRateLimiter,
    codexRateLimiter: options?.codexRateLimiter,
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    db,
    async request(path, init = {}) {
      const headers: Record<string, string> = {
        accept: 'application/json',
        ...(init.headers || {}),
      };
      if (init.cookie) {
        headers.cookie = init.cookie;
      }

      let bodyStr: string | undefined;
      if (init.rawBody !== undefined) {
        bodyStr = init.rawBody;
      } else if (init.body !== undefined) {
        headers['content-type'] = 'application/json';
        bodyStr = JSON.stringify(init.body);
      }

      const res = await fetch(`${baseUrl}${path}`, {
        method: init.method || 'GET',
        headers,
        body: bodyStr,
        redirect: 'manual',
      });

      const setCookie = res.headers.get('set-cookie') || '';
      const text = await res.text();
      let json: Record<string, unknown> = {};
      if (text) {
        try {
          json = JSON.parse(text) as Record<string, unknown>;
        } catch {
          json = { raw: text };
        }
      }

      return {
        status: res.status,
        headers: res.headers,
        json,
        setCookie,
        cookiePair: extractCookiePair(setCookie),
      };
    },
    async close() {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await db.close();
    },
  };
}

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString(
    'base64url',
  );
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.fakesig`;
}

describe('HERACLES Auth, User Catalog, RBAC & OAuth Integration Suite', () => {
  it('enforces password rules, rejects duplicate email/username, and hashes session tokens with SHA-256', async () => {
    const app = await createTestHarness();
    try {
      // Too short
      const shortRes = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'leonidas@sparta.gr',
          username: 'leonidas',
          displayName: 'Leonidas I',
          password: 'short1',
        },
      });
      assert.equal(shortRes.status, 400);

      // Missing number
      const noNumRes = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'leonidas@sparta.gr',
          username: 'leonidas',
          displayName: 'Leonidas I',
          password: 'OnlyLettersHere',
        },
      });
      assert.equal(noNumRes.status, 400);

      // Missing letter
      const noLetterRes = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'leonidas@sparta.gr',
          username: 'leonidas',
          displayName: 'Leonidas I',
          password: '1234567890',
        },
      });
      assert.equal(noLetterRes.status, 400);

      // Valid registration
      const okRes = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: '  Leonidas@Sparta.GR ',
          username: 'Leonidas_300',
          displayName: 'Leonidas of Sparta',
          password: 'SpartaStrong300',
          unitPreference: 'kg',
          experienceLevel: 'advanced',
          primaryGoal: 'strength',
          bodyweight: 94.5,
          bio: 'Molon labe.',
        },
      });
      assert.equal(okRes.status, 201);
      assert.match(okRes.setCookie, new RegExp(`${SESSION_COOKIE_NAME}=`));
      assert.match(okRes.setCookie, /HttpOnly/i);
      assert.match(okRes.setCookie, /SameSite=Lax/i);

      const user = okRes.json.user as Record<string, unknown>;
      assert.equal(user.email, 'leonidas@sparta.gr');
      assert.equal(user.username, 'leonidas_300');
      assert.equal(user.role, 'member');
      assert.equal(user.status, 'active');

      // Ensure raw token is NOT stored in sessions table (only SHA-256 hash)
      const rawToken = decodeURIComponent(okRes.cookiePair.split('=')[1] || '');
      const sessionRows = await app.db.all<{ token_hash: string }>(
        'SELECT token_hash FROM sessions',
      );
      assert.equal(sessionRows.length, 1);
      assert.notEqual(sessionRows[0].token_hash, rawToken);
      assert.equal(sessionRows[0].token_hash.length, 64);

      // Duplicate email (different casing) rejected
      const dupEmail = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'LEONIDAS@sparta.gr',
          username: 'other_handle',
          displayName: 'Other User',
          password: 'ValidPassword1',
        },
      });
      assert.equal(dupEmail.status, 409);

      // Duplicate username rejected
      const dupUsername = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'new@sparta.gr',
          username: 'leonidas_300',
          displayName: 'Other User',
          password: 'ValidPassword1',
        },
      });
      assert.equal(dupUsername.status, 409);
    } finally {
      await app.close();
    }
  });

  it('supports login, session persistence, rate limiting, logout, logout-all, and password change', async () => {
    const app = await createTestHarness();
    try {
      // Generic invalid credentials error for unknown email & wrong password
      const bad1 = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'nobody@olympus.gym', password: 'WrongPassword1' },
      });
      const bad2 = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'atalanta@olympus.gym', password: 'WrongPassword1' },
      });
      assert.equal(bad1.status, 401);
      assert.equal(bad2.status, 401);
      assert.equal(bad1.json.error, 'Invalid email or password');
      assert.equal(bad2.json.error, 'Invalid email or password');

      // Login from two separate devices
      const loginA = await app.request('/api/auth/login', {
        method: 'POST',
        headers: { 'user-agent': 'Heracles-Desktop' },
        body: { email: 'atalanta@olympus.gym', password: DEMO_PASSWORD },
      });
      assert.equal(loginA.status, 200);

      const loginB = await app.request('/api/auth/login', {
        method: 'POST',
        headers: { 'user-agent': 'Heracles-Mobile' },
        body: { email: 'atalanta@olympus.gym', password: DEMO_PASSWORD },
      });
      assert.equal(loginB.status, 200);

      // Verify session persistence on /api/auth/me
      const meA = await app.request('/api/auth/me', { cookie: loginA.cookiePair });
      assert.equal(meA.status, 200);
      assert.equal(meA.json.authenticated, true);
      assert.equal((meA.json.sessions as unknown[]).length, 2);

      // Change password revokes other sessions (loginB) while keeping loginA
      const changePass = await app.request('/api/auth/change-password', {
        method: 'POST',
        cookie: loginA.cookiePair,
        body: {
          currentPassword: DEMO_PASSWORD,
          newPassword: 'NewSwiftPassword9',
        },
      });
      assert.equal(changePass.status, 200);
      assert.equal(changePass.json.revokedOtherSessions, 1);

      const meBAfterChange = await app.request('/api/auth/me', {
        cookie: loginB.cookiePair,
      });
      assert.equal(meBAfterChange.json.authenticated, false);
      assert.equal(meBAfterChange.json.user, null);

      // Logout clears current session
      const logoutRes = await app.request('/api/auth/logout', {
        method: 'POST',
        cookie: loginA.cookiePair,
      });
      assert.equal(logoutRes.status, 200);

      const meAAfterLogout = await app.request('/api/auth/me', {
        cookie: loginA.cookiePair,
      });
      assert.equal(meAAfterLogout.json.authenticated, false);

      // Rate limiting after 10 failed login attempts
      for (let i = 0; i < 10; i += 1) {
        const fail = await app.request('/api/auth/login', {
          method: 'POST',
          body: { email: 'milo@olympus.gym', password: 'WrongPassword1' },
        });
        assert.equal(fail.status, 401);
      }
      const throttled = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'milo@olympus.gym', password: DEMO_PASSWORD },
      });
      assert.equal(throttled.status, 429);
      assert.ok(Number(throttled.headers.get('retry-after')) > 0);
    } finally {
      await app.close();
    }
  });

  it('enforces email masking for members, full visibility + RBAC + suspension revocation for admins', async () => {
    const app = await createTestHarness();
    try {
      // Login as member (Atalanta)
      const memberLogin = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'atalanta@olympus.gym', password: DEMO_PASSWORD },
      });
      assert.equal(memberLogin.status, 200);

      // Member browses User Catalog: other emails masked, own email visible
      const memberList = await app.request('/api/users', {
        cookie: memberLogin.cookiePair,
      });
      assert.equal(memberList.status, 200);
      const memberUsers = memberList.json.users as Array<Record<string, unknown>>;
      const ownRow = memberUsers.find((u) => u.username === 'atalanta');
      const heraclesRow = memberUsers.find((u) => u.username === 'heracles');
      assert.equal(ownRow?.email, 'atalanta@olympus.gym');
      assert.equal(ownRow?.emailMasked, false);
      assert.equal(heraclesRow?.email, 'he***@olympus.gym');
      assert.equal(heraclesRow?.emailMasked, true);

      // Member cannot create users or update roles
      const forbiddenCreate = await app.request('/api/users', {
        method: 'POST',
        cookie: memberLogin.cookiePair,
        body: {
          email: 'unauth@olympus.gym',
          username: 'unauth',
          displayName: 'Blocked User',
          password: 'Password123',
        },
      });
      assert.equal(forbiddenCreate.status, 403);

      const forbiddenPatch = await app.request(`/api/users/${heraclesRow?.id}`, {
        method: 'PATCH',
        cookie: memberLogin.cookiePair,
        body: { role: 'member' },
      });
      assert.equal(forbiddenPatch.status, 403);

      // Login as admin (Heracles)
      const adminLogin = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'heracles@olympus.gym', password: DEMO_PASSWORD },
      });
      assert.equal(adminLogin.status, 200);
      const adminUser = adminLogin.json.user as Record<string, unknown>;

      // Admin sees full emails and can filter by provider, role, goal, and sort
      const adminList = await app.request(
        '/api/users?provider=google&sort=name',
        { cookie: adminLogin.cookiePair },
      );
      assert.equal(adminList.status, 200);
      const googleUsers = adminList.json.users as Array<Record<string, unknown>>;
      assert.ok(googleUsers.length >= 2);
      assert.ok(googleUsers.every((u) => u.emailMasked === false));

      // Admin cannot demote or suspend own account
      const selfDemote = await app.request(`/api/users/${adminUser.id}`, {
        method: 'PATCH',
        cookie: adminLogin.cookiePair,
        body: { role: 'member' },
      });
      assert.equal(selfDemote.status, 400);

      const selfSuspend = await app.request(`/api/users/${adminUser.id}`, {
        method: 'PATCH',
        cookie: adminLogin.cookiePair,
        body: { status: 'suspended' },
      });
      assert.equal(selfSuspend.status, 400);

      // Admin creates a new user directly
      const createdRes = await app.request('/api/users', {
        method: 'POST',
        cookie: adminLogin.cookiePair,
        body: {
          email: 'achilles@troy.gym',
          username: 'achilles',
          displayName: 'Achilles Peleides',
          password: 'Myrmidon99',
          role: 'coach',
          primaryGoal: 'powerlifting',
        },
      });
      assert.equal(createdRes.status, 201);
      assert.equal((createdRes.json.user as Record<string, unknown>).role, 'coach');

      // Admin suspends Atalanta -> immediately invalidates Atalanta's active session & blocks login
      const suspendRes = await app.request(`/api/users/${ownRow?.id}`, {
        method: 'PATCH',
        cookie: adminLogin.cookiePair,
        body: { status: 'suspended' },
      });
      assert.equal(suspendRes.status, 200);
      assert.equal(suspendRes.json.revokedSessions, 1);

      const suspendedMe = await app.request('/api/auth/me', {
        cookie: memberLogin.cookiePair,
      });
      assert.equal(suspendedMe.json.authenticated, false);

      const suspendedLogin = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'atalanta@olympus.gym', password: DEMO_PASSWORD },
      });
      assert.equal(suspendedLogin.status, 403);
    } finally {
      await app.close();
    }
  });

  it('allows profile updates and isolates user-owned workout records', async () => {
    const app = await createTestHarness();
    try {
      const loginMilo = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'milo@olympus.gym', password: DEMO_PASSWORD },
      });
      const loginHeracles = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'heracles@olympus.gym', password: DEMO_PASSWORD },
      });

      // Update profile
      const patchRes = await app.request('/api/auth/me', {
        method: 'PATCH',
        cookie: loginMilo.cookiePair,
        body: {
          displayName: 'Milo the Bull',
          username: 'milo.bull',
          unitPreference: 'lb',
          experienceLevel: 'intermediate',
          primaryGoal: 'powerlifting',
          bodyweight: 195.5,
          bio: 'Carrying bulls up Olympus.',
        },
      });
      assert.equal(patchRes.status, 200);
      const updated = patchRes.json.user as Record<string, unknown>;
      assert.equal(updated.displayName, 'Milo the Bull');
      assert.equal(updated.username, 'milo.bull');
      assert.equal(updated.unitPreference, 'lb');
      assert.equal(updated.bodyweight, 195.5);

      // Save user-owned workout for Milo and verify Heracles cannot see it
      const saveW = await app.request('/api/training/workouts', {
        method: 'POST',
        cookie: loginMilo.cookiePair,
        body: {
          session: {
            id: 'workout-milo-private',
            title: 'Milo Secret Labour',
            startedAt: Date.now() - 3600_000,
            finishedAt: Date.now(),
            exercises: [],
          },
        },
      });
      assert.equal(saveW.status, 201);

      const miloState = await app.request('/api/training/state', {
        cookie: loginMilo.cookiePair,
      });
      const heraclesState = await app.request('/api/training/state', {
        cookie: loginHeracles.cookiePair,
      });

      const miloWorkouts = miloState.json.completedWorkouts as Array<{ id: string }>;
      const heraclesWorkouts = heraclesState.json.completedWorkouts as Array<{
        id: string;
      }>;
      assert.ok(miloWorkouts.some((w) => w.id === 'workout-milo-private'));
      assert.ok(!heraclesWorkouts.some((w) => w.id === 'workout-milo-private'));
    } finally {
      await app.close();
    }
  });

  it('returns 501 setup instructions for unconfigured OAuth providers and handles configured Google, Apple (ES256 + form_post), and Meta callbacks', async () => {
    // 1) Unconfigured providers
    const unconfiguredApp = await createTestHarness();
    try {
      const providersRes = await unconfiguredApp.request('/api/auth/oauth/providers');
      assert.equal(providersRes.status, 200);
      const providers = providersRes.json.providers as Array<Record<string, unknown>>;
      assert.equal(providers.length, 3);
      assert.ok(providers.every((p) => p.configured === false));

      for (const p of ['apple', 'google', 'meta']) {
        const startRes = await unconfiguredApp.request(`/api/auth/oauth/${p}/start`);
        assert.equal(startRes.status, 501);
        assert.equal(startRes.json.configured, false);
        assert.ok(Array.isArray(startRes.json.requiredEnvVars));
        assert.match(String(startRes.json.callbackUrl), new RegExp(`/api/auth/oauth/${p}/callback$`));
      }
    } finally {
      await unconfiguredApp.close();
    }

    // 2) Configured Google, Apple (real ephemeral P-256 key!), and Meta callbacks with mocked upstream fetch
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const applePem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();

    let capturedAppleClientSecret = '';
    let expectedAppleNonce = '';

    const mockFetch: FetchLike = async (input, init) => {
      const urlStr = typeof input === 'string' ? input : input.toString();

      if (urlStr === 'https://oauth2.googleapis.com/token') {
        return new Response(
          JSON.stringify({ access_token: 'google_access_tok' }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (urlStr === 'https://openidconnect.googleapis.com/v1/userinfo') {
        return new Response(
          JSON.stringify({
            sub: 'google-sub-999',
            email: 'milo@olympus.gym',
            email_verified: true,
            name: 'Milo Google',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (urlStr === 'https://appleid.apple.com/auth/token') {
        const bodyText = String(init?.body || '');
        const form = new URLSearchParams(bodyText);
        capturedAppleClientSecret = form.get('client_secret') || '';
        const idToken = makeFakeJwt({
          sub: 'apple-sub-001',
          email: 'hidden.relay@privaterelay.appleid.com',
          email_verified: 'true',
          nonce: expectedAppleNonce,
        });
        return new Response(JSON.stringify({ id_token: idToken }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (urlStr.startsWith('https://graph.facebook.com/v21.0/oauth/access_token')) {
        return new Response(
          JSON.stringify({ access_token: 'meta_access_tok' }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (urlStr.startsWith('https://graph.facebook.com/v21.0/me')) {
        // Meta account with NO email shared (nullable email handling) + Facebook CDN avatar
        return new Response(
          JSON.stringify({
            id: 'meta-user-42',
            name: 'Perseus Meta',
            picture: {
              data: {
                url: 'https://platform-lookaside.fbsbx.com/platform/profilepic/?asid=42',
                is_silhouette: false,
              },
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (urlStr.startsWith('https://platform-lookaside.fbsbx.com/')) {
        return new Response(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), {
          status: 200,
          headers: { 'content-type': 'image/jpeg' },
        });
      }
      throw new Error(`Unexpected external fetch URL: ${urlStr}`);
    };

    const configuredApp = await createTestHarness({
      configOverrides: {
        googleClientId: 'goog-cid',
        googleClientSecret: 'goog-secret',
        appleClientId: 'com.heracles.web',
        appleTeamId: 'TEAM123456',
        appleKeyId: 'KEY9876543',
        applePrivateKey: applePem,
        metaAppId: 'meta-app-1',
        metaAppSecret: 'meta-secret-1',
      },
      fetchFn: mockFetch,
    });

    try {
      // Google PKCE start & callback auto-linking verified email to Milo
      const gStart = await configuredApp.request('/api/auth/oauth/google/start');
      assert.equal(gStart.status, 302);
      const gLoc = new URL(gStart.headers.get('location') || '');
      assert.equal(gLoc.searchParams.get('code_challenge_method'), 'S256');
      const gState = gLoc.searchParams.get('state') || '';
      assert.ok(gState.length > 10);

      const gCb = await configuredApp.request(
        `/api/auth/oauth/google/callback?code=g_code_1&state=${encodeURIComponent(gState)}`,
      );
      assert.equal(gCb.status, 302);
      assert.ok(gCb.cookiePair.startsWith(`${SESSION_COOKIE_NAME}=`));

      const gMe = await configuredApp.request('/api/auth/me', {
        cookie: gCb.cookiePair,
      });
      assert.equal((gMe.json.user as Record<string, unknown>).username, 'milo.croton');
      assert.ok(
        ((gMe.json.user as Record<string, unknown>).providers as string[]).includes(
          'google',
        ),
      );

      // Replaying the same state must fail
      const replay = await configuredApp.request(
        `/api/auth/oauth/google/callback?code=g_code_1&state=${encodeURIComponent(gState)}`,
      );
      assert.equal(replay.status, 400);

      // Apple OIDC start + POST form_post callback with first-login name & ES256 client_secret
      const aStart = await configuredApp.request('/api/auth/oauth/apple/start');
      assert.equal(aStart.status, 302);
      const aLoc = new URL(aStart.headers.get('location') || '');
      assert.equal(aLoc.searchParams.get('response_mode'), 'form_post');
      const aState = aLoc.searchParams.get('state') || '';
      expectedAppleNonce = aLoc.searchParams.get('nonce') || '';

      const appleForm = new URLSearchParams({
        code: 'apple_code_1',
        state: aState,
        user: JSON.stringify({
          name: { firstName: 'Odysseus', lastName: 'Ithaca' },
          email: 'hidden.relay@privaterelay.appleid.com',
        }),
      }).toString();

      const aCb = await configuredApp.request('/api/auth/oauth/apple/callback', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        rawBody: appleForm,
      });
      assert.equal(aCb.status, 302);
      assert.equal(capturedAppleClientSecret.split('.').length, 3);

      const aMe = await configuredApp.request('/api/auth/me', {
        cookie: aCb.cookiePair,
      });
      const appleUser = aMe.json.user as Record<string, unknown>;
      assert.equal(appleUser.displayName, 'Odysseus Ithaca');
      assert.equal(appleUser.email, 'hidden.relay@privaterelay.appleid.com');
      assert.equal(appleUser.hasPassword, false);

      // Meta OAuth callback with nullable email
      const mStart = await configuredApp.request('/api/auth/oauth/meta/start');
      assert.equal(mStart.status, 302);
      const mState =
        new URL(mStart.headers.get('location') || '').searchParams.get('state') ||
        '';
      // Facebook's link-preview crawler must not burn the single-use OAuth state
      const fbBotProbe = await configuredApp.request(
        `/api/auth/oauth/meta/callback?code=meta_code_1&state=${encodeURIComponent(mState)}`,
        {
          headers: {
            'user-agent':
              'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
          },
        },
      );
      assert.equal(fbBotProbe.status, 204);

      const mCb = await configuredApp.request(
        `/api/auth/oauth/meta/callback?code=meta_code_1&state=${encodeURIComponent(mState)}`,
      );
      assert.equal(mCb.status, 302);

      const mMe = await configuredApp.request('/api/auth/me', {
        cookie: mCb.cookiePair,
      });
      const metaUser = mMe.json.user as Record<string, unknown>;
      assert.equal(metaUser.displayName, 'Perseus Meta');
      assert.equal(metaUser.emailVerified, false);
      assert.ok((metaUser.providers as string[]).includes('meta'));

      // System stats is admin-only: unauthenticated gets 401, member gets 403, admin gets 200
      const unauthStats = await configuredApp.request('/api/system/stats');
      assert.equal(unauthStats.status, 401);

      const memberStats = await configuredApp.request('/api/system/stats', {
        cookie: mCb.cookiePair,
      });
      assert.equal(memberStats.status, 403);

      const adminLogin = await configuredApp.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'heracles@olympus.gym', password: DEMO_PASSWORD },
      });
      const statsRes = await configuredApp.request('/api/system/stats', {
        cookie: adminLogin.cookiePair,
      });
      assert.equal(statsRes.status, 200);
      const tables = (
        statsRes.json.database as { tables: Record<string, number> }
      ).tables;
      assert.ok(tables.users >= 6);
      assert.ok(tables.oauth_accounts >= 3);
      assert.ok(tables.auth_audit_logs >= 6);
    } finally {
      await configuredApp.close();
    }
  });

  it('refuses auto-linking unverified OAuth emails and enforces foreign-key cascades on user deletion', async () => {
    const unverifiedFetch: FetchLike = async (input) => {
      const urlStr = typeof input === 'string' ? input : input.toString();
      if (urlStr === 'https://oauth2.googleapis.com/token') {
        return new Response(
          JSON.stringify({ access_token: 'unverified_tok' }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (urlStr === 'https://openidconnect.googleapis.com/v1/userinfo') {
        return new Response(
          JSON.stringify({
            sub: 'google-unverified-attacker',
            email: 'heracles@olympus.gym',
            email_verified: false,
            name: 'Impostor Lifter',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      throw new Error(`Unexpected fetch: ${urlStr}`);
    };

    const app = await createTestHarness({
      configOverrides: {
        googleClientId: 'goog-cid',
        googleClientSecret: 'goog-secret',
      },
      fetchFn: unverifiedFetch,
    });

    try {
      const start = await app.request('/api/auth/oauth/google/start');
      const state =
        new URL(start.headers.get('location') || '').searchParams.get('state') ||
        '';
      const cb = await app.request(
        `/api/auth/oauth/google/callback?code=c1&state=${encodeURIComponent(state)}`,
      );
      assert.equal(cb.status, 302);

      const me = await app.request('/api/auth/me', { cookie: cb.cookiePair });
      const user = me.json.user as Record<string, unknown>;
      // Must NOT have linked to admin heracles@olympus.gym
      assert.notEqual(user.username, 'heracles');
      assert.equal(user.role, 'member');
      assert.equal(user.emailVerified, false);

      // Verify FK cascade on user deletion
      const userId = String(user.id);
      const saveW = await app.request('/api/training/workouts', {
        method: 'POST',
        cookie: cb.cookiePair,
        body: {
          session: {
            id: 'cascade-workout-1',
            title: 'Cascade Check',
            startedAt: Date.now() - 1000,
            finishedAt: Date.now(),
            exercises: [],
          },
        },
      });
      assert.equal(saveW.status, 201);

      await app.db.run('DELETE FROM users WHERE id = ?', userId);
      const remainingWorkouts = await app.db.get<{ count: number }>(
        'SELECT COUNT(*) AS count FROM workouts WHERE user_id = ?',
        userId,
      );
      const remainingSessions = await app.db.get<{ count: number }>(
        'SELECT COUNT(*) AS count FROM sessions WHERE user_id = ?',
        userId,
      );
      const remainingOAuth = await app.db.get<{ count: number }>(
        'SELECT COUNT(*) AS count FROM oauth_accounts WHERE user_id = ?',
        userId,
      );
      assert.equal(remainingWorkouts?.count, 0);
      assert.equal(remainingSessions?.count, 0);
      assert.equal(remainingOAuth?.count, 0);

      // Audit logs preserved with user_id set to NULL
      const orphanedLogs = await app.db.get<{ count: number }>(
        "SELECT COUNT(*) AS count FROM auth_audit_logs WHERE event = 'oauth_login' AND user_id IS NULL",
      );
      assert.ok((orphanedLogs?.count ?? 0) >= 1);
    } finally {
      await app.close();
    }
  });

  it('enforces Pantheon auth, public/private visibility, secret Friend ID-codes, rotation, and companion progress access', async () => {
    const app = await createTestHarness();
    try {
      // Unauthenticated cannot browse Pantheon or system stats
      const guestUsers = await app.request('/api/users');
      assert.equal(guestUsers.status, 401);
      const guestStats = await app.request('/api/system/stats');
      assert.equal(guestStats.status, 401);

      // Login as public member Atalanta and private member Milo
      const atalantaLogin = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'atalanta@olympus.gym', password: DEMO_PASSWORD },
      });
      const miloLogin = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'milo@olympus.gym', password: DEMO_PASSWORD },
      });

      const miloUser = miloLogin.json.user as Record<string, unknown>;
      assert.equal(miloUser.profileVisibility, 'private');
      const oldMiloCode = String(miloUser.friendCode || '');
      assert.match(oldMiloCode, /^HRC-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

      // Atalanta does NOT see private Milo in Pantheon and cannot view Milo's progress
      const rosterBefore = await app.request('/api/users', {
        cookie: atalantaLogin.cookiePair,
      });
      assert.equal(rosterBefore.status, 200);
      const visibleBefore = rosterBefore.json.users as Array<
        Record<string, unknown>
      >;
      assert.ok(!visibleBefore.some((u) => u.username === 'milo.croton'));
      // Other users' secret friendCodes are never exposed
      assert.ok(
        visibleBefore
          .filter((u) => u.username !== 'atalanta')
          .every((u) => u.friendCode === undefined),
      );

      const blockedProgress = await app.request(
        `/api/users/${miloUser.id}/progress`,
        { cookie: atalantaLogin.cookiePair },
      );
      assert.equal(blockedProgress.status, 403);

      // Milo rotates his secret ID-code -> old code is rejected
      const rotateRes = await app.request('/api/auth/me/friend-code/rotate', {
        method: 'POST',
        cookie: miloLogin.cookiePair,
      });
      assert.equal(rotateRes.status, 200);
      const newMiloCode = String(
        (rotateRes.json.user as Record<string, unknown>).friendCode || '',
      );
      assert.notEqual(newMiloCode, oldMiloCode);

      const staleAdd = await app.request('/api/friends/add', {
        method: 'POST',
        cookie: atalantaLogin.cookiePair,
        body: { friendCode: oldMiloCode },
      });
      assert.equal(staleAdd.status, 404);

      // Atalanta adds Milo using Milo's new secret ID-code
      const addOk = await app.request('/api/friends/add', {
        method: 'POST',
        cookie: atalantaLogin.cookiePair,
        body: { friendCode: newMiloCode.toLowerCase() },
      });
      assert.equal(addOk.status, 200);
      assert.equal((addOk.json.friend as Record<string, unknown>).isFriend, true);

      // Now Atalanta sees Milo in Pantheon and can view Milo's training progress
      const rosterAfter = await app.request('/api/users?scope=friends', {
        cookie: atalantaLogin.cookiePair,
      });
      const friendsList = rosterAfter.json.users as Array<
        Record<string, unknown>
      >;
      assert.equal(friendsList.length, 1);
      assert.equal(friendsList[0].username, 'milo.croton');

      const allowedProgress = await app.request(
        `/api/users/${miloUser.id}/progress`,
        { cookie: atalantaLogin.cookiePair },
      );
      assert.equal(allowedProgress.status, 200);
      const progress = allowedProgress.json.progress as Record<string, unknown>;
      assert.equal(progress.username, 'milo.croton');
      assert.ok(Number(progress.totalLabours) >= 1);

      // Removing companion hides private Milo again
      const removeRes = await app.request(`/api/friends/${miloUser.id}`, {
        method: 'DELETE',
        cookie: atalantaLogin.cookiePair,
      });
      assert.equal(removeRes.status, 200);

      const blockedAgain = await app.request(
        `/api/users/${miloUser.id}/progress`,
        { cookie: atalantaLogin.cookiePair },
      );
      assert.equal(blockedAgain.status, 403);
    } finally {
      await app.close();
    }
  });

  it('starts cleanly with zero mock users, grants admin to first registered user, and serves PWA icons/manifest', async () => {
    const app = await createTestHarness({ seedDemo: false });
    try {
      const userCount = await app.db.get<{ count: number }>(
        'SELECT COUNT(*) AS count FROM users',
      );
      const workoutCount = await app.db.get<{ count: number }>(
        'SELECT COUNT(*) AS count FROM workouts',
      );
      assert.equal(userCount?.count, 0);
      assert.equal(workoutCount?.count, 0);

      // First registered user on a clean DB becomes admin
      const firstReg = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'founder@heracles.app',
          username: 'founder',
          displayName: 'Founder Lifter',
          password: 'CleanPassword1',
        },
      });
      assert.equal(firstReg.status, 201);
      assert.equal((firstReg.json.user as Record<string, unknown>).role, 'admin');

      // Second registered user becomes a regular member
      const secondReg = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'member@heracles.app',
          username: 'memberone',
          displayName: 'Member Lifter',
          password: 'CleanPassword2',
        },
      });
      assert.equal(secondReg.status, 201);
      assert.equal(
        (secondReg.json.user as Record<string, unknown>).role,
        'member',
      );

      // Built dist serves PWA manifest and Apple Touch Icon with exact MIME types
      const manifestRes = await fetch(`${app.baseUrl}/manifest.webmanifest`);
      assert.equal(manifestRes.status, 200);
      assert.match(
        manifestRes.headers.get('content-type') || '',
        /application\/manifest\+json/i,
      );

      const appleIconRes = await fetch(`${app.baseUrl}/apple-touch-icon.png`);
      assert.equal(appleIconRes.status, 200);
      assert.match(appleIconRes.headers.get('content-type') || '', /image\/png/i);
    } finally {
      await app.close();
    }
  });

  it('preserves edited profile, workout history, and custom exercises across Google OAuth logout and re-login', async () => {
    const googleFetch: FetchLike = async (input) => {
      const urlStr = typeof input === 'string' ? input : input.toString();
      if (urlStr === 'https://oauth2.googleapis.com/token') {
        return new Response(
          JSON.stringify({ access_token: 'persist_tok' }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (urlStr === 'https://openidconnect.googleapis.com/v1/userinfo') {
        return new Response(
          JSON.stringify({
            sub: 'google-persist-sub-777',
            email: 'lifter@example.com',
            email_verified: true,
            name: 'Original Google Name',
            picture: 'https://lh3.googleusercontent.com/a/heracles-avatar=s96-c',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      throw new Error(`Unexpected fetch: ${urlStr}`);
    };

    const app = await createTestHarness({
      seedDemo: false,
      configOverrides: {
        googleClientId: 'goog-persist-cid',
        googleClientSecret: 'goog-persist-secret',
      },
      fetchFn: googleFetch,
    });

    try {
      // 1. First Google login (becomes admin on clean DB and syncs high-res Google avatar)
      const start1 = await app.request('/api/auth/oauth/google/start');
      assert.equal(start1.status, 302);
      const state1 =
        new URL(start1.headers.get('location') || '').searchParams.get(
          'state',
        ) || '';
      const cb1 = await app.request(
        `/api/auth/oauth/google/callback?code=c1&state=${encodeURIComponent(state1)}`,
      );
      assert.equal(cb1.status, 302);
      const cookie1 = cb1.cookiePair;
      assert.ok(cookie1.startsWith(`${SESSION_COOKIE_NAME}=`));

      const meInitial = await app.request('/api/auth/me', { cookie: cookie1 });
      assert.equal(meInitial.status, 200);
      assert.equal(
        (meInitial.json.user as Record<string, unknown>).avatarUrl,
        'https://lh3.googleusercontent.com/a/heracles-avatar=s256-c',
      );

      // Unsafe javascript: avatar URL must be rejected
      const badAvatar = await app.request('/api/auth/me', {
        method: 'PATCH',
        cookie: cookie1,
        body: { avatarUrl: 'javascript:alert(1)' },
      });
      assert.equal(badAvatar.status, 400);

      // 2. Update profile fields (username, displayName, bio, bodyweight, unitPreference, primaryGoal, custom avatar)
      const customAvatarDataUri = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
      const patchRes = await app.request('/api/auth/me', {
        method: 'PATCH',
        cookie: cookie1,
        body: {
          username: 'spartan_iron',
          displayName: 'Leonidas Prime',
          bio: 'Chasing 3x bodyweight deadlift.',
          bodyweight: 86.5,
          unitPreference: 'lb',
          primaryGoal: 'powerlifting',
          avatarUrl: customAvatarDataUri,
        },
      });
      assert.equal(patchRes.status, 200);
      const patchedUser = patchRes.json.user as Record<string, unknown>;
      assert.equal(patchedUser.username, 'spartan_iron');
      assert.equal(patchedUser.displayName, 'Leonidas Prime');
      assert.equal(patchedUser.avatarUrl, customAvatarDataUri);
      assert.equal(patchedUser.role, 'admin');

      // 3. Save a completed workout and a custom exercise
      const now = Date.now();
      const workoutRes = await app.request('/api/training/workouts', {
        method: 'POST',
        cookie: cookie1,
        body: {
          session: {
            id: 'persist-workout-1',
            title: 'Heavy Pull Day',
            startedAt: now - 3_600_000,
            finishedAt: now,
            notes: 'Top set felt crisp',
            exercises: [
              {
                id: 'wex-p1',
                exerciseId: 'seed-deadlift-barbell',
                exerciseName: 'Deadlift (Barbell)',
                primaryMuscle: 'Back',
                equipment: 'Barbell',
                sets: [
                  {
                    id: 'set-p1',
                    weightKg: 180,
                    reps: 5,
                    setType: 'normal',
                    completed: true,
                    completedAt: now - 600_000,
                  },
                ],
              },
            ],
          },
        },
      });
      assert.equal(workoutRes.status, 201);

      const exRes = await app.request('/api/training/exercises', {
        method: 'POST',
        cookie: cookie1,
        body: {
          exercise: {
            id: 'custom-kelso-shrug',
            name: 'Chest-Supported Kelso Shrug',
            primaryMuscle: 'Upper Back',
            secondaryMuscles: ['Traps'],
            equipment: 'Machine',
            instructions: 'Protract and retract scapulae cleanly.',
            createdAt: now,
          },
        },
      });
      assert.equal(exRes.status, 201);

      // 4. Logout
      const logoutRes = await app.request('/api/auth/logout', {
        method: 'POST',
        cookie: cookie1,
      });
      assert.equal(logoutRes.status, 200);

      // 5. Re-login through Google OAuth (Google returns Original Google Name & Google picture again)
      const start2 = await app.request('/api/auth/oauth/google/start');
      const state2 =
        new URL(start2.headers.get('location') || '').searchParams.get(
          'state',
        ) || '';
      const cb2 = await app.request(
        `/api/auth/oauth/google/callback?code=c2&state=${encodeURIComponent(state2)}`,
      );
      assert.equal(cb2.status, 302);
      const cookie2 = cb2.cookiePair;
      assert.ok(cookie2.startsWith(`${SESSION_COOKIE_NAME}=`));

      // 6. Verify edited profile fields AND custom uploaded avatar were NOT overwritten by Google
      const me2 = await app.request('/api/auth/me', { cookie: cookie2 });
      assert.equal(me2.status, 200);
      const user2 = me2.json.user as Record<string, unknown>;
      assert.equal(user2.username, 'spartan_iron');
      assert.equal(user2.displayName, 'Leonidas Prime');
      assert.equal(user2.bio, 'Chasing 3x bodyweight deadlift.');
      assert.equal(user2.bodyweight, 86.5);
      assert.equal(user2.unitPreference, 'lb');
      assert.equal(user2.primaryGoal, 'powerlifting');
      assert.equal(user2.avatarUrl, customAvatarDataUri);
      assert.equal(user2.role, 'admin');

      // 7. Verify workout history & custom exercise survived
      const stateRes = await app.request('/api/training/state', {
        cookie: cookie2,
      });
      assert.equal(stateRes.status, 200);
      const workouts = stateRes.json.completedWorkouts as Array<{
        id: string;
        title: string;
      }>;
      const customExercises = stateRes.json.customExercises as Array<{
        id: string;
        name: string;
      }>;
      assert.equal(workouts.length, 1);
      assert.equal(workouts[0].id, 'persist-workout-1');
      assert.equal(workouts[0].title, 'Heavy Pull Day');
      assert.equal(customExercises.length, 1);
      assert.equal(customExercises[0].id, 'custom-kelso-shrug');
      assert.equal(customExercises[0].name, 'Chest-Supported Kelso Shrug');
    } finally {
      await app.close();
    }
  });

  it('normalizes Turso libsql:// URLs to HTTPS and adapts libSQL client responses cleanly', async () => {
    assert.equal(
      normalizeTursoUrl('libsql://heracles-geonalbi.turso.io'),
      'https://heracles-geonalbi.turso.io',
    );
    assert.equal(
      normalizeTursoUrl('  https://heracles-geonalbi.turso.io  '),
      'https://heracles-geonalbi.turso.io',
    );

    const calls: Array<{ kind: 'execute' | 'batch' | 'close'; payload?: unknown }> = [];
    const mockLibsql = {
      async execute(stmt: { sql: string; args?: unknown[] }) {
        calls.push({ kind: 'execute', payload: stmt });
        if (stmt.sql.startsWith('SELECT COUNT')) {
          return {
            columns: ['count', 'label'],
            rows: [{ count: 42n, label: 'olympus' }],
            rowsAffected: 0,
          };
        }
        if (stmt.sql.startsWith('SELECT id')) {
          return {
            columns: ['id', 'reps'],
            rows: [
              { id: 'w1', reps: 5n },
              { id: 'w2', reps: 8n },
            ],
            rowsAffected: 0,
          };
        }
        return { columns: [], rows: [], rowsAffected: 3 };
      },
      async batch(stmts: unknown[], mode?: string) {
        calls.push({ kind: 'batch', payload: { stmts, mode } });
        return [];
      },
      close() {
        calls.push({ kind: 'close' });
      },
    } as unknown as LibsqlClient;

    const db = createTursoDbClient(
      'libsql://heracles-geonalbi.turso.io',
      'secret-token-should-not-leak',
      mockLibsql,
    );

    assert.equal(db.isRemote, true);
    assert.equal(db.engine, 'Turso (libSQL Cloud SQLite)');
    assert.equal(db.locationLabel, 'heracles-geonalbi.turso.io');
    assert.ok(!db.locationLabel.includes('secret-token'));

    const single = await db.get<{ count: number; label: string }>(
      'SELECT COUNT(*) AS count, ? AS label FROM users',
      'olympus',
    );
    assert.deepEqual(single, { count: 42, label: 'olympus' });
    assert.equal(typeof single?.count, 'number');

    const rows = await db.all<{ id: string; reps: number }>('SELECT id, reps FROM sets');
    assert.deepEqual(rows, [
      { id: 'w1', reps: 5 },
      { id: 'w2', reps: 8 },
    ]);

    const runRes = await db.run('UPDATE users SET bio = ? WHERE id = ?', 'Strong', 'u1');
    assert.equal(runRes.changes, 3);

    await db.execMultiple(['CREATE TABLE IF NOT EXISTS t (id TEXT)', '  ']);
    await db.batch([{ sql: 'INSERT INTO t VALUES (?)', args: ['a'] }]);
    await db.close();

    assert.equal(calls.filter((c) => c.kind === 'batch').length, 2);
    assert.equal(calls.filter((c) => c.kind === 'close').length, 1);
  });

  it('serves the single canonical PWA manifest, canonical PNG/SVG icons, and clean index.html regardless of query params', async () => {
    const app = await createTestHarness({ seedDemo: false });
    try {
      const manifestRes = await fetch(
        `${app.baseUrl}/api/manifest.webmanifest?crest=spartan-obsidian`,
      );
      assert.equal(manifestRes.status, 200);
      assert.match(
        manifestRes.headers.get('content-type') || '',
        /application\/manifest\+json/i,
      );
      const manifest = (await manifestRes.json()) as {
        start_url: string;
        background_color: string;
        icons: Array<{ src: string }>;
      };
      assert.equal(manifest.start_url, '/');
      assert.equal(manifest.background_color, '#F2ECE6');
      assert.ok(manifest.icons.some((ic) => ic.src === '/icon-512.png'));
      assert.ok(manifest.icons.some((ic) => ic.src === '/heracles-logo.svg'));

      // index.html always serves the single canonical apple-touch-icon & manifest safely
      const htmlRes = await fetch(`${app.baseUrl}/?crest=../../etc/passwd`);
      assert.equal(htmlRes.status, 200);
      const html = await htmlRes.text();
      assert.match(html, /href="\/apple-touch-icon\.png"/);
      assert.match(html, /href="\/manifest\.webmanifest"/);

      // Canonical root PNG & SVG icons are served cleanly
      const iconRes = await fetch(`${app.baseUrl}/apple-touch-icon.png`);
      assert.equal(iconRes.status, 200);
      assert.match(iconRes.headers.get('content-type') || '', /image\/png/i);

      const svgRes = await fetch(`${app.baseUrl}/heracles-logo.svg`);
      assert.equal(svgRes.status, 200);
      assert.match(svgRes.headers.get('content-type') || '', /image\/svg\+xml/i);
    } finally {
      await app.close();
    }
  });

  it('supports optional AI Olympian Armor avatar forge via Gemini with auth check, 501 fallback, and daily quota', async () => {
    const sampleSelfie = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';

    // 1. Without GEMINI_API_KEY, /api/auth/me reports mythicAiConfigured: false and forge returns 501
    const unconfiguredApp = await createTestHarness({
      configOverrides: { geminiApiKey: '' },
    });
    try {
      const login = await unconfiguredApp.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'atalanta@olympus.gym', password: DEMO_PASSWORD },
      });
      const me = await unconfiguredApp.request('/api/auth/me', {
        cookie: login.cookiePair,
      });
      assert.equal(me.json.mythicAiConfigured, false);

      const forge501 = await unconfiguredApp.request(
        '/api/auth/me/mythic-avatar',
        {
          method: 'POST',
          cookie: login.cookiePair,
          body: { imageDataUrl: sampleSelfie, archetype: 'athena' },
        },
      );
      assert.equal(forge501.status, 501);
    } finally {
      await unconfiguredApp.close();
    }

    // 2. With GEMINI_API_KEY configured, calls Gemini image model and enforces 5/day cap
    let capturedPrompt = '';
    const mockGeminiFetch: FetchLike = async (input, init) => {
      const urlStr = typeof input === 'string' ? input : input.toString();
      if (urlStr.includes('generativelanguage.googleapis.com')) {
        const parsed = JSON.parse(String(init?.body || '{}')) as {
          contents?: Array<{ parts?: Array<{ text?: string }> }>;
        };
        capturedPrompt = parsed.contents?.[0]?.parts?.[0]?.text || '';
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      inlineData: {
                        mimeType: 'image/png',
                        data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      throw new Error(`Unexpected fetch: ${urlStr}`);
    };

    const configuredApp = await createTestHarness({
      configOverrides: { geminiApiKey: 'test-gemini-key' },
      fetchFn: mockGeminiFetch,
    });
    try {
      // Unauthenticated rejected
      const guestRes = await configuredApp.request(
        '/api/auth/me/mythic-avatar',
        {
          method: 'POST',
          body: { imageDataUrl: sampleSelfie, archetype: 'heracles' },
        },
      );
      assert.equal(guestRes.status, 401);

      const login = await configuredApp.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'atalanta@olympus.gym', password: DEMO_PASSWORD },
      });
      const me = await configuredApp.request('/api/auth/me', {
        cookie: login.cookiePair,
      });
      assert.equal(me.json.mythicAiConfigured, true);

      // Invalid archetype rejected
      const badArch = await configuredApp.request(
        '/api/auth/me/mythic-avatar',
        {
          method: 'POST',
          cookie: login.cookiePair,
          body: { imageDataUrl: sampleSelfie, archetype: 'invalid' },
        },
      );
      assert.equal(badArch.status, 400);

      // 5 successful forges, 6th hits 429 daily limit
      for (let i = 1; i <= 5; i++) {
        const res = await configuredApp.request('/api/auth/me/mythic-avatar', {
          method: 'POST',
          cookie: login.cookiePair,
          body: { imageDataUrl: sampleSelfie, archetype: 'athena' },
        });
        assert.equal(res.status, 200);
        assert.match(String(res.json.avatarDataUrl), /^data:image\/png;base64,/);
        assert.equal(res.json.remainingToday, 5 - i);
      }
      assert.match(capturedPrompt, /Athena/i);

      const sixth = await configuredApp.request('/api/auth/me/mythic-avatar', {
        method: 'POST',
        cookie: login.cookiePair,
        body: { imageDataUrl: sampleSelfie, archetype: 'ares' },
      });
      assert.equal(sixth.status, 429);
    } finally {
      await configuredApp.close();
    }
  });

  it('persists Champion dossier vitals, address, hobbies, and normalized social links and supports city/hobby search', async () => {
    const app = await createTestHarness();
    try {
      const reg = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'leonidas@sparta.gr',
          username: 'leonidas',
          displayName: 'Leonidas of Sparta',
          password: 'SpartaPassword123!',
        },
      });
      assert.equal(reg.status, 201);
      assert.ok(reg.cookiePair);

      // Default gender is neutral and onboarding starts incomplete for fresh signups
      assert.equal((reg.json.user as Record<string, unknown>).gender, 'neutral');
      assert.equal(
        (reg.json.user as Record<string, unknown>).onboardingCompleted,
        false,
      );

      // Reject unsafe javascript: social URL, invalid gender, and invalid age/height
      const badSocial = await app.request('/api/auth/me', {
        method: 'PATCH',
        cookie: reg.cookiePair,
        body: {
          age: 9,
          heightCm: 400,
          gender: 'spartan_cat',
          socialLinks: {
            website: 'javascript:alert(1)',
          },
        },
      });
      assert.equal(badSocial.status, 400);
      assert.ok(badSocial.json.fieldErrors);
      assert.ok((badSocial.json.fieldErrors as Record<string, string>).gender);

      // Save valid Champion dossier with handles, domains, gender, and complete onboarding
      const updated = await app.request('/api/auth/me', {
        method: 'PATCH',
        cookie: reg.cookiePair,
        body: {
          gender: 'female',
          onboardingCompleted: true,
          age: 29,
          heightCm: 184.5,
          bodyweight: 91.2,
          address: 'Athens, Greece · Iron Temple',
          bio: 'Chasing a 3x bodyweight deadlift.',
          hobbies: 'Calisthenics, Trail Running, Chess',
          socialLinks: {
            instagram: '@leonidas_lifts',
            youtube: 'spartastrength',
            tiktok: '@leonidas.tt',
            x: 'leonidas_x',
            website: 'sparta.fit',
          },
        },
      });
      assert.equal(updated.status, 200);
      const champ = updated.json.user as Record<string, unknown>;
      assert.equal(champ.gender, 'female');
      assert.equal(champ.onboardingCompleted, true);
      assert.equal(champ.age, 29);
      assert.equal(champ.heightCm, 184.5);
      assert.equal(champ.bodyweight, 91.2);
      assert.equal(champ.address, 'Athens, Greece · Iron Temple');
      assert.equal(champ.hobbies, 'Calisthenics, Trail Running, Chess');
      const socials = champ.socialLinks as Record<string, string>;
      assert.equal(socials.instagram, 'https://instagram.com/leonidas_lifts');
      assert.equal(socials.youtube, 'https://youtube.com/@spartastrength');
      assert.equal(socials.tiktok, 'https://tiktok.com/@leonidas.tt');
      assert.equal(socials.x, 'https://x.com/leonidas_x');
      assert.equal(socials.website, 'https://sparta.fit/');

      // Verify persistence on GET /api/auth/me
      const me = await app.request('/api/auth/me', {
        cookie: reg.cookiePair,
      });
      assert.equal(me.status, 200);
      const reloaded = me.json.user as Record<string, unknown>;
      assert.equal(reloaded.gender, 'female');
      assert.equal(reloaded.onboardingCompleted, true);
      assert.equal(reloaded.age, 29);
      assert.equal(reloaded.heightCm, 184.5);
      assert.equal(reloaded.address, 'Athens, Greece · Iron Temple');
      assert.equal(
        (reloaded.socialLinks as Record<string, string>).instagram,
        'https://instagram.com/leonidas_lifts',
      );

      // Verify Hall of Champions search matches city/address and hobbies
      const byCity = await app.request('/api/users?search=Athens', {
        cookie: reg.cookiePair,
      });
      assert.equal(byCity.status, 200);
      assert.equal((byCity.json.users as unknown[]).length, 1);

      const byHobby = await app.request('/api/users?search=Calisthenics', {
        cookie: reg.cookiePair,
      });
      assert.equal(byHobby.status, 200);
      assert.equal((byHobby.json.users as unknown[]).length, 1);

      // Regression: dotted TikTok handle without @ stays a TikTok handle (not a domain)
      // and pasted mobile TikTok share text strips tracking params while preserving IG
      const dottedTikTok = await app.request('/api/auth/me', {
        method: 'PATCH',
        cookie: reg.cookiePair,
        body: {
          socialLinks: {
            instagram: 'https://instagram.com/leonidas_lifts',
            tiktok: 'geo.nalbi',
          },
        },
      });
      assert.equal(dottedTikTok.status, 200);
      const dottedSocials = (dottedTikTok.json.user as Record<string, unknown>)
        .socialLinks as Record<string, string>;
      assert.equal(
        dottedSocials.instagram,
        'https://instagram.com/leonidas_lifts',
      );
      assert.equal(dottedSocials.tiktok, 'https://tiktok.com/@geo.nalbi');

      const shareTextTikTok = await app.request('/api/auth/me', {
        method: 'PATCH',
        cookie: reg.cookiePair,
        body: {
          socialLinks: {
            instagram: 'https://instagram.com/leonidas_lifts',
            tiktok:
              'Check out my profile! https://www.tiktok.com/@geo.nalbi?_t=ZN-8xyz123&_r=1&is_from_webapp=1',
          },
        },
      });
      assert.equal(shareTextTikTok.status, 200);
      const shareSocials = (shareTextTikTok.json.user as Record<string, unknown>)
        .socialLinks as Record<string, string>;
      assert.equal(
        shareSocials.instagram,
        'https://instagram.com/leonidas_lifts',
      );
      assert.equal(shareSocials.tiktok, 'https://www.tiktok.com/@geo.nalbi');
    } finally {
      await app.close();
    }
  });

  it('allows Champions to re-carve (edit) their completed Stele workouts while blocking cross-user edits', async () => {
    const app = await createTestHarness({ seedDemo: false });
    try {
      const ownerReg = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'stele.owner@example.com',
          username: 'stele_owner',
          displayName: 'Stele Owner',
          password: 'StrongPassword!123',
        },
      });
      assert.equal(ownerReg.status, 201);

      const intruderReg = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'stele.intruder@example.com',
          username: 'stele_intruder',
          displayName: 'Stele Intruder',
          password: 'StrongPassword!123',
        },
      });
      assert.equal(intruderReg.status, 201);

      const startedAt = Date.now() - 3_600_000;
      const finishedAt = Date.now() - 600_000;
      const createRes = await app.request('/api/training/workouts', {
        method: 'POST',
        cookie: ownerReg.cookiePair,
        body: {
          session: {
            id: 'carved-edit-1',
            title: 'Evening Bench Trial',
            startedAt,
            finishedAt,
            notes: 'Initial note',
            exercises: [
              {
                id: 'wex-1',
                exerciseId: 'ex-bench-barbell',
                exerciseName: 'Barbell Bench Press',
                primaryMuscle: 'Chest',
                secondaryMuscles: ['Triceps'],
                equipment: 'Barbell',
                sets: [
                  {
                    id: 'set-1',
                    weightKg: 80,
                    reps: 8,
                    completed: true,
                    setType: 'normal',
                  },
                ],
              },
            ],
          },
        },
      });
      assert.equal(createRes.status, 201);

      // Intruder cannot edit owner's workout
      const intruderEdit = await app.request(
        '/api/training/workouts/carved-edit-1',
        {
          method: 'PUT',
          cookie: intruderReg.cookiePair,
          body: {
            session: {
              id: 'carved-edit-1',
              title: 'Hijacked',
              startedAt,
              finishedAt,
              exercises: [],
            },
          },
        },
      );
      assert.equal(intruderEdit.status, 404);

      // Owner adds a forgotten PR set and updates title & notes
      const ownerEdit = await app.request(
        '/api/training/workouts/carved-edit-1',
        {
          method: 'PUT',
          cookie: ownerReg.cookiePair,
          body: {
            session: {
              id: 'carved-edit-1',
              title: 'Re-Carved Bench PR',
              startedAt,
              finishedAt,
              notes: 'Added forgotten top set',
              exercises: [
                {
                  id: 'wex-1',
                  exerciseId: 'ex-bench-barbell',
                  exerciseName: 'Barbell Bench Press',
                  primaryMuscle: 'Chest',
                  secondaryMuscles: ['Triceps'],
                  equipment: 'Barbell',
                  sets: [
                    {
                      id: 'set-1',
                      weightKg: 80,
                      reps: 8,
                      completed: true,
                      setType: 'normal',
                    },
                    {
                      id: 'set-2',
                      weightKg: 100,
                      reps: 5,
                      completed: true,
                      setType: 'normal',
                    },
                  ],
                },
              ],
            },
          },
        },
      );
      assert.equal(ownerEdit.status, 200);

      // Verify persistence in GET /api/training/state
      const stateRes = await app.request('/api/training/state', {
        cookie: ownerReg.cookiePair,
      });
      assert.equal(stateRes.status, 200);
      const completed = stateRes.json.completedWorkouts as Array<{
        id: string;
        title: string;
        notes?: string;
        exercises: Array<{ sets: Array<{ weightKg: number; reps: number }> }>;
      }>;
      const updated = completed.find((w) => w.id === 'carved-edit-1');
      assert.ok(updated);
      assert.equal(updated.title, 'Re-Carved Bench PR');
      assert.equal(updated.notes, 'Added forgotten top set');
      assert.equal(updated.exercises[0].sets.length, 2);
      assert.equal(updated.exercises[0].sets[1].weightKg, 100);
      assert.equal(updated.exercises[0].sets[1].reps, 5);
    } finally {
      await app.close();
    }
  });

  it('exposes forged Codex exercises publicly with Forger attribution and enforces owner/admin delete permissions', async () => {
    const app = await createTestHarness({ seedDemo: false });
    try {
      // First user becomes admin; register two regular members too
      const adminReg = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'codex.admin@example.com',
          username: 'codex_admin',
          displayName: 'Zeus Admin',
          password: 'StrongPassword!123',
        },
      });
      assert.equal(adminReg.status, 201);

      const forgerReg = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'codex.forger@example.com',
          username: 'geo_forger',
          displayName: 'Geo Forger',
          password: 'StrongPassword!123',
        },
      });
      assert.equal(forgerReg.status, 201);

      const viewerReg = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'codex.viewer@example.com',
          username: 'athena_viewer',
          displayName: 'Athena Viewer',
          password: 'StrongPassword!123',
        },
      });
      assert.equal(viewerReg.status, 201);

      // Forger creates custom Forearms, Neck, and quirky Shoulder trials
      const forge1 = await app.request('/api/training/exercises', {
        method: 'POST',
        cookie: forgerReg.cookiePair,
        body: {
          exercise: {
            id: 'custom-weird-lat-raise',
            name: 'Unilateral Side Lateral Raise Bench Supported',
            primaryMuscle: 'Shoulders',
            secondaryMuscles: ['Forearms'],
            equipment: 'Dumbbell',
            instructions: 'Lean on incline bench and raise strictly.',
          },
        },
      });
      assert.equal(forge1.status, 201);

      const forge2 = await app.request('/api/training/exercises', {
        method: 'POST',
        cookie: forgerReg.cookiePair,
        body: {
          exercise: {
            id: 'custom-neck-bridge',
            name: 'Weighted Neck Flexion',
            primaryMuscle: 'Neck',
            secondaryMuscles: [],
            equipment: 'Other',
            instructions: 'Strict controlled neck flexion.',
          },
        },
      });
      assert.equal(forge2.status, 201);

      // Unauthenticated public codex sees both forged exercises with forger metadata
      const pubRes = await app.request('/api/training/codex');
      assert.equal(pubRes.status, 200);
      const pubList = pubRes.json.customExercises as Array<{
        id: string;
        name: string;
        primaryMuscle: string;
        forgerName?: string;
        forgerUsername?: string;
      }>;
      const weirdEx = pubList.find((e) => e.id === 'custom-weird-lat-raise');
      assert.ok(weirdEx);
      assert.equal(weirdEx.forgerName, 'Geo Forger');
      assert.equal(weirdEx.forgerUsername, 'geo_forger');

      // Another signed-in user also sees them in GET /api/training/state
      const viewerState = await app.request('/api/training/state', {
        cookie: viewerReg.cookiePair,
      });
      assert.equal(viewerState.status, 200);
      const viewerList = viewerState.json.customExercises as Array<{
        id: string;
        forgerName?: string;
      }>;
      assert.ok(
        viewerList.some(
          (e) =>
            e.id === 'custom-weird-lat-raise' && e.forgerName === 'Geo Forger',
        ),
      );

      // Non-owner non-admin cannot edit Forger's exercise
      const forbiddenEdit = await app.request(
        '/api/training/exercises/custom-weird-lat-raise',
        {
          method: 'PUT',
          cookie: viewerReg.cookiePair,
          body: {
            exercise: {
              name: 'Hijacked Name',
              primaryMuscle: 'Biceps',
              secondaryMuscles: [],
              equipment: 'Cable',
              instructions: 'Nope',
            },
          },
        },
      );
      assert.equal(forbiddenEdit.status, 403);

      // Original Forger can edit name, primaryMuscle, and secondaryMuscles
      const ownerEdit = await app.request(
        '/api/training/exercises/custom-weird-lat-raise',
        {
          method: 'PUT',
          cookie: forgerReg.cookiePair,
          body: {
            exercise: {
              name: 'Cross-Body Hammer Curl (Edited)',
              primaryMuscle: 'Forearms',
              secondaryMuscles: ['Biceps'],
              equipment: 'Cable',
              instructions: 'Updated grip & muscle focus.',
            },
          },
        },
      );
      assert.equal(ownerEdit.status, 200);

      const updatedCodexRes = await app.request('/api/training/codex');
      const updatedItem = (
        updatedCodexRes.json.customExercises as Array<{
          id: string;
          name: string;
          primaryMuscle: string;
          secondaryMuscles: string[];
        }>
      ).find((e) => e.id === 'custom-weird-lat-raise');
      assert.equal(updatedItem?.name, 'Cross-Body Hammer Curl (Edited)');
      assert.equal(updatedItem?.primaryMuscle, 'Forearms');
      assert.deepEqual(updatedItem?.secondaryMuscles, ['Biceps']);

      // Non-owner non-admin cannot delete Forger's exercise
      const forbiddenDel = await app.request(
        '/api/training/exercises/custom-weird-lat-raise',
        {
          method: 'DELETE',
          cookie: viewerReg.cookiePair,
        },
      );
      assert.equal(forbiddenDel.status, 403);

      // Original Forger can delete their own exercise
      const ownerDel = await app.request(
        '/api/training/exercises/custom-weird-lat-raise',
        {
          method: 'DELETE',
          cookie: forgerReg.cookiePair,
        },
      );
      assert.equal(ownerDel.status, 200);

      // Admin can moderate/delete another user's forged exercise
      const adminDel = await app.request(
        '/api/training/exercises/custom-neck-bridge',
        {
          method: 'DELETE',
          cookie: adminReg.cookiePair,
        },
      );
      assert.equal(adminDel.status, 200);
    } finally {
      await app.close();
    }
  });

  it('enforces Stronghold security headers, CSRF origin protection, anti-pre-hijack OAuth, legal pages, export, self-deletion, Meta deletion callback, and rate limits', async () => {
    const metaSecret = 'stronghold-meta-secret-999';
    const mockFetch: FetchLike = async (input) => {
      const urlStr = typeof input === 'string' ? input : input.toString();
      if (urlStr === 'https://oauth2.googleapis.com/token') {
        return new Response(
          JSON.stringify({ access_token: 'goog_tok_prehijack' }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (urlStr === 'https://openidconnect.googleapis.com/v1/userinfo') {
        return new Response(
          JSON.stringify({
            sub: 'google-victim-sub-001',
            email: 'victim@example.com',
            email_verified: true,
            name: 'Real Victim',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (urlStr.startsWith('https://graph.facebook.com/v21.0/oauth/access_token')) {
        return new Response(
          JSON.stringify({ access_token: 'meta_tok_del' }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (urlStr.startsWith('https://graph.facebook.com/v21.0/me')) {
        return new Response(
          JSON.stringify({
            id: 'meta-del-user-88',
            name: 'Meta Deletable',
            email: 'victim@example.com',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      throw new Error(`Unexpected fetch: ${urlStr}`);
    };

    const app = await createTestHarness({
      seedDemo: false,
      configOverrides: {
        googleClientId: 'goog-cid',
        googleClientSecret: 'goog-secret',
        metaAppId: 'meta-app-1',
        metaAppSecret: metaSecret,
      },
      fetchFn: mockFetch,
      registerRateLimiter: new ActionRateLimiter(2, 60_000),
      codexRateLimiter: new ActionRateLimiter(2, 60_000),
    });

    try {
      // 1. Security headers (CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, HSTS on HTTPS)
      const health = await app.request('/api/health', {
        headers: { 'x-forwarded-proto': 'https' },
      });
      assert.equal(health.status, 200);
      assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(health.headers.get('x-frame-options'), 'DENY');
      assert.equal(
        health.headers.get('referrer-policy'),
        'strict-origin-when-cross-origin',
      );
      assert.match(health.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
      assert.match(health.headers.get('strict-transport-security') || '', /max-age=31536000/);

      // 2. Public /privacy and /data-deletion pages
      const privacyRes = await fetch(`${app.baseUrl}/privacy`);
      assert.equal(privacyRes.status, 200);
      assert.match(privacyRes.headers.get('content-type') || '', /text\/html/);
      assert.match(await privacyRes.text(), /Privacy Policy/i);

      const deletionPageRes = await fetch(`${app.baseUrl}/data-deletion?code=TEST-123`);
      assert.equal(deletionPageRes.status, 200);
      assert.match(await deletionPageRes.text(), /TEST-123/);

      // 3. CSRF origin & fetch-metadata protection blocks cross-site mutations
      const csrfOrigin = await app.request('/api/auth/register', {
        method: 'POST',
        headers: { origin: 'https://evil-attacker.example' },
        body: {
          email: 'csrf@example.com',
          username: 'csrf_user',
          displayName: 'CSRF Test',
          password: 'StrongPassword!123',
        },
      });
      assert.equal(csrfOrigin.status, 403);

      const csrfFetchMeta = await app.request('/api/auth/register', {
        method: 'POST',
        headers: { 'sec-fetch-site': 'cross-site' },
        body: {
          email: 'csrf2@example.com',
          username: 'csrf_user2',
          displayName: 'CSRF Test 2',
          password: 'StrongPassword!123',
        },
      });
      assert.equal(csrfFetchMeta.status, 403);

      // 4. Anti-pre-hijacking: attacker registers victim@example.com (email_verified=0)
      const attackerReg = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'victim@example.com',
          username: 'prehijack_attacker',
          displayName: 'Attacker Account',
          password: 'StrongPassword!123',
        },
      });
      assert.equal(attackerReg.status, 201);

      // Victim signs in with Google (email_verified=true) -> must NOT link to attacker's unverified account!
      const gStart = await app.request('/api/auth/oauth/google/start');
      const gState =
        new URL(gStart.headers.get('location') || '').searchParams.get('state') || '';
      const gCb = await app.request(
        `/api/auth/oauth/google/callback?code=c1&state=${encodeURIComponent(gState)}`,
      );
      assert.equal(gCb.status, 302);
      const gMe = await app.request('/api/auth/me', { cookie: gCb.cookiePair });
      assert.notEqual(
        (gMe.json.user as Record<string, unknown>).username,
        'prehijack_attacker',
      );

      // 5. Register rate limiter triggers 429 on 3rd signup from same IP
      const reg2 = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'second@example.com',
          username: 'second_user',
          displayName: 'Second User',
          password: 'StrongPassword!123',
        },
      });
      assert.equal(reg2.status, 201);

      const reg3 = await app.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'third@example.com',
          username: 'third_user',
          displayName: 'Third User',
          password: 'StrongPassword!123',
        },
      });
      assert.equal(reg3.status, 429);
      assert.ok(Number(reg3.headers.get('retry-after')) >= 1);

      // 6. Public Codex forge rate limit triggers 429 on 3rd exercise
      for (const idx of [1, 2]) {
        const okEx = await app.request('/api/training/exercises', {
          method: 'POST',
          cookie: reg2.cookiePair,
          body: {
            exercise: {
              id: `rl-ex-${idx}`,
              name: `Rate Limit Trial ${idx}`,
              primaryMuscle: 'Forearms',
              equipment: 'Dumbbell',
              instructions: 'Strict reps.',
            },
          },
        });
        assert.equal(okEx.status, 201);
      }
      const blockedEx = await app.request('/api/training/exercises', {
        method: 'POST',
        cookie: reg2.cookiePair,
        body: {
          exercise: {
            id: 'rl-ex-3',
            name: 'Rate Limit Trial 3',
            primaryMuscle: 'Forearms',
            equipment: 'Dumbbell',
            instructions: 'Strict reps.',
          },
        },
      });
      assert.equal(blockedEx.status, 429);

      // 7. Data Export returns profile & exercises without password_hash
      const exportRes = await app.request('/api/auth/export', {
        cookie: reg2.cookiePair,
      });
      assert.equal(exportRes.status, 200);
      assert.equal(
        (exportRes.json.profile as Record<string, unknown>).username,
        'second_user',
      );
      assert.equal(
        (exportRes.json.profile as Record<string, unknown>).password_hash,
        undefined,
      );
      assert.equal((exportRes.json.forgedExercises as unknown[]).length, 2);

      // 8. Self-service DELETE /api/auth/me enforces DELETE confirm + current password
      const badConfirm = await app.request('/api/auth/me', {
        method: 'DELETE',
        cookie: reg2.cookiePair,
        body: { confirm: 'NOPE', currentPassword: 'StrongPassword!123' },
      });
      assert.equal(badConfirm.status, 400);

      const badPw = await app.request('/api/auth/me', {
        method: 'DELETE',
        cookie: reg2.cookiePair,
        body: { confirm: 'DELETE', currentPassword: 'WrongPassword!123' },
      });
      assert.equal(badPw.status, 400);

      const okDel = await app.request('/api/auth/me', {
        method: 'DELETE',
        cookie: reg2.cookiePair,
        body: { confirm: 'DELETE', currentPassword: 'StrongPassword!123' },
      });
      assert.equal(okDel.status, 200);
      assert.match(okDel.setCookie, /Max-Age=0/i);

      const afterDelMe = await app.request('/api/auth/me', {
        cookie: reg2.cookiePair,
      });
      assert.equal(afterDelMe.json.authenticated, false);

      // 9. Meta signed_request Data Deletion Callback (HMAC-SHA256)
      const mStart = await app.request('/api/auth/oauth/meta/start');
      const mState =
        new URL(mStart.headers.get('location') || '').searchParams.get('state') || '';
      const mCb = await app.request(
        `/api/auth/oauth/meta/callback?code=m1&state=${encodeURIComponent(mState)}`,
      );
      assert.equal(mCb.status, 302);
      const mMeBefore = await app.request('/api/auth/me', { cookie: mCb.cookiePair });
      assert.equal(mMeBefore.json.authenticated, true);
      // Meta never auto-linked into attacker's account
      assert.notEqual(
        (mMeBefore.json.user as Record<string, unknown>).username,
        'prehijack_attacker',
      );

      // Bad signature rejected
      const badMetaDel = await app.request('/api/auth/oauth/meta/data-deletion', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        rawBody: 'signed_request=bad.signature',
      });
      assert.equal(badMetaDel.status, 400);

      // Valid HMAC-SHA256 signed_request erases Meta user and returns confirmation_code
      const encodedPayload = Buffer.from(
        JSON.stringify({
          user_id: 'meta-del-user-88',
          algorithm: 'HMAC-SHA256',
          issued_at: Math.floor(Date.now() / 1000),
        }),
      ).toString('base64url');
      const validSig = createHmac('sha256', metaSecret)
        .update(encodedPayload)
        .digest('base64url');

      const okMetaDel = await app.request('/api/auth/oauth/meta/data-deletion', {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          origin: 'https://www.facebook.com',
        },
        rawBody: `signed_request=${encodeURIComponent(`${validSig}.${encodedPayload}`)}`,
      });
      assert.equal(okMetaDel.status, 200);
      assert.match(String(okMetaDel.json.confirmation_code || ''), /^HRC-DEL-/);
      assert.match(String(okMetaDel.json.url || ''), /\/data-deletion\?code=HRC-DEL-/);

      const mMeAfter = await app.request('/api/auth/me', { cookie: mCb.cookiePair });
      assert.equal(mMeAfter.json.authenticated, false);
    } finally {
      await app.close();
    }
  });

  it('persists Patron Polis allegiance on profile updates and supports optional minimalist Relief Print AI generation', async () => {
    const unconfigured = await createTestHarness({
      configOverrides: { geminiApiKey: '' },
    });
    try {
      const reg = await unconfigured.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'polis.champion@example.com',
          username: 'polis_champ',
          displayName: 'Leonidas',
          password: 'StrongPassword123',
        },
      });
      assert.equal(reg.status, 201);
      assert.equal((reg.json.user as Record<string, unknown>).patronPolis, 'sparta');

      // Update Patron Polis to athens
      const patchOk = await unconfigured.request('/api/auth/me', {
        method: 'PATCH',
        cookie: reg.cookiePair,
        body: { patronPolis: 'athens' },
      });
      assert.equal(patchOk.status, 200);
      assert.equal((patchOk.json.user as Record<string, unknown>).patronPolis, 'athens');

      // Invalid Polis rejected with 400
      const patchBad = await unconfigured.request('/api/auth/me', {
        method: 'PATCH',
        cookie: reg.cookiePair,
        body: { patronPolis: 'atlantis' },
      });
      assert.equal(patchBad.status, 400);

      // Relief Print requires auth (401) and GEMINI_API_KEY (501)
      const unauthArt = await unconfigured.request('/api/workouts/mythic-art', {
        method: 'POST',
        body: { title: 'Iron Bench', muscles: ['Chest'], volumeKg: 4200, polis: 'athens', style: 'marble' },
      });
      assert.equal(unauthArt.status, 401);

      const unconfArt = await unconfigured.request('/api/workouts/mythic-art', {
        method: 'POST',
        cookie: reg.cookiePair,
        body: { title: 'Iron Bench', muscles: ['Chest'], volumeKg: 4200, polis: 'athens', style: 'marble' },
      });
      assert.equal(unconfArt.status, 501);
    } finally {
      await unconfigured.close();
    }

    const mockFetch: FetchLike = async (input) => {
      const urlStr = typeof input === 'string' ? input : input.toString();
      if (urlStr.includes('gemini-2.5-flash-image')) {
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      inlineData: {
                        mimeType: 'image/png',
                        data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2f0AAAAASUVORK5CYII=',
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      throw new Error(`Unexpected fetch URL: ${urlStr}`);
    };

    const configured = await createTestHarness({
      configOverrides: { geminiApiKey: 'test-gemini-key' },
      fetchFn: mockFetch,
    });
    try {
      const reg = await configured.request('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'relief.artist@example.com',
          username: 'relief_artist',
          displayName: 'Phidias',
          password: 'StrongPassword123',
        },
      });
      assert.equal(reg.status, 201);

      const badStyle = await configured.request('/api/workouts/mythic-art', {
        method: 'POST',
        cookie: reg.cookiePair,
        body: { title: 'Leg Trial', muscles: ['Quadriceps'], volumeKg: 5000, polis: 'sparta', style: 'neon' },
      });
      assert.equal(badStyle.status, 400);

      const okArt = await configured.request('/api/workouts/mythic-art', {
        method: 'POST',
        cookie: reg.cookiePair,
        body: { title: 'Leg Trial', muscles: ['Quadriceps'], volumeKg: 5000, polis: 'delphi', style: 'vase' },
      });
      assert.equal(okArt.status, 200);
      assert.match(String(okArt.json.artDataUrl), /^data:image\/png;base64,/);
      assert.equal(okArt.json.remainingToday, 4);
    } finally {
      await configured.close();
    }
  });

  it('serves Polis leaderboard, Pantheon reactions with cooldown/visibility/seen/export/cascade, and sw.js no-cache headers', async () => {
    const app = await createTestHarness();
    try {
      // Unauthenticated requests rejected
      assert.equal((await app.request('/api/polis/leaderboard')).status, 401);
      assert.equal((await app.request('/api/friends/reactions')).status, 401);

      const atalanta = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'atalanta@olympus.gym', password: DEMO_PASSWORD },
      });
      const chiron = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'chiron@olympus.gym', password: DEMO_PASSWORD },
      });
      const milo = await app.request('/api/auth/login', {
        method: 'POST',
        body: { email: 'milo@olympus.gym', password: DEMO_PASSWORD },
      });

      const atalantaId = String((atalanta.json.user as Record<string, unknown>).id);
      const miloId = String((milo.json.user as Record<string, unknown>).id);

      // Set patron Polis and log a workout to populate leaderboard
      await app.request('/api/auth/me', {
        method: 'PATCH',
        cookie: chiron.cookiePair,
        body: { patronPolis: 'delphi' },
      });
      await app.request('/api/auth/me', {
        method: 'PATCH',
        cookie: atalanta.cookiePair,
        body: { patronPolis: 'athens' },
      });
      const lbBefore = await app.request('/api/polis/leaderboard', {
        cookie: chiron.cookiePair,
      });
      assert.equal(lbBefore.status, 200);
      const beforeEntries = lbBefore.json.leaderboard as Array<{
        polis: string;
        volume7dKg: number;
      }>;
      const athensBefore =
        beforeEntries.find((e) => e.polis === 'athens')?.volume7dKg ?? 0;

      const saveW = await app.request('/api/training/workouts', {
        method: 'POST',
        cookie: atalanta.cookiePair,
        body: {
          session: {
            id: 'leaderboard-w1',
            title: 'Athenian Push',
            startedAt: Date.now() - 3600_000,
            finishedAt: Date.now(),
            exercises: [
              {
                id: 'ex1',
                exerciseId: 'bench',
                exerciseName: 'Bench Press',
                primaryMuscle: 'Chest',
                equipment: 'Barbell',
                sets: [
                  { id: 's1', weightKg: 100, reps: 10, setType: 'normal', completed: true },
                ],
              },
            ],
          },
        },
      });
      assert.equal(saveW.status, 201);

      const lb = await app.request('/api/polis/leaderboard', {
        cookie: chiron.cookiePair,
      });
      assert.equal(lb.status, 200);
      const entries = lb.json.leaderboard as Array<{ polis: string; volume7dKg: number }>;
      assert.ok(entries.length >= 1);
      const athensAfter = entries.find((e) => e.polis === 'athens')?.volume7dKg ?? 0;
      assert.equal(athensAfter - athensBefore, 1000);

      // Reaction validation: bad kind, self-target, unlinked private target
      assert.equal(
        (
          await app.request('/api/friends/react', {
            method: 'POST',
            cookie: chiron.cookiePair,
            body: { targetUserId: atalantaId, kind: 'highfive' },
          })
        ).status,
        400,
      );
      assert.equal(
        (
          await app.request('/api/friends/react', {
            method: 'POST',
            cookie: atalanta.cookiePair,
            body: { targetUserId: atalantaId, kind: 'salute' },
          })
        ).status,
        400,
      );
      assert.equal(
        (
          await app.request('/api/friends/react', {
            method: 'POST',
            cookie: chiron.cookiePair,
            body: { targetUserId: miloId, kind: 'salute' },
          })
        ).status,
        403,
      );

      // Valid reaction succeeds and duplicate within 15s returns 429 cooldown
      const rxOk = await app.request('/api/friends/react', {
        method: 'POST',
        cookie: chiron.cookiePair,
        body: { targetUserId: atalantaId, kind: 'salute' },
      });
      assert.equal(rxOk.status, 200);
      assert.equal(rxOk.json.ok, true);

      const rxDup = await app.request('/api/friends/react', {
        method: 'POST',
        cookie: chiron.cookiePair,
        body: { targetUserId: atalantaId, kind: 'salute' },
      });
      assert.equal(rxDup.status, 429);

      // Inbox shows unseenCount=1 with sender metadata
      const inbox1 = await app.request('/api/friends/reactions', {
        cookie: atalanta.cookiePair,
      });
      assert.equal(inbox1.status, 200);
      assert.equal(inbox1.json.unseenCount, 1);
      const rxList = inbox1.json.reactions as Array<Record<string, unknown>>;
      assert.equal(rxList.length, 1);
      assert.equal(rxList[0].fromName, 'Chiron Pelion');
      assert.equal(rxList[0].fromUsername, 'chiron.coach');
      assert.equal(rxList[0].fromPolis, 'delphi');
      assert.equal(rxList[0].seen, false);

      // Mark seen clears unseenCount
      const markRes = await app.request('/api/friends/reactions/seen', {
        method: 'POST',
        cookie: atalanta.cookiePair,
      });
      assert.equal(markRes.status, 200);
      const inbox2 = await app.request('/api/friends/reactions', {
        cookie: atalanta.cookiePair,
      });
      assert.equal(inbox2.json.unseenCount, 0);
      assert.equal((inbox2.json.reactions as Array<{ seen: boolean }>)[0].seen, true);

      // GDPR export includes pantheonReactions
      const exp = await app.request('/api/auth/export', {
        cookie: atalanta.cookiePair,
      });
      assert.equal(exp.status, 200);
      assert.ok(Array.isArray(exp.json.pantheonReactions));
      assert.equal((exp.json.pantheonReactions as unknown[]).length, 1);

      // FK cascade removes reactions when sender account is deleted
      const delChiron = await app.request('/api/auth/me', {
        method: 'DELETE',
        cookie: chiron.cookiePair,
        body: { currentPassword: DEMO_PASSWORD, confirm: 'DELETE' },
      });
      assert.equal(delChiron.status, 200);
      const inbox3 = await app.request('/api/friends/reactions', {
        cookie: atalanta.cookiePair,
      });
      assert.equal((inbox3.json.reactions as unknown[]).length, 0);

      // Service worker served with no-cache header when dist/sw.js exists
      const swRes = await app.request('/sw.js');
      if (swRes.status === 200) {
        assert.match(
          String(swRes.headers.get('cache-control') || ''),
          /no-cache.*no-store|no-store/i,
        );
      }
    } finally {
      await app.close();
    }
  });
});
