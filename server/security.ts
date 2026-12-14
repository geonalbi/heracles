import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import {
  CHAMPION_GENDERS,
  EXPERIENCE_LEVELS,
  PRIMARY_GOALS,
  PROFILE_VISIBILITIES,
  UNIT_PREFERENCES,
  USER_ROLES,
  USER_STATUSES,
  type ChampionGender,
  type ExperienceLevel,
  type PrimaryGoal,
  type ProfileVisibility,
  type UnitPreference,
  type UserRole,
  type UserStatus,
} from './types.ts';

export const SESSION_COOKIE_NAME = 'heracles_session';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`;
}

/** Precomputed dummy hash used to equalize login latency for non-existent accounts. */
export const DUMMY_PASSWORD_HASH = hashPassword('heracles-dummy-timing-shield-00');

export function verifyPassword(
  password: string,
  storedHash: string | null,
): boolean {
  if (!storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;

  const saltHex = parts[1];
  const expectedHex = parts[2];
  if (!saltHex || !expectedHex) return false;

  const salt = Buffer.from(saltHex, 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (salt.length < 16 || expected.length !== SCRYPT_KEYLEN) return false;

  const derived = scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });

  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export function generateOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function hashSessionToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

export function sha256Base64Url(input: string): string {
  return createHash('sha256').update(input).digest('base64url');
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function buildSessionCookie(
  rawToken: string,
  maxAgeSec: number,
  isSecure: boolean,
): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSec))}`,
  ];
  if (isSecure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildClearSessionCookie(isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  ];
  if (isSecure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function maskEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  const atIdx = normalized.indexOf('@');
  if (atIdx <= 0) return '***';
  const local = normalized.slice(0, atIdx);
  const domain = normalized.slice(atIdx + 1);
  const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export function normalizeEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export function normalizeUsername(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[a-z0-9._-]{3,24}$/;

export function validateEmail(email: string): string | null {
  if (!email) return 'Email is required.';
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validateUsername(username: string): string | null {
  if (!username) return 'Username is required.';
  if (!USERNAME_RE.test(username)) {
    return 'Username must be 3–24 characters using lowercase letters, numbers, ".", "_", or "-".';
  }
  return null;
}

export function validateDisplayName(raw: unknown): { value: string; error: string | null } {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (value.length < 2 || value.length > 60) {
    return { value, error: 'Display name must be between 2 and 60 characters.' };
  }
  return { value, error: null };
}

export function validatePassword(password: unknown): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  if (password.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  return null;
}

export function isValidRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}

export function isValidStatus(value: unknown): value is UserStatus {
  return typeof value === 'string' && (USER_STATUSES as readonly string[]).includes(value);
}

export function isValidProfileVisibility(
  value: unknown,
): value is ProfileVisibility {
  return (
    typeof value === 'string' &&
    (PROFILE_VISIBILITIES as readonly string[]).includes(value)
  );
}

const FRIEND_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateFriendCode(): string {
  const bytes = randomBytes(8);
  let chars = '';
  for (let i = 0; i < 8; i += 1) {
    chars += FRIEND_CODE_ALPHABET[bytes[i] % FRIEND_CODE_ALPHABET.length];
  }
  return `HRC-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export function normalizeFriendCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidUnitPreference(value: unknown): value is UnitPreference {
  return (
    typeof value === 'string' && (UNIT_PREFERENCES as readonly string[]).includes(value)
  );
}

export function isValidExperienceLevel(value: unknown): value is ExperienceLevel {
  return (
    typeof value === 'string' &&
    (EXPERIENCE_LEVELS as readonly string[]).includes(value)
  );
}

export function isValidPrimaryGoal(value: unknown): value is PrimaryGoal {
  return (
    typeof value === 'string' && (PRIMARY_GOALS as readonly string[]).includes(value)
  );
}

export function isValidChampionGender(value: unknown): value is ChampionGender {
  return (
    typeof value === 'string' &&
    (CHAMPION_GENDERS as readonly string[]).includes(value)
  );
}

export function validateBodyweight(raw: unknown): {
  value: number | null;
  error: string | null;
} {
  if (raw === null || raw === undefined || raw === '') {
    return { value: null, error: null };
  }
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0 || num > 999) {
    return { value: null, error: 'Bodyweight must be a positive number under 1000.' };
  }
  return { value: Math.round(num * 10) / 10, error: null };
}

export function validateBio(raw: unknown): { value: string; error: string | null } {
  if (raw === null || raw === undefined) return { value: '', error: null };
  if (typeof raw !== 'string') {
    return { value: '', error: 'Bio must be text.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length > 320) {
    return { value: trimmed, error: 'Bio must be 320 characters or fewer.' };
  }
  return { value: trimmed, error: null };
}

export function validateAge(raw: unknown): {
  value: number | null;
  error: string | null;
} {
  if (raw === null || raw === undefined || raw === '') {
    return { value: null, error: null };
  }
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 13 || num > 120) {
    return { value: null, error: 'Age must be a whole number between 13 and 120.' };
  }
  return { value: num, error: null };
}

export function validateHeightCm(raw: unknown): {
  value: number | null;
  error: string | null;
} {
  if (raw === null || raw === undefined || raw === '') {
    return { value: null, error: null };
  }
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num < 90 || num > 260) {
    return {
      value: null,
      error: 'Height must be between 90 and 260 cm.',
    };
  }
  return { value: Math.round(num * 10) / 10, error: null };
}

export function validateAddress(raw: unknown): {
  value: string;
  error: string | null;
} {
  if (raw === null || raw === undefined) return { value: '', error: null };
  if (typeof raw !== 'string') {
    return { value: '', error: 'Address must be text.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length > 120) {
    return {
      value: trimmed,
      error: 'Address / location must be 120 characters or fewer.',
    };
  }
  return { value: trimmed, error: null };
}

export function validateHobbies(raw: unknown): {
  value: string;
  error: string | null;
} {
  if (raw === null || raw === undefined) return { value: '', error: null };
  if (typeof raw !== 'string') {
    return { value: '', error: 'Hobbies must be text.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length > 240) {
    return {
      value: trimmed,
      error: 'Hobbies must be 240 characters or fewer.',
    };
  }
  return { value: trimmed, error: null };
}

const SOCIAL_HANDLE_BASE: Record<string, (handle: string) => string> = {
  instagram: (h) => `https://instagram.com/${h}`,
  tiktok: (h) => `https://tiktok.com/@${h}`,
  youtube: (h) => `https://youtube.com/@${h}`,
  x: (h) => `https://x.com/${h}`,
  facebook: (h) => `https://facebook.com/${h}`,
  strava: (h) => `https://www.strava.com/athletes/${h}`,
};

const VALID_SOCIAL_KEYS = new Set([
  'instagram',
  'tiktok',
  'youtube',
  'x',
  'facebook',
  'strava',
  'website',
]);

const KNOWN_SOCIAL_HOST_RE =
  /^(?:www\.|m\.|vm\.|vt\.)?(?:instagram\.com|instagr\.am|tiktok\.com|x\.com|twitter\.com|facebook\.com|fb\.com|youtube\.com|youtu\.be|strava\.com)(?:[/?#].*)?$/i;

const TRACKING_QUERY_KEYS = new Set([
  '_t',
  '_r',
  'is_from_webapp',
  'sender_device',
  'sender_web_id',
  'igsh',
  'igshid',
  'fbclid',
  'mibextid',
  's',
  't',
  'si',
]);

function stripTrackingParams(parsed: URL): string {
  for (const key of Array.from(parsed.searchParams.keys())) {
    if (
      TRACKING_QUERY_KEYS.has(key.toLowerCase()) ||
      key.toLowerCase().startsWith('utm_')
    ) {
      parsed.searchParams.delete(key);
    }
  }
  return parsed.toString();
}

export function validateSocialLinks(raw: unknown): {
  value: Record<string, string>;
  error: string | null;
} {
  if (raw === null || raw === undefined) {
    return { value: {}, error: null };
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return { value: {}, error: 'Social links must be an object.' };
  }

  const out: Record<string, string> = {};
  for (const [key, rawVal] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_SOCIAL_KEYS.has(key)) continue;
    if (rawVal === null || rawVal === undefined) continue;
    if (typeof rawVal !== 'string') {
      return { value: {}, error: `Social link for ${key} must be text.` };
    }
    const trimmed = rawVal.trim();
    if (!trimmed) continue;
    if (trimmed.length > 400) {
      return {
        value: {},
        error: `Social link for ${key} must be 400 characters or fewer.`,
      };
    }

    // Reject dangerous schemes immediately
    if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
      return {
        value: {},
        error: `Social link for ${key} must use a valid https:// URL or handle.`,
      };
    }

    // If user pasted mobile share text containing an http(s) URL (common on TikTok/IG), extract the URL
    const embeddedUrlMatch = trimmed.match(/https?:\/\/[^\s]+/i);
    let candidate = embeddedUrlMatch ? embeddedUrlMatch[0] : trimmed;

    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(candidate);
    const looksLikeWebsiteDomain =
      !hasScheme &&
      !candidate.startsWith('@') &&
      /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(candidate);
    const looksLikeSocialUrl =
      !hasScheme &&
      !candidate.startsWith('@') &&
      (KNOWN_SOCIAL_HOST_RE.test(candidate) ||
        (candidate.includes('/') && looksLikeWebsiteDomain));

    if (hasScheme) {
      if (candidate.toLowerCase().startsWith('http://')) {
        candidate = `https://${candidate.slice(7)}`;
      }
    } else if (key === 'website' && looksLikeWebsiteDomain) {
      candidate = `https://${candidate}`;
    } else if (key !== 'website' && looksLikeSocialUrl) {
      candidate = `https://${candidate}`;
    } else if (key !== 'website' && SOCIAL_HANDLE_BASE[key]) {
      const cleanHandle = candidate.replace(/^@+/, '').replace(/^\/+/, '');
      if (!/^[a-zA-Z0-9._-]{1,64}$/.test(cleanHandle)) {
        return {
          value: {},
          error: `Enter a valid ${key} handle or https:// URL.`,
        };
      }
      candidate = SOCIAL_HANDLE_BASE[key](cleanHandle);
    } else {
      return {
        value: {},
        error: `Enter a valid https:// URL for ${key}.`,
      };
    }

    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'https:' || !parsed.hostname.includes('.')) {
        return {
          value: {},
          error: `Social link for ${key} must be a valid HTTPS link.`,
        };
      }
      out[key] = stripTrackingParams(parsed);
    } catch {
      return {
        value: {},
        error: `Enter a valid URL or handle for ${key}.`,
      };
    }
  }

  return { value: out, error: null };
}

export function slugifyUsernameCandidate(seed: string): string {
  const cleaned = seed
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '.')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, 18);
  return cleaned.length >= 3 ? cleaned : `champion.${cleaned || 'heracles'}`.slice(0, 18);
}

export class LoginRateLimiter {
  private readonly maxAttempts: number;
  private readonly windowMs: number;
  private readonly attempts = new Map<string, number[]>();

  constructor(maxAttempts = 10, windowMs = 15 * 60 * 1000) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
  }

  private getKey(ip: string, email: string): string {
    return `${ip.trim().toLowerCase()}::${email.trim().toLowerCase()}`;
  }

  private prune(key: string, now: number): number[] {
    const cutoff = now - this.windowMs;
    const list = (this.attempts.get(key) || []).filter((ts) => ts > cutoff);
    if (list.length === 0) {
      this.attempts.delete(key);
    } else {
      this.attempts.set(key, list);
    }
    return list;
  }

  check(ip: string, email: string, now = Date.now()): {
    allowed: boolean;
    retryAfterSec: number;
    remaining: number;
  } {
    const key = this.getKey(ip, email);
    const list = this.prune(key, now);
    if (list.length >= this.maxAttempts) {
      const oldest = list[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      return { allowed: false, retryAfterSec, remaining: 0 };
    }
    return {
      allowed: true,
      retryAfterSec: 0,
      remaining: Math.max(0, this.maxAttempts - list.length),
    };
  }

  recordFailure(ip: string, email: string, now = Date.now()): void {
    const key = this.getKey(ip, email);
    const list = this.prune(key, now);
    list.push(now);
    this.attempts.set(key, list);
  }

  clear(ip: string, email: string): void {
    this.attempts.delete(this.getKey(ip, email));
  }
}

/**
 * Memory-bounded sliding-window rate limiter for general API actions
 * (registrations, password changes, Codex forging, Friend ID attempts, IP bursts).
 */
export class ActionRateLimiter {
  private readonly maxEvents: number;
  private readonly windowMs: number;
  private readonly maxKeys: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(maxEvents: number, windowMs: number, maxKeys = 5000) {
    this.maxEvents = maxEvents;
    this.windowMs = windowMs;
    this.maxKeys = maxKeys;
  }

  private prune(key: string, now: number): number[] {
    const cutoff = now - this.windowMs;
    const list = (this.buckets.get(key) || []).filter((ts) => ts > cutoff);
    if (list.length === 0) {
      this.buckets.delete(key);
    } else {
      this.buckets.set(key, list);
    }
    return list;
  }

  consume(
    rawKey: string,
    now = Date.now(),
  ): { allowed: boolean; retryAfterSec: number; remaining: number } {
    const key = rawKey.trim().toLowerCase();
    const list = this.prune(key, now);
    if (list.length >= this.maxEvents) {
      const oldest = list[0] ?? now;
      const retryAfterSec = Math.max(
        1,
        Math.ceil((oldest + this.windowMs - now) / 1000),
      );
      return { allowed: false, retryAfterSec, remaining: 0 };
    }

    // Evict oldest key if map exceeds memory cap
    if (this.buckets.size >= this.maxKeys && !this.buckets.has(key)) {
      const firstKey = this.buckets.keys().next().value;
      if (firstKey !== undefined) {
        this.buckets.delete(firstKey);
      }
    }

    list.push(now);
    this.buckets.set(key, list);
    return {
      allowed: true,
      retryAfterSec: 0,
      remaining: Math.max(0, this.maxEvents - list.length),
    };
  }
}

/**
 * Verifies Origin / Referer / Sec-Fetch-Site headers on state-changing browser
 * requests to provide CSRF defense-in-depth alongside SameSite=Lax cookies.
 */
export function verifySameOriginRequest(params: {
  originHeader?: string | string[];
  refererHeader?: string | string[];
  secFetchSiteHeader?: string | string[];
  hostHeader: string;
  appOrigin: string;
  isProduction: boolean;
}): { ok: boolean; reason?: string } {
  const secFetchSite = Array.isArray(params.secFetchSiteHeader)
    ? params.secFetchSiteHeader[0]
    : params.secFetchSiteHeader;
  if (
    typeof secFetchSite === 'string' &&
    secFetchSite.trim().toLowerCase() === 'cross-site'
  ) {
    return { ok: false, reason: 'Cross-site fetch metadata rejected.' };
  }

  const rawOrigin = Array.isArray(params.originHeader)
    ? params.originHeader[0]
    : params.originHeader;
  const rawReferer = Array.isArray(params.refererHeader)
    ? params.refererHeader[0]
    : params.refererHeader;

  const candidateRaw =
    (typeof rawOrigin === 'string' && rawOrigin.trim()) ||
    (typeof rawReferer === 'string' && rawReferer.trim()) ||
    '';

  // Non-browser / direct API clients without Origin or Referer pass through
  if (!candidateRaw) {
    return { ok: true };
  }

  if (candidateRaw.toLowerCase() === 'null') {
    return { ok: false, reason: 'Null origin rejected.' };
  }

  let candidateOrigin: string;
  try {
    candidateOrigin = new URL(candidateRaw).origin.toLowerCase();
  } catch {
    return { ok: false, reason: 'Malformed Origin header rejected.' };
  }

  const allowedOrigins = new Set<string>();
  const cleanHost = params.hostHeader.trim().toLowerCase();
  if (cleanHost) {
    allowedOrigins.add(`https://${cleanHost}`);
    allowedOrigins.add(`http://${cleanHost}`);
  }
  try {
    allowedOrigins.add(new URL(params.appOrigin).origin.toLowerCase());
  } catch {
    // ignore malformed config origin
  }
  if (!params.isProduction) {
    allowedOrigins.add('http://localhost:5173');
    allowedOrigins.add('http://127.0.0.1:5173');
  }

  if (!allowedOrigins.has(candidateOrigin)) {
    return {
      ok: false,
      reason: `Origin ${candidateOrigin} is not permitted.`,
    };
  }

  return { ok: true };
}

/**
 * Verifies Meta's HMAC-SHA256 `signed_request` payload used by the official
 * Meta User Data Deletion Callback.
 */
export function verifyMetaSignedRequest(
  signedRequest: string,
  appSecret: string,
): { user_id?: string; algorithm?: string; issued_at?: number } | null {
  if (!signedRequest || !appSecret) return null;
  const parts = signedRequest.split('.');
  if (parts.length !== 2) return null;
  const [encodedSig, encodedPayload] = parts;
  if (!encodedSig || !encodedPayload) return null;

  try {
    const providedSig = Buffer.from(encodedSig, 'base64url');
    const expectedSig = createHmac('sha256', appSecret)
      .update(encodedPayload)
      .digest();
    if (
      providedSig.length !== expectedSig.length ||
      !timingSafeEqual(providedSig, expectedSig)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as { user_id?: string; algorithm?: string; issued_at?: number };

    if (
      decoded.algorithm &&
      decoded.algorithm.toUpperCase() !== 'HMAC-SHA256'
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}
