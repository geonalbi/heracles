import {
  Construction,
  ExternalLink,
  Eye,
  EyeOff,
  LogIn,
  Shield,
  UserPlus,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiRequestError, heraclesApi } from '../../api/heraclesApi';
import { Button } from '../../components/Button';
import {
  HeraclesSelect,
  type SelectOption,
} from '../../components/HeraclesSelect';
import { Modal } from '../../components/Modal';
import type {
  ExperienceLevel,
  OAuthProviderMeta,
  PrimaryGoal,
  SessionItem,
  UnitPreference,
  UserAccount,
} from '../../types/auth';
import {
  AppleUnderConstructionModal,
  OAuthSetupModal,
  ProviderGlyph,
} from './OAuthBrandIcons';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

const UNIT_OPTIONS: readonly SelectOption<UnitPreference>[] = [
  { value: 'kg', label: 'KG' },
  { value: 'lb', label: 'LB' },
];

const EXPERIENCE_OPTIONS: readonly SelectOption<ExperienceLevel>[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const GOAL_OPTIONS: readonly SelectOption<PrimaryGoal>[] = [
  { value: 'strength', label: 'Strength' },
  { value: 'hypertrophy', label: 'Hypertrophy' },
  { value: 'powerlifting', label: 'Powerlifting' },
  { value: 'general', label: 'General' },
];

interface AuthViewProps {
  providers: OAuthProviderMeta[];
  onAuthenticated: (user: UserAccount, sessions: SessionItem[]) => void;
  initialMode?: 'login' | 'register';
  streamlinedRegister?: boolean;
  hideHeroHeader?: boolean;
}

export function AuthView({
  providers,
  onAuthenticated,
  initialMode = 'login',
  streamlinedRegister = false,
  hideHeroHeader = false,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [setupModalProvider, setSetupModalProvider] =
    useState<OAuthProviderMeta | null>(null);

  // Shared / Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration-only state
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [unitPreference, setUnitPreference] = useState<UnitPreference>('kg');
  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceLevel>('intermediate');
  const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoal>('strength');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [iframeLaunch, setIframeLaunch] = useState<{
    provider: OAuthProviderMeta;
    redirectUrl: string;
  } | null>(null);
  const [oauthBusy, setOAuthBusy] = useState<string | null>(null);
  const [appleConstructionOpen, setAppleConstructionOpen] = useState(false);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setFormError(null);
    setFieldErrors({});
  };

  const handleOAuthClick = async (provider: OAuthProviderMeta) => {
    if (provider.provider === 'apple' && !provider.configured) {
      setAppleConstructionOpen(true);
      return;
    }
    if (!provider.configured) {
      setSetupModalProvider(provider);
      return;
    }

    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    if (!inIframe) {
      window.location.assign(`/api/auth/oauth/${provider.provider}/start`);
      return;
    }

    setOAuthBusy(provider.provider);
    setFormError(null);
    try {
      const res = await fetch(
        `/api/auth/oauth/${provider.provider}/start?format=json`,
        { credentials: 'include', headers: { accept: 'application/json' } },
      );
      const data = (await res.json()) as {
        redirectUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.redirectUrl) {
        setFormError(data.error || `Could not start ${provider.label} OAuth.`);
        return;
      }
      setIframeLaunch({ provider, redirectUrl: data.redirectUrl });
    } catch {
      setFormError(`Could not reach ${provider.label} OAuth start endpoint.`);
    } finally {
      setOAuthBusy(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (mode === 'register') {
      const localErrors: Record<string, string> = {};
      if (displayName.trim().length < 2) {
        localErrors.displayName = 'Display name must be at least 2 characters.';
      }
      if (!/^[a-z0-9._-]{3,24}$/.test(username.trim().toLowerCase())) {
        localErrors.username =
          '3–24 chars: lowercase letters, numbers, ".", "_", "-".';
      }
      if (!email.includes('@')) {
        localErrors.email = 'Enter a valid email address.';
      }
      if (
        password.length < 8 ||
        !/[A-Za-z]/.test(password) ||
        !/[0-9]/.test(password)
      ) {
        localErrors.password =
          'Minimum 8 characters with at least one letter and one number.';
      }
      if (Object.keys(localErrors).length > 0) {
        setFieldErrors(localErrors);
        setFormError(Object.values(localErrors)[0]);
        return;
      }
    }

    setSubmitting(true);
    try {
      const res =
        mode === 'login'
          ? await heraclesApi.login({ email: email.trim(), password })
          : await heraclesApi.register({
              email: email.trim(),
              username: username.trim().toLowerCase(),
              displayName: displayName.trim(),
              password,
              unitPreference,
              experienceLevel,
              primaryGoal,
            });
      onAuthenticated(res.user, res.sessions);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setFormError(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setFormError('Could not reach Heracles authentication server.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const providerList: OAuthProviderMeta[] =
    providers.length > 0
      ? providers
      : [
          {
            provider: 'apple',
            label: 'Apple',
            configured: false,
            callbackUrl: `${window.location.origin}/api/auth/oauth/apple/callback`,
            scopes: ['name', 'email'],
            requiredEnvVars: [
              'APPLE_CLIENT_ID',
              'APPLE_TEAM_ID',
              'APPLE_KEY_ID',
              'APPLE_PRIVATE_KEY',
            ],
            missingEnvVars: [
              'APPLE_CLIENT_ID',
              'APPLE_TEAM_ID',
              'APPLE_KEY_ID',
              'APPLE_PRIVATE_KEY',
            ],
            notes: 'Sign in with Apple OIDC (form_post + ES256 client secret).',
          },
          {
            provider: 'google',
            label: 'Google',
            configured: false,
            callbackUrl: `${window.location.origin}/api/auth/oauth/google/callback`,
            scopes: ['openid', 'email', 'profile'],
            requiredEnvVars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
            missingEnvVars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
            notes: 'Google OAuth 2.0 + OIDC with PKCE S256.',
          },
          {
            provider: 'meta',
            label: 'Meta',
            configured: false,
            callbackUrl: `${window.location.origin}/api/auth/oauth/meta/callback`,
            scopes: ['email', 'public_profile'],
            requiredEnvVars: ['META_APP_ID', 'META_APP_SECRET'],
            missingEnvVars: ['META_APP_ID', 'META_APP_SECRET'],
            notes: 'Meta / Facebook OAuth 2.0.',
          },
        ];

  return (
    <div className="px-4 py-5 space-y-5">
      {/* Hero Banner */}
      {!hideHeroHeader && (
        <section className="bg-[var(--h-surface)] border border-[var(--h-rule-strong)] border-l-4 border-l-[var(--h-accent)] p-4">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--h-accent)] block">
            GATE OF OLYMPUS // AUTHENTICATION
          </span>
          <h2 className="font-display text-xl font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] mt-1">
            {mode === 'login' ? 'Enter Your Ledger' : 'Inscribe New Champion'}
          </h2>
          <p className="font-mono text-[11px] text-[var(--h-muted)] mt-1 leading-relaxed">
            {mode === 'login'
              ? 'Sign in to sync your personal labours, Champion profile, and session security.'
              : 'Forge a Heracles Champion identity with scrypt-protected credentials and personal training telemetry.'}
          </p>
        </section>
      )}

      {/* Tabbed Mode Switcher */}
      <div className="grid grid-cols-2 border border-[var(--h-rule-strong)] bg-[var(--h-band)] p-1 gap-1">
        <button
          id="auth-tab-login"
          type="button"
          onClick={() => switchMode('login')}
          className={[
            'py-2.5 font-condensed text-sm font-extrabold uppercase tracking-[0.14em] transition-colors cursor-pointer flex items-center justify-center gap-1.5',
            mode === 'login'
              ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
              : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
          ].join(' ')}
        >
          <LogIn className="w-3.5 h-3.5" />
          Sign In
        </button>
        <button
          id="auth-tab-register"
          type="button"
          onClick={() => switchMode('register')}
          className={[
            'py-2.5 font-condensed text-sm font-extrabold uppercase tracking-[0.14em] transition-colors cursor-pointer flex items-center justify-center gap-1.5',
            mode === 'register'
              ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
              : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
          ].join(' ')}
        >
          <UserPlus className="w-3.5 h-3.5" />
          Create Account
        </button>
      </div>

      {/* OAuth 2.0 / OIDC Providers */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)]">
            FEDERATED SIGN-IN (OAUTH / OIDC)
          </span>
          <span className="font-mono text-[9px] uppercase text-[var(--h-faint)]">
            TAP FOR FLOW OR SETUP
          </span>
        </div>

        <div className="space-y-2">
          {providerList.map((prov) => {
            const isAppleUnderConstruction =
              prov.provider === 'apple' && !prov.configured;
            if (isAppleUnderConstruction) {
              return (
                <button
                  key={prov.provider}
                  id={`oauth-btn-${prov.provider}`}
                  type="button"
                  onClick={() => void handleOAuthClick(prov)}
                  aria-label="Continue with Apple — under construction"
                  className="apple-construction-btn w-full border transition-all active:scale-[0.99] cursor-pointer text-left"
                >
                  <span
                    className="apple-caution-tape w-full block"
                    aria-hidden="true"
                  />
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2.5 font-condensed text-sm font-bold uppercase tracking-[0.1em] text-[var(--h-muted)]">
                      <ProviderGlyph
                        provider={prov.provider}
                        className="w-4 h-4 shrink-0 opacity-75"
                      />
                      <span className="line-through decoration-[var(--h-gold)]">
                        Continue with {prov.label}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[8.5px] font-extrabold uppercase tracking-wider border bg-[var(--h-gold-bg)] border-[var(--h-gold-border)] text-[var(--h-gold)] shrink-0">
                      <Construction className="w-3 h-3 shrink-0" />
                      UNDER CONSTRUCTION
                    </span>
                  </div>
                </button>
              );
            }

            const isMetaTestersOnly =
              prov.provider === 'meta' && prov.configured;

            return (
              <button
                key={prov.provider}
                id={`oauth-btn-${prov.provider}`}
                type="button"
                disabled={oauthBusy === prov.provider}
                onClick={() => void handleOAuthClick(prov)}
                className="w-full min-h-11 px-3.5 py-2.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] hover:border-[var(--h-ink)] hover:bg-[var(--h-hover)] transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60 text-left"
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <ProviderGlyph provider={prov.provider} className="w-4 h-4 shrink-0" />
                  <span className="min-w-0">
                    <span className="font-condensed text-sm font-bold uppercase tracking-[0.1em] text-[var(--h-ink)] block">
                      {oauthBusy === prov.provider
                        ? `Starting ${prov.label}...`
                        : `Continue with ${prov.label}`}
                    </span>
                    {isMetaTestersOnly && (
                      <span className="font-sans text-[11px] text-[var(--h-muted)] block leading-tight">
                        Invited Meta Dev testers only — others use Google or Email
                      </span>
                    )}
                  </span>
                </span>
                <span
                  className={[
                    'px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-wider border shrink-0',
                    isMetaTestersOnly
                      ? 'bg-[var(--h-gold-bg)] border-[var(--h-gold-border)] text-[var(--h-gold)]'
                      : prov.configured
                        ? 'bg-[var(--h-done-bg)] border-[var(--h-done-border)] text-[var(--h-done-text)]'
                        : 'bg-[var(--h-band)] border-[var(--h-rule-strong)] text-[var(--h-muted)]',
                  ].join(' ')}
                >
                  {isMetaTestersOnly
                    ? 'TESTERS ONLY'
                    : prov.configured
                      ? 'READY'
                      : 'SETUP'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Rule Divider */}
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-[var(--h-rule)]" />
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--h-faint)]">
          OR EMAIL CREDENTIALS
        </span>
        <span className="h-px flex-1 bg-[var(--h-rule)]" />
      </div>

      {/* Email / Password Form */}
      <form
        id="heracles-auth-form"
        onSubmit={handleSubmit}
        className="space-y-3.5 bg-[var(--h-surface)] border border-[var(--h-rule)] p-4"
        noValidate
      >
        {formError && (
          <div
            role="alert"
            className="px-3 py-2.5 bg-[var(--h-accent-soft)] border-l-4 border-l-[var(--h-accent)] font-mono text-[11px] text-[var(--h-ink)]"
          >
            {formError}
          </div>
        )}

        {mode === 'register' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="auth-display-name"
                className="block font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
              >
                DISPLAY NAME *
              </label>
              <input
                id="auth-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Perseus of Argos"
                maxLength={60}
                className="w-full h-11 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
              />
              {fieldErrors.displayName && (
                <p className="font-mono text-[10px] text-[var(--h-accent)] mt-1">
                  {fieldErrors.displayName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-username"
                className="block font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
              >
                HANDLE (@USERNAME) *
              </label>
              <input
                id="auth-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                placeholder="e.g., perseus.lifts"
                maxLength={24}
                className="w-full h-11 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
              />
              {fieldErrors.username && (
                <p className="font-mono text-[10px] text-[var(--h-accent)] mt-1">
                  {fieldErrors.username}
                </p>
              )}
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
          >
            EMAIL ADDRESS *
          </label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="champion@olympus.gym"
            className="w-full h-11 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
          />
          {fieldErrors.email && (
            <p className="font-mono text-[10px] text-[var(--h-accent)] mt-1">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
          >
            PASSWORD *
          </label>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                mode === 'login'
                  ? 'Enter your password'
                  : 'Min 8 chars, 1 letter & 1 number'
              }
              className="w-full h-11 pl-3 pr-11 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-ink)] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="font-mono text-[10px] text-[var(--h-accent)] mt-1">
              {fieldErrors.password}
            </p>
          )}
          {mode === 'register' && <PasswordStrengthMeter password={password} />}
        </div>

        {mode === 'register' && !streamlinedRegister && (
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div>
              <label
                htmlFor="auth-unit"
                className="block font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--h-muted)] mb-1"
              >
                UNITS
              </label>
              <HeraclesSelect
                id="auth-unit"
                value={unitPreference}
                onChange={setUnitPreference}
                options={UNIT_OPTIONS}
                ariaLabel="Unit preference"
                presentation="rollout"
              />
            </div>
            <div>
              <label
                htmlFor="auth-level"
                className="block font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--h-muted)] mb-1"
              >
                EXPERIENCE
              </label>
              <HeraclesSelect
                id="auth-level"
                value={experienceLevel}
                onChange={setExperienceLevel}
                options={EXPERIENCE_OPTIONS}
                ariaLabel="Experience level"
                presentation="rollout"
              />
            </div>
            <div>
              <label
                htmlFor="auth-goal"
                className="block font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--h-muted)] mb-1"
              >
                GOAL
              </label>
              <HeraclesSelect
                id="auth-goal"
                value={primaryGoal}
                onChange={setPrimaryGoal}
                options={GOAL_OPTIONS}
                ariaLabel="Primary goal"
                presentation="rollout"
              />
            </div>
          </div>
        )}

        {mode === 'register' && streamlinedRegister && (
          <p className="font-mono text-[10px] text-[var(--h-gold)] bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] px-3 py-2">
            NEXT STEP: Set your gender title style, body stats, units &amp;
            training goals.
          </p>
        )}

        <Button
          id="auth-submit-btn"
          type="submit"
          size="lg"
          fullWidth
          disabled={submitting}
        >
          {submitting
            ? mode === 'login'
              ? 'Verifying...'
              : 'Forging Account...'
            : mode === 'login'
              ? 'Sign In to Heracles'
              : streamlinedRegister
                ? 'Continue to Champion Setup'
                : 'Create Heracles Account'}
        </Button>

        <p className="font-mono text-[10px] text-[var(--h-muted)] flex items-center gap-1.5 pt-0.5">
          <Shield className="w-3.5 h-3.5 text-[var(--h-accent)] shrink-0" />
          HttpOnly session cookie · scrypt salted hash · rate-limited login
        </p>
      </form>

      <OAuthSetupModal
        provider={setupModalProvider}
        onClose={() => setSetupModalProvider(null)}
      />

      <AppleUnderConstructionModal
        open={appleConstructionOpen}
        onClose={() => setAppleConstructionOpen(false)}
      />

      <Modal
        id="oauth-iframe-modal"
        open={Boolean(iframeLaunch)}
        onClose={() => setIframeLaunch(null)}
        title={
          iframeLaunch
            ? `${iframeLaunch.provider.label} OAuth Ready`
            : 'OAuth Ready'
        }
        subtitle="EMBEDDED PREVIEW NOTICE // TOP-LEVEL WINDOW REQUIRED"
        footer={
          iframeLaunch && (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setIframeLaunch(null)}
              >
                Close
              </Button>
              <a
                href={iframeLaunch.redirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-11 px-4 bg-[var(--h-accent)] text-[var(--h-accent-ink)] hover:bg-[var(--h-accent-hover)] font-condensed text-sm font-bold uppercase tracking-[0.12em] chamfer-sm"
              >
                <ExternalLink className="w-4 h-4" />
                Open {iframeLaunch.provider.label}
              </a>
            </div>
          )
        }
      >
        {iframeLaunch && (
          <div className="space-y-3.5 text-xs text-[var(--h-ink-body)] leading-relaxed">
            <div className="p-3 bg-[var(--h-done-bg)] border border-[var(--h-done-border)] font-mono text-[10px] text-[var(--h-done-text)]">
              PKCE S256 state generated and saved in SQLite (oauth_states). Your{' '}
              {iframeLaunch.provider.label} credentials are active!
            </div>
            <p>
              <strong>Why it didn&apos;t redirect inside this preview:</strong>{' '}
              {iframeLaunch.provider.label} blocks loading its login screen
              inside embedded iframes (<code className="font-mono">X-Frame-Options: DENY</code>).
            </p>
            <p>
              When Heracles runs in a normal browser tab on your own machine or
              a deployed HTTPS domain, clicking{' '}
              <strong>Continue with {iframeLaunch.provider.label}</strong>{' '}
              redirects straight to {iframeLaunch.provider.label} and returns
              you signed in automatically.
            </p>
            <div>
              <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] block mb-1">
                CALLBACK TARGET
              </span>
              <div className="p-2 bg-[var(--h-surface)] border border-[var(--h-rule)] font-mono text-[10px] text-[var(--h-ink)] break-all">
                {iframeLaunch.provider.callbackUrl}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
