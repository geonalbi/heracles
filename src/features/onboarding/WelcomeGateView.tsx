import {
  ArrowLeft,
  ArrowRight,
  Award,
  Construction,
  Flame,
  LogIn,
  ScrollText,
  Shield,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import { HeraclesLogo } from '../../components/HeraclesLogo';
import { ThemeModeSwitcher } from '../../components/ThemeModeSwitcher';
import type {
  OAuthProviderMeta,
  SessionItem,
  UserAccount,
} from '../../types/auth';
import { playForgeSound } from '../../utils/forgeAudio';
import type { ThemeMode } from '../../utils/theme';
import { AuthView } from '../auth/AuthView';
import {
  AppleUnderConstructionModal,
  OAuthSetupModal,
  ProviderGlyph,
} from '../auth/OAuthBrandIcons';

interface WelcomeGateViewProps {
  providers: OAuthProviderMeta[];
  themeMode: ThemeMode;
  hasLocalGuestWorkout: boolean;
  bannerText?: string | null;
  onChangeTheme: (mode: ThemeMode) => void;
  onAuthenticated: (user: UserAccount, sessions: SessionItem[]) => void;
  onContinueAsGuest: () => void;
}

type GateScreen = 'menu' | 'login' | 'register';

const FEATURE_PILLARS = [
  { icon: Award, label: 'Live PR Medals' },
  { icon: Flame, label: '72h Recovery Map' },
  { icon: ScrollText, label: 'War Scrolls' },
  { icon: Sparkles, label: 'Stele Posters' },
] as const;

export function WelcomeGateView({
  providers,
  themeMode,
  hasLocalGuestWorkout,
  bannerText,
  onChangeTheme,
  onAuthenticated,
  onContinueAsGuest,
}: WelcomeGateViewProps) {
  const [screen, setScreen] = useState<GateScreen>('menu');
  const [setupModalProvider, setSetupModalProvider] =
    useState<OAuthProviderMeta | null>(null);
  const [appleConstructionOpen, setAppleConstructionOpen] = useState(false);

  const goTo = (next: GateScreen) => {
    playForgeSound('nav');
    setScreen(next);
  };

  const handleQuickOAuth = (prov: OAuthProviderMeta) => {
    playForgeSound('ironTap');
    if (prov.provider === 'apple' && !prov.configured) {
      setAppleConstructionOpen(true);
      return;
    }
    if (!prov.configured) {
      setSetupModalProvider(prov);
      return;
    }
    window.location.assign(`/api/auth/oauth/${prov.provider}/start`);
  };

  const quickProviders: OAuthProviderMeta[] =
    providers.length > 0
      ? providers
      : [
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
            notes: 'Sign in with Apple OIDC.',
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
    <div
      id="welcome-gate-view"
      className="min-h-dvh bg-[var(--h-outer)] flex justify-center"
    >
      <div className="w-full max-w-lg min-h-dvh bg-[var(--h-canvas)] flex flex-col border-x border-[var(--h-rule)] relative overflow-x-clip">
        {/* Top Brand & Theme Bar */}
        <header className="safe-x py-3 bg-[var(--h-surface)] border-b border-[var(--h-rule)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-[22.5%] overflow-hidden border border-[var(--h-rule-strong)] shrink-0 block">
              <HeraclesLogo size={32} framed />
            </span>
            <span className="font-display text-sm font-extrabold uppercase tracking-[0.12em] text-[var(--h-ink)] block truncate">
              HERACLES
            </span>
          </div>

          <ThemeModeSwitcher mode={themeMode} onChange={onChangeTheme} />
        </header>

        {bannerText && (
          <div className="safe-x pt-3">
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[var(--h-accent-soft)] border border-[var(--h-accent)]/30 font-sans text-[12px] text-[var(--h-ink)]"
            >
              {bannerText}
            </div>
          </div>
        )}

        {screen === 'menu' ? (
          <main
            key="gate-menu"
            className="flex-1 safe-x py-6 flex flex-col justify-between gap-6 animate-step-in"
          >
            {/* Hero Emblem & Editorial Pitch */}
            <section className="text-center space-y-5 pt-2">
              <div className="relative mx-auto w-28 h-28 flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full border border-dashed border-[var(--h-gold)]/55 animate-forge-ring"
                />
                <div
                  aria-hidden="true"
                  className="absolute -inset-2 rounded-full animate-forge-glow"
                  style={{
                    background:
                      'radial-gradient(circle, var(--h-accent-soft) 0%, transparent 70%)',
                  }}
                />
                <span className="relative w-20 h-20 rounded-[22.5%] overflow-hidden border-2 border-[var(--h-rule-strong)] shadow-lg shadow-black/20 block">
                  <HeraclesLogo size={80} framed mood="wink" />
                </span>
              </div>

              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-full bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] font-sans text-[11px] font-semibold text-[var(--h-gold)]">
                  Gate of Olympus
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] text-[var(--h-ink)] leading-[1.1]">
                  Forge Your XII Labours
                </h1>
                <p className="font-sans text-[13px] text-[var(--h-muted)] leading-relaxed max-w-sm mx-auto">
                  Carve every set into marble, hunt live PR medals, track 72h
                  recovery integrity, and earn mythic Champion epithets.
                </p>
              </div>

              {/* 4 Pillar Badges */}
              <div className="grid grid-cols-2 gap-2 text-left pt-1">
                {FEATURE_PILLARS.map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="px-3.5 py-2.5 rounded-xl bg-[var(--h-surface)] border border-[var(--h-rule)] flex items-center gap-2"
                  >
                    <Icon className="w-4 h-4 text-[var(--h-accent)] shrink-0" />
                    <span className="font-sans text-[12px] font-semibold text-[var(--h-ink)] truncate">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Main Menu Action Stack */}
            <section className="space-y-4">
              <div className="h-meander-box rounded-2xl bg-[var(--h-surface)] border border-[var(--h-rule)] p-5 pt-6 pb-6 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-[12px] font-semibold text-[var(--h-ink)]">
                    Choose your entry
                  </span>
                  <span className="font-sans text-[11px] text-[var(--h-faint)]">
                    Cloud synced
                  </span>
                </div>

                <Button
                  id="welcome-create-account-btn"
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => goTo('register')}
                >
                  <UserPlus className="w-4 h-4 shrink-0" />
                  Create Champion Account
                  <ArrowRight className="w-4 h-4 shrink-0 ml-auto" />
                </Button>

                <Button
                  id="welcome-sign-in-btn"
                  variant="secondary"
                  shape="meander"
                  size="lg"
                  fullWidth
                  onClick={() => goTo('login')}
                >
                  <LogIn className="w-4 h-4 shrink-0 text-[var(--h-accent)]" />
                  Sign In to Existing Account
                </Button>

                {/* Quick OAuth Row */}
                <div className="pt-3 border-t border-[var(--h-rule-soft)] space-y-2.5">
                  <span className="block text-center font-sans text-[11px] font-medium text-[var(--h-muted)]">
                    Or continue with
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {quickProviders.map((prov) => {
                      const isAppleUnderConstruction =
                        prov.provider === 'apple' && !prov.configured;
                      if (isAppleUnderConstruction) {
                        return (
                          <button
                            key={prov.provider}
                            id={`welcome-oauth-${prov.provider}`}
                            type="button"
                            onClick={() => handleQuickOAuth(prov)}
                            aria-label="Apple sign-in under construction"
                            className="apple-construction-btn min-h-11 rounded-xl overflow-hidden border active:scale-95 transition-all flex flex-col items-stretch justify-between cursor-pointer group"
                          >
                            <span
                              className="apple-caution-tape w-full block"
                              aria-hidden="true"
                            />
                            <span className="px-1.5 py-1 flex items-center justify-center gap-1">
                              <ProviderGlyph
                                provider={prov.provider}
                                className="w-3.5 h-3.5 shrink-0 text-[var(--h-muted)] opacity-75"
                              />
                              <span className="font-sans text-[11px] font-semibold text-[var(--h-muted)] line-through decoration-[var(--h-gold)]">
                                {prov.label}
                              </span>
                            </span>
                            <span className="px-1 pb-1 inline-flex items-center justify-center gap-0.5 font-sans text-[9px] font-semibold text-[var(--h-gold)]">
                              <Construction className="w-2.5 h-2.5 shrink-0" />
                              Soon
                            </span>
                          </button>
                        );
                      }

                      const isMetaTestersOnly =
                        prov.provider === 'meta' && prov.configured;

                      return (
                        <button
                          key={prov.provider}
                          id={`welcome-oauth-${prov.provider}`}
                          type="button"
                          onClick={() => handleQuickOAuth(prov)}
                          title={
                            isMetaTestersOnly
                              ? 'Meta login is currently limited to invited Meta Developer testers'
                              : undefined
                          }
                          className="min-h-11 px-2 py-1.5 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule-strong)] hover:border-[var(--h-ink)] active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                        >
                          <span className="inline-flex items-center justify-center gap-1.5">
                            <ProviderGlyph
                              provider={prov.provider}
                              className="w-4 h-4 shrink-0"
                            />
                            <span className="font-sans text-[12px] font-semibold text-[var(--h-ink)]">
                              {prov.label}
                            </span>
                          </span>
                          {isMetaTestersOnly && (
                            <span className="font-sans text-[9px] font-semibold text-[var(--h-gold)] leading-none">
                              Testers only
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {quickProviders.some(
                    (p) => p.provider === 'meta' && p.configured,
                  ) && (
                    <p
                      id="welcome-meta-tester-disclaimer"
                      className="font-sans text-[11px] text-[var(--h-muted)] text-center leading-snug pt-0.5"
                    >
                      Meta sign-in is currently limited to{' '}
                      <strong className="text-[var(--h-ink)]">
                        invited Meta Dev testers
                      </strong>
                      . Public Champions: use Google or Email.
                    </p>
                  )}
                </div>
              </div>

              {/* Frictionless Guest Option */}
              <div className="text-center space-y-2 pb-2">
                <button
                  id="welcome-guest-btn"
                  type="button"
                  onClick={() => {
                    playForgeSound('nav');
                    onContinueAsGuest();
                  }}
                  className="min-h-10 px-4 py-2 font-sans text-[13px] font-semibold text-[var(--h-muted)] hover:text-[var(--h-ink)] underline underline-offset-4 cursor-pointer"
                >
                  {hasLocalGuestWorkout
                    ? 'Resume Active Guest Labour (Local)'
                    : 'Continue as Guest (Local Ledger)'}
                </button>
                <p className="font-sans text-[11px] text-[var(--h-faint)] flex items-center justify-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
                  New Champions get a 60-second setup for stats, goals &amp;
                  mythic titles
                </p>
              </div>
            </section>
          </main>
        ) : (
          <main
            key={`gate-${screen}`}
            className="flex-1 flex flex-col animate-step-in pb-6"
          >
            <div className="safe-x pt-4 pb-1 flex items-center justify-between gap-2">
              <button
                id="welcome-back-to-menu-btn"
                type="button"
                onClick={() => goTo('menu')}
                className="min-h-9 px-3 rounded-full border border-[var(--h-rule-strong)] bg-[var(--h-surface)] hover:border-[var(--h-ink)] font-sans text-[12px] font-semibold text-[var(--h-ink)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[var(--h-accent)]" />
                Back
              </button>
              <span className="font-sans text-[12px] font-medium text-[var(--h-muted)]">
                {screen === 'register' ? 'Create credentials' : 'Welcome back'}
              </span>
            </div>

            <AuthView
              key={screen}
              providers={providers}
              initialMode={screen}
              streamlinedRegister
              onAuthenticated={onAuthenticated}
            />
          </main>
        )}

        <OAuthSetupModal
          provider={setupModalProvider}
          onClose={() => setSetupModalProvider(null)}
        />

        <AppleUnderConstructionModal
          open={appleConstructionOpen}
          onClose={() => setAppleConstructionOpen(false)}
        />
      </div>
    </div>
  );
}
