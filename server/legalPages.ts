function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderLegalShell(params: {
  title: string;
  eyebrow: string;
  heading: string;
  bodyHtml: string;
}): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(params.title)} — HERACLES</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #f2ece6;
        --surface: #f7f3ee;
        --ink: #141112;
        --body: #3b302c;
        --muted: #63554e;
        --rule: #c8b8a8;
        --accent: #d91e36;
        --gold: #9e6b14;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        background: var(--bg);
        color: var(--ink);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        line-height: 1.6;
        padding: 24px 16px 64px;
      }
      main {
        max-width: 720px;
        margin: 0 auto;
        background: var(--surface);
        border: 1px solid var(--rule);
        border-top: 4px solid var(--accent);
        padding: 28px 24px;
      }
      .eyebrow {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.18em;
        text-transform: uppercase;
        color: var(--accent);
      }
      h1 {
        margin: 8px 0 6px;
        font-size: 28px;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }
      h2 {
        margin: 24px 0 8px;
        font-size: 16px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        border-bottom: 1px solid var(--rule);
        padding-bottom: 4px;
      }
      p, li {
        color: var(--body);
        font-size: 14px;
      }
      ul { padding-left: 20px; }
      code {
        background: #e8dfd5;
        padding: 2px 6px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 12.5px;
      }
      .callout {
        border-left: 3px solid var(--gold);
        background: #efe6d6;
        padding: 12px 14px;
        margin: 16px 0;
      }
      .back {
        display: inline-block;
        margin-top: 24px;
        padding: 10px 16px;
        background: var(--accent);
        color: #fff;
        text-decoration: none;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.12em;
      }
      .meta {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        color: var(--muted);
        margin-bottom: 16px;
      }
    </style>
  </head>
  <body>
    <main>
      <div class="eyebrow">${escapeHtml(params.eyebrow)}</div>
      <h1>${escapeHtml(params.heading)}</h1>
      <div class="meta">HERACLES GYM LOGBOOK // UPDATED DECEMBER 2026</div>
      ${params.bodyHtml}
      <a class="back" href="/">Return to HERACLES</a>
    </main>
  </body>
</html>`;
}

export function renderPrivacyPolicyHtml(appOrigin: string): string {
  const safeOrigin = escapeHtml(appOrigin);
  return renderLegalShell({
    title: 'Privacy Policy',
    eyebrow: 'HERACLES // PRIVACY DOCTRINE',
    heading: 'Privacy Policy',
    bodyHtml: `
      <p>HERACLES Gym Logbook (<strong>${safeOrigin}</strong>) respects your privacy and stores only the information needed to sync your workouts, personal records, and optional Champion profile.</p>

      <h2>1. Data We Collect</h2>
      <ul>
        <li><strong>Account credentials &amp; identity:</strong> email address, username, display name, optional profile picture, and OAuth provider ID when signing in with Google, Meta (Facebook), or Apple.</li>
        <li><strong>Optional Champion profile details:</strong> gender title style, weight unit preference, age, height, bodyweight, experience level, training goal, city/gym, hobbies, bio, and social links you choose to enter.</li>
        <li><strong>Training records:</strong> workout sessions, sets, weights, reps, personal records, and custom exercises you forge in the public Movement Codex.</li>
        <li><strong>Security logs:</strong> IP address, browser user-agent, and timestamps for active sessions and authentication audit events.</li>
      </ul>

      <h2>2. How We Protect Your Data</h2>
      <ul>
        <li>Passwords are never stored in plaintext; they are salted and hashed with <code>scrypt</code> and verified in constant time.</li>
        <li>Sessions use 256-bit random tokens in <code>HttpOnly; Secure; SameSite=Lax</code> cookies, with only SHA-256 hashes stored in the database.</li>
        <li>All traffic is encrypted over HTTPS with strict Content Security Policy (CSP), HSTS, and same-origin CSRF protection.</li>
        <li>Your private workouts and profile email are never sold or shared with third-party advertisers.</li>
      </ul>

      <h2>3. Guest Mode (Local-Only)</h2>
      <p>If you choose <strong>Continue as Guest</strong>, your workout history is stored only in your browser's local storage / IndexedDB and is not uploaded to our servers.</p>

      <h2>4. Your Rights: Export &amp; Permanent Deletion</h2>
      <div class="callout">
        You can export a complete JSON copy of your account data or permanently delete your account and all linked workouts at any time from <strong>Profile → Stronghold &amp; Privacy</strong>, or see <a href="/data-deletion">/data-deletion</a>.
      </div>
    `,
  });
}

export function renderDataDeletionHtml(
  appOrigin: string,
  confirmationCode?: string | null,
): string {
  const safeOrigin = escapeHtml(appOrigin);
  const statusBanner = confirmationCode
    ? `<div class="callout"><strong>Deletion Request Confirmed:</strong> Confirmation code <code>${escapeHtml(confirmationCode)}</code>. Any HERACLES account linked to that Meta sign-in and all associated sessions, workouts, and profile records have been permanently deleted.</div>`
    : '';

  return renderLegalShell({
    title: 'User Data Deletion',
    eyebrow: 'HERACLES // DATA DELETION',
    heading: 'User Data Deletion',
    bodyHtml: `
      ${statusBanner}
      <p>You have full control over your HERACLES account and workout history on <strong>${safeOrigin}</strong>.</p>

      <h2>Option 1 — Instant Self-Service Deletion (Recommended)</h2>
      <ol>
        <li>Sign in to your HERACLES account (Email, Google, or Meta).</li>
        <li>Tap your avatar in the top-right corner to open <strong>Profile</strong>.</li>
        <li>Scroll to <strong>06 // Stronghold &amp; Privacy</strong>.</li>
        <li>Optional: tap <strong>Export My Data (JSON)</strong> to keep a local backup first.</li>
        <li>Tap <strong>Delete Account Permanently</strong> and confirm.</li>
      </ol>

      <h2>Option 2 — Meta (Facebook) Automated Data Deletion</h2>
      <p>If you signed in with Meta / Facebook and remove the HERACLES app from your Facebook Apps &amp; Websites settings and request data deletion, Meta automatically sends a signed deletion callback to <code>${safeOrigin}/api/auth/oauth/meta/data-deletion</code>, which immediately erases your linked account and returns a confirmation code.</p>

      <h2>What Gets Deleted Immediately</h2>
      <ul>
        <li>Your Champion profile, email address, avatar, and OAuth links (<code>users</code>, <code>oauth_accounts</code>)</li>
        <li>All active sessions across all devices (<code>sessions</code>)</li>
        <li>All saved active and completed Stele workouts (<code>workouts</code>)</li>
        <li>All custom exercises you forged and Pantheon friend links (<code>user_exercises</code>, <code>friendships</code>)</li>
      </ul>
    `,
  });
}
