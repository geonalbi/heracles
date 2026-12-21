import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import http, {
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import path from 'node:path';
import {
  areFriends,
  cleanupExpiredTokens,
  computeUserProgressSummary,
  createUserSession,
  findSessionByRawToken,
  formatPublicUser,
  generateUniqueFriendCode,
  getFriendIds,
  getLinkedOAuthAccounts,
  getUserWorkoutCount,
  recordAuditEvent,
  type DbClient,
} from './db.ts';
import {
  renderDataDeletionHtml,
  renderPrivacyPolicyHtml,
} from './legalPages.ts';
import {
  completeOAuthCallback,
  createOAuthAuthorizationStart,
  getAllOAuthProvidersMeta,
  isOAuthProvider,
  type FetchLike,
} from './oauth.ts';
import {
  ActionRateLimiter,
  buildClearSessionCookie,
  buildSessionCookie,
  DUMMY_PASSWORD_HASH,
  hashPassword,
  isValidChampionGender,
  isValidExperienceLevel,
  isValidPrimaryGoal,
  isValidProfileVisibility,
  isValidRole,
  isValidStatus,
  isValidUnitPreference,
  LoginRateLimiter,
  normalizeEmail,
  normalizeFriendCode,
  normalizeUsername,
  parseCookies,
  SESSION_COOKIE_NAME,
  validateAddress,
  validateAge,
  validateBio,
  validateBodyweight,
  validateDisplayName,
  validateEmail,
  validateHeightCm,
  validateHobbies,
  validatePassword,
  validateSocialLinks,
  validateUsername,
  verifyMetaSignedRequest,
  verifyPassword,
  verifySameOriginRequest,
} from './security.ts';
import {
  PATRON_POLISES,
  type AuthAuditLogRow,
  type OAuthAccountRow,
  type PatronPolis,
  type ServerConfig,
  type SessionInfo,
  type SessionRow,
  type UserRow,
} from './types.ts';

function isValidPatronPolis(value: unknown): value is PatronPolis {
  return (
    typeof value === 'string' &&
    (PATRON_POLISES as readonly string[]).includes(value)
  );
}

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB for batch workout sim payloads

interface RequestContext {
  req: IncomingMessage;
  res: ServerResponse;
  url: URL;
  method: string;
  ipAddress: string;
  userAgent: string;
  viewer: UserRow | null;
  currentSession: SessionRow | null;
  isSecureCookie: boolean;
}

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || '127.0.0.1';
}

const HERACLES_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com https://appleid.apple.com https://www.facebook.com",
  "frame-ancestors 'none'",
].join('; ');

function applySecurityHeaders(res: ServerResponse, isSecure: boolean): void {
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('x-frame-options', 'DENY');
  res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'permissions-policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  );
  res.setHeader('cross-origin-opener-policy', 'same-origin-allow-popups');
  res.setHeader('cross-origin-resource-policy', 'same-origin');
  res.setHeader('content-security-policy', HERACLES_CSP);
  if (isSecure) {
    res.setHeader(
      'strict-transport-security',
      'max-age=31536000; includeSubDomains',
    );
  }
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: unknown,
  extraHeaders: Record<string, string | string[]> = {},
): void {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...extraHeaders,
  });
  res.end(payload);
}

function sendRedirect(
  res: ServerResponse,
  location: string,
  extraHeaders: Record<string, string | string[]> = {},
): void {
  res.writeHead(302, {
    location,
    'cache-control': 'no-store',
    ...extraHeaders,
  });
  res.end();
}

async function readRawBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Request payload too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', (err) => reject(err));
  });
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const raw = await readRawBody(req);
  if (!raw.trim()) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    throw new Error('JSON body must be an object.');
  } catch {
    throw new Error('Invalid JSON payload.');
  }
}

async function listUserSessions(
  db: DbClient,
  userId: string,
  currentSessionId: string | null,
): Promise<SessionInfo[]> {
  const nowIso = new Date().toISOString();
  const rows = await db.all<SessionRow>(
    'SELECT * FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC',
    userId,
    nowIso,
  );

  return rows.map((row) => ({
    id: row.id,
    userAgent: row.user_agent || 'Unknown client',
    ipAddress: row.ip_address || 'unknown',
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    isCurrent: row.id === currentSessionId,
  }));
}

async function formatUserForViewer(
  db: DbClient,
  user: UserRow,
  viewer: UserRow | null,
  includeAccountDetails = false,
) {
  const [oauthAccounts, workoutsCount] = await Promise.all([
    getLinkedOAuthAccounts(db, user.id),
    getUserWorkoutCount(db, user.id),
  ]);
  return formatPublicUser(user, {
    viewer,
    oauthAccounts,
    workoutsCount,
    includeAccountDetails,
  });
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function buildCanonicalManifest() {
  return {
    name: 'HERACLES — Strength Ledger',
    short_name: 'HERACLES',
    description:
      'Forge Your Next Labour. Mobile-first strength logbook, Movement Codex, Recovery Hourglass, Stele Archive, Atlas Telemetry, and Pantheon.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F2ECE6',
    theme_color: '#F2ECE6',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/heracles-logo.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}

function tryServeStaticDist(
  distDir: string,
  pathname: string,
  res: ServerResponse,
): boolean {
  if (!fs.existsSync(distDir)) return false;
  const resolvedDist = path.resolve(distDir);
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  let target = path.resolve(
    resolvedDist,
    safePath === '/' ? 'index.html' : safePath.replace(/^[/\\]+/, ''),
  );
  if (
    target !== resolvedDist &&
    !target.startsWith(`${resolvedDist}${path.sep}`)
  ) {
    target = path.join(resolvedDist, 'index.html');
  }
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    target = path.join(resolvedDist, 'index.html');
  }
  if (!fs.existsSync(target)) return false;
  const ext = path.extname(target).toLowerCase();

  res.writeHead(200, {
    'content-type': MIME_TYPES[ext] || 'application/octet-stream',
  });
  fs.createReadStream(target).pipe(res);
  return true;
}

export interface CreateAppOptions {
  db: DbClient;
  config: ServerConfig;
  fetchFn?: FetchLike;
  rateLimiter?: LoginRateLimiter;
  registerRateLimiter?: ActionRateLimiter;
  codexRateLimiter?: ActionRateLimiter;
  distDir?: string;
}

export function createHeraclesServer(options: CreateAppOptions) {
  const { db, config, fetchFn } = options;
  const rateLimiter = options.rateLimiter ?? new LoginRateLimiter(10, 15 * 60 * 1000);
  const ipLoginBurstLimiter = new ActionRateLimiter(30, 15 * 60 * 1000);
  const registerLimiter =
    options.registerRateLimiter ?? new ActionRateLimiter(15, 60 * 60 * 1000);
  const passwordChangeLimiter = new ActionRateLimiter(10, 15 * 60 * 1000);
  const friendCodeLimiter = new ActionRateLimiter(20, 15 * 60 * 1000);
  const codexForgeLimiter =
    options.codexRateLimiter ?? new ActionRateLimiter(30, 60 * 60 * 1000);
  const mythicForgeTimestamps = new Map<string, number[]>();
  const distDir = options.distDir ?? path.resolve(process.cwd(), 'dist');

  const isSecureOrigin =
    config.appOrigin.startsWith('https://') ||
    (config.isProduction && !config.appOrigin.startsWith('http://localhost'));

  async function handleRequest(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> {
    const method = (req.method || 'GET').toUpperCase();
    const hostHeader = req.headers.host || `127.0.0.1:${config.port}`;
    const url = new URL(req.url || '/', `http://${hostHeader}`);
    const pathname = url.pathname;

    const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const isSecureRequest = isSecureOrigin || forwardedProto === 'https';

    // Apply Stronghold HTTP security headers to every single response
    applySecurityHeaders(res, isSecureRequest);

    // Resolve session cookie if present
    const cookies = parseCookies(req.headers.cookie);
    const rawCookieToken = cookies[SESSION_COOKIE_NAME] || '';
    const resolved = rawCookieToken
      ? await findSessionByRawToken(db, rawCookieToken)
      : null;
    const staleCookie = Boolean(rawCookieToken && !resolved);

    const ctx: RequestContext = {
      req,
      res,
      url,
      method,
      ipAddress: getClientIp(req),
      userAgent: String(req.headers['user-agent'] || ''),
      viewer: resolved?.user ?? null,
      currentSession: resolved?.session ?? null,
      isSecureCookie: isSecureRequest,
    };

    try {
      // CSRF Defense-in-Depth: enforce same-origin on mutating API calls
      // (exempting Apple OIDC form_post callback and Meta signed_request callback)
      const isMutatingApi =
        pathname.startsWith('/api/') &&
        method !== 'GET' &&
        method !== 'HEAD' &&
        method !== 'OPTIONS';
      const isCrossSiteCallback =
        (method === 'POST' && pathname === '/api/auth/oauth/apple/callback') ||
        (method === 'POST' && pathname === '/api/auth/oauth/meta/data-deletion');

      if (isMutatingApi && !isCrossSiteCallback) {
        const originCheck = verifySameOriginRequest({
          originHeader: req.headers.origin,
          refererHeader: req.headers.referer,
          secFetchSiteHeader: req.headers['sec-fetch-site'],
          hostHeader,
          appOrigin: config.appOrigin,
          isProduction: config.isProduction,
        });
        if (!originCheck.ok) {
          sendJson(res, 403, {
            error: 'Cross-site request blocked by origin protection.',
          });
          return;
        }
      }

      // Public Privacy Policy & User Data Deletion pages (also required by Meta Live mode)
      if (method === 'GET' && pathname === '/privacy') {
        res.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'public, max-age=300',
        });
        res.end(renderPrivacyPolicyHtml(config.appOrigin));
        return;
      }

      if (method === 'GET' && pathname === '/data-deletion') {
        const confirmationCode = url.searchParams.get('code');
        res.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
        });
        res.end(renderDataDeletionHtml(config.appOrigin, confirmationCode));
        return;
      }

      // Health check
      if (method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, { ok: true, service: 'heracles-api' });
        return;
      }

      // Canonical Web App Manifest
      if (method === 'GET' && pathname === '/api/manifest.webmanifest') {
        const manifest = buildCanonicalManifest();
        res.writeHead(200, {
          'content-type': MIME_TYPES['.webmanifest'],
          'cache-control': 'no-cache',
        });
        res.end(JSON.stringify(manifest, null, 2));
        return;
      }

      // ======================================================================
      // AUTH: REGISTER
      // ======================================================================
      if (method === 'POST' && pathname === '/api/auth/register') {
        const regLimit = registerLimiter.consume(ctx.ipAddress);
        if (!regLimit.allowed) {
          sendJson(
            res,
            429,
            {
              error: `Too many account registrations from this network. Try again in ${regLimit.retryAfterSec} seconds.`,
              retryAfterSec: regLimit.retryAfterSec,
            },
            { 'retry-after': String(regLimit.retryAfterSec) },
          );
          return;
        }

        const body = await readJsonBody(req);
        const email = normalizeEmail(body.email);
        const username = normalizeUsername(body.username);
        const displayNameCheck = validateDisplayName(
          body.displayName ?? body.display_name,
        );
        const password = typeof body.password === 'string' ? body.password : '';
        const unitPref = body.unitPreference ?? body.unit_preference ?? 'kg';
        const expLevel = body.experienceLevel ?? body.experience_level ?? 'intermediate';
        const goal = body.primaryGoal ?? body.primary_goal ?? 'strength';
        const bwCheck = validateBodyweight(body.bodyweight);
        const bioCheck = validateBio(body.bio);

        const fieldErrors: Record<string, string> = {};
        const emailErr = validateEmail(email);
        if (emailErr) fieldErrors.email = emailErr;
        const usernameErr = validateUsername(username);
        if (usernameErr) fieldErrors.username = usernameErr;
        if (displayNameCheck.error) fieldErrors.displayName = displayNameCheck.error;
        const passwordErr = validatePassword(password);
        if (passwordErr) fieldErrors.password = passwordErr;
        if (!isValidUnitPreference(unitPref)) {
          fieldErrors.unitPreference = 'Unit preference must be "kg" or "lb".';
        }
        if (!isValidExperienceLevel(expLevel)) {
          fieldErrors.experienceLevel =
            'Experience level must be beginner, intermediate, or advanced.';
        }
        if (!isValidPrimaryGoal(goal)) {
          fieldErrors.primaryGoal =
            'Primary goal must be hypertrophy, strength, powerlifting, or general.';
        }
        if (bwCheck.error) fieldErrors.bodyweight = bwCheck.error;
        if (bioCheck.error) fieldErrors.bio = bioCheck.error;

        if (Object.keys(fieldErrors).length > 0) {
          sendJson(res, 400, {
            error: Object.values(fieldErrors)[0],
            fieldErrors,
          });
          return;
        }

        const existingEmail = await db.get(
          'SELECT id FROM users WHERE email = ?',
          email,
        );
        if (existingEmail) {
          sendJson(res, 409, {
            error: 'An account with this email already exists.',
            fieldErrors: { email: 'An account with this email already exists.' },
          });
          return;
        }

        const existingUsername = await db.get(
          'SELECT id FROM users WHERE username = ?',
          username,
        );
        if (existingUsername) {
          sendJson(res, 409, {
            error: 'This username is already taken.',
            fieldErrors: { username: 'This username is already taken.' },
          });
          return;
        }

        const visibilityCandidate =
          body.profileVisibility ?? body.profile_visibility ?? 'public';
        const profileVisibility = isValidProfileVisibility(visibilityCandidate)
          ? visibilityCandidate
          : 'public';

        const genderCandidate = body.gender ?? 'neutral';
        const gender = isValidChampionGender(genderCandidate)
          ? genderCandidate
          : 'neutral';

        const userId = randomUUID();
        const nowIso = new Date().toISOString();
        const passwordHash = hashPassword(password);
        const friendCode = await generateUniqueFriendCode(db);

        const userCountRow = await db.get<{ count: number }>(
          'SELECT COUNT(*) AS count FROM users',
        );
        const initialRole = Number(userCountRow?.count ?? 0) === 0 ? 'admin' : 'member';

        const onboardingCompleted =
          body.onboardingCompleted === true || body.onboarding_completed === true
            ? 1
            : 0;

        await db.run(
          `INSERT INTO users (
            id, email, email_verified, username, display_name, password_hash,
            role, status, profile_visibility, friend_code, unit_preference, experience_level, primary_goal,
            gender, bodyweight, bio, onboarding_completed, last_login_at, created_at, updated_at
          ) VALUES (?, ?, 0, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          userId,
          email,
          username,
          displayNameCheck.value,
          passwordHash,
          initialRole,
          profileVisibility,
          friendCode,
          unitPref as string,
          expLevel as string,
          goal as string,
          gender,
          bwCheck.value,
          bioCheck.value,
          onboardingCompleted,
          nowIso,
          nowIso,
          nowIso,
        );

        const session = await createUserSession(db, {
          userId,
          userAgent: ctx.userAgent,
          ipAddress: ctx.ipAddress,
          ttlDays: config.sessionTtlDays,
        });

        await recordAuditEvent(db, {
          userId,
          event: 'register',
          ipAddress: ctx.ipAddress,
          metadata: { method: 'password' },
        });

        const created = (await db.get<UserRow>(
          'SELECT * FROM users WHERE id = ?',
          userId,
        ))!;

        sendJson(
          res,
          201,
          {
            user: await formatUserForViewer(db, created, created, true),
            sessions: await listUserSessions(db, userId, session.sessionId),
          },
          {
            'set-cookie': buildSessionCookie(
              session.rawToken,
              session.maxAgeSec,
              ctx.isSecureCookie,
            ),
          },
        );
        return;
      }

      // ======================================================================
      // AUTH: LOGIN
      // ======================================================================
      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req);
        const email = normalizeEmail(body.email);
        const password = typeof body.password === 'string' ? body.password : '';

        if (!email || !password) {
          sendJson(res, 400, { error: 'Email and password are required.' });
          return;
        }

        const limit = rateLimiter.check(ctx.ipAddress, email);
        if (!limit.allowed) {
          await recordAuditEvent(db, {
            userId: null,
            event: 'login_failed',
            ipAddress: ctx.ipAddress,
            metadata: { reason: 'rate_limited' },
          });
          sendJson(
            res,
            429,
            {
              error: `Too many failed login attempts. Try again in ${limit.retryAfterSec} seconds.`,
              retryAfterSec: limit.retryAfterSec,
            },
            { 'retry-after': String(limit.retryAfterSec) },
          );
          return;
        }

        const user = await db.get<UserRow>(
          'SELECT * FROM users WHERE email = ?',
          email,
        );

        // Constant-time timing shield: always run scrypt even when user does not exist
        const passwordMatches = user?.password_hash
          ? verifyPassword(password, user.password_hash)
          : (verifyPassword(password, DUMMY_PASSWORD_HASH), false);

        if (!user || !passwordMatches) {
          rateLimiter.recordFailure(ctx.ipAddress, email);
          const ipBurst = ipLoginBurstLimiter.consume(ctx.ipAddress);
          await recordAuditEvent(db, {
            userId: user?.id ?? null,
            event: 'login_failed',
            ipAddress: ctx.ipAddress,
            metadata: { reason: ipBurst.allowed ? 'invalid_credentials' : 'ip_burst_limited' },
          });
          if (!ipBurst.allowed) {
            sendJson(
              res,
              429,
              {
                error: `Too many failed login attempts from this network. Try again in ${ipBurst.retryAfterSec} seconds.`,
                retryAfterSec: ipBurst.retryAfterSec,
              },
              { 'retry-after': String(ipBurst.retryAfterSec) },
            );
            return;
          }
          sendJson(res, 401, { error: 'Invalid email or password' });
          return;
        }

        if (user.status === 'suspended') {
          await recordAuditEvent(db, {
            userId: user.id,
            event: 'login_failed',
            ipAddress: ctx.ipAddress,
            metadata: { reason: 'account_suspended' },
          });
          sendJson(res, 403, {
            error: 'This account is suspended. Contact an administrator.',
          });
          return;
        }

        rateLimiter.clear(ctx.ipAddress, email);

        const nowIso = new Date().toISOString();
        await db.run(
          'UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?',
          nowIso,
          nowIso,
          user.id,
        );

        const session = await createUserSession(db, {
          userId: user.id,
          userAgent: ctx.userAgent,
          ipAddress: ctx.ipAddress,
          ttlDays: config.sessionTtlDays,
        });

        await recordAuditEvent(db, {
          userId: user.id,
          event: 'login_success',
          ipAddress: ctx.ipAddress,
          metadata: { method: 'password' },
        });

        const updatedUser = (await db.get<UserRow>(
          'SELECT * FROM users WHERE id = ?',
          user.id,
        ))!;

        sendJson(
          res,
          200,
          {
            user: await formatUserForViewer(db, updatedUser, updatedUser, true),
            sessions: await listUserSessions(db, updatedUser.id, session.sessionId),
          },
          {
            'set-cookie': buildSessionCookie(
              session.rawToken,
              session.maxAgeSec,
              ctx.isSecureCookie,
            ),
          },
        );
        return;
      }

      // ======================================================================
      // AUTH: LOGOUT & LOGOUT-ALL & REVOKE SINGLE SESSION
      // ======================================================================
      if (method === 'POST' && pathname === '/api/auth/logout') {
        if (ctx.currentSession && ctx.viewer) {
          await db.run(
            'DELETE FROM sessions WHERE id = ?',
            ctx.currentSession.id,
          );
          await recordAuditEvent(db, {
            userId: ctx.viewer.id,
            event: 'logout',
            ipAddress: ctx.ipAddress,
            metadata: { scope: 'current' },
          });
        }
        sendJson(
          res,
          200,
          { ok: true },
          { 'set-cookie': buildClearSessionCookie(ctx.isSecureCookie) },
        );
        return;
      }

      if (method === 'POST' && pathname === '/api/auth/logout-all') {
        if (!ctx.viewer || !ctx.currentSession) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }

        const includeCurrent = url.searchParams.get('includeCurrent') === 'true';
        const info = includeCurrent
          ? await db.run('DELETE FROM sessions WHERE user_id = ?', ctx.viewer.id)
          : await db.run(
              'DELETE FROM sessions WHERE user_id = ? AND id != ?',
              ctx.viewer.id,
              ctx.currentSession.id,
            );

        await recordAuditEvent(db, {
          userId: ctx.viewer.id,
          event: 'logout',
          ipAddress: ctx.ipAddress,
          metadata: {
            scope: includeCurrent ? 'all' : 'other_sessions',
            revokedCount: Number(info.changes),
          },
        });

        const headers: Record<string, string> = includeCurrent
          ? { 'set-cookie': buildClearSessionCookie(ctx.isSecureCookie) }
          : {};

        sendJson(
          res,
          200,
          {
            ok: true,
            revokedCount: Number(info.changes),
            sessions: includeCurrent
              ? []
              : await listUserSessions(db, ctx.viewer.id, ctx.currentSession.id),
          },
          headers,
        );
        return;
      }

      const sessionDeleteMatch = pathname.match(/^\/api\/auth\/sessions\/([^/]+)$/);
      if (method === 'DELETE' && sessionDeleteMatch) {
        if (!ctx.viewer || !ctx.currentSession) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        const targetSessionId = decodeURIComponent(sessionDeleteMatch[1]);
        const isSelf = targetSessionId === ctx.currentSession.id;
        const result = await db.run(
          'DELETE FROM sessions WHERE id = ? AND user_id = ?',
          targetSessionId,
          ctx.viewer.id,
        );

        if (Number(result.changes) === 0) {
          sendJson(res, 404, { error: 'Session not found.' });
          return;
        }

        await recordAuditEvent(db, {
          userId: ctx.viewer.id,
          event: 'logout',
          ipAddress: ctx.ipAddress,
          metadata: { scope: isSelf ? 'current' : 'single_other' },
        });

        sendJson(
          res,
          200,
          {
            ok: true,
            revokedCurrent: isSelf,
            sessions: isSelf
              ? []
              : await listUserSessions(db, ctx.viewer.id, ctx.currentSession.id),
          },
          isSelf
            ? { 'set-cookie': buildClearSessionCookie(ctx.isSecureCookie) }
            : {},
        );
        return;
      }

      // ======================================================================
      // AUTH: ME (GET & PATCH)
      // ======================================================================
      if (method === 'GET' && pathname === '/api/auth/me') {
        if (!ctx.viewer || !ctx.currentSession) {
          sendJson(
            res,
            200,
            {
              authenticated: false,
              user: null,
              sessions: [],
              mythicAiConfigured: Boolean(config.geminiApiKey),
            },
            staleCookie
              ? { 'set-cookie': buildClearSessionCookie(ctx.isSecureCookie) }
              : {},
          );
          return;
        }

        sendJson(res, 200, {
          authenticated: true,
          user: await formatUserForViewer(db, ctx.viewer, ctx.viewer, true),
          sessions: await listUserSessions(
            db,
            ctx.viewer.id,
            ctx.currentSession.id,
          ),
          mythicAiConfigured: Boolean(config.geminiApiKey),
        });
        return;
      }

      if (method === 'GET' && pathname === '/api/auth/export') {
        if (!ctx.viewer || !ctx.currentSession) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }

        const userId = ctx.viewer.id;
        const [publicProfile, workoutRows, customRows, friendIds, auditRows] =
          await Promise.all([
            formatUserForViewer(db, ctx.viewer, ctx.viewer, true),
            db.all<{
              id: string;
              title: string;
              started_at: number;
              finished_at: number | null;
              notes: string | null;
              exercises_json: string;
              is_active: number;
              created_at: string;
              updated_at: string;
            }>(
              'SELECT id, title, started_at, finished_at, notes, exercises_json, is_active, created_at, updated_at FROM workouts WHERE user_id = ? ORDER BY COALESCE(finished_at, started_at) DESC',
              userId,
            ),
            db.all<{
              id: string;
              name: string;
              primary_muscle: string;
              secondary_muscles_json: string;
              equipment: string;
              instructions: string;
              created_at: number;
            }>(
              'SELECT id, name, primary_muscle, secondary_muscles_json, equipment, instructions, created_at FROM user_exercises WHERE user_id = ? ORDER BY LOWER(name) ASC',
              userId,
            ),
            getFriendIds(db, userId),
            db.all<{
              id: string;
              event: string;
              ip_address: string;
              metadata: string;
              created_at: string;
            }>(
              'SELECT id, event, ip_address, metadata, created_at FROM auth_audit_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 100',
              userId,
            ),
          ]);

        await recordAuditEvent(db, {
          userId,
          event: 'data_exported',
          ipAddress: ctx.ipAddress,
        });

        sendJson(
          res,
          200,
          {
            exportedAt: new Date().toISOString(),
            service: 'HERACLES Gym Logbook',
            profile: publicProfile,
            workouts: workoutRows.map((row) => ({
              id: row.id,
              title: row.title,
              startedAt: row.started_at,
              finishedAt: row.finished_at,
              notes: row.notes,
              isActive: Boolean(row.is_active),
              exercises: JSON.parse(row.exercises_json),
              createdAt: row.created_at,
              updatedAt: row.updated_at,
            })),
            forgedExercises: customRows.map((row) => ({
              id: row.id,
              name: row.name,
              primaryMuscle: row.primary_muscle,
              secondaryMuscles: JSON.parse(row.secondary_muscles_json),
              equipment: row.equipment,
              instructions: row.instructions,
              createdAt: row.created_at,
            })),
            friendCount: friendIds.size,
            recentSecurityLogs: auditRows.map((row) => ({
              event: row.event,
              ipAddress: row.ip_address,
              createdAt: row.created_at,
            })),
          },
          {
            'content-disposition': `attachment; filename="heracles-export-${ctx.viewer.username}.json"`,
          },
        );
        return;
      }

      if (method === 'DELETE' && pathname === '/api/auth/me') {
        if (!ctx.viewer || !ctx.currentSession) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }

        const body = await readJsonBody(req);
        const confirmText =
          typeof body.confirm === 'string' ? body.confirm.trim().toUpperCase() : '';
        if (confirmText !== 'DELETE') {
          sendJson(res, 400, {
            error: 'Type DELETE to permanently confirm account deletion.',
            fieldErrors: { confirm: 'Type DELETE to confirm.' },
          });
          return;
        }

        if (ctx.viewer.password_hash) {
          const currentPassword =
            typeof body.currentPassword === 'string' ? body.currentPassword : '';
          if (!verifyPassword(currentPassword, ctx.viewer.password_hash)) {
            sendJson(res, 400, {
              error: 'Current password is incorrect.',
              fieldErrors: { currentPassword: 'Current password is incorrect.' },
            });
            return;
          }
        }

        const deletedId = ctx.viewer.id;
        await recordAuditEvent(db, {
          userId: null,
          event: 'account_deleted',
          ipAddress: ctx.ipAddress,
          metadata: { deletedUserId: deletedId, selfService: true },
        });

        await db.run('DELETE FROM users WHERE id = ?', deletedId);

        sendJson(
          res,
          200,
          { ok: true, deleted: true },
          { 'set-cookie': buildClearSessionCookie(ctx.isSecureCookie) },
        );
        return;
      }

      if (method === 'POST' && pathname === '/api/auth/me/mythic-avatar') {
        if (!ctx.viewer || !ctx.currentSession) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }

        if (!config.geminiApiKey) {
          sendJson(res, 501, {
            error:
              'AI Olympian Armor forge requires GEMINI_API_KEY in server environment variables.',
            configured: false,
          });
          return;
        }

        const body = await readJsonBody(req);
        const imageDataUrl =
          typeof body.imageDataUrl === 'string' ? body.imageDataUrl.trim() : '';
        const archetypeRaw =
          typeof body.archetype === 'string'
            ? body.archetype.trim().toLowerCase()
            : 'heracles';

        const dataMatch = imageDataUrl.match(
          /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/,
        );
        if (!dataMatch || imageDataUrl.length > 220_000) {
          sendJson(res, 400, {
            error: 'A valid cropped JPEG/PNG/WebP selfie image is required.',
          });
          return;
        }

        const ARCHETYPE_PROMPTS: Record<string, string> = {
          heracles:
            'Transform this person into a heroic stylized Greek mythology anime and graphic-novel portrait of Heracles, wearing forged burnished bronze shoulder armor, a Nemean lion-mane cloak clasp, and subtle crimson Spartan accents. Strictly preserve the person’s exact facial likeness, hair, expression, and identity. Centered head-and-shoulders framing ideal for a circular avatar, dramatic Olympian lighting, clean atmospheric backdrop.',
          athena:
            'Transform this person into a majestic stylized Greek mythology anime and illustrated portrait of Athena, wearing luminous ivory-and-gold Hoplite breastplate armor, a sculpted golden olive-laurel diadem, and subtle Aegean sapphire divine rim lighting. Strictly preserve the person’s exact facial likeness, hair, expression, and identity. Centered head-and-shoulders framing ideal for a circular avatar.',
          ares:
            'Transform this person into a fierce stylized Greek mythology anime and comic portrait of a Spartan champion of Ares, wearing battle-forged dark obsidian and crimson bronze Spartan armor, crimson cloak clasp, and glowing ember rim lighting. Strictly preserve the person’s exact facial likeness, hair, expression, and identity. Centered head-and-shoulders framing ideal for a circular avatar.',
          apollo:
            'Transform this person into a radiant stylized Greek mythology anime and illustrated portrait of an Olympian solar deity (Apollo or Artemis), wearing ornate gilded sun-forged Greek armor, a golden laurel crown, and warm golden-marble divine light. Strictly preserve the person’s exact facial likeness, hair, expression, and identity. Centered head-and-shoulders framing ideal for a circular avatar.',
        };

        const prompt = ARCHETYPE_PROMPTS[archetypeRaw];
        if (!prompt) {
          sendJson(res, 400, {
            error: 'Archetype must be heracles, athena, ares, or apollo.',
          });
          return;
        }

        // Enforce per-user 24h quota (5 AI forges/day) to protect API key usage
        const nowMs = Date.now();
        const dayAgo = nowMs - 24 * 60 * 60 * 1000;
        const recent = (mythicForgeTimestamps.get(ctx.viewer.id) ?? []).filter(
          (ts) => ts > dayAgo,
        );
        if (recent.length >= 5) {
          sendJson(res, 429, {
            error:
              'Daily AI Olympian Armor limit reached (5 forges per 24h). Try again tomorrow or use instant Mythic filters.',
          });
          return;
        }

        const mimeType =
          dataMatch[1] === 'image/jpg' ? 'image/jpeg' : dataMatch[1];
        const base64Data = dataMatch[2];
        const activeFetch = fetchFn ?? fetch;

        const geminiRes = await activeFetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`,
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    { inlineData: { mimeType, data: base64Data } },
                  ],
                },
              ],
              generationConfig: {
                responseModalities: ['IMAGE'],
              },
            }),
          },
        );

        if (!geminiRes.ok) {
          sendJson(res, 502, {
            error: `AI portrait forge failed (${geminiRes.status}). Check your GEMINI_API_KEY or try again shortly.`,
          });
          return;
        }

        const geminiJson = (await geminiRes.json()) as {
          candidates?: Array<{
            content?: {
              parts?: Array<{
                inlineData?: { mimeType?: string; data?: string };
                inline_data?: { mime_type?: string; data?: string };
              }>;
            };
          }>;
        };

        let outMime = '';
        let outBase64 = '';
        for (const candidate of geminiJson.candidates ?? []) {
          for (const part of candidate.content?.parts ?? []) {
            const inline = part.inlineData ?? part.inline_data;
            if (inline?.data) {
              outBase64 = inline.data;
              outMime =
                part.inlineData?.mimeType ||
                part.inline_data?.mime_type ||
                'image/png';
              break;
            }
          }
          if (outBase64) break;
        }

        if (!outBase64) {
          sendJson(res, 502, {
            error: 'AI portrait forge returned no image. Please try another selfie.',
          });
          return;
        }

        recent.push(nowMs);
        mythicForgeTimestamps.set(ctx.viewer.id, recent);

        sendJson(res, 200, {
          avatarDataUrl: `data:${outMime};base64,${outBase64}`,
          remainingToday: Math.max(0, 5 - recent.length),
        });
        return;
      }

      if (method === 'POST' && pathname === '/api/workouts/mythic-art') {
        if (!ctx.viewer || !ctx.currentSession) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }

        if (!config.geminiApiKey) {
          sendJson(res, 501, {
            error:
              'Minimalist Relief Print requires GEMINI_API_KEY in server environment variables.',
            configured: false,
          });
          return;
        }

        const body = await readJsonBody(req);
        const titleRaw =
          typeof body.title === 'string'
            ? body.title.trim().slice(0, 80)
            : 'Olympian Labour';
        const musclesArr = Array.isArray(body.muscles)
          ? body.muscles
              .filter((m): m is string => typeof m === 'string')
              .map((m) => m.trim().slice(0, 24))
              .filter(Boolean)
              .slice(0, 5)
          : [];
        const volumeKg =
          typeof body.volumeKg === 'number' && Number.isFinite(body.volumeKg)
            ? Math.max(0, Math.round(body.volumeKg))
            : 0;
        const polisRaw = isValidPatronPolis(body.polis) ? body.polis : 'sparta';
        const styleRaw =
          typeof body.style === 'string'
            ? body.style.trim().toLowerCase()
            : 'marble';

        const POLIS_MOTIFS: Record<PatronPolis, string> = {
          sparta: 'a minimalist Spartan hoplite shield with geometric chevron linework',
          athens: 'a minimalist geometric Athenian owl and single olive branch',
          nemea: 'a minimalist carved Nemean lion silhouette and laurel',
          thebes: 'a minimalist Boeotian shield and ancient carved club',
          corinth: 'a minimalist Corinthian helmet profile',
          delphi: 'a minimalist Pythian tripod and single laurel sprig',
        };

        const STYLE_PROMPTS: Record<string, string> = {
          marble:
            'Ultra-minimalist gallery-grade carved white Pentelic marble Cycladic architectural bas-relief print, vast calm ivory negative space, gentle raking museum gallery light, serene geometric classical sculpture proportions, Dieter Rams meets Acropolis Museum restraint, strictly no letters, no words, no text, no watermark',
          vase:
            'Ultra-minimalist ancient Attic red-figure pottery gallery poster print, matte obsidian black glaze with restrained warm terracotta clay silhouette and single fine geometric hairline border, abundant calm negative space, museum graphic art aesthetic, strictly no letters, no words, no text, no watermark',
        };

        const stylePrompt = STYLE_PROMPTS[styleRaw];
        if (!stylePrompt) {
          sendJson(res, 400, {
            error: 'Style must be marble or vase.',
          });
          return;
        }

        const nowMs = Date.now();
        const dayAgo = nowMs - 24 * 60 * 60 * 1000;
        const recent = (mythicForgeTimestamps.get(ctx.viewer.id) ?? []).filter(
          (ts) => ts > dayAgo,
        );
        if (recent.length >= 5) {
          sendJson(res, 429, {
            error:
              'Daily AI Relief Print limit reached (5 prints per 24h). Try again tomorrow.',
          });
          return;
        }

        const muscleText =
          musclesArr.length > 0 ? musclesArr.join(', ') : 'balanced strength';
        const prompt = `${stylePrompt}. Subject: a serene, sculptural minimalist tribute to an athletic strength trial ("${titleRaw}", ${muscleText}, ${volumeKg.toLocaleString('en-US')} kg lifted), subtly incorporating ${POLIS_MOTIFS[polisRaw]}. Vertical 9:16 composition, calm whitespace, zero text anywhere.`;

        const activeFetch = fetchFn ?? fetch;
        const geminiRes = await activeFetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`,
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseModalities: ['IMAGE'],
              },
            }),
          },
        );

        if (!geminiRes.ok) {
          sendJson(res, 502, {
            error: `Relief Print forge failed (${geminiRes.status}). Check your GEMINI_API_KEY or try again shortly.`,
          });
          return;
        }

        const geminiJson = (await geminiRes.json()) as {
          candidates?: Array<{
            content?: {
              parts?: Array<{
                inlineData?: { mimeType?: string; data?: string };
                inline_data?: { mime_type?: string; data?: string };
              }>;
            };
          }>;
        };

        let outMime = '';
        let outBase64 = '';
        for (const candidate of geminiJson.candidates ?? []) {
          for (const part of candidate.content?.parts ?? []) {
            const inline = part.inlineData ?? part.inline_data;
            if (inline?.data) {
              outBase64 = inline.data;
              outMime =
                part.inlineData?.mimeType ||
                part.inline_data?.mime_type ||
                'image/png';
              break;
            }
          }
          if (outBase64) break;
        }

        if (!outBase64) {
          sendJson(res, 502, {
            error: 'Relief Print returned no image. Please try again.',
          });
          return;
        }

        recent.push(nowMs);
        mythicForgeTimestamps.set(ctx.viewer.id, recent);

        sendJson(res, 200, {
          artDataUrl: `data:${outMime};base64,${outBase64}`,
          remainingToday: Math.max(0, 5 - recent.length),
        });
        return;
      }

      if (method === 'PATCH' && pathname === '/api/auth/me') {
        if (!ctx.viewer || !ctx.currentSession) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }

        const body = await readJsonBody(req);
        const fieldErrors: Record<string, string> = {};

        let nextDisplayName = ctx.viewer.display_name;
        if (body.displayName !== undefined || body.display_name !== undefined) {
          const check = validateDisplayName(body.displayName ?? body.display_name);
          if (check.error) fieldErrors.displayName = check.error;
          else nextDisplayName = check.value;
        }

        let nextUsername = ctx.viewer.username;
        if (body.username !== undefined) {
          const candidate = normalizeUsername(body.username);
          const err = validateUsername(candidate);
          if (err) {
            fieldErrors.username = err;
          } else if (candidate !== ctx.viewer.username) {
            const taken = await db.get(
              'SELECT id FROM users WHERE username = ? AND id != ?',
              candidate,
              ctx.viewer.id,
            );
            if (taken) {
              fieldErrors.username = 'This username is already taken.';
            } else {
              nextUsername = candidate;
            }
          }
        }

        let nextUnit = ctx.viewer.unit_preference;
        if (body.unitPreference !== undefined || body.unit_preference !== undefined) {
          const candidate = body.unitPreference ?? body.unit_preference;
          if (!isValidUnitPreference(candidate)) {
            fieldErrors.unitPreference = 'Unit preference must be "kg" or "lb".';
          } else {
            nextUnit = candidate;
          }
        }

        let nextExp = ctx.viewer.experience_level;
        if (
          body.experienceLevel !== undefined ||
          body.experience_level !== undefined
        ) {
          const candidate = body.experienceLevel ?? body.experience_level;
          if (!isValidExperienceLevel(candidate)) {
            fieldErrors.experienceLevel =
              'Experience level must be beginner, intermediate, or advanced.';
          } else {
            nextExp = candidate;
          }
        }

        let nextGoal = ctx.viewer.primary_goal;
        if (body.primaryGoal !== undefined || body.primary_goal !== undefined) {
          const candidate = body.primaryGoal ?? body.primary_goal;
          if (!isValidPrimaryGoal(candidate)) {
            fieldErrors.primaryGoal =
              'Primary goal must be hypertrophy, strength, powerlifting, or general.';
          } else {
            nextGoal = candidate;
          }
        }

        let nextGender = isValidChampionGender(ctx.viewer.gender)
          ? ctx.viewer.gender
          : 'neutral';
        if (body.gender !== undefined) {
          if (!isValidChampionGender(body.gender)) {
            fieldErrors.gender = 'Gender must be male, female, or neutral.';
          } else {
            nextGender = body.gender;
          }
        }

        let nextBodyweight = ctx.viewer.bodyweight;
        if (body.bodyweight !== undefined) {
          const check = validateBodyweight(body.bodyweight);
          if (check.error) fieldErrors.bodyweight = check.error;
          else nextBodyweight = check.value;
        }

        let nextAge = ctx.viewer.age ?? null;
        if (body.age !== undefined) {
          const check = validateAge(body.age);
          if (check.error) fieldErrors.age = check.error;
          else nextAge = check.value;
        }

        let nextHeightCm = ctx.viewer.height_cm ?? null;
        if (body.heightCm !== undefined || body.height_cm !== undefined) {
          const check = validateHeightCm(body.heightCm ?? body.height_cm);
          if (check.error) fieldErrors.heightCm = check.error;
          else nextHeightCm = check.value;
        }

        let nextAddress = ctx.viewer.address ?? '';
        if (body.address !== undefined) {
          const check = validateAddress(body.address);
          if (check.error) fieldErrors.address = check.error;
          else nextAddress = check.value;
        }

        let nextHobbies = ctx.viewer.hobbies ?? '';
        if (body.hobbies !== undefined) {
          const check = validateHobbies(body.hobbies);
          if (check.error) fieldErrors.hobbies = check.error;
          else nextHobbies = check.value;
        }

        let nextSocialLinksJson = ctx.viewer.social_links_json || '{}';
        if (body.socialLinks !== undefined || body.social_links !== undefined) {
          const check = validateSocialLinks(body.socialLinks ?? body.social_links);
          if (check.error) fieldErrors.socialLinks = check.error;
          else nextSocialLinksJson = JSON.stringify(check.value);
        }

        let nextBio = ctx.viewer.bio;
        if (body.bio !== undefined) {
          const check = validateBio(body.bio);
          if (check.error) fieldErrors.bio = check.error;
          else nextBio = check.value;
        }

        let nextOnboardingCompleted = ctx.viewer.onboarding_completed ? 1 : 0;
        if (
          body.onboardingCompleted !== undefined ||
          body.onboarding_completed !== undefined
        ) {
          const candidate =
            body.onboardingCompleted ?? body.onboarding_completed;
          if (typeof candidate !== 'boolean') {
            fieldErrors.onboardingCompleted =
              'Onboarding status must be a boolean.';
          } else {
            nextOnboardingCompleted = candidate ? 1 : 0;
          }
        }

        let nextVisibility = ctx.viewer.profile_visibility || 'public';
        if (
          body.profileVisibility !== undefined ||
          body.profile_visibility !== undefined
        ) {
          const candidate = body.profileVisibility ?? body.profile_visibility;
          if (!isValidProfileVisibility(candidate)) {
            fieldErrors.profileVisibility =
              'Profile visibility must be "public" or "private".';
          } else {
            nextVisibility = candidate;
          }
        }

        let nextAvatarUrl = ctx.viewer.avatar_url ?? null;
        if (body.avatarUrl !== undefined || body.avatar_url !== undefined) {
          const rawAvatar = body.avatarUrl ?? body.avatar_url;
          if (rawAvatar === null || rawAvatar === '') {
            nextAvatarUrl = null;
          } else if (typeof rawAvatar !== 'string') {
            fieldErrors.avatarUrl = 'Avatar must be a valid image URL or data URI.';
          } else {
            const trimmed = rawAvatar.trim();
            const isDataImage =
              /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(
                trimmed,
              ) && trimmed.length <= 180_000;
            let isSafeHttps = false;
            if (!isDataImage && trimmed.length <= 1000) {
              try {
                const parsed = new URL(trimmed);
                isSafeHttps = parsed.protocol === 'https:';
              } catch {
                isSafeHttps = false;
              }
            }
            if (!isDataImage && !isSafeHttps) {
              fieldErrors.avatarUrl =
                'Avatar must be an HTTPS image URL or a compressed JPEG/PNG/WebP image.';
            } else {
              nextAvatarUrl = trimmed;
            }
          }
        }

        let nextPatronPolis: PatronPolis = isValidPatronPolis(
          ctx.viewer.patron_polis,
        )
          ? ctx.viewer.patron_polis
          : 'sparta';
        if (body.patronPolis !== undefined || body.patron_polis !== undefined) {
          const candidate = body.patronPolis ?? body.patron_polis;
          if (!isValidPatronPolis(candidate)) {
            fieldErrors.patronPolis =
              'Patron Polis must be sparta, athens, nemea, thebes, corinth, or delphi.';
          } else {
            nextPatronPolis = candidate;
          }
        }

        if (Object.keys(fieldErrors).length > 0) {
          const status = fieldErrors.username?.includes('taken') ? 409 : 400;
          sendJson(res, status, {
            error: Object.values(fieldErrors)[0],
            fieldErrors,
          });
          return;
        }

        const nowIso = new Date().toISOString();
        await db.run(
          `UPDATE users
          SET display_name = ?, username = ?, avatar_url = ?, profile_visibility = ?, unit_preference = ?,
              experience_level = ?, primary_goal = ?, gender = ?, patron_polis = ?, bodyweight = ?, age = ?, height_cm = ?,
              address = ?, hobbies = ?, social_links_json = ?, bio = ?, onboarding_completed = ?,
              updated_at = ?
          WHERE id = ?`,
          nextDisplayName,
          nextUsername,
          nextAvatarUrl,
          nextVisibility,
          nextUnit,
          nextExp,
          nextGoal,
          nextGender,
          nextPatronPolis,
          nextBodyweight,
          nextAge,
          nextHeightCm,
          nextAddress,
          nextHobbies,
          nextSocialLinksJson,
          nextBio,
          nextOnboardingCompleted,
          nowIso,
          ctx.viewer.id,
        );

        const updated = (await db.get<UserRow>(
          'SELECT * FROM users WHERE id = ?',
          ctx.viewer.id,
        ))!;

        sendJson(res, 200, {
          user: await formatUserForViewer(db, updated, updated, true),
        });
        return;
      }

      if (
        method === 'POST' &&
        pathname === '/api/auth/me/friend-code/rotate'
      ) {
        if (!ctx.viewer || !ctx.currentSession) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        const nextCode = await generateUniqueFriendCode(db);
        const nowIso = new Date().toISOString();
        await db.run(
          'UPDATE users SET friend_code = ?, updated_at = ? WHERE id = ?',
          nextCode,
          nowIso,
          ctx.viewer.id,
        );

        const updated = (await db.get<UserRow>(
          'SELECT * FROM users WHERE id = ?',
          ctx.viewer.id,
        ))!;

        sendJson(res, 200, {
          user: await formatUserForViewer(db, updated, updated, true),
        });
        return;
      }

      // ======================================================================
      // AUTH: CHANGE PASSWORD
      // ======================================================================
      if (method === 'POST' && pathname === '/api/auth/change-password') {
        if (!ctx.viewer || !ctx.currentSession) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }

        const pwLimit = passwordChangeLimiter.consume(
          `${ctx.viewer.id}::${ctx.ipAddress}`,
        );
        if (!pwLimit.allowed) {
          sendJson(
            res,
            429,
            {
              error: `Too many password change attempts. Try again in ${pwLimit.retryAfterSec} seconds.`,
              retryAfterSec: pwLimit.retryAfterSec,
            },
            { 'retry-after': String(pwLimit.retryAfterSec) },
          );
          return;
        }

        const body = await readJsonBody(req);
        const currentPassword =
          typeof body.currentPassword === 'string' ? body.currentPassword : '';
        const newPassword =
          typeof body.newPassword === 'string' ? body.newPassword : '';

        if (ctx.viewer.password_hash) {
          if (!verifyPassword(currentPassword, ctx.viewer.password_hash)) {
            sendJson(res, 400, {
              error: 'Current password is incorrect.',
              fieldErrors: { currentPassword: 'Current password is incorrect.' },
            });
            return;
          }
        }

        const newPassErr = validatePassword(newPassword);
        if (newPassErr) {
          sendJson(res, 400, {
            error: newPassErr,
            fieldErrors: { newPassword: newPassErr },
          });
          return;
        }

        const nextHash = hashPassword(newPassword);
        const nowIso = new Date().toISOString();
        await db.run(
          'UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?',
          nextHash,
          nowIso,
          ctx.viewer.id,
        );

        const revoked = await db.run(
          'DELETE FROM sessions WHERE user_id = ? AND id != ?',
          ctx.viewer.id,
          ctx.currentSession.id,
        );

        await recordAuditEvent(db, {
          userId: ctx.viewer.id,
          event: 'password_changed',
          ipAddress: ctx.ipAddress,
          metadata: {
            hadPassword: Boolean(ctx.viewer.password_hash),
            revokedOtherSessions: Number(revoked.changes),
          },
        });

        sendJson(res, 200, {
          ok: true,
          revokedOtherSessions: Number(revoked.changes),
          sessions: await listUserSessions(
            db,
            ctx.viewer.id,
            ctx.currentSession.id,
          ),
        });
        return;
      }

      // ======================================================================
      // OAUTH 2.0 / OIDC PROVIDERS, START, AND CALLBACKS
      // ======================================================================
      if (method === 'GET' && pathname === '/api/auth/oauth/providers') {
        sendJson(res, 200, {
          appOrigin: config.appOrigin,
          providers: getAllOAuthProvidersMeta(config),
        });
        return;
      }

      const oauthStartMatch = pathname.match(/^\/api\/auth\/oauth\/([^/]+)\/start$/);
      if (method === 'GET' && oauthStartMatch) {
        const providerRaw = oauthStartMatch[1].toLowerCase();
        if (!isOAuthProvider(providerRaw)) {
          sendJson(res, 404, { error: 'Unsupported OAuth provider.' });
          return;
        }

        const wantLink = url.searchParams.get('mode') === 'link';
        if (wantLink && !ctx.viewer) {
          sendJson(res, 401, {
            error: 'Sign in before linking an additional OAuth provider.',
          });
          return;
        }

        const started = await createOAuthAuthorizationStart(
          db,
          providerRaw,
          config,
          wantLink && ctx.viewer ? ctx.viewer.id : null,
        );

        if (!started.configured) {
          sendJson(res, 501, {
            error: `${started.meta.label} OAuth is not configured yet. Add the required environment variables to .env and restart the API server.`,
            ...started.meta,
          });
          return;
        }

        if (url.searchParams.get('format') === 'json') {
          sendJson(res, 200, {
            configured: true,
            provider: providerRaw,
            redirectUrl: started.redirectUrl,
            callbackUrl: `${config.appOrigin}/api/auth/oauth/${providerRaw}/callback`,
          });
          return;
        }

        sendRedirect(res, started.redirectUrl);
        return;
      }

      const oauthCallbackMatch = pathname.match(
        /^\/api\/auth\/oauth\/([^/]+)\/callback$/,
      );
      if (
        oauthCallbackMatch &&
        (method === 'GET' ||
          (method === 'POST' && oauthCallbackMatch[1].toLowerCase() === 'apple'))
      ) {
        const providerRaw = oauthCallbackMatch[1].toLowerCase();
        if (!isOAuthProvider(providerRaw)) {
          sendJson(res, 404, { error: 'Unsupported OAuth provider.' });
          return;
        }

        let code = '';
        let state = '';
        let providerError = '';
        let appleUserPayload: string | undefined;

        if (method === 'POST') {
          const raw = await readRawBody(req);
          const form = new URLSearchParams(raw);
          code = form.get('code') || '';
          state = form.get('state') || '';
          providerError = form.get('error') || '';
          appleUserPayload = form.get('user') || undefined;
        } else {
          code = url.searchParams.get('code') || '';
          state = url.searchParams.get('state') || '';
          providerError = url.searchParams.get('error') || '';
        }

        const wantsJson = (req.headers.accept || '').includes('application/json');

        if (providerError) {
          const msg = `Provider returned error: ${providerError}`;
          if (wantsJson) {
            sendJson(res, 400, { error: msg });
          } else {
            sendRedirect(
              res,
              `${config.appOrigin}/?auth=oauth_error&provider=${providerRaw}&message=${encodeURIComponent(msg)}`,
            );
          }
          return;
        }

        if (!code || !state) {
          const msg = 'Missing OAuth code or state parameter.';
          if (wantsJson) {
            sendJson(res, 400, { error: msg });
          } else {
            sendRedirect(
              res,
              `${config.appOrigin}/?auth=oauth_error&provider=${providerRaw}&message=${encodeURIComponent(msg)}`,
            );
          }
          return;
        }

        const secPurpose = String(
          req.headers['sec-purpose'] || req.headers['purpose'] || '',
        ).toLowerCase();
        const isCrawlerOrLinkPreview =
          /facebookexternalhit|facebot|meta-externalagent|slackbot|whatsapp|twitterbot|linkedinbot|discordbot|telegrambot|googlebot|bingbot|applebot/i.test(
            ctx.userAgent,
          );
        if (
          method === 'GET' &&
          (secPurpose.includes('prefetch') ||
            secPurpose.includes('prerender') ||
            isCrawlerOrLinkPreview)
        ) {
          res.writeHead(204, { 'cache-control': 'no-store' });
          res.end();
          return;
        }

        try {
          const result = await completeOAuthCallback(db, {
            provider: providerRaw,
            state,
            code,
            appleUserPayloadRaw: appleUserPayload,
            ipAddress: ctx.ipAddress,
            userAgent: ctx.userAgent,
            config,
            fetchFn,
          });

          const cookie = buildSessionCookie(
            result.rawToken,
            result.maxAgeSec,
            ctx.isSecureCookie,
          );

          sendRedirect(
            res,
            `${config.appOrigin}/?auth=oauth_success&provider=${result.provider}`,
            { 'set-cookie': cookie },
          );
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'OAuth sign-in failed.';
          console.warn(
            `[HERACLES OAuth] ${providerRaw} callback failed: ${message} (stateLen=${state.length}, codeLen=${code.length}, ua=${ctx.userAgent.slice(0, 60)})`,
          );
          if (wantsJson) {
            sendJson(res, 400, { error: message });
          } else {
            sendRedirect(
              res,
              `${config.appOrigin}/?auth=oauth_error&provider=${providerRaw}&message=${encodeURIComponent(message)}`,
            );
          }
        }
        return;
      }

      // ======================================================================
      // META (FACEBOOK) AUTOMATED DATA DELETION CALLBACK
      // ======================================================================
      if (method === 'POST' && pathname === '/api/auth/oauth/meta/data-deletion') {
        if (!config.metaAppSecret) {
          sendJson(res, 501, {
            error: 'META_APP_SECRET is not configured on this server.',
          });
          return;
        }

        const contentType = String(req.headers['content-type'] || '').toLowerCase();
        let signedRequest = '';
        if (contentType.includes('application/json')) {
          const body = await readJsonBody(req);
          signedRequest =
            typeof body.signed_request === 'string' ? body.signed_request : '';
        } else {
          const raw = await readRawBody(req);
          signedRequest = new URLSearchParams(raw).get('signed_request') || '';
        }

        const payload = verifyMetaSignedRequest(
          signedRequest,
          config.metaAppSecret,
        );
        if (!payload || !payload.user_id) {
          sendJson(res, 400, { error: 'Invalid Meta signed_request signature.' });
          return;
        }

        const metaUserId = String(payload.user_id);
        const linked = await db.get<OAuthAccountRow>(
          'SELECT * FROM oauth_accounts WHERE provider = ? AND provider_user_id = ?',
          'meta',
          metaUserId,
        );

        const confirmationCode = `HRC-DEL-${randomUUID().slice(0, 8).toUpperCase()}`;
        if (linked) {
          await recordAuditEvent(db, {
            userId: null,
            event: 'account_deleted',
            ipAddress: ctx.ipAddress,
            metadata: {
              deletedUserId: linked.user_id,
              provider: 'meta',
              confirmationCode,
            },
          });
          await db.run('DELETE FROM users WHERE id = ?', linked.user_id);
        }

        sendJson(res, 200, {
          url: `${config.appOrigin}/data-deletion?code=${encodeURIComponent(confirmationCode)}`,
          confirmation_code: confirmationCode,
        });
        return;
      }

      // ======================================================================
      // FRIENDSHIPS (SECRET ID-CODE COMPANIONS) & PROGRESS
      // ======================================================================
      if (method === 'POST' && pathname === '/api/friends/add') {
        if (!ctx.viewer) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        const fcLimit = friendCodeLimiter.consume(ctx.viewer.id);
        if (!fcLimit.allowed) {
          sendJson(
            res,
            429,
            {
              error: `Too many Friend ID attempts. Try again in ${fcLimit.retryAfterSec} seconds.`,
              retryAfterSec: fcLimit.retryAfterSec,
            },
            { 'retry-after': String(fcLimit.retryAfterSec) },
          );
          return;
        }
        const body = await readJsonBody(req);
        const code = normalizeFriendCode(body.friendCode ?? body.friend_code);
        if (!code) {
          sendJson(res, 400, { error: 'Enter a secret ID-code (e.g., HRC-7K4M-9X2P).' });
          return;
        }

        const target = await db.get<UserRow>(
          'SELECT * FROM users WHERE friend_code = ?',
          code,
        );

        if (!target || target.status === 'suspended') {
          sendJson(res, 404, {
            error: 'No active lifter matches that secret ID-code.',
          });
          return;
        }

        if (target.id === ctx.viewer.id) {
          sendJson(res, 400, {
            error: 'You cannot add yourself using your own secret ID-code.',
          });
          return;
        }

        const already = await areFriends(db, ctx.viewer.id, target.id);
        if (!already) {
          const nowIso = new Date().toISOString();
          const insertSql = `INSERT OR IGNORE INTO friendships (id, user_id, friend_id, created_at)
             VALUES (?, ?, ?, ?)`;
          await db.batch([
            {
              sql: insertSql,
              args: [randomUUID(), ctx.viewer.id, target.id, nowIso],
            },
            {
              sql: insertSql,
              args: [randomUUID(), target.id, ctx.viewer.id, nowIso],
            },
          ]);
        }

        const [targetOAuth, targetWorkoutsCount] = await Promise.all([
          getLinkedOAuthAccounts(db, target.id),
          getUserWorkoutCount(db, target.id),
        ]);

        const friendPublic = formatPublicUser(target, {
          viewer: ctx.viewer,
          oauthAccounts: targetOAuth,
          workoutsCount: targetWorkoutsCount,
          isFriend: true,
          includeAccountDetails: ctx.viewer.role === 'admin',
        });

        sendJson(res, 200, {
          friend: friendPublic,
          alreadyFriends: already,
        });
        return;
      }

      const friendDeleteMatch = pathname.match(/^\/api\/friends\/([^/]+)$/);
      if (method === 'DELETE' && friendDeleteMatch) {
        if (!ctx.viewer) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        const targetId = decodeURIComponent(friendDeleteMatch[1]);
        await db.run(
          'DELETE FROM friendships WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)',
          ctx.viewer.id,
          targetId,
          targetId,
          ctx.viewer.id,
        );
        sendJson(res, 200, { ok: true });
        return;
      }

      if (method === 'GET' && pathname === '/api/polis/leaderboard') {
        if (!ctx.viewer) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        const weekAgoMs = Date.now() - 7 * 24 * 60 * 60_000;
        const usersRows = await db.all<{ id: string; patron_polis: string | null }>(
          "SELECT id, COALESCE(patron_polis, 'sparta') AS patron_polis FROM users WHERE status = 'active'",
        );
        const userPolisMap = new Map<string, string>();
        const statsMap = new Map<
          string,
          { polis: string; champions: number; sessions7d: number; volume7dKg: number; totalVolumeKg: number }
        >();
        for (const u of usersRows) {
          const polis = (u.patron_polis || 'sparta').toLowerCase();
          userPolisMap.set(u.id, polis);
          const entry = statsMap.get(polis) ?? {
            polis,
            champions: 0,
            sessions7d: 0,
            volume7dKg: 0,
            totalVolumeKg: 0,
          };
          entry.champions += 1;
          statsMap.set(polis, entry);
        }

        const workoutRows = await db.all<{
          user_id: string;
          started_at: number;
          finished_at: number | null;
          exercises_json: string;
        }>(
          'SELECT user_id, started_at, finished_at, exercises_json FROM workouts WHERE is_active = 0',
        );

        for (const w of workoutRows) {
          const polis = userPolisMap.get(w.user_id) ?? 'sparta';
          const entry = statsMap.get(polis) ?? {
            polis,
            champions: 0,
            sessions7d: 0,
            volume7dKg: 0,
            totalVolumeKg: 0,
          };
          let vol = 0;
          try {
            const exs = JSON.parse(w.exercises_json || '[]') as Array<{
              sets?: Array<{ completed?: boolean; weightKg?: number | null; reps?: number | null }>;
            }>;
            for (const ex of exs) {
              for (const s of ex.sets ?? []) {
                if (s.completed && (s.reps ?? 0) > 0) {
                  vol += Math.max(0, Number(s.weightKg ?? 0)) * Math.max(0, Number(s.reps ?? 0));
                }
              }
            }
          } catch {
            // Skip malformed JSON rows gracefully
          }
          entry.totalVolumeKg += Math.round(vol);
          const ts = w.finished_at ?? w.started_at;
          if (ts >= weekAgoMs) {
            entry.sessions7d += 1;
            entry.volume7dKg += Math.round(vol);
          }
          statsMap.set(polis, entry);
        }

        const leaderboard = Array.from(statsMap.values()).sort(
          (a, b) =>
            b.volume7dKg - a.volume7dKg ||
            b.totalVolumeKg - a.totalVolumeKg ||
            b.champions - a.champions,
        );
        sendJson(res, 200, { leaderboard });
        return;
      }

      if (method === 'POST' && pathname === '/api/friends/react') {
        if (!ctx.viewer) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        const body = await readJsonBody(req);
        const targetId = String(body.targetUserId ?? '').trim();
        const kind = String(body.kind ?? '').trim();
        if (!targetId || targetId === ctx.viewer.id) {
          sendJson(res, 400, { error: 'Valid target champion is required.' });
          return;
        }
        if (kind !== 'salute' && kind !== 'flex' && kind !== 'clockIt') {
          sendJson(res, 400, { error: 'Reaction kind must be salute, flex, or clockIt.' });
          return;
        }
        await db.run(
          `CREATE TABLE IF NOT EXISTS pantheon_reactions (
            id TEXT PRIMARY KEY,
            from_user_id TEXT NOT NULL,
            to_user_id TEXT NOT NULL,
            kind TEXT NOT NULL,
            created_at TEXT NOT NULL
          )`,
        );
        const id = randomUUID();
        const nowIso = new Date().toISOString();
        await db.run(
          'INSERT INTO pantheon_reactions (id, from_user_id, to_user_id, kind, created_at) VALUES (?, ?, ?, ?, ?)',
          id,
          ctx.viewer.id,
          targetId,
          kind,
          nowIso,
        );
        sendJson(res, 200, { ok: true, id, kind, createdAt: nowIso });
        return;
      }

      if (method === 'GET' && pathname === '/api/friends/reactions') {
        if (!ctx.viewer) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        await db.run(
          `CREATE TABLE IF NOT EXISTS pantheon_reactions (
            id TEXT PRIMARY KEY,
            from_user_id TEXT NOT NULL,
            to_user_id TEXT NOT NULL,
            kind TEXT NOT NULL,
            created_at TEXT NOT NULL
          )`,
        );
        const rows = await db.all<{
          id: string;
          from_user_id: string;
          kind: string;
          created_at: string;
          display_name: string | null;
        }>(
          `SELECT r.id, r.from_user_id, r.kind, r.created_at, u.display_name
           FROM pantheon_reactions r
           LEFT JOIN users u ON u.id = r.from_user_id
           WHERE r.to_user_id = ?
           ORDER BY r.created_at DESC
           LIMIT 15`,
          ctx.viewer.id,
        );
        sendJson(res, 200, {
          reactions: rows.map((r) => ({
            id: r.id,
            fromUserId: r.from_user_id,
            fromName: r.display_name ?? 'Champion',
            kind: r.kind,
            createdAt: r.created_at,
          })),
        });
        return;
      }

      const userProgressMatch = pathname.match(/^\/api\/users\/([^/]+)\/progress$/);
      if (method === 'GET' && userProgressMatch) {
        if (!ctx.viewer) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        const targetId = decodeURIComponent(userProgressMatch[1]);
        const target = await db.get<UserRow>(
          'SELECT * FROM users WHERE id = ?',
          targetId,
        );

        if (!target) {
          sendJson(res, 404, { error: 'Lifter not found.' });
          return;
        }

        const isSelf = target.id === ctx.viewer.id;
        const isAdmin = ctx.viewer.role === 'admin';
        const isFriend = !isSelf && (await areFriends(db, ctx.viewer.id, target.id));
        const canView =
          isSelf ||
          isAdmin ||
          target.profile_visibility === 'public' ||
          isFriend;

        if (!canView) {
          sendJson(res, 403, {
            error:
              'This profile is private. Add them with their secret ID-code to view progress.',
          });
          return;
        }

        sendJson(res, 200, {
          progress: await computeUserProgressSummary(db, target),
        });
        return;
      }

      // ======================================================================
      // PANTHEON (LIFTER ROSTER): AUTHENTICATED LIST, ADMIN CREATE, ADMIN PATCH
      // ======================================================================
      if (method === 'GET' && pathname === '/api/users') {
        if (!ctx.viewer) {
          sendJson(res, 401, {
            error: 'Sign in to access the Pantheon.',
          });
          return;
        }

        const search = (url.searchParams.get('search') || '').trim().toLowerCase();
        const roleFilter = (url.searchParams.get('role') || '').trim().toLowerCase();
        const goalFilter = (url.searchParams.get('goal') || '').trim().toLowerCase();
        const providerFilter = (url.searchParams.get('provider') || '')
          .trim()
          .toLowerCase();
        const statusFilter = (url.searchParams.get('status') || '')
          .trim()
          .toLowerCase();
        const scopeFilter = (url.searchParams.get('scope') || 'all')
          .trim()
          .toLowerCase();
        const visibilityFilter = (url.searchParams.get('visibility') || 'all')
          .trim()
          .toLowerCase();
        const sort = (url.searchParams.get('sort') || 'newest').trim().toLowerCase();

        const isAdmin = ctx.viewer.role === 'admin';
        const friendIds = await getFriendIds(db, ctx.viewer.id);
        const whereClauses: string[] = [];
        const params: Array<string | number> = [];

        // Non-admins only see public accounts, themselves, and mutual companions (friends)
        if (!isAdmin) {
          whereClauses.push(
            "(u.profile_visibility = 'public' OR u.id = ? OR EXISTS (SELECT 1 FROM friendships f WHERE f.user_id = ? AND f.friend_id = u.id))",
          );
          params.push(ctx.viewer.id, ctx.viewer.id);
        }

        if (scopeFilter === 'friends') {
          whereClauses.push(
            'EXISTS (SELECT 1 FROM friendships f WHERE f.user_id = ? AND f.friend_id = u.id)',
          );
          params.push(ctx.viewer.id);
        } else if (scopeFilter === 'public') {
          whereClauses.push("u.profile_visibility = 'public'");
        }

        if (
          isAdmin &&
          visibilityFilter !== 'all' &&
          isValidProfileVisibility(visibilityFilter)
        ) {
          whereClauses.push('u.profile_visibility = ?');
          params.push(visibilityFilter);
        }

        if (search) {
          const pattern = `%${search}%`;
          if (isAdmin) {
            whereClauses.push(
              '(LOWER(u.display_name) LIKE ? OR LOWER(u.username) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.address) LIKE ? OR LOWER(u.hobbies) LIKE ?)',
            );
            params.push(pattern, pattern, pattern, pattern, pattern);
          } else {
            whereClauses.push(
              '(LOWER(u.display_name) LIKE ? OR LOWER(u.username) LIKE ? OR LOWER(u.address) LIKE ? OR LOWER(u.hobbies) LIKE ? OR (u.id = ? AND LOWER(u.email) LIKE ?))',
            );
            params.push(pattern, pattern, pattern, pattern, ctx.viewer.id, pattern);
          }
        }

        if (roleFilter && roleFilter !== 'all' && isValidRole(roleFilter)) {
          whereClauses.push('u.role = ?');
          params.push(roleFilter);
        }

        if (goalFilter && goalFilter !== 'all' && isValidPrimaryGoal(goalFilter)) {
          whereClauses.push('u.primary_goal = ?');
          params.push(goalFilter);
        }

        if (statusFilter && statusFilter !== 'all' && isValidStatus(statusFilter)) {
          whereClauses.push('u.status = ?');
          params.push(statusFilter);
        }

        if (providerFilter && providerFilter !== 'all') {
          if (providerFilter === 'email') {
            whereClauses.push('u.password_hash IS NOT NULL');
          } else if (isOAuthProvider(providerFilter)) {
            whereClauses.push(
              'EXISTS (SELECT 1 FROM oauth_accounts oa WHERE oa.user_id = u.id AND oa.provider = ?)',
            );
            params.push(providerFilter);
          }
        }

        let orderBy = 'u.created_at DESC';
        if (sort === 'active') {
          orderBy = 'COALESCE(u.last_login_at, u.created_at) DESC';
        } else if (sort === 'name') {
          orderBy = 'LOWER(u.display_name) ASC';
        }

        const sql = `
          SELECT u.*
          FROM users u
          ${whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''}
          ORDER BY ${orderBy}
        `;

        const [rows, oauthRows, workoutCountRows] = await Promise.all([
          db.all<UserRow>(sql, ...params),
          db.all<OAuthAccountRow>('SELECT * FROM oauth_accounts'),
          db.all<{ user_id: string; count: number }>(
            'SELECT user_id, COUNT(*) AS count FROM workouts WHERE is_active = 0 GROUP BY user_id',
          ),
        ]);

        const oauthByUser = new Map<string, OAuthAccountRow[]>();
        for (const acc of oauthRows) {
          const list = oauthByUser.get(acc.user_id) || [];
          list.push(acc);
          oauthByUser.set(acc.user_id, list);
        }

        const workoutsByUser = new Map<string, number>();
        for (const wc of workoutCountRows) {
          workoutsByUser.set(wc.user_id, Number(wc.count));
        }

        const users = rows.map((row) =>
          formatPublicUser(row, {
            viewer: ctx.viewer,
            oauthAccounts: oauthByUser.get(row.id) || [],
            workoutsCount: workoutsByUser.get(row.id) || 0,
            isFriend: friendIds.has(row.id),
            includeAccountDetails: isAdmin || ctx.viewer?.id === row.id,
          }),
        );

        sendJson(res, 200, {
          users,
          total: users.length,
          viewerRole: ctx.viewer.role,
        });
        return;
      }

      if (method === 'POST' && pathname === '/api/users') {
        if (!ctx.viewer) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        if (ctx.viewer.role !== 'admin') {
          sendJson(res, 403, { error: 'Administrator privileges required.' });
          return;
        }

        const body = await readJsonBody(req);
        const email = normalizeEmail(body.email);
        const username = normalizeUsername(body.username);
        const displayNameCheck = validateDisplayName(
          body.displayName ?? body.display_name,
        );
        const password = typeof body.password === 'string' ? body.password : '';
        const role = body.role ?? 'member';
        const status = body.status ?? 'active';
        const visibilityCandidate =
          body.profileVisibility ?? body.profile_visibility ?? 'public';
        const unitPref = body.unitPreference ?? body.unit_preference ?? 'kg';
        const expLevel = body.experienceLevel ?? body.experience_level ?? 'intermediate';
        const goal = body.primaryGoal ?? body.primary_goal ?? 'strength';
        const bwCheck = validateBodyweight(body.bodyweight);
        const bioCheck = validateBio(body.bio);

        const fieldErrors: Record<string, string> = {};
        const emailErr = validateEmail(email);
        if (emailErr) fieldErrors.email = emailErr;
        const usernameErr = validateUsername(username);
        if (usernameErr) fieldErrors.username = usernameErr;
        if (displayNameCheck.error) fieldErrors.displayName = displayNameCheck.error;
        if (password) {
          const passErr = validatePassword(password);
          if (passErr) fieldErrors.password = passErr;
        }
        if (!isValidRole(role)) fieldErrors.role = 'Invalid role.';
        if (!isValidStatus(status)) fieldErrors.status = 'Invalid status.';
        if (!isValidProfileVisibility(visibilityCandidate)) {
          fieldErrors.profileVisibility = 'Invalid visibility setting.';
        }
        if (!isValidUnitPreference(unitPref)) {
          fieldErrors.unitPreference = 'Invalid unit preference.';
        }
        if (!isValidExperienceLevel(expLevel)) {
          fieldErrors.experienceLevel = 'Invalid experience level.';
        }
        if (!isValidPrimaryGoal(goal)) fieldErrors.primaryGoal = 'Invalid primary goal.';
        if (bwCheck.error) fieldErrors.bodyweight = bwCheck.error;
        if (bioCheck.error) fieldErrors.bio = bioCheck.error;

        if (Object.keys(fieldErrors).length > 0) {
          sendJson(res, 400, {
            error: Object.values(fieldErrors)[0],
            fieldErrors,
          });
          return;
        }

        if (await db.get('SELECT id FROM users WHERE email = ?', email)) {
          sendJson(res, 409, {
            error: 'An account with this email already exists.',
            fieldErrors: { email: 'Email already exists.' },
          });
          return;
        }

        if (await db.get('SELECT id FROM users WHERE username = ?', username)) {
          sendJson(res, 409, {
            error: 'This username is already taken.',
            fieldErrors: { username: 'Username already taken.' },
          });
          return;
        }

        const userId = randomUUID();
        const nowIso = new Date().toISOString();
        const passwordHash = password ? hashPassword(password) : null;
        const friendCode = await generateUniqueFriendCode(db);

        await db.run(
          `INSERT INTO users (
            id, email, email_verified, username, display_name, password_hash,
            role, status, profile_visibility, friend_code, unit_preference, experience_level, primary_goal,
            bodyweight, bio, onboarding_completed, last_login_at, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, ?, ?)`,
          userId,
          email,
          body.emailVerified ? 1 : 0,
          username,
          displayNameCheck.value,
          passwordHash,
          role as string,
          status as string,
          visibilityCandidate as string,
          friendCode,
          unitPref as string,
          expLevel as string,
          goal as string,
          bwCheck.value,
          bioCheck.value,
          nowIso,
          nowIso,
        );

        await recordAuditEvent(db, {
          userId,
          event: 'admin_created_user',
          ipAddress: ctx.ipAddress,
          metadata: {
            createdBy: ctx.viewer.id,
            role,
            status,
          },
        });

        const created = (await db.get<UserRow>(
          'SELECT * FROM users WHERE id = ?',
          userId,
        ))!;

        sendJson(res, 201, {
          user: await formatUserForViewer(db, created, ctx.viewer, true),
        });
        return;
      }

      const userPatchMatch = pathname.match(/^\/api\/users\/([^/]+)$/);
      if (method === 'PATCH' && userPatchMatch) {
        if (!ctx.viewer) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        if (ctx.viewer.role !== 'admin') {
          sendJson(res, 403, { error: 'Administrator privileges required.' });
          return;
        }

        const targetId = decodeURIComponent(userPatchMatch[1]);
        const target = await db.get<UserRow>(
          'SELECT * FROM users WHERE id = ?',
          targetId,
        );
        if (!target) {
          sendJson(res, 404, { error: 'User not found.' });
          return;
        }

        const body = await readJsonBody(req);
        const fieldErrors: Record<string, string> = {};

        let nextRole = target.role;
        if (body.role !== undefined) {
          if (!isValidRole(body.role)) {
            fieldErrors.role = 'Role must be member, coach, or admin.';
          } else {
            nextRole = body.role;
          }
        }

        let nextStatus = target.status;
        if (body.status !== undefined) {
          if (!isValidStatus(body.status)) {
            fieldErrors.status = 'Status must be active or suspended.';
          } else {
            nextStatus = body.status;
          }
        }

        if (target.id === ctx.viewer.id) {
          if (nextRole !== 'admin') {
            sendJson(res, 400, {
              error: 'Administrators cannot demote their own account.',
            });
            return;
          }
          if (nextStatus === 'suspended') {
            sendJson(res, 400, {
              error: 'Administrators cannot suspend their own account.',
            });
            return;
          }
        }

        let nextDisplayName = target.display_name;
        if (body.displayName !== undefined || body.display_name !== undefined) {
          const check = validateDisplayName(body.displayName ?? body.display_name);
          if (check.error) fieldErrors.displayName = check.error;
          else nextDisplayName = check.value;
        }

        let nextGoal = target.primary_goal;
        if (body.primaryGoal !== undefined || body.primary_goal !== undefined) {
          const candidate = body.primaryGoal ?? body.primary_goal;
          if (!isValidPrimaryGoal(candidate)) {
            fieldErrors.primaryGoal = 'Invalid primary goal.';
          } else {
            nextGoal = candidate;
          }
        }

        let nextExp = target.experience_level;
        if (
          body.experienceLevel !== undefined ||
          body.experience_level !== undefined
        ) {
          const candidate = body.experienceLevel ?? body.experience_level;
          if (!isValidExperienceLevel(candidate)) {
            fieldErrors.experienceLevel = 'Invalid experience level.';
          } else {
            nextExp = candidate;
          }
        }

        if (Object.keys(fieldErrors).length > 0) {
          sendJson(res, 400, {
            error: Object.values(fieldErrors)[0],
            fieldErrors,
          });
          return;
        }

        const nowIso = new Date().toISOString();
        await db.run(
          `UPDATE users
          SET role = ?, status = ?, display_name = ?, primary_goal = ?,
              experience_level = ?, updated_at = ?
          WHERE id = ?`,
          nextRole,
          nextStatus,
          nextDisplayName,
          nextGoal,
          nextExp,
          nowIso,
          target.id,
        );

        let revokedSessions = 0;
        if (nextStatus === 'suspended') {
          const del = await db.run(
            'DELETE FROM sessions WHERE user_id = ?',
            target.id,
          );
          revokedSessions = Number(del.changes);
        }

        await recordAuditEvent(db, {
          userId: target.id,
          event: 'admin_updated_user',
          ipAddress: ctx.ipAddress,
          metadata: {
            updatedBy: ctx.viewer.id,
            previousRole: target.role,
            nextRole,
            previousStatus: target.status,
            nextStatus,
            revokedSessions,
          },
        });

        const updated = (await db.get<UserRow>(
          'SELECT * FROM users WHERE id = ?',
          target.id,
        ))!;

        sendJson(res, 200, {
          user: await formatUserForViewer(db, updated, ctx.viewer, true),
          revokedSessions,
        });
        return;
      }

      // ======================================================================
      // SYSTEM STATS & AUDIT LOGS (ADMIN ONLY)
      // ======================================================================
      if (method === 'GET' && pathname === '/api/system/stats') {
        if (!ctx.viewer) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        if (ctx.viewer.role !== 'admin') {
          sendJson(res, 403, { error: 'Administrator privileges required.' });
          return;
        }

        await cleanupExpiredTokens(db);

        const countTable = async (table: string): Promise<number> => {
          const row = await db.get<{ count: number }>(
            `SELECT COUNT(*) AS count FROM ${table}`,
          );
          return Number(row?.count ?? 0);
        };

        const [
          usersCount,
          friendshipsCount,
          oauthAccountsCount,
          sessionsCount,
          oauthStatesCount,
          auditLogsCount,
          workoutsCount,
          userExercisesCount,
          auditRows,
        ] = await Promise.all([
          countTable('users'),
          countTable('friendships'),
          countTable('oauth_accounts'),
          countTable('sessions'),
          countTable('oauth_states'),
          countTable('auth_audit_logs'),
          countTable('workouts'),
          countTable('user_exercises'),
          db.all<
            AuthAuditLogRow & {
              actor_username: string | null;
              actor_name: string | null;
            }
          >(
            `SELECT a.*, u.username AS actor_username, u.display_name AS actor_name
             FROM auth_audit_logs a
             LEFT JOIN users u ON u.id = a.user_id
             ORDER BY a.created_at DESC
             LIMIT 25`,
          ),
        ]);

        const recentAuditLogs = auditRows.map((row) => {
          let metadata: Record<string, unknown> = {};
          try {
            metadata = JSON.parse(row.metadata) as Record<string, unknown>;
          } catch {
            metadata = {};
          }
          return {
            id: row.id,
            userId: row.user_id,
            actorUsername: row.actor_username,
            actorName: row.actor_name,
            event: row.event,
            ipAddress: row.ip_address,
            metadata,
            createdAt: row.created_at,
          };
        });

        sendJson(res, 200, {
          database: {
            engine: db.engine,
            path: db.locationLabel,
            tables: {
              users: usersCount,
              friendships: friendshipsCount,
              oauth_accounts: oauthAccountsCount,
              sessions: sessionsCount,
              oauth_states: oauthStatesCount,
              auth_audit_logs: auditLogsCount,
              workouts: workoutsCount,
              user_exercises: userExercisesCount,
            },
          },
          providers: getAllOAuthProvidersMeta(config),
          recentAuditLogs,
          devMode: !config.isProduction,
        });
        return;
      }

      // ======================================================================
      // PUBLIC COMMUNITY CODEX (All forged custom exercises + forger identity)
      // ======================================================================
      if (method === 'GET' && pathname === '/api/training/codex') {
        const customRows = await db.all<{
          id: string;
          user_id: string;
          name: string;
          primary_muscle: string;
          secondary_muscles_json: string;
          equipment: string;
          instructions: string;
          created_at: number;
          forger_name: string | null;
          forger_username: string | null;
        }>(
          `SELECT ue.id, ue.user_id, ue.name, ue.primary_muscle, ue.secondary_muscles_json,
                  ue.equipment, ue.instructions, ue.created_at,
                  u.display_name AS forger_name, u.username AS forger_username
           FROM user_exercises ue
           LEFT JOIN users u ON u.id = ue.user_id
           ORDER BY LOWER(ue.name) ASC`,
        );

        const customExercises = customRows.map((row) => ({
          id: row.id,
          name: row.name,
          primaryMuscle: row.primary_muscle,
          secondaryMuscles: JSON.parse(row.secondary_muscles_json),
          equipment: row.equipment,
          instructions: row.instructions,
          isCustom: true,
          createdAt: row.created_at,
          createdByUserId: row.user_id,
          ...(row.forger_name ? { forgerName: row.forger_name } : {}),
          ...(row.forger_username ? { forgerUsername: row.forger_username } : {}),
        }));

        sendJson(res, 200, { customExercises });
        return;
      }

      // ======================================================================
      // USER-OWNED TRAINING DATA (Workouts linked to user_id; Codex is public)
      // ======================================================================
      if (pathname.startsWith('/api/training/')) {
        if (!ctx.viewer) {
          sendJson(res, 401, { error: 'Authentication required.' });
          return;
        }
        const userId = ctx.viewer.id;

        if (method === 'GET' && pathname === '/api/training/state') {
          const [workoutRows, customRows] = await Promise.all([
            db.all<{
              id: string;
              title: string;
              started_at: number;
              finished_at: number | null;
              notes: string | null;
              exercises_json: string;
              is_demo: number;
              is_active: number;
            }>(
              'SELECT * FROM workouts WHERE user_id = ? ORDER BY COALESCE(finished_at, started_at) DESC',
              userId,
            ),
            db.all<{
              id: string;
              user_id: string;
              name: string;
              primary_muscle: string;
              secondary_muscles_json: string;
              equipment: string;
              instructions: string;
              created_at: number;
              forger_name: string | null;
              forger_username: string | null;
            }>(
              `SELECT ue.id, ue.user_id, ue.name, ue.primary_muscle, ue.secondary_muscles_json,
                      ue.equipment, ue.instructions, ue.created_at,
                      u.display_name AS forger_name, u.username AS forger_username
               FROM user_exercises ue
               LEFT JOIN users u ON u.id = ue.user_id
               ORDER BY LOWER(ue.name) ASC`,
            ),
          ]);

          let activeWorkout: unknown = null;
          const completedWorkouts: unknown[] = [];

          for (const row of workoutRows) {
            const parsed = {
              id: row.id,
              title: row.title,
              startedAt: row.started_at,
              finishedAt: row.finished_at,
              ...(row.notes ? { notes: row.notes } : {}),
              exercises: JSON.parse(row.exercises_json),
              ...(row.is_demo ? { isDemo: true } : {}),
            };
            if (row.is_active) {
              activeWorkout = parsed;
            } else {
              completedWorkouts.push(parsed);
            }
          }

          const customExercises = customRows.map((row) => ({
            id: row.id,
            name: row.name,
            primaryMuscle: row.primary_muscle,
            secondaryMuscles: JSON.parse(row.secondary_muscles_json),
            equipment: row.equipment,
            instructions: row.instructions,
            isCustom: true,
            createdAt: row.created_at,
            createdByUserId: row.user_id,
            ...(row.forger_name ? { forgerName: row.forger_name } : {}),
            ...(row.forger_username ? { forgerUsername: row.forger_username } : {}),
          }));

          sendJson(res, 200, {
            activeWorkout,
            completedWorkouts,
            customExercises,
          });
          return;
        }

        if (method === 'PUT' && pathname === '/api/training/active-workout') {
          const body = await readJsonBody(req);
          const session = body.session as
            | {
                id: string;
                title: string;
                startedAt: number;
                finishedAt: number | null;
                notes?: string;
                exercises: unknown[];
              }
            | null
            | undefined;

          if (session && typeof session.id === 'string') {
            const nowIso = new Date().toISOString();
            await db.batch([
              {
                sql: 'DELETE FROM workouts WHERE user_id = ? AND is_active = 1',
                args: [userId],
              },
              {
                sql: `INSERT OR REPLACE INTO workouts (
                  id, user_id, title, started_at, finished_at, notes,
                  exercises_json, is_demo, is_active, created_at, updated_at
                ) VALUES (?, ?, ?, ?, NULL, ?, ?, 0, 1, ?, ?)`,
                args: [
                  session.id,
                  userId,
                  String(session.title || 'Active Labour'),
                  Number(session.startedAt || Date.now()),
                  session.notes ? String(session.notes) : null,
                  JSON.stringify(
                    Array.isArray(session.exercises) ? session.exercises : [],
                  ),
                  nowIso,
                  nowIso,
                ],
              },
            ]);
          } else {
            await db.run(
              'DELETE FROM workouts WHERE user_id = ? AND is_active = 1',
              userId,
            );
          }

          sendJson(res, 200, { ok: true });
          return;
        }

        if (method === 'POST' && pathname === '/api/training/workouts') {
          const body = await readJsonBody(req);
          const session = body.session as
            | {
                id: string;
                title: string;
                startedAt: number;
                finishedAt: number | null;
                notes?: string;
                exercises: unknown[];
                isDemo?: boolean;
              }
            | undefined;

          if (!session || typeof session.id !== 'string') {
            sendJson(res, 400, { error: 'Valid workout session is required.' });
            return;
          }

          const nowIso = new Date().toISOString();
          await db.run(
            `INSERT OR REPLACE INTO workouts (
              id, user_id, title, started_at, finished_at, notes,
              exercises_json, is_demo, is_active, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
            session.id,
            userId,
            String(session.title || 'Labour'),
            Number(session.startedAt || Date.now()),
            Number(session.finishedAt || Date.now()),
            session.notes ? String(session.notes) : null,
            JSON.stringify(Array.isArray(session.exercises) ? session.exercises : []),
            session.isDemo ? 1 : 0,
            nowIso,
            nowIso,
          );

          sendJson(res, 201, { ok: true });
          return;
        }

        if (method === 'POST' && pathname === '/api/training/workouts/batch') {
          const body = await readJsonBody(req);
          const sessions = Array.isArray(body.sessions) ? body.sessions : [];
          const nowIso = new Date().toISOString();

          const insertSql = `INSERT OR REPLACE INTO workouts (
            id, user_id, title, started_at, finished_at, notes,
            exercises_json, is_demo, is_active, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`;

          const batchStmts: Array<{ sql: string; args: Array<string | number | null> }> =
            [];
          for (const item of sessions) {
            const s = item as {
              id?: string;
              title?: string;
              startedAt?: number;
              finishedAt?: number | null;
              notes?: string;
              exercises?: unknown[];
              isDemo?: boolean;
            };
            if (!s || typeof s.id !== 'string') continue;
            const scopedId = `${userId.slice(0, 8)}_${s.id}`;
            batchStmts.push({
              sql: insertSql,
              args: [
                scopedId,
                userId,
                String(s.title || 'Labour'),
                Number(s.startedAt || Date.now()),
                Number(s.finishedAt || Date.now()),
                s.notes ? String(s.notes) : null,
                JSON.stringify(Array.isArray(s.exercises) ? s.exercises : []),
                s.isDemo ? 1 : 0,
                nowIso,
                nowIso,
              ],
            });
          }

          await db.batch(batchStmts);

          sendJson(res, 201, { ok: true, count: sessions.length });
          return;
        }

        if (method === 'DELETE' && pathname === '/api/training/workouts/demo') {
          await db.run(
            'DELETE FROM workouts WHERE user_id = ? AND is_demo = 1 AND is_active = 0',
            userId,
          );
          sendJson(res, 200, { ok: true });
          return;
        }

        const workoutByIdMatch = pathname.match(
          /^\/api\/training\/workouts\/([^/]+)$/,
        );
        if (method === 'PUT' && workoutByIdMatch) {
          const workoutId = decodeURIComponent(workoutByIdMatch[1]);
          const body = await readJsonBody(req);
          const session = body.session as
            | {
                id?: string;
                title?: string;
                startedAt?: number;
                finishedAt?: number | null;
                notes?: string;
                exercises?: unknown[];
              }
            | undefined;

          if (!session || !Array.isArray(session.exercises)) {
            sendJson(res, 400, { error: 'Valid workout session is required.' });
            return;
          }

          const existing = await db.get<{
            id: string;
            started_at: number;
            finished_at: number | null;
          }>(
            'SELECT id, started_at, finished_at FROM workouts WHERE id = ? AND user_id = ? AND is_active = 0',
            workoutId,
            userId,
          );

          if (!existing) {
            sendJson(res, 404, { error: 'Carved workout record not found.' });
            return;
          }

          const nowIso = new Date().toISOString();
          await db.run(
            `UPDATE workouts
             SET title = ?,
                 started_at = ?,
                 finished_at = ?,
                 notes = ?,
                 exercises_json = ?,
                 updated_at = ?
             WHERE id = ? AND user_id = ? AND is_active = 0`,
            String(session.title || 'Labour').trim().slice(0, 60) || 'Labour',
            Number(session.startedAt || existing.started_at),
            Number(session.finishedAt || existing.finished_at || Date.now()),
            session.notes ? String(session.notes) : null,
            JSON.stringify(session.exercises),
            nowIso,
            workoutId,
            userId,
          );

          sendJson(res, 200, { ok: true });
          return;
        }

        if (method === 'DELETE' && workoutByIdMatch) {
          const workoutId = decodeURIComponent(workoutByIdMatch[1]);
          await db.run(
            'DELETE FROM workouts WHERE id = ? AND user_id = ?',
            workoutId,
            userId,
          );
          sendJson(res, 200, { ok: true });
          return;
        }

        if (method === 'POST' && pathname === '/api/training/exercises') {
          const forgeLimit = codexForgeLimiter.consume(userId);
          if (!forgeLimit.allowed) {
            sendJson(
              res,
              429,
              {
                error: `Public Codex forge limit reached. Try again in ${forgeLimit.retryAfterSec} seconds.`,
                retryAfterSec: forgeLimit.retryAfterSec,
              },
              { 'retry-after': String(forgeLimit.retryAfterSec) },
            );
            return;
          }

          const body = await readJsonBody(req);
          const ex = body.exercise as
            | {
                id: string;
                name: string;
                primaryMuscle: string;
                secondaryMuscles?: string[];
                equipment: string;
                instructions: string;
                createdAt?: number;
              }
            | undefined;

          if (!ex || typeof ex.id !== 'string' || typeof ex.name !== 'string') {
            sendJson(res, 400, { error: 'Valid exercise payload is required.' });
            return;
          }

          await db.run(
            `INSERT OR REPLACE INTO user_exercises (
              id, user_id, name, primary_muscle, secondary_muscles_json,
              equipment, instructions, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            ex.id,
            userId,
            ex.name.trim(),
            String(ex.primaryMuscle || 'Full Body'),
            JSON.stringify(Array.isArray(ex.secondaryMuscles) ? ex.secondaryMuscles : []),
            String(ex.equipment || 'Other'),
            String(ex.instructions || ''),
            Number(ex.createdAt || Date.now()),
          );

          sendJson(res, 201, { ok: true });
          return;
        }

        const exerciseItemMatch = pathname.match(
          /^\/api\/training\/exercises\/([^/]+)$/,
        );
        if (method === 'PUT' && exerciseItemMatch) {
          const exId = decodeURIComponent(exerciseItemMatch[1]);
          const existing = await db.get<{ id: string; user_id: string }>(
            'SELECT id, user_id FROM user_exercises WHERE id = ?',
            exId,
          );
          if (!existing) {
            sendJson(res, 404, { error: 'Forged trial not found.' });
            return;
          }
          if (existing.user_id !== userId && ctx.viewer.role !== 'admin') {
            sendJson(res, 403, {
              error: 'Only the original Forger or an Admin can edit this trial.',
            });
            return;
          }

          const body = await readJsonBody(req);
          const ex = body.exercise as
            | {
                name?: string;
                primaryMuscle?: string;
                secondaryMuscles?: string[];
                equipment?: string;
                instructions?: string;
              }
            | undefined;

          const trimmedName = typeof ex?.name === 'string' ? ex.name.trim() : '';
          if (trimmedName.length < 2 || trimmedName.length > 80) {
            sendJson(res, 400, {
              error: 'Trial name must be between 2 and 80 characters.',
            });
            return;
          }

          const primaryMuscle = String(ex?.primaryMuscle || 'Full Body');
          const secondaryMuscles = Array.isArray(ex?.secondaryMuscles)
            ? ex.secondaryMuscles
                .map((m) => String(m))
                .filter((m) => m !== primaryMuscle)
            : [];
          const equipment = String(ex?.equipment || 'Other');
          const instructions =
            typeof ex?.instructions === 'string' && ex.instructions.trim()
              ? ex.instructions.trim().slice(0, 800)
              : 'Perform with controlled tempo and full range of motion.';

          await db.run(
            `UPDATE user_exercises
             SET name = ?, primary_muscle = ?, secondary_muscles_json = ?, equipment = ?, instructions = ?
             WHERE id = ?`,
            trimmedName,
            primaryMuscle,
            JSON.stringify(secondaryMuscles),
            equipment,
            instructions,
            exId,
          );
          sendJson(res, 200, { ok: true });
          return;
        }

        if (method === 'DELETE' && exerciseItemMatch) {
          const exId = decodeURIComponent(exerciseItemMatch[1]);
          const existing = await db.get<{ id: string; user_id: string }>(
            'SELECT id, user_id FROM user_exercises WHERE id = ?',
            exId,
          );
          if (!existing) {
            sendJson(res, 404, { error: 'Forged trial not found.' });
            return;
          }
          if (existing.user_id !== userId && ctx.viewer.role !== 'admin') {
            sendJson(res, 403, {
              error: 'Only the original Forger or an Admin can delete this trial.',
            });
            return;
          }
          await db.run('DELETE FROM user_exercises WHERE id = ?', exId);
          sendJson(res, 200, { ok: true });
          return;
        }
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: `Unknown API route: ${method} ${pathname}` });
        return;
      }

      if (method === 'GET' && tryServeStaticDist(distDir, pathname, res)) {
        return;
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Internal server error.';
      const status = message.includes('Invalid JSON') || message.includes('too large')
        ? 400
        : 500;
      sendJson(res, status, { error: message });
    }
  }

  const server = http.createServer((req, res) => {
    void handleRequest(req, res);
  });

  return { server, db, rateLimiter, config };
}
