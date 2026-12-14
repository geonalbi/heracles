import { createPrivateKey, randomUUID, sign } from 'node:crypto';
import {
  createUserSession,
  generateUniqueFriendCode,
  generateUniqueUsername,
  recordAuditEvent,
  type DbClient,
} from './db.ts';
import {
  generateOpaqueToken,
  normalizeEmail,
  sha256Base64Url,
} from './security.ts';
import type {
  OAuthAccountRow,
  OAuthProvider,
  OAuthProviderMeta,
  OAuthStateRow,
  ServerConfig,
  UserRow,
} from './types.ts';

export type FetchLike = typeof fetch;

const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

export function isOAuthProvider(value: string): value is OAuthProvider {
  return value === 'apple' || value === 'google' || value === 'meta';
}

export function getOAuthProviderMeta(
  provider: OAuthProvider,
  config: ServerConfig,
): OAuthProviderMeta {
  const callbackUrl = `${config.appOrigin}/api/auth/oauth/${provider}/callback`;

  if (provider === 'google') {
    const requiredEnvVars = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'];
    const missingEnvVars: string[] = [];
    if (!config.googleClientId) missingEnvVars.push('GOOGLE_CLIENT_ID');
    if (!config.googleClientSecret) missingEnvVars.push('GOOGLE_CLIENT_SECRET');
    return {
      provider: 'google',
      label: 'Google',
      configured: missingEnvVars.length === 0,
      callbackUrl,
      scopes: ['openid', 'email', 'profile'],
      requiredEnvVars,
      missingEnvVars,
      notes:
        'Uses OAuth 2.0 + OIDC Authorization Code flow with PKCE (S256). Add the callback URL to Authorized Redirect URIs in Google Cloud Console.',
    };
  }

  if (provider === 'apple') {
    const requiredEnvVars = [
      'APPLE_CLIENT_ID',
      'APPLE_TEAM_ID',
      'APPLE_KEY_ID',
      'APPLE_PRIVATE_KEY',
    ];
    const missingEnvVars: string[] = [];
    if (!config.appleClientId) missingEnvVars.push('APPLE_CLIENT_ID');
    if (!config.appleTeamId) missingEnvVars.push('APPLE_TEAM_ID');
    if (!config.appleKeyId) missingEnvVars.push('APPLE_KEY_ID');
    if (!config.applePrivateKey) missingEnvVars.push('APPLE_PRIVATE_KEY');
    return {
      provider: 'apple',
      label: 'Apple',
      configured: missingEnvVars.length === 0,
      callbackUrl,
      scopes: ['name', 'email'],
      requiredEnvVars,
      missingEnvVars,
      notes:
        'Uses Sign in with Apple OIDC (response_mode=form_post, nonce, and ES256 client_secret JWT). Supports Hide My Email and first-login name payload.',
    };
  }

  const requiredEnvVars = ['META_APP_ID', 'META_APP_SECRET'];
  const missingEnvVars: string[] = [];
  if (!config.metaAppId) missingEnvVars.push('META_APP_ID');
  if (!config.metaAppSecret) missingEnvVars.push('META_APP_SECRET');
  return {
    provider: 'meta',
    label: 'Meta',
    configured: missingEnvVars.length === 0,
    callbackUrl,
    scopes: ['email', 'public_profile'],
    requiredEnvVars,
    missingEnvVars,
    notes:
      'Uses Facebook / Meta OAuth 2.0 Graph API v21.0. Gracefully handles accounts without a shared email address.',
  };
}

export function getAllOAuthProvidersMeta(
  config: ServerConfig,
): OAuthProviderMeta[] {
  return [
    getOAuthProviderMeta('apple', config),
    getOAuthProviderMeta('google', config),
    getOAuthProviderMeta('meta', config),
  ];
}

function base64UrlJson(obj: unknown): string {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

export function createAppleClientSecretJwt(config: ServerConfig): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = {
    alg: 'ES256',
    kid: config.appleKeyId,
    typ: 'JWT',
  };
  const payload = {
    iss: config.appleTeamId,
    iat: nowSec,
    exp: nowSec + 300,
    aud: 'https://appleid.apple.com',
    sub: config.appleClientId,
  };

  const signingInput = `${base64UrlJson(header)}.${base64UrlJson(payload)}`;
  const privateKey = createPrivateKey({
    key: config.applePrivateKey,
    format: 'pem',
  });
  const signature = sign('sha256', Buffer.from(signingInput, 'utf8'), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  }).toString('base64url');

  return `${signingInput}.${signature}`;
}

export function decodeJwtPayload(jwt: string): Record<string, unknown> {
  const parts = jwt.split('.');
  if (parts.length !== 3 || !parts[1]) {
    throw new Error('Malformed OIDC ID token.');
  }
  const raw = Buffer.from(parts[1], 'base64url').toString('utf8');
  return JSON.parse(raw) as Record<string, unknown>;
}

export async function createOAuthAuthorizationStart(
  db: DbClient,
  provider: OAuthProvider,
  config: ServerConfig,
  linkUserId: string | null = null,
): Promise<
  | { configured: false; meta: OAuthProviderMeta }
  | { configured: true; redirectUrl: string; state: string }
> {
  const meta = getOAuthProviderMeta(provider, config);
  if (!meta.configured) {
    return { configured: false, meta };
  }

  const state = generateOpaqueToken(24);
  const codeVerifier = provider === 'google' ? generateOpaqueToken(48) : null;
  const nonce = provider === 'apple' ? generateOpaqueToken(24) : null;
  const expiresAt = new Date(Date.now() + OAUTH_STATE_TTL_MS).toISOString();

  await db.run(
    `INSERT INTO oauth_states (state, provider, code_verifier, nonce, link_user_id, expires_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    state,
    provider,
    codeVerifier,
    nonce,
    linkUserId,
    expiresAt,
  );

  if (provider === 'google') {
    const codeChallenge = sha256Base64Url(codeVerifier!);
    const params = new URLSearchParams({
      client_id: config.googleClientId,
      redirect_uri: meta.callbackUrl,
      response_type: 'code',
      scope: meta.scopes.join(' '),
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      access_type: 'online',
      prompt: 'select_account',
    });
    return {
      configured: true,
      state,
      redirectUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    };
  }

  if (provider === 'apple') {
    const params = new URLSearchParams({
      client_id: config.appleClientId,
      redirect_uri: meta.callbackUrl,
      response_type: 'code',
      response_mode: 'form_post',
      scope: meta.scopes.join(' '),
      state,
      nonce: nonce!,
    });
    return {
      configured: true,
      state,
      redirectUrl: `https://appleid.apple.com/auth/authorize?${params.toString()}`,
    };
  }

  const params = new URLSearchParams({
    client_id: config.metaAppId,
    redirect_uri: meta.callbackUrl,
    response_type: 'code',
    scope: meta.scopes.join(','),
    state,
  });
  return {
    configured: true,
    state,
    redirectUrl: `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`,
  };
}

interface VerifiedOAuthIdentity {
  provider: OAuthProvider;
  providerUserId: string;
  providerEmail: string | null;
  emailVerified: boolean;
  displayName: string | null;
  avatarUrl: string | null;
}

function sanitizeOAuthAvatarUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname.endsWith('googleusercontent.com')) {
      return trimmed.replace(/=s\d+-c$/, '=s256-c');
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

const META_AVATAR_ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const META_AVATAR_MAX_BYTES = 200 * 1024;

function isMetaCdnHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === 'fbcdn.net' ||
    lower.endsWith('.fbcdn.net') ||
    lower === 'fbsbx.com' ||
    lower.endsWith('.fbsbx.com') ||
    lower === 'facebook.com' ||
    lower.endsWith('.facebook.com')
  );
}

/**
 * Downloads a Facebook/Meta profile picture during OAuth login and encodes it
 * as a permanent data URI so expiring Facebook scontent/fbsbx CDN URLs never
 * turn into broken avatar images later.
 */
async function cacheMetaAvatarAsDataUrl(
  rawUrl: unknown,
  fetchFn: typeof fetch,
): Promise<string | null> {
  const safeUrl = sanitizeOAuthAvatarUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const parsed = new URL(safeUrl);
    if (!isMetaCdnHost(parsed.hostname)) {
      return safeUrl;
    }

    const res = await fetchFn(safeUrl, { redirect: 'follow' });
    if (!res.ok) return safeUrl;

    const rawContentType = (res.headers.get('content-type') || '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    if (!META_AVATAR_ALLOWED_MIME.has(rawContentType)) {
      return safeUrl;
    }

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0 || buf.byteLength > META_AVATAR_MAX_BYTES) {
      return safeUrl;
    }

    return `data:${rawContentType};base64,${buf.toString('base64')}`;
  } catch {
    return safeUrl;
  }
}

async function exchangeProviderCode(
  provider: OAuthProvider,
  code: string,
  stateRow: OAuthStateRow,
  appleUserPayloadRaw: string | undefined,
  config: ServerConfig,
  fetchFn: FetchLike,
): Promise<VerifiedOAuthIdentity> {
  const meta = getOAuthProviderMeta(provider, config);

  if (provider === 'google') {
    const tokenRes = await fetchFn('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.googleClientId,
        client_secret: config.googleClientSecret,
        redirect_uri: meta.callbackUrl,
        grant_type: 'authorization_code',
        code_verifier: stateRow.code_verifier ?? '',
      }),
    });
    if (!tokenRes.ok) {
      throw new Error(`Google token exchange failed (${tokenRes.status}).`);
    }
    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      id_token?: string;
    };

    let sub = '';
    let email: string | null = null;
    let emailVerified = false;
    let displayName: string | null = null;
    let avatarUrl: string | null = null;

    if (tokenJson.access_token) {
      const userRes = await fetchFn('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { authorization: `Bearer ${tokenJson.access_token}` },
      });
      if (userRes.ok) {
        const profile = (await userRes.json()) as {
          sub?: string;
          email?: string;
          email_verified?: boolean;
          name?: string;
          picture?: string;
        };
        sub = String(profile.sub || '');
        email = profile.email ? normalizeEmail(profile.email) : null;
        emailVerified = Boolean(profile.email_verified);
        displayName = profile.name?.trim() || null;
        avatarUrl = sanitizeOAuthAvatarUrl(profile.picture);
      }
    }

    if ((!sub || !avatarUrl) && tokenJson.id_token) {
      const claims = decodeJwtPayload(tokenJson.id_token);
      if (!sub) {
        sub = String(claims.sub || '');
        email = typeof claims.email === 'string' ? normalizeEmail(claims.email) : null;
        emailVerified =
          claims.email_verified === true || claims.email_verified === 'true';
        displayName = typeof claims.name === 'string' ? claims.name.trim() : null;
      }
      if (!avatarUrl) {
        avatarUrl = sanitizeOAuthAvatarUrl(claims.picture);
      }
    }

    if (!sub) {
      throw new Error('Google profile response missing stable user ID (sub).');
    }

    return {
      provider: 'google',
      providerUserId: sub,
      providerEmail: email,
      emailVerified,
      displayName,
      avatarUrl,
    };
  }

  if (provider === 'apple') {
    const clientSecret = createAppleClientSecretJwt(config);
    const tokenRes = await fetchFn('https://appleid.apple.com/auth/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: config.appleClientId,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: meta.callbackUrl,
      }),
    });
    if (!tokenRes.ok) {
      throw new Error(`Apple token exchange failed (${tokenRes.status}).`);
    }
    const tokenJson = (await tokenRes.json()) as { id_token?: string };
    if (!tokenJson.id_token) {
      throw new Error('Apple token response missing id_token.');
    }

    const claims = decodeJwtPayload(tokenJson.id_token);
    if (stateRow.nonce && claims.nonce && claims.nonce !== stateRow.nonce) {
      throw new Error('Apple OIDC nonce mismatch.');
    }
    const sub = String(claims.sub || '');
    if (!sub) {
      throw new Error('Apple ID token missing sub claim.');
    }

    const email =
      typeof claims.email === 'string' ? normalizeEmail(claims.email) : null;
    const emailVerified =
      claims.email_verified === true || claims.email_verified === 'true';

    // Apple sends the user's name ONLY on the very first authorization via form_post `user` JSON
    let displayName: string | null = null;
    if (appleUserPayloadRaw) {
      try {
        const parsed = JSON.parse(appleUserPayloadRaw) as {
          name?: { firstName?: string; lastName?: string };
        };
        const full = [parsed.name?.firstName, parsed.name?.lastName]
          .filter(Boolean)
          .join(' ')
          .trim();
        if (full.length >= 2) {
          displayName = full.slice(0, 60);
        }
      } catch {
        // Ignore malformed optional name payload
      }
    }

    return {
      provider: 'apple',
      providerUserId: sub,
      providerEmail: email,
      emailVerified,
      displayName,
      avatarUrl: null,
    };
  }

  // Meta / Facebook Login
  const tokenUrl = new URL('https://graph.facebook.com/v21.0/oauth/access_token');
  tokenUrl.searchParams.set('client_id', config.metaAppId);
  tokenUrl.searchParams.set('client_secret', config.metaAppSecret);
  tokenUrl.searchParams.set('redirect_uri', meta.callbackUrl);
  tokenUrl.searchParams.set('code', code);

  const tokenRes = await fetchFn(tokenUrl.toString());
  if (!tokenRes.ok) {
    throw new Error(`Meta token exchange failed (${tokenRes.status}).`);
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    throw new Error('Meta token response missing access_token.');
  }

  const profileUrl = new URL('https://graph.facebook.com/v21.0/me');
  profileUrl.searchParams.set('fields', 'id,name,email,picture.type(large)');
  profileUrl.searchParams.set('access_token', tokenJson.access_token);

  const profileRes = await fetchFn(profileUrl.toString());
  if (!profileRes.ok) {
    throw new Error(`Meta profile request failed (${profileRes.status}).`);
  }
  const profile = (await profileRes.json()) as {
    id?: string;
    name?: string;
    email?: string;
    picture?: { data?: { url?: string; is_silhouette?: boolean } };
  };
  const sub = String(profile.id || '');
  if (!sub) {
    throw new Error('Meta profile response missing user id.');
  }

  const email = profile.email ? normalizeEmail(profile.email) : null;
  // Meta does not guarantee an email or separate email_verified flag in Graph /me
  const emailVerified = Boolean(email);
  const avatarUrl = profile.picture?.data?.is_silhouette
    ? null
    : await cacheMetaAvatarAsDataUrl(profile.picture?.data?.url, fetchFn);

  return {
    provider: 'meta',
    providerUserId: sub,
    providerEmail: email,
    emailVerified,
    displayName: profile.name?.trim() || null,
    avatarUrl,
  };
}

export interface OAuthCallbackResult {
  userId: string;
  rawToken: string;
  maxAgeSec: number;
  provider: OAuthProvider;
  isNewUser: boolean;
}

export async function completeOAuthCallback(
  db: DbClient,
  params: {
    provider: OAuthProvider;
    state: string;
    code: string;
    appleUserPayloadRaw?: string;
    ipAddress: string;
    userAgent: string;
    config: ServerConfig;
    fetchFn?: FetchLike;
  },
): Promise<OAuthCallbackResult> {
  const stateRow = await db.get<OAuthStateRow>(
    'SELECT * FROM oauth_states WHERE state = ? AND provider = ?',
    params.state,
    params.provider,
  );

  if (!stateRow) {
    throw new Error('Invalid or expired OAuth state parameter.');
  }

  // Single-use state: delete immediately
  await db.run('DELETE FROM oauth_states WHERE state = ?', stateRow.state);

  if (Date.parse(stateRow.expires_at) <= Date.now()) {
    throw new Error('OAuth authorization session expired. Please try again.');
  }

  const identity = await exchangeProviderCode(
    params.provider,
    params.code,
    stateRow,
    params.appleUserPayloadRaw,
    params.config,
    params.fetchFn ?? fetch,
  );

  const nowIso = new Date().toISOString();

  const existingOAuth = await db.get<OAuthAccountRow>(
    'SELECT * FROM oauth_accounts WHERE provider = ? AND provider_user_id = ?',
    identity.provider,
    identity.providerUserId,
  );

  let targetUser: UserRow | undefined;
  let isNewUser = false;

  if (stateRow.link_user_id) {
    // Explicit account linking initiated by an authenticated user
    if (existingOAuth && existingOAuth.user_id !== stateRow.link_user_id) {
      throw new Error(
        `This ${identity.provider} account is already linked to another Heracles user.`,
      );
    }
    targetUser = await db.get<UserRow>(
      'SELECT * FROM users WHERE id = ?',
      stateRow.link_user_id,
    );
    if (!targetUser || targetUser.status === 'suspended') {
      throw new Error('Unable to link provider to inactive account.');
    }
    if (!existingOAuth) {
      await db.run(
        `INSERT INTO oauth_accounts (id, user_id, provider, provider_user_id, provider_email, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        randomUUID(),
        targetUser.id,
        identity.provider,
        identity.providerUserId,
        identity.providerEmail,
        nowIso,
      );
    }
  } else if (existingOAuth) {
    targetUser = await db.get<UserRow>(
      'SELECT * FROM users WHERE id = ?',
      existingOAuth.user_id,
    );
    if (!targetUser) {
      throw new Error('Linked Heracles user account no longer exists.');
    }
    if (targetUser.status === 'suspended') {
      throw new Error('This account has been suspended.');
    }
    if (
      identity.providerEmail &&
      identity.providerEmail !== existingOAuth.provider_email
    ) {
      await db.run(
        'UPDATE oauth_accounts SET provider_email = ? WHERE id = ?',
        identity.providerEmail,
        existingOAuth.id,
      );
    }
  } else {
    // Only auto-link by email when the provider confirms email_verified === true
    if (identity.providerEmail && identity.emailVerified) {
      const matched = await db.get<UserRow>(
        'SELECT * FROM users WHERE email = ?',
        identity.providerEmail,
      );
      if (matched) {
        if (matched.status === 'suspended') {
          throw new Error('This account has been suspended.');
        }
        targetUser = matched;
        await db.run(
          `INSERT INTO oauth_accounts (id, user_id, provider, provider_user_id, provider_email, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          randomUUID(),
          matched.id,
          identity.provider,
          identity.providerUserId,
          identity.providerEmail,
          nowIso,
        );
        if (!matched.email_verified) {
          await db.run(
            'UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?',
            nowIso,
            matched.id,
          );
        }
      }
    }

    if (!targetUser) {
      isNewUser = true;
      const userId = randomUUID();
      let emailToStore = identity.providerEmail;
      let emailVerifiedFlag = identity.emailVerified ? 1 : 0;

      // Guard against unverified email collisions or Meta nullable email
      if (!emailToStore) {
        emailToStore = `${identity.provider}.${identity.providerUserId.slice(0, 16)}@users.heracles.local`.toLowerCase();
        emailVerifiedFlag = 0;
      } else {
        const collision = await db.get<{ id: string }>(
          'SELECT id FROM users WHERE email = ?',
          emailToStore,
        );
        if (collision) {
          emailToStore = `${identity.provider}.${userId.slice(0, 12)}@users.heracles.local`.toLowerCase();
          emailVerifiedFlag = 0;
        }
      }

      const displayName =
        identity.displayName && identity.displayName.length >= 2
          ? identity.displayName.slice(0, 60)
          : `${identity.provider[0].toUpperCase()}${identity.provider.slice(1)} Lifter`;

      const usernameSeed =
        identity.displayName ||
        (identity.providerEmail ? identity.providerEmail.split('@')[0] : null) ||
        `${identity.provider}.lifter`;
      const username = await generateUniqueUsername(db, usernameSeed);

      const userCountRow = await db.get<{ count: number }>(
        'SELECT COUNT(*) AS count FROM users',
      );
      const initialRole = Number(userCountRow?.count ?? 0) === 0 ? 'admin' : 'member';
      const friendCode = await generateUniqueFriendCode(db);

      await db.run(
        `INSERT INTO users (
          id, email, email_verified, username, display_name, avatar_url, password_hash,
          role, status, profile_visibility, friend_code, unit_preference, experience_level, primary_goal,
          bodyweight, bio, onboarding_completed, last_login_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 'active', 'public', ?, 'kg', 'intermediate', 'strength', NULL, '', 0, ?, ?, ?)`,
        userId,
        emailToStore,
        emailVerifiedFlag,
        username,
        displayName,
        identity.avatarUrl,
        initialRole,
        friendCode,
        nowIso,
        nowIso,
        nowIso,
      );

      await db.run(
        `INSERT INTO oauth_accounts (id, user_id, provider, provider_user_id, provider_email, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        randomUUID(),
        userId,
        identity.provider,
        identity.providerUserId,
        identity.providerEmail,
        nowIso,
      );

      targetUser = (await db.get<UserRow>(
        'SELECT * FROM users WHERE id = ?',
        userId,
      ))!;
    }
  }

  // Auto-sync OAuth profile photo when present, while preserving custom uploaded photos
  const hasCustomUploadedAvatar = Boolean(
    targetUser.avatar_url && targetUser.avatar_url.startsWith('data:image/'),
  );
  const syncedAvatarUrl =
    identity.avatarUrl && !hasCustomUploadedAvatar
      ? identity.avatarUrl
      : (targetUser.avatar_url ?? null);

  await db.run(
    'UPDATE users SET avatar_url = ?, last_login_at = ?, updated_at = ? WHERE id = ?',
    syncedAvatarUrl,
    nowIso,
    nowIso,
    targetUser.id,
  );

  const session = await createUserSession(db, {
    userId: targetUser.id,
    userAgent: params.userAgent,
    ipAddress: params.ipAddress,
    ttlDays: params.config.sessionTtlDays,
  });

  await recordAuditEvent(db, {
    userId: targetUser.id,
    event: 'oauth_login',
    ipAddress: params.ipAddress,
    metadata: {
      provider: identity.provider,
      isNewUser,
      linkedExisting: Boolean(stateRow.link_user_id),
    },
  });

  return {
    userId: targetUser.id,
    rawToken: session.rawToken,
    maxAgeSec: session.maxAgeSec,
    provider: identity.provider,
    isNewUser,
  };
}
