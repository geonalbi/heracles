import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { areFriends, type DbClient } from '../db.ts';
import type { ActionRateLimiter } from '../security.ts';
import type { UserRow } from '../types.ts';

export type PantheonReactionKind = 'salute' | 'flex' | 'clockIt';

const VALID_REACTION_KINDS = new Set<PantheonReactionKind>([
  'salute',
  'flex',
  'clockIt',
]);

export interface PantheonSocialDeps {
  db: DbClient;
  req: IncomingMessage;
  res: ServerResponse;
  method: string;
  pathname: string;
  viewer: UserRow | null;
  reactionLimiter: ActionRateLimiter;
  readJsonBody: (req: IncomingMessage) => Promise<Record<string, unknown>>;
  sendJson: (
    res: ServerResponse,
    status: number,
    payload: unknown,
    extraHeaders?: Record<string, string>,
  ) => void;
}

const REACTION_COOLDOWN_MS = 15_000;
const LEADERBOARD_CACHE_TTL_MS = 30_000;

interface PolisLeaderboardEntry {
  polis: string;
  champions: number;
  sessions7d: number;
  volume7dKg: number;
  totalVolumeKg: number;
}

const leaderboardCache = new WeakMap<
  DbClient,
  { expiresAt: number; leaderboard: PolisLeaderboardEntry[] }
>();

export function invalidatePolisLeaderboardCache(db?: DbClient): void {
  if (db) {
    leaderboardCache.delete(db);
  }
}

/**
 * Modular router for Pantheon social rivalry & reaction endpoints:
 * - GET  /api/polis/leaderboard
 * - POST /api/friends/react
 * - GET  /api/friends/reactions
 * - POST /api/friends/reactions/seen
 */
export async function handlePantheonSocialRoute(
  deps: PantheonSocialDeps,
): Promise<boolean> {
  const { db, req, res, method, pathname, viewer, reactionLimiter, readJsonBody, sendJson } =
    deps;

  if (method === 'GET' && pathname === '/api/polis/leaderboard') {
    if (!viewer) {
      sendJson(res, 401, { error: 'Authentication required.' });
      return true;
    }

    const now = Date.now();
    const cached = leaderboardCache.get(db);
    if (cached && cached.expiresAt > now) {
      sendJson(res, 200, { leaderboard: cached.leaderboard });
      return true;
    }

    const weekAgoMs = now - 7 * 24 * 60 * 60_000;
    const usersRows = await db.all<{ id: string; patron_polis: string | null }>(
      "SELECT id, COALESCE(patron_polis, 'sparta') AS patron_polis FROM users WHERE status = 'active'",
    );
    const userPolisMap = new Map<string, string>();
    const statsMap = new Map<string, PolisLeaderboardEntry>();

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
        // Ignore malformed historical rows cleanly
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
    leaderboardCache.set(db, {
      expiresAt: now + LEADERBOARD_CACHE_TTL_MS,
      leaderboard,
    });
    sendJson(res, 200, { leaderboard });
    return true;
  }

  if (method === 'POST' && pathname === '/api/friends/react') {
    if (!viewer) {
      sendJson(res, 401, { error: 'Authentication required.' });
      return true;
    }

    if (!reactionLimiter.consume(`react:${viewer.id}`).allowed) {
      sendJson(res, 429, {
        error: 'Too many reactions sent. Catch your breath and try again shortly.',
      });
      return true;
    }

    const body = await readJsonBody(req);
    const targetId = String(body.targetUserId ?? '').trim();
    const kind = String(body.kind ?? '').trim() as PantheonReactionKind;
    if (!targetId || targetId === viewer.id) {
      sendJson(res, 400, { error: 'Valid target champion is required.' });
      return true;
    }
    if (!VALID_REACTION_KINDS.has(kind)) {
      sendJson(res, 400, { error: 'Reaction kind must be salute, flex, or clockIt.' });
      return true;
    }

    const target = await db.get<{
      id: string;
      status: string;
      profile_visibility: string;
    }>(
      'SELECT id, status, profile_visibility FROM users WHERE id = ?',
      targetId,
    );
    if (!target || target.status !== 'active') {
      sendJson(res, 404, { error: 'Champion not found.' });
      return true;
    }

    if (target.profile_visibility === 'private' && viewer.role !== 'admin') {
      const linked = await areFriends(db, viewer.id, target.id);
      if (!linked) {
        sendJson(res, 403, { error: 'Link with this Champion before sending reactions.' });
        return true;
      }
    }

    const recentDup = await db.get<{ created_at: string }>(
      `SELECT created_at FROM pantheon_reactions
       WHERE from_user_id = ? AND to_user_id = ? AND kind = ?
       ORDER BY created_at DESC LIMIT 1`,
      viewer.id,
      target.id,
      kind,
    );
    if (recentDup) {
      const ageMs = Date.now() - Date.parse(recentDup.created_at);
      if (Number.isFinite(ageMs) && ageMs >= 0 && ageMs < REACTION_COOLDOWN_MS) {
        sendJson(res, 429, {
          error: 'Already sent that reaction moments ago.',
        });
        return true;
      }
    }

    const id = randomUUID();
    const nowIso = new Date().toISOString();
    await db.run(
      'INSERT INTO pantheon_reactions (id, from_user_id, to_user_id, kind, seen_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)',
      id,
      viewer.id,
      target.id,
      kind,
      nowIso,
    );
    sendJson(res, 200, { ok: true, id, kind, createdAt: nowIso });
    return true;
  }

  if (method === 'GET' && pathname === '/api/friends/reactions') {
    if (!viewer) {
      sendJson(res, 401, { error: 'Authentication required.' });
      return true;
    }

    const rows = await db.all<{
      id: string;
      from_user_id: string;
      kind: PantheonReactionKind;
      seen_at: string | null;
      created_at: string;
      display_name: string | null;
      username: string | null;
      patron_polis: string | null;
      avatar_url: string | null;
    }>(
      `SELECT r.id, r.from_user_id, r.kind, r.seen_at, r.created_at,
              u.display_name, u.username, u.patron_polis, u.avatar_url
       FROM pantheon_reactions r
       LEFT JOIN users u ON u.id = r.from_user_id
       WHERE r.to_user_id = ?
       ORDER BY r.created_at DESC
       LIMIT 20`,
      viewer.id,
    );

    const reactions = rows.map((r) => ({
      id: r.id,
      fromUserId: r.from_user_id,
      fromName: r.display_name ?? 'Champion',
      fromUsername: r.username ?? undefined,
      fromPolis: r.patron_polis ?? 'sparta',
      fromAvatarUrl: r.avatar_url ?? undefined,
      kind: r.kind,
      seen: Boolean(r.seen_at),
      createdAt: r.created_at,
    }));

    const unseenRow = await db.get<{ count: number }>(
      'SELECT COUNT(*) AS count FROM pantheon_reactions WHERE to_user_id = ? AND seen_at IS NULL',
      viewer.id,
    );
    const unseenCount = Number(unseenRow?.count ?? 0);
    sendJson(res, 200, { reactions, unseenCount });
    return true;
  }

  if (method === 'POST' && pathname === '/api/friends/reactions/seen') {
    if (!viewer) {
      sendJson(res, 401, { error: 'Authentication required.' });
      return true;
    }

    const nowIso = new Date().toISOString();
    await db.run(
      'UPDATE pantheon_reactions SET seen_at = ? WHERE to_user_id = ? AND seen_at IS NULL',
      nowIso,
      viewer.id,
    );
    sendJson(res, 200, { ok: true, seenAt: nowIso });
    return true;
  }

  return false;
}
