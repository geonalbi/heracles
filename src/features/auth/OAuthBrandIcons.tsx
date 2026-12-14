import { Check, Construction, Copy, Hammer, KeyRound, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import type { OAuthProvider, OAuthProviderMeta } from '../../types/auth';

export function ProviderGlyph({
  provider,
  className = 'w-4 h-4',
}: {
  provider: OAuthProvider;
  className?: string;
}) {
  if (provider === 'apple') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M16.365 1.43c0 1.14-.465 2.22-1.23 3.01-.81.84-2.145 1.485-3.285 1.395-.135-1.11.42-2.28 1.17-3.045.825-.84 2.205-1.455 3.345-1.36zm4.035 15.66c-.585 1.335-.87 1.935-1.62 3.12-1.05 1.635-2.535 3.675-4.38 3.69-1.635.015-2.055-1.065-4.275-1.05-2.22.015-2.685 1.065-4.32 1.05-1.845-.015-3.255-1.845-4.305-3.48C-1.425 15.96-.57 10.695 1.77 8.43c1.215-1.185 2.835-1.89 4.35-1.89 1.71 0 2.79 1.065 4.215 1.065 1.38 0 2.22-1.065 4.2-1.065 1.365 0 2.805.75 3.825 2.04-3.36 1.845-2.82 6.645.585 7.95-.225.555-.36.9-.545 1.56z" />
      </svg>
    );
  }

  if (provider === 'google') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M21.805 10.023H12v4.11h5.612c-.242 1.318-.98 2.434-2.092 3.182v2.646h3.384c1.98-1.824 3.12-4.51 3.12-7.697 0-.758-.068-1.488-.219-2.241z" />
        <path d="M12 22c2.815 0 5.176-.934 6.902-2.539l-3.384-2.646c-.934.626-2.128.997-3.518.997-2.705 0-4.996-1.826-5.814-4.28H2.69v2.73A10.42 10.42 0 0012 22z" />
        <path d="M6.186 13.532A6.245 6.245 0 015.86 11.5c0-.706.122-1.39.326-2.032V6.738H2.69A10.42 10.42 0 001.58 11.5c0 1.678.402 3.266 1.11 4.762l3.496-2.73z" />
        <path d="M12 5.188c1.53 0 2.904.527 3.986 1.56l2.99-2.99C17.17 2.075 14.81 1 12 1A10.42 10.42 0 002.69 6.738l3.496 2.73C7.004 7.014 9.295 5.188 12 5.188z" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16.92 5.25c-1.93 0-3.44 1.09-4.92 3.11-1.48-2.02-2.99-3.11-4.92-3.11C3.99 5.25 1.5 8.15 1.5 12.14c0 3.74 2.13 6.61 5.01 6.61 2.02 0 3.48-1.08 5.49-4.21 2.01 3.13 3.47 4.21 5.49 4.21 2.88 0 5.01-2.87 5.01-6.61 0-3.99-2.49-6.89-5.58-6.89zm-10.4 10.9c-1.45 0-2.52-1.66-2.52-4.01 0-2.52 1.24-4.3 2.95-4.3 1.23 0 2.34.88 3.63 2.92l.49.77-.52.84c-1.62 2.63-2.66 3.78-4.03 3.78zm10.96 0c-1.37 0-2.41-1.15-4.03-3.78l-.52-.84.49-.77c1.29-2.04 2.4-2.92 3.63-2.92 1.71 0 2.95 1.78 2.95 4.3 0 2.35-1.07 4.01-2.52 4.01z" />
    </svg>
  );
}

export function OAuthSetupModal({
  provider,
  onClose,
}: {
  provider: OAuthProviderMeta | null;
  onClose: () => void;
}) {
  const [copiedKey, setCopiedKey] = useState<'callback' | 'env' | null>(null);

  if (!provider) return null;

  const envSnippet = provider.requiredEnvVars
    .map((key) => `${key}=your_${key.toLowerCase()}_here`)
    .join('\n');

  const copyText = async (value: string, key: 'callback' | 'env') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked in sandbox; ignore silently
    }
  };

  return (
    <Modal
      id="oauth-setup-modal"
      open={Boolean(provider)}
      onClose={onClose}
      title={`Configure ${provider.label} OAuth`}
      subtitle={`OAUTH 2.0 / OIDC SETUP // ${provider.provider.toUpperCase()}`}
      footer={
        <Button fullWidth onClick={onClose}>
          Close Setup Guide
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="p-3 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[var(--h-gold)] shrink-0 mt-0.5" />
          <div className="text-xs text-[var(--h-ink-body)] leading-relaxed">
            <strong className="font-mono text-[10px] uppercase tracking-wider text-[var(--h-ink)] block mb-0.5">
              Credentials Not Configured Yet (HTTP 501)
            </strong>
            Add the environment keys below to <code className="font-mono text-[11px]">.env</code>{' '}
            and restart the Heracles API server to activate live {provider.label} sign-in.
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)]">
              CALLBACK URL
            </span>
            <button
              type="button"
              onClick={() => void copyText(provider.callbackUrl, 'callback')}
              className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[var(--h-accent)] hover:underline cursor-pointer"
            >
              {copiedKey === 'callback' ? (
                <>
                  <Check className="w-3 h-3" /> COPIED
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> COPY
                </>
              )}
            </button>
          </div>
          <div className="p-2.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[11px] text-[var(--h-ink)] break-all">
            {provider.callbackUrl}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[var(--h-accent)]" />
              REQUIRED .ENV KEYS
            </span>
            <button
              type="button"
              onClick={() => void copyText(envSnippet, 'env')}
              className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[var(--h-accent)] hover:underline cursor-pointer"
            >
              {copiedKey === 'env' ? (
                <>
                  <Check className="w-3 h-3" /> COPIED
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> COPY BLOCK
                </>
              )}
            </button>
          </div>
          <pre className="p-3 bg-[var(--h-band)] border border-[var(--h-rule-strong)] font-mono text-[11px] text-[var(--h-ink)] overflow-x-auto leading-relaxed">
            {envSnippet}
          </pre>
        </div>

        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] block">
            SCOPES & PROTOCOL NOTES
          </span>
          <div className="flex flex-wrap gap-1.5">
            {provider.scopes.map((scope) => (
              <span
                key={scope}
                className="px-2 py-0.5 bg-[var(--h-surface)] border border-[var(--h-rule)] font-mono text-[10px] uppercase text-[var(--h-ink-body)]"
              >
                {scope}
              </span>
            ))}
          </div>
          <p className="text-xs text-[var(--h-muted)] leading-relaxed pt-1">
            {provider.notes}
          </p>
        </div>
      </div>
    </Modal>
  );
}

export function AppleUnderConstructionModal({
  open,
  onClose,
  context = 'login',
}: {
  open: boolean;
  onClose: () => void;
  context?: 'login' | 'account';
}) {
  const isAccount = context === 'account';

  return (
    <Modal
      id="apple-under-construction-modal"
      open={open}
      onClose={onClose}
      title="Apple Sign-In Under Construction"
      subtitle="OLYMPUS WORKSHOP · FORGING IN PROGRESS"
      footer={
        <Button fullWidth onClick={onClose}>
          {isAccount ? 'Got It' : 'Got It — Try Another Method'}
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="border border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] overflow-hidden">
          <div className="apple-caution-tape w-full" aria-hidden="true" />
          <div className="p-4 flex items-start gap-3">
            <span className="h-10 w-10 shrink-0 border border-[var(--h-gold-border)] bg-[var(--h-surface)] flex items-center justify-center text-[var(--h-gold)]">
              <Construction className="w-5 h-5" />
            </span>
            <div className="space-y-1 min-w-0">
              <p className="font-condensed text-sm font-extrabold uppercase tracking-[0.08em] text-[var(--h-ink)] flex items-center gap-1.5">
                <Hammer className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
                Currently Under Construction
              </p>
              <p className="font-sans text-xs text-[var(--h-ink-body)] leading-relaxed">
                {isAccount
                  ? 'Linking your Apple ID is still being forged in the workshop. Your Champion account remains safe on your active sign-in methods.'
                  : 'Sign in with Apple is still being forged in the workshop. Please try another method for now!'}
              </p>
            </div>
          </div>
          <div className="apple-caution-tape w-full" aria-hidden="true" />
        </div>

        {!isAccount && (
          <div className="p-3 bg-[var(--h-surface)] border border-[var(--h-rule)] space-y-1.5">
            <span className="font-mono text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-[var(--h-accent)] block">
              AVAILABLE ENTRY METHODS
            </span>
            <p className="font-sans text-xs text-[var(--h-muted)] leading-relaxed">
              Use <strong className="text-[var(--h-ink)]">Google</strong>,{' '}
              <strong className="text-[var(--h-ink)]">Meta</strong>,{' '}
              <strong className="text-[var(--h-ink)]">Email &amp; Password</strong>,
              or jump right in with{' '}
              <strong className="text-[var(--h-ink)]">Continue as Guest</strong>.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
