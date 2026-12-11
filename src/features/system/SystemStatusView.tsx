import {
  Activity,
  Check,
  Copy,
  Database,
  RefreshCw,
  Shield,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import type { OAuthProviderMeta, SystemStats } from '../../types/auth';
import { OAuthSetupModal, ProviderGlyph } from '../auth/OAuthBrandIcons';

interface SystemStatusViewProps {
  stats: SystemStats | null;
  loading: boolean;
  onRefresh: () => void;
}

function formatAuditTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function SystemStatusView({
  stats,
  loading,
  onRefresh,
}: SystemStatusViewProps) {
  const [copiedProvider, setCopiedProvider] = useState<string | null>(null);
  const [setupProvider, setSetupProvider] = useState<OAuthProviderMeta | null>(
    null,
  );

  const handleCopy = async (url: string, key: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedProvider(key);
      window.setTimeout(() => setCopiedProvider(null), 1600);
    } catch {
      // ignore
    }
  };

  if (!stats) {
    return (
      <div className="px-4 py-12 text-center space-y-3">
        <p className="font-mono text-xs uppercase text-[var(--h-muted)]">
          {loading
            ? 'INSPECTING SQLITE & OAUTH TELEMETRY...'
            : 'API server unreachable.'}
        </p>
        {!loading && (
          <Button size="sm" variant="secondary" onClick={onRefresh}>
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </Button>
        )}
      </div>
    );
  }

  const tableEntries: Array<{ name: string; count: number; hint: string }> = [
    { name: 'users', count: stats.database.tables.users, hint: 'Champion profiles & RBAC' },
    {
      name: 'friendships',
      count: stats.database.tables.friendships,
      hint: 'Linked Champion seals',
    },
    {
      name: 'oauth_accounts',
      count: stats.database.tables.oauth_accounts,
      hint: 'Linked Apple/Google/Meta',
    },
    {
      name: 'sessions',
      count: stats.database.tables.sessions,
      hint: 'SHA-256 opaque tokens',
    },
    {
      name: 'oauth_states',
      count: stats.database.tables.oauth_states,
      hint: '10m PKCE / nonce TTL',
    },
    {
      name: 'auth_audit_logs',
      count: stats.database.tables.auth_audit_logs,
      hint: 'Security event ledger',
    },
    {
      name: 'workouts',
      count: stats.database.tables.workouts,
      hint: 'User-owned labours',
    },
    {
      name: 'user_exercises',
      count: stats.database.tables.user_exercises,
      hint: 'User-forged trials',
    },
  ];

  return (
    <div className="px-4 py-5 space-y-5 pb-8">
      {/* Header */}
      <div className="flex items-end justify-between gap-2 border-b border-[var(--h-rule)] pb-3">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--h-accent)] block">
            ORACLE // ADMIN INFRASTRUCTURE
          </span>
          <h2 className="font-display text-xl font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] leading-none mt-1">
            OAuth & DB Status
          </h2>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={loading}
          onClick={onRefresh}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* SQLite Tables Telemetry */}
      <section className="bg-[var(--h-surface)] border border-[var(--h-rule)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[var(--h-accent)]" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-ink)]">
              {stats.database.engine}
            </span>
          </div>
          <span className="font-mono text-[9px] uppercase text-[var(--h-muted)]">
            {stats.database.path}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {tableEntries.map((t) => (
            <div
              key={t.name}
              className="p-2.5 bg-[var(--h-band)] border border-[var(--h-rule-soft)] flex items-baseline justify-between gap-2"
            >
              <div className="min-w-0">
                <span className="font-mono text-[10px] font-bold text-[var(--h-ink)] block truncate">
                  {t.name}
                </span>
                <span className="font-mono text-[8.5px] text-[var(--h-muted)] block truncate">
                  {t.hint}
                </span>
              </div>
              <span className="font-condensed text-2xl font-extrabold text-[var(--h-accent)] tabular-nums leading-none shrink-0">
                {t.count}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* OAuth Providers Matrix */}
      <section className="bg-[var(--h-surface)] border border-[var(--h-rule)] p-4 space-y-3">
        <div className="flex items-center gap-2 border-b border-[var(--h-rule-soft)] pb-2">
          <Shield className="w-4 h-4 text-[var(--h-accent)]" />
          <h3 className="font-display text-sm font-extrabold uppercase tracking-[0.04em] text-[var(--h-ink)]">
            OAuth 2.0 / OIDC Providers
          </h3>
        </div>

        <div className="space-y-3">
          {stats.providers.map((prov) => (
            <div
              key={prov.provider}
              className="p-3 bg-[var(--h-band)] border border-[var(--h-rule)] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-condensed text-sm font-extrabold uppercase text-[var(--h-ink)]">
                  <ProviderGlyph provider={prov.provider} className="w-4 h-4" />
                  {prov.label}
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={[
                      'px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase border',
                      prov.configured
                        ? 'bg-[var(--h-done-bg)] border-[var(--h-done-border)] text-[var(--h-done-text)]'
                        : 'bg-[var(--h-gold-bg)] border-[var(--h-gold-border)] text-[var(--h-gold)]',
                    ].join(' ')}
                  >
                    {prov.configured ? 'CONFIGURED' : 'NEEDS .ENV'}
                  </span>
                  {!prov.configured && (
                    <button
                      type="button"
                      onClick={() => setSetupProvider(prov)}
                      className="px-2 py-0.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[9px] font-bold uppercase text-[var(--h-ink)] hover:border-[var(--h-accent)] cursor-pointer"
                    >
                      GUIDE
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 bg-[var(--h-surface)] border border-[var(--h-rule-soft)] px-2.5 py-1.5">
                <span className="font-mono text-[10px] text-[var(--h-ink-body)] truncate">
                  {prov.callbackUrl}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(prov.callbackUrl, prov.provider)}
                  aria-label={`Copy ${prov.label} callback URL`}
                  className="text-[var(--h-accent)] hover:opacity-80 cursor-pointer shrink-0"
                >
                  {copiedProvider === prov.provider ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="flex flex-wrap gap-1 font-mono text-[9px]">
                {prov.requiredEnvVars.map((envKey) => {
                  const missing = prov.missingEnvVars.includes(envKey);
                  return (
                    <span
                      key={envKey}
                      className={[
                        'px-1.5 py-0.5 border',
                        missing
                          ? 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)]'
                          : 'bg-[var(--h-done-bg)] border-[var(--h-done-border)] text-[var(--h-done-text)]',
                      ].join(' ')}
                    >
                      {envKey}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Auth Audit Logs */}
      <section className="bg-[var(--h-surface)] border border-[var(--h-rule)] p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--h-rule-soft)] pb-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--h-accent)]" />
            <h3 className="font-display text-sm font-extrabold uppercase tracking-[0.04em] text-[var(--h-ink)]">
              Recent Auth Audit Log
            </h3>
          </div>
          <span className="font-mono text-[9px] uppercase text-[var(--h-muted)]">
            LATEST {stats.recentAuditLogs.length}
          </span>
        </div>

        {stats.recentAuditLogs.length === 0 ? (
          <p className="font-mono text-xs text-[var(--h-muted)]">
            No audit events recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--h-rule-soft)]">
            {stats.recentAuditLogs.map((log) => (
              <li
                key={log.id}
                className="py-2 flex items-start justify-between gap-2 font-mono text-[10px]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={[
                        'px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase',
                        log.event === 'login_failed'
                          ? 'bg-[var(--h-accent-soft)] text-[var(--h-accent)]'
                          : log.event.startsWith('admin_')
                            ? 'bg-[var(--h-gold-bg)] text-[var(--h-gold)]'
                            : 'bg-[var(--h-band)] text-[var(--h-ink)]',
                      ].join(' ')}
                    >
                      {log.event}
                    </span>
                    <span className="text-[var(--h-ink-body)] font-semibold truncate">
                      {log.actorUsername ? `@${log.actorUsername}` : 'anonymous'}
                    </span>
                  </div>
                  <span className="text-[9px] text-[var(--h-faint)] block mt-0.5">
                    IP: {log.ipAddress || 'local'}
                  </span>
                </div>
                <span className="text-[9px] text-[var(--h-muted)] tabular-nums shrink-0">
                  {formatAuditTime(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <OAuthSetupModal
        provider={setupProvider}
        onClose={() => setSetupProvider(null)}
      />
    </div>
  );
}
