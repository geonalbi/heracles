import fs from 'node:fs';
import path from 'node:path';
import type { ServerConfig } from './types.ts';

export function loadDotEnv(filePath = path.resolve(process.cwd(), '.env')): void {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    if (!key || process.env[key] !== undefined) continue;

    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value.replace(/\\n/g, '\n');
  }
}

export function loadServerConfig(
  overrides: Partial<ServerConfig> = {},
): ServerConfig {
  const env = process.env;
  const port = Number.parseInt(env.PORT || '3001', 10);
  const appOrigin = (
    env.APP_ORIGIN ||
    env.RENDER_EXTERNAL_URL ||
    'http://localhost:5173'
  ).replace(/\/+$/, '');
  const dbPath = env.DB_PATH || path.resolve(process.cwd(), 'data/heracles.db');
  const tursoDatabaseUrl = (env.TURSO_DATABASE_URL || '').trim();
  const tursoAuthToken = (env.TURSO_AUTH_TOKEN || '').trim();

  return {
    port: Number.isFinite(port) && port > 0 ? port : 3001,
    appOrigin,
    dbPath,
    tursoDatabaseUrl,
    tursoAuthToken,
    isProduction: env.NODE_ENV === 'production',
    sessionTtlDays: 30,
    googleClientId: (env.GOOGLE_CLIENT_ID || '').trim(),
    googleClientSecret: (env.GOOGLE_CLIENT_SECRET || '').trim(),
    appleClientId: (env.APPLE_CLIENT_ID || '').trim(),
    appleTeamId: (env.APPLE_TEAM_ID || '').trim(),
    appleKeyId: (env.APPLE_KEY_ID || '').trim(),
    applePrivateKey: (env.APPLE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim(),
    metaAppId: (env.META_APP_ID || '').trim(),
    metaAppSecret: (env.META_APP_SECRET || '').trim(),
    geminiApiKey: (env.GEMINI_API_KEY || '').trim(),
    ...overrides,
  };
}
