import { CloudOff, RefreshCw } from 'lucide-react';
import type { UserAccount } from '../types/auth';
import type { AppTab } from '../types/fitness';
import { playForgeSound } from '../utils/forgeAudio';
import type { ThemeMode } from '../utils/theme';
import { HeraclesLogo } from './HeraclesLogo';
import { MeanderRule } from './MeanderRule';
import { ThemeModeSwitcher } from './ThemeModeSwitcher';
import { UserAvatar } from './UserAvatar';

interface AppHeaderProps {
  tab: AppTab;
  hasActiveWorkout: boolean;
  currentUser: UserAccount | null;
  themeMode: ThemeMode;
  isOnline: boolean;
  pendingCount: number;
  syncing: boolean;
  onGoHome: () => void;
  onOpenActiveWorkout: () => void;
  onChangeTheme: (mode: ThemeMode) => void;
  onOpenProfile: () => void;
  onRetrySync: () => void;
}

export function AppHeader({
  tab,
  hasActiveWorkout,
  currentUser,
  themeMode,
  isOnline,
  pendingCount,
  syncing,
  onGoHome,
  onOpenActiveWorkout,
  onChangeTheme,
  onOpenProfile,
  onRetrySync,
}: AppHeaderProps) {
  return (
    <>
      <div className="safe-x py-3 border-b border-[var(--h-rule-soft)] bg-[var(--h-surface)] flex items-center justify-between gap-2">
        <button
          id="brand-home-btn"
          type="button"
          onClick={onGoHome}
          aria-label="HERACLES Home"
          className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer active:scale-[0.98] transition-transform duration-150"
        >
          <span className="w-[34px] h-[34px] rounded-[22%] overflow-hidden border border-[var(--h-rule-strong)] group-hover:border-[var(--h-ink)]/50 transition-colors shrink-0 block">
            <HeraclesLogo size={34} framed />
          </span>
          <span className="font-display text-base sm:text-lg font-extrabold uppercase tracking-[0.06em] text-[var(--h-ink)] leading-none block truncate">
            HERACLES
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {(!isOnline || pendingCount > 0) && (
            <button
              id="header-sync-pill"
              type="button"
              onClick={() => {
                playForgeSound('ironTap');
                onRetrySync();
              }}
              title={
                !isOnline
                  ? 'Offline mode — changes queue safely on this device'
                  : `${pendingCount} queued update${pendingCount === 1 ? '' : 's'} — tap to sync`
              }
              className="h-7 inline-flex items-center gap-1 px-2.5 rounded-full bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] text-[var(--h-gold)] font-mono text-[10px] font-bold cursor-pointer active:scale-95 transition-transform shrink-0"
            >
              {syncing ? (
                <RefreshCw className="w-3 h-3 animate-spin" />
              ) : (
                <CloudOff className="w-3 h-3" />
              )}
              {pendingCount > 0 ? pendingCount : 'Off'}
            </button>
          )}
          {hasActiveWorkout && (
            <button
              type="button"
              onClick={onOpenActiveWorkout}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-full bg-[var(--h-accent)] text-[var(--h-accent-ink)] font-sans text-xs font-semibold cursor-pointer shrink-0 active:scale-95 transition-transform duration-150"
            >
              <span className="h-2 w-2 rounded-full bg-[var(--h-surface)] animate-pulse" />
              Live
            </button>
          )}
          <ThemeModeSwitcher mode={themeMode} onChange={onChangeTheme} />
          <button
            id="header-profile-avatar-btn"
            type="button"
            onClick={onOpenProfile}
            aria-label={
              currentUser
                ? `Open ${currentUser.displayName} account profile`
                : 'Sign in or create account'
            }
            title={
              currentUser
                ? `${currentUser.displayName} (@${currentUser.username})`
                : 'Sign In'
            }
            className="relative h-10 w-10 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform duration-150 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--h-accent)]"
          >
            {currentUser ? (
              <>
                <UserAvatar
                  src={currentUser.avatarUrl}
                  name={currentUser.displayName}
                  role={currentUser.role}
                  status={currentUser.status}
                  size={36}
                  ring={tab === 'agora'}
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 rounded-full bg-[var(--h-done-accent)] ring-2 ring-[var(--h-surface)]"
                />
              </>
            ) : (
              <span className="h-8 w-8 rounded-full border border-[var(--h-rule-strong)] bg-[var(--h-band)] font-sans text-[11px] font-bold text-[var(--h-ink)] flex items-center justify-center">
                In
              </span>
            )}
          </button>
        </div>
      </div>
      <MeanderRule pattern="wave" />
    </>
  );
}
