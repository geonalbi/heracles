import { Database, ShieldCheck, Users } from 'lucide-react';
import type {
  AgoraSubTab,
  OAuthProviderMeta,
  SessionItem,
  SystemStats,
  UserAccount,
} from '../../types/auth';
import type { WorkoutSession } from '../../types/fitness';
import { playForgeSound } from '../../utils/forgeAudio';
import { MyAccountView } from '../account/MyAccountView';
import { AuthView } from '../auth/AuthView';
import { SystemStatusView } from '../system/SystemStatusView';
import { UserCatalogView } from '../users/UserCatalogView';

interface AgoraHubViewProps {
  subTab: AgoraSubTab;
  onSubTabChange: (next: AgoraSubTab) => void;
  currentUser: UserAccount | null;
  completedWorkouts: WorkoutSession[];
  sessions: SessionItem[];
  providers: OAuthProviderMeta[];
  systemStats: SystemStats | null;
  statsLoading: boolean;
  mythicAiConfigured: boolean;
  onAuthenticated: (user: UserAccount, sessions: SessionItem[]) => void;
  onUserUpdated: (user: UserAccount) => void;
  onSessionsUpdated: (sessions: SessionItem[]) => void;
  onLoggedOut: () => void;
  onRefreshStats: () => void;
}

export function AgoraHubView({
  subTab,
  onSubTabChange,
  currentUser,
  completedWorkouts,
  sessions,
  providers,
  systemStats,
  statsLoading,
  mythicAiConfigured,
  onAuthenticated,
  onUserUpdated,
  onSessionsUpdated,
  onLoggedOut,
  onRefreshStats,
}: AgoraHubViewProps) {
  // Unauthenticated guests only see the Sign In / Create Account gate
  if (!currentUser) {
    return (
      <AuthView
        providers={providers}
        onAuthenticated={onAuthenticated}
      />
    );
  }

  const isAdmin = currentUser.role === 'admin';
  const effectiveSubTab: AgoraSubTab =
    subTab === 'oracle' && !isAdmin ? 'account' : subTab;

  return (
    <div>
      {/* Crisp Sub-Navigation (Oracle / OAuth & DB is Admin-Only) */}
      <div className="px-4 py-2.5 border-b border-[var(--h-rule)] bg-[var(--h-band)]">
        <div
          className={[
            'grid gap-1 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] p-1',
            isAdmin ? 'grid-cols-3' : 'grid-cols-2',
          ].join(' ')}
        >
          <button
            id="agora-subtab-account"
            type="button"
            onClick={() => {
              playForgeSound('nav');
              onSubTabChange('account');
            }}
            className={[
              'py-2 px-1 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] transition-colors cursor-pointer flex items-center justify-center gap-1',
              effectiveSubTab === 'account'
                ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            Profile
          </button>

          <button
            id="agora-subtab-pantheon"
            type="button"
            onClick={() => {
              playForgeSound('nav');
              onSubTabChange('pantheon');
            }}
            className={[
              'py-2 px-1 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] transition-colors cursor-pointer flex items-center justify-center gap-1',
              effectiveSubTab === 'pantheon'
                ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            Pantheon
          </button>

          {isAdmin && (
            <button
              id="agora-subtab-oracle"
              type="button"
              onClick={() => {
                playForgeSound('nav');
                onSubTabChange('oracle');
                onRefreshStats();
              }}
              className={[
                'py-2 px-1 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] transition-colors cursor-pointer flex items-center justify-center gap-1',
                effectiveSubTab === 'oracle'
                  ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
                  : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
              ].join(' ')}
            >
              <Database className="w-3.5 h-3.5 shrink-0" />
              Oracle
            </button>
          )}
        </div>
      </div>

      {effectiveSubTab === 'account' ? (
        <MyAccountView
          key={currentUser.id}
          user={currentUser}
          completedWorkouts={completedWorkouts}
          sessions={sessions}
          providers={providers}
          mythicAiConfigured={mythicAiConfigured}
          onUserUpdated={onUserUpdated}
          onSessionsUpdated={onSessionsUpdated}
          onLoggedOut={onLoggedOut}
        />
      ) : effectiveSubTab === 'pantheon' ? (
        <UserCatalogView
          currentUser={currentUser}
          onUsersMutated={onRefreshStats}
        />
      ) : (
        <SystemStatusView
          stats={systemStats}
          loading={statsLoading}
          onRefresh={onRefreshStats}
        />
      )}
    </div>
  );
}
