# HERACLES — Strength Ledger, Pantheon & Auth

Mobile-first workout logbook, Movement Codex, Recovery Hourglass, Stele Archive, Atlas Telemetry, and SQLite-backed Pantheon + Authentication (Email/Password + OAuth-ready Apple, Google, and Meta).

## Quick Start

1. **Install dependencies** (if needed):
   ```bash
   npm install
   ```
2. **Configure environment (optional for social OAuth):**
   ```bash
   cp .env.example .env
   ```
3. **Start the local SQLite + API server** (port `3001` by default):
   ```bash
   npm run server
   ```
4. **Start the Vite frontend** (port `5173`, automatically proxies `/api` to `http://127.0.0.1:3001`):
   ```bash
   npm run dev
   ```

## Scripts
- `npm run server` — Runs the local Node + SQLite API server (`server/index.ts`, database at `./data/heracles.db`).
- `npm run dev` — Runs the Vite dev server with `/api` proxy.
- `npm run build` — Strict TypeScript check (`tsc -b`, both client & server) + Vite production bundle.
- `npm run lint` — Runs Oxlint across the project.
- `npm test` — Runs the automated backend integration and feature unit test suites (`server/auth.test.ts` and `tests/unit/heraclesFeatures.test.ts`).

## Database & Security Highlights
- **SQLite (`node:sqlite` WAL mode)** with foreign keys (`ON DELETE CASCADE`) across `users`, `oauth_accounts`, `sessions`, `oauth_states`, `auth_audit_logs`, `workouts`, and `user_exercises`.
- **Passwords:** Minimum 8 chars with ≥1 letter and ≥1 number, hashed via `scrypt` + 16-byte per-user random salt and verified with `timingSafeEqual`.
- **Sessions:** 32-byte random opaque tokens stored only as SHA-256 hashes in `sessions`, delivered via `HttpOnly; SameSite=Lax; Path=/` cookies (+ `Secure` in HTTPS production).
- **Rate Limiting & RBAC:** Throttles failed login attempts (10 / 15 min per IP+email), masks emails for non-admins in the User Catalog, blocks admin self-demotion/self-suspension, and immediately revokes all active sessions upon user suspension.
- **OAuth 2.0 / OIDC Ready:** Apple (`ES256` client_secret JWT + `form_post` + `nonce` + Hide My Email), Google (`PKCE S256`), and Meta (graceful nullable email). Unconfigured providers return `501` with exact `.env` keys and callback URLs.
