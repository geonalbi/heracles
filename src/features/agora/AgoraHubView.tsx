import { Database, Users } from 'lucide-react';
import { AspisShieldIcon } from '../../components/HeraclesIcons';
import type {
  AgoraSubTab,
  OAuthProviderMeta,
  PantheonReactionItem,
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
  reactions?: PantheonReactionItem[];
  unseenReactionsCount?: number;
  onMarkReactionsSeen?: () => Promise<void>;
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
  reactions = [],
  unseenReactionsCount = 0,
  onMarkReactionsSeen,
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
      {/* Clean Segmented Sub-Navigation (Oracle is Admin-Only) */}
      <div className="px-4 py-3 border-b border-[var(--h-rule-soft)] bg-[var(--h-surface)]">
        <div
          className={[
            'grid gap-1 bg-[var(--h-band)] border border-[var(--h-rule)] rounded-xl p-1',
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
              'py-2 px-2 rounded-lg font-sans text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5',
              effectiveSubTab === 'account'
                ? 'bg-[var(--h-surface)] text-[var(--h-ink)] shadow-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            <AspisShieldIcon className="w-3.5 h-3.5 shrink-0" />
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
              'py-2 px-2 rounded-lg font-sans text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5',
              effectiveSubTab === 'pantheon'
                ? 'bg-[var(--h-surface)] text-[var(--h-ink)] shadow-sm'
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
                'py-2 px-2 rounded-lg font-sans text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5',
                effectiveSubTab === 'oracle'
                  ? 'bg-[var(--h-surface)] text-[var(--h-ink)] shadow-sm'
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
          reactions={reactions}
          unseenReactionsCount={unseenReactionsCount}
          onMarkReactionsSeen={onMarkReactionsSeen}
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
