import {
  ChevronRight,
  Crown,
  ExternalLink,
  Globe,
  KeyRound,
  Link2,
  Lock,
  Mail,
  MapPin,
  Plus,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiRequestError, heraclesApi } from '../../api/heraclesApi';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import {
  HeraclesSelect,
  type SelectOption,
} from '../../components/HeraclesSelect';
import { Modal } from '../../components/Modal';
import { OlympianRankBadge } from '../../components/OlympianRankBadge';
import { PantheonReactionsInbox } from '../../components/PantheonReactionsInbox';
import { PolisLeaderboardCard } from '../../components/PolisLeaderboardCard';
import { PolisBadge } from '../../components/PolisMark';
import { SocialBrandIcon } from '../../components/SocialBrandIcon';
import { UserAvatar } from '../../components/UserAvatar';
import type {
  ExperienceLevel,
  LifterProgressSummary,
  PantheonReactionItem,
  PrimaryGoal,
  ProfileVisibility,
  UnitPreference,
  UserAccount,
  UserRole,
  UserStatus,
} from '../../types/auth';
import {
  formatChampionRole,
  formatHeightCm,
  getPopulatedSocials,
  parseHobbiesList,
} from '../../utils/championProfile';
import { getQuickChampionTitleFromMuscle } from '../../utils/mythicTitles';
import { formatVolume, formatWorkoutDate } from '../../utils/workoutMath';

const ROLE_FILTER_OPTIONS: readonly SelectOption<string>[] = [
  { value: 'all', label: 'All Roles' },
  { value: 'admin', label: 'Admin' },
  { value: 'coach', label: 'Coach' },
  { value: 'member', label: 'Champion' },
];

const GOAL_FILTER_OPTIONS: readonly SelectOption<string>[] = [
  { value: 'all', label: 'All Goals' },
  { value: 'strength', label: 'Strength' },
  { value: 'hypertrophy', label: 'Hypertrophy' },
  { value: 'powerlifting', label: 'Powerlifting' },
  { value: 'general', label: 'General' },
];

const PROVIDER_FILTER_OPTIONS: readonly SelectOption<string>[] = [
  { value: 'all', label: 'All Providers' },
  { value: 'email', label: 'Email / Password' },
  { value: 'apple', label: 'Apple' },
  { value: 'google', label: 'Google' },
  { value: 'meta', label: 'Meta' },
];

const SORT_OPTIONS: readonly SelectOption<'newest' | 'active' | 'name'>[] = [
  { value: 'newest', label: 'Sort: Newest' },
  { value: 'active', label: 'Sort: Last Active' },
  { value: 'name', label: 'Sort: Name A-Z' },
];

const ROLE_OPTIONS: readonly SelectOption<UserRole>[] = [
  { value: 'member', label: 'Champion' },
  { value: 'coach', label: 'Coach' },
  { value: 'admin', label: 'Admin' },
];

const STATUS_OPTIONS: readonly SelectOption<UserStatus>[] = [
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
];

const VISIBILITY_OPTIONS: readonly SelectOption<ProfileVisibility>[] = [
  { value: 'public', label: 'Public' },
  { value: 'private', label: 'Private' },
];

const CREATE_GOAL_OPTIONS: readonly SelectOption<PrimaryGoal>[] = [
  { value: 'strength', label: 'Strength' },
  { value: 'hypertrophy', label: 'Hypertrophy' },
  { value: 'powerlifting', label: 'Powerlifting' },
  { value: 'general', label: 'General' },
];

const CREATE_LEVEL_OPTIONS: readonly SelectOption<ExperienceLevel>[] = [
  { value: 'beginner', label: 'BEG' },
  { value: 'intermediate', label: 'INT' },
  { value: 'advanced', label: 'ADV' },
];

const CREATE_UNIT_OPTIONS: readonly SelectOption<UnitPreference>[] = [
  { value: 'kg', label: 'KG' },
  { value: 'lb', label: 'LB' },
];

interface UserCatalogViewProps {
  currentUser: UserAccount;
  reactions?: PantheonReactionItem[];
  unseenReactionsCount?: number;
  onMarkReactionsSeen?: () => Promise<void>;
  onUsersMutated: () => void;
}

function formatShortTimestamp(iso: string | null): string {
  if (!iso) return 'NEVER';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'NEVER';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function roleBadgeClass(role: UserRole): string {
  if (role === 'admin') {
    return 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]';
  }
  if (role === 'coach') {
    return 'bg-[var(--h-gold-bg)] text-[var(--h-gold)] border border-[var(--h-gold-border)]';
  }
  return 'bg-[var(--h-band)] text-[var(--h-muted)] border border-[var(--h-rule)]';
}

export function UserCatalogView({
  currentUser,
  reactions = [],
  unseenReactionsCount = 0,
  onMarkReactionsSeen,
  onUsersMutated,
}: UserCatalogViewProps) {
  const isAdmin = currentUser.role === 'admin';

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [goalFilter, setGoalFilter] = useState('all');
  const [providerFilter, setProviderFilter] = useState('all');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'friends' | 'public'>(
    'all',
  );
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'active' | 'name'>('newest');

  // Add Companion by Secret ID-Code
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [friendBusy, setFriendBusy] = useState(false);
  const [friendNotice, setFriendNotice] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Detail drawer + Progress + Admin edit
  const [selectedUser, setSelectedUser] = useState<UserAccount | null>(null);
  const [selectedProgress, setSelectedProgress] =
    useState<LifterProgressSummary | null>(null);
  const [progressLoading, setProgressLoading] = useState(false);
  const [editRole, setEditRole] = useState<UserRole>('member');
  const [editStatus, setEditStatus] = useState<UserStatus>('active');
  const [adminSaving, setAdminSaving] = useState(false);
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);

  // Pantheon reaction feedback
  const [reactionSentKey, setReactionSentKey] = useState<string | null>(null);
  const [reactionNotice, setReactionNotice] = useState<string | null>(null);

  // Admin Create User modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('member');
  const [newVisibility, setNewVisibility] =
    useState<ProfileVisibility>('public');
  const [newGoal, setNewGoal] = useState<PrimaryGoal>('strength');
  const [newLevel, setNewLevel] = useState<ExperienceLevel>('intermediate');
  const [newUnit, setNewUnit] = useState<UnitPreference>('kg');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await heraclesApi.listUsers({
        search,
        role: roleFilter,
        goal: goalFilter,
        provider: providerFilter,
        status: statusFilter,
        scope: scopeFilter,
        sort: sortBy,
      });
      setUsers(res.users);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load Pantheon roster.',
      );
    } finally {
      setLoading(false);
    }
  }, [
    search,
    roleFilter,
    goalFilter,
    providerFilter,
    statusFilter,
    scopeFilter,
    sortBy,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadUsers();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [loadUsers, currentUser.id, currentUser.role]);

  const handleAddFriend = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = friendCodeInput.trim();
    if (!trimmed) return;
    setFriendBusy(true);
    setFriendNotice(null);
    try {
      const res = await heraclesApi.addFriendByCode(trimmed);
      setFriendCodeInput('');
      setFriendNotice({
        tone: 'ok',
        text: res.alreadyFriends
          ? `Already linked with Champion ${res.friend.displayName} (@${res.friend.username}).`
          : `Champion linked: ${res.friend.displayName} (@${res.friend.username}) is now visible in your Hall of Champions.`,
      });
      await loadUsers();
      onUsersMutated();
    } catch (err) {
      setFriendNotice({
        tone: 'err',
        text:
          err instanceof ApiRequestError
            ? err.message
            : 'Could not link Champion ID-code.',
      });
    } finally {
      setFriendBusy(false);
    }
  };

  const handleRemoveFriend = async (target: UserAccount) => {
    setFriendBusy(true);
    try {
      await heraclesApi.removeFriend(target.id);
      setSelectedUser((prev) =>
        prev && prev.id === target.id ? { ...prev, isFriend: false } : prev,
      );
      await loadUsers();
      onUsersMutated();
      if (target.profileVisibility === 'private' && !isAdmin) {
        setSelectedUser(null);
      }
    } finally {
      setFriendBusy(false);
    }
  };

  const openUserDetail = (user: UserAccount) => {
    setSelectedUser(user);
    setSelectedProgress(null);
    setEditRole(user.role);
    setEditStatus(user.status);
    setAdminFeedback(null);
    setProgressLoading(true);
    void heraclesApi
      .getUserProgress(user.id)
      .then((res) => setSelectedProgress(res.progress))
      .catch(() => setSelectedProgress(null))
      .finally(() => setProgressLoading(false));
  };

  const handleAdminSaveUser = async () => {
    if (!selectedUser) return;
    setAdminSaving(true);
    setAdminFeedback(null);
    try {
      const res = await heraclesApi.adminUpdateUser(selectedUser.id, {
        role: editRole,
        status: editStatus,
      });
      setSelectedUser(res.user);
      setAdminFeedback(
        res.revokedSessions > 0
          ? `Updated. Revoked ${res.revokedSessions} active ${res.revokedSessions === 1 ? 'session' : 'sessions'}.`
          : 'Champion record updated.',
      );
      await loadUsers();
      onUsersMutated();
    } catch (err) {
      setAdminFeedback(
        err instanceof Error ? err.message : 'Failed to update Champion.',
      );
    } finally {
      setAdminSaving(false);
    }
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      await heraclesApi.adminCreateUser({
        displayName: newDisplayName.trim(),
        username: newUsername.trim().toLowerCase(),
        email: newEmail.trim().toLowerCase(),
        password: newPassword || undefined,
        role: newRole,
        status: 'active',
        profileVisibility: newVisibility,
        primaryGoal: newGoal,
        experienceLevel: newLevel,
        unitPreference: newUnit,
      });
      setCreateOpen(false);
      setNewDisplayName('');
      setNewUsername('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('member');
      setNewVisibility('public');
      await loadUsers();
      onUsersMutated();
    } catch (err) {
      setCreateError(
        err instanceof ApiRequestError
          ? err.message
          : 'Could not create Champion.',
      );
    } finally {
      setCreating(false);
    }
  };

  const hasFilters =
    search.trim().length > 0 ||
    roleFilter !== 'all' ||
    goalFilter !== 'all' ||
    providerFilter !== 'all' ||
    statusFilter !== 'all' ||
    scopeFilter !== 'all';

  return (
    <div className="pb-6">
      {/* Hall of Champions Header */}
      <div className="px-4 pt-5 pb-4 border-b border-[var(--h-rule)] bg-[var(--h-surface)] flex items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-[var(--h-ink)] leading-none">
            Pantheon
          </h2>
          <p className="font-sans text-[12px] text-[var(--h-muted)] mt-1">
            Hall of Champions · Public &amp; linked
          </p>
        </div>
        {isAdmin ? (
          <Button
            id="admin-add-user-btn"
            size="sm"
            className="shrink-0 whitespace-nowrap"
            onClick={() => {
              setCreateError(null);
              setCreateOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            Add Champion
          </Button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--h-band)] border border-[var(--h-rule)] font-sans text-[11px] font-semibold text-[var(--h-muted)] shrink-0">
            <Globe className="w-3 h-3 text-[var(--h-gold)]" />
            Public &amp; Linked
          </span>
        )}
      </div>

      {/* Received Hype & Roasts Inbox + City-State Rivalry Leaderboard */}
      <div className="px-4 pt-3 space-y-3">
        {onMarkReactionsSeen && (
          <PantheonReactionsInbox
            reactions={reactions}
            unseenCount={unseenReactionsCount}
            onMarkSeen={onMarkReactionsSeen}
          />
        )}
        <PolisLeaderboardCard userPolis={currentUser.patronPolis} />
        {reactionNotice && (
          <p
            id="pantheon-reaction-notice"
            className="px-3 py-2 rounded-xl bg-[var(--h-accent-soft)] border border-[var(--h-accent)]/30 font-sans text-[12px] text-[var(--h-ink)]"
          >
            {reactionNotice}
          </p>
        )}
      </div>

      {/* Link Private Champion by Secret ID-Code Bar */}
      <form
        onSubmit={handleAddFriend}
        className="px-4 py-3.5 border-b border-[var(--h-rule)] bg-[var(--h-surface)] space-y-2"
      >
        <label
          htmlFor="add-companion-code-input"
          className="font-sans text-[12px] font-semibold text-[var(--h-muted)] flex items-center gap-1.5"
        >
          <KeyRound className="w-3.5 h-3.5 text-[var(--h-accent)]" />
          Link private Champion by secret ID-code
        </label>
        <div className="flex gap-2">
          <input
            id="add-companion-code-input"
            type="text"
            value={friendCodeInput}
            onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
            placeholder="HRC-XXXX-XXXX"
            maxLength={16}
            className="flex-1 h-10 px-3.5 rounded-xl bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-xs uppercase tracking-[0.12em] text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)] focus:ring-2 focus:ring-[var(--h-accent-soft)] transition-all"
          />
          <Button
            id="add-companion-submit-btn"
            type="submit"
            size="sm"
            className="shrink-0 whitespace-nowrap"
            disabled={friendBusy || !friendCodeInput.trim()}
          >
            <UserPlus className="w-3.5 h-3.5" />
            {friendBusy ? 'Linking...' : 'Link'}
          </Button>
        </div>
        {friendNotice && (
          <p
            className={[
              'px-3 py-2 rounded-xl font-sans text-[12px] border',
              friendNotice.tone === 'ok'
                ? 'bg-[var(--h-done-bg)] border-[var(--h-done-border)] text-[var(--h-done-text)]'
                : 'bg-[var(--h-accent-soft)] border-[var(--h-accent)]/30 text-[var(--h-ink)]',
            ].join(' ')}
          >
            {friendNotice.text}
          </p>
        )}
      </form>

      {/* Search & Multi-Facet Filters */}
      <div className="px-4 py-3.5 border-b border-[var(--h-rule)] bg-[var(--h-band)] space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--h-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="user-catalog-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isAdmin
                ? 'Search Champion, @handle, city, hobby, or email...'
                : 'Search Champion, @handle, city, or hobby...'
            }
            className="w-full h-10 pl-10 pr-9 rounded-xl bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-sans text-[13px] text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)] focus:ring-2 focus:ring-[var(--h-accent-soft)] transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scope Chips */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'friends', label: 'Linked' },
                { id: 'public', label: 'Public' },
              ] as const
            ).map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScopeFilter(sc.id)}
                className={[
                  'px-3 py-1 rounded-full font-sans text-[11px] font-semibold border cursor-pointer transition-colors',
                  scopeFilter === sc.id
                    ? 'bg-[var(--h-ink)] border-[var(--h-ink)] text-[var(--h-canvas)]'
                    : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                ].join(' ')}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 font-sans text-[11px] text-[var(--h-muted)] tabular-nums shrink-0">
            <span className="inline-flex items-center gap-1">
              <SlidersHorizontal className="w-3 h-3 text-[var(--h-accent)]" />
              {users.length} {users.length === 1 ? 'Champion' : 'Champions'}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setRoleFilter('all');
                  setGoalFilter('all');
                  setProviderFilter('all');
                  setStatusFilter('all');
                  setScopeFilter('all');
                }}
                className="text-[var(--h-accent)] font-semibold hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <HeraclesSelect
            value={roleFilter}
            onChange={setRoleFilter}
            options={ROLE_FILTER_OPTIONS}
            ariaLabel="Filter by role"
            presentation="rollout"
            size="sm"
          />

          <HeraclesSelect
            value={goalFilter}
            onChange={setGoalFilter}
            options={GOAL_FILTER_OPTIONS}
            ariaLabel="Filter by goal"
            presentation="rollout"
            size="sm"
          />

          <HeraclesSelect
            value={providerFilter}
            onChange={setProviderFilter}
            options={PROVIDER_FILTER_OPTIONS}
            ariaLabel="Filter by auth provider"
            presentation="rollout"
            size="sm"
          />

          <HeraclesSelect
            value={sortBy}
            onChange={setSortBy}
            options={SORT_OPTIONS}
            ariaLabel="Sort champions"
            presentation="rollout"
            size="sm"
          />
        </div>

        {isAdmin && (
          <div className="flex items-center gap-1.5 pt-0.5">
            {(['all', 'active', 'suspended'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={[
                  'px-2.5 py-1 rounded-full font-sans text-[11px] font-semibold capitalize border cursor-pointer transition-colors',
                  statusFilter === st
                    ? 'bg-[var(--h-ink)] border-[var(--h-ink)] text-[var(--h-canvas)]'
                    : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)]',
                ].join(' ')}
              >
                {st === 'all' ? 'All statuses' : st}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results List */}
      {error ? (
        <div className="p-4">
          <div className="p-3.5 rounded-xl bg-[var(--h-accent-soft)] border border-[var(--h-accent)]/30 font-sans text-[13px] text-[var(--h-ink)]">
            {error}
          </div>
        </div>
      ) : loading ? (
        <div className="p-4 space-y-3" aria-busy="true" aria-label="Consulting the Hall of Champions">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-4 rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] flex items-center gap-3"
            >
              <div className="w-11 h-11 rounded-full shimmer-skeleton shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-36 rounded-md shimmer-skeleton" />
                <div className="h-3 w-48 rounded-md shimmer-skeleton" />
              </div>
            </div>
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title={
              scopeFilter === 'friends'
                ? 'No Linked Champions Yet'
                : 'No Champions Found'
            }
            description={
              scopeFilter === 'friends'
                ? 'Enter a Champion’s secret ID-code above to view their private profile and training progress.'
                : 'No visible Champions match the active filters.'
            }
          />
        </div>
      ) : (
        <ul className="p-4 space-y-3 bg-[var(--h-canvas)]">
          {users.map((user) => {
            const isSelf = currentUser.id === user.id;
            const vitalsParts = [
              user.age ? `${user.age}y` : null,
              user.heightCm ? `${user.heightCm}cm` : null,
              user.bodyweight
                ? `${user.bodyweight}${user.unitPreference}`
                : null,
            ].filter(Boolean);
            const socialsCount = getPopulatedSocials(user.socialLinks).length;
            return (
              <li key={user.id}>
                <button
                  type="button"
                  onClick={() => openUserDetail(user)}
                  className="bento-card w-full text-left p-4 rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] hover:border-[var(--h-rule-strong)] active:scale-[0.99] transition-all flex items-start gap-3 cursor-pointer"
                >
                  <UserAvatar
                    src={user.avatarUrl}
                    name={user.displayName}
                    role={user.role}
                    status={user.status}
                    size={44}
                    ring={isSelf}
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-sans text-[14px] font-bold text-[var(--h-ink)] truncate">
                        {user.displayName}
                      </span>
                      <PolisBadge polis={user.patronPolis ?? 'sparta'} />
                      {isSelf && (
                        <span className="px-2 py-0.5 rounded-full bg-[var(--h-done-bg)] border border-[var(--h-done-border)] text-[var(--h-done-text)] font-sans text-[10px] font-semibold">
                          You
                        </span>
                      )}
                      {user.isFriend && (
                        <span className="px-2 py-0.5 rounded-full bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] text-[var(--h-gold)] font-sans text-[10px] font-semibold">
                          Linked
                        </span>
                      )}
                      {user.role !== 'member' && (
                        <span
                          className={[
                            'px-2 py-0.5 rounded-full font-sans text-[10px] font-semibold',
                            roleBadgeClass(user.role),
                          ].join(' ')}
                        >
                          {formatChampionRole(user.role)}
                        </span>
                      )}
                      {user.profileVisibility === 'private' && (
                        <Lock
                          className="w-3 h-3 text-[var(--h-faint)] shrink-0"
                          aria-label="Private profile"
                        />
                      )}
                      {user.status === 'suspended' && (
                        <span className="px-2 py-0.5 rounded-full bg-[var(--h-accent-soft)] text-[var(--h-accent)] font-sans text-[10px] font-semibold">
                          Suspended
                        </span>
                      )}
                    </div>

                    {!isSelf && (
                      <div
                        className="flex items-center gap-1 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {(
                          [
                            { kind: 'salute', label: 'Salute' },
                            { kind: 'flex', label: 'Flex' },
                            { kind: 'clockIt', label: 'Roast' },
                          ] as const
                        ).map((rx) => {
                          const rxKey = `${user.id}:${rx.kind}`;
                          const isSent = reactionSentKey === rxKey;
                          return (
                            <button
                              key={rx.kind}
                              type="button"
                              onClick={async (e) => {
                                e.stopPropagation();
                                setReactionNotice(null);
                                try {
                                  await heraclesApi.sendPantheonReaction(user.id, rx.kind);
                                  setReactionSentKey(rxKey);
                                  window.setTimeout(() => {
                                    setReactionSentKey((prev) => (prev === rxKey ? null : prev));
                                  }, 1500);
                                } catch (err) {
                                  setReactionNotice(
                                    err instanceof ApiRequestError
                                      ? err.message
                                      : 'Could not send reaction right now.',
                                  );
                                  window.setTimeout(() => {
                                    setReactionNotice(null);
                                  }, 2800);
                                }
                              }}
                              className={[
                                'px-2 py-0.5 rounded-full border font-sans text-[10px] font-semibold cursor-pointer active:scale-95 transition',
                                isSent
                                  ? 'border-[var(--h-done-border)] bg-[var(--h-done-bg)] text-[var(--h-done-text)]'
                                  : 'border-[var(--h-rule)] bg-[var(--h-band)] hover:border-[var(--h-gold-border)] text-[var(--h-ink)]',
                              ].join(' ')}
                            >
                              {isSent ? 'Sent!' : rx.label}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 font-sans text-[12px] text-[var(--h-muted)] flex-wrap">
                      <span className="text-[var(--h-ink-body)] font-medium">
                        @{user.username}
                      </span>
                      {user.address ? (
                        <>
                          <span className="text-[var(--h-faint)]">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[var(--h-accent)] shrink-0" />
                            {user.address}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-[var(--h-faint)]">·</span>
                          <span className="inline-flex items-center gap-1 truncate">
                            {user.emailMasked && (
                              <Lock className="w-3 h-3 text-[var(--h-faint)] shrink-0" />
                            )}
                            {user.email}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap font-sans text-[11px] text-[var(--h-muted)]">
                      <span className="capitalize">{user.primaryGoal}</span>
                      <span>·</span>
                      <span className="capitalize">{user.experienceLevel}</span>
                      {vitalsParts.length > 0 && (
                        <>
                          <span>·</span>
                          <span className="font-mono text-[10.5px] tabular-nums">
                            {vitalsParts.join(' · ')}
                          </span>
                        </>
                      )}
                      {socialsCount > 0 && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-[var(--h-gold)] font-medium">
                            <Link2 className="w-3 h-3" />
                            {socialsCount}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="font-mono text-[10px] text-[var(--h-faint)] tabular-nums">
                      {user.workoutsCount}{' '}
                      {user.workoutsCount === 1 ? 'labour' : 'labours'} · Last
                      active {formatShortTimestamp(user.lastLoginAt)}
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-[var(--h-faint)] shrink-0 mt-1" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Champion Dossier & Training Progress Drawer */}
      <Modal
        id="user-detail-drawer"
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.displayName ?? 'Champion Dossier'}
        subtitle={
          selectedUser
            ? `@${selectedUser.username} · ${selectedUser.profileVisibility} · ${formatChampionRole(selectedUser.role)}`
            : undefined
        }
        footer={
          <div className="flex gap-2">
            {selectedUser?.isFriend && (
              <Button
                variant="danger"
                size="md"
                disabled={friendBusy}
                onClick={() => void handleRemoveFriend(selectedUser)}
              >
                <UserMinus className="w-4 h-4" />
                Unlink
              </Button>
            )}
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setSelectedUser(null)}
            >
              Close Dossier
            </Button>
          </div>
        }
      >
        {selectedUser && (
          <div className="space-y-4">
            {/* Training Progress Snapshot */}
            <div className="p-4 rounded-2xl bg-[var(--h-surface)] border border-[var(--h-rule)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-[12px] font-bold text-[var(--h-accent)] flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  TRAINING PROGRESS
                </span>
                {selectedProgress && (
                  <span className="px-2 py-0.5 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] font-mono text-[9px] font-extrabold uppercase text-[var(--h-gold)]">
                    RANK {selectedProgress.rankTier} //{' '}
                    {selectedProgress.rankTitle}
                  </span>
                )}
              </div>

              {progressLoading ? (
                <p className="font-mono text-[10px] uppercase text-[var(--h-muted)]">
                  LOADING STELE PROGRESS...
                </p>
              ) : selectedProgress ? (
                <>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <OlympianRankBadge
                      totalVolumeKg={selectedProgress.totalVolumeKg}
                      variant="pill"
                    />
                    <PolisBadge polis={selectedUser.patronPolis ?? 'sparta'} />
                  </div>
                  <div className="grid grid-cols-3 border border-[var(--h-rule)] divide-x divide-[var(--h-rule)] bg-[var(--h-band)] font-mono text-[11px] tabular-nums">
                    <div className="p-2">
                      <span className="text-[8.5px] text-[var(--h-muted)] block uppercase">
                        LABOURS
                      </span>
                      <span className="font-bold text-[var(--h-ink)]">
                        {selectedProgress.totalLabours}
                      </span>
                    </div>
                    <div className="p-2">
                      <span className="text-[8.5px] text-[var(--h-muted)] block uppercase">
                        TONNAGE
                      </span>
                      <span className="font-bold text-[var(--h-accent)]">
                        {formatVolume(selectedProgress.totalVolumeKg)}
                      </span>
                    </div>
                    <div className="p-2">
                      <span className="text-[8.5px] text-[var(--h-muted)] block uppercase">
                        SETS
                      </span>
                      <span className="font-bold text-[var(--h-gold)]">
                        {selectedProgress.totalSets}
                      </span>
                    </div>
                  </div>

                  <div className="px-2.5 py-2 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] flex items-center gap-2">
                    <Crown className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
                    <div className="min-w-0">
                      <span className="font-mono text-[8.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-gold)] block">
                        EARNED EPITHET
                      </span>
                      <span className="font-display text-xs font-extrabold uppercase text-[var(--h-ink)] leading-snug break-words block">
                        &ldquo;
                        {getQuickChampionTitleFromMuscle(
                          selectedProgress.dominantMuscle,
                          selectedProgress.totalLabours,
                          selectedProgress.userId,
                          selectedUser.gender,
                        )}
                        &rdquo;
                      </span>
                    </div>
                  </div>

                  {selectedProgress.dominantMuscle && (
                    <p className="font-mono text-[10px] uppercase text-[var(--h-muted)]">
                      DOMINANT ARMOR:{' '}
                      <strong className="text-[var(--h-ink)]">
                        {selectedProgress.dominantMuscle}
                      </strong>
                    </p>
                  )}

                  {selectedProgress.recentLabours.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-[var(--h-rule-soft)]">
                      <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] block">
                        RECENT CARVED LABOURS
                      </span>
                      {selectedProgress.recentLabours.map((l) => (
                        <div
                          key={l.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[var(--h-band)] border border-[var(--h-rule-soft)] text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-condensed font-bold uppercase text-[var(--h-ink)] truncate block">
                              {l.title}
                            </span>
                            <span className="font-mono text-[9px] text-[var(--h-muted)] uppercase">
                              {formatWorkoutDate(l.finishedAt)} · {l.setsCount}{' '}
                              {l.setsCount === 1 ? 'SET' : 'SETS'}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] font-bold text-[var(--h-accent)] tabular-nums shrink-0">
                            {formatVolume(l.volumeKg)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="font-mono text-[10px] uppercase text-[var(--h-muted)]">
                  NO LABOURS INSCRIBED YET.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
              <div className="p-2.5 bg-[var(--h-surface)] border border-[var(--h-rule)]">
                <span className="text-[var(--h-muted)] block text-[9px] uppercase">
                  EMAIL {selectedUser.emailMasked ? '(MASKED)' : '(FULL)'}
                </span>
                <span className="text-[var(--h-ink)] font-bold break-all">
                  {selectedUser.email}
                </span>
              </div>
              <div className="p-2.5 bg-[var(--h-surface)] border border-[var(--h-rule)]">
                <span className="text-[var(--h-muted)] block text-[9px] uppercase">
                  VISIBILITY / STATUS
                </span>
                <span className="text-[var(--h-ink)] font-bold uppercase">
                  {selectedUser.profileVisibility} · {selectedUser.status}
                </span>
              </div>
            </div>

            {/* Champion Dossier: Vitals, Location, Bio & Hobbies */}
            <div className="p-3 bg-[var(--h-surface)] border border-[var(--h-rule)] space-y-2.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
                CHAMPION DOSSIER
              </span>

              <div className="grid grid-cols-3 border border-[var(--h-rule)] divide-x divide-[var(--h-rule)] bg-[var(--h-band)] font-mono text-[11px] tabular-nums">
                <div className="p-2">
                  <span className="text-[8.5px] text-[var(--h-muted)] block uppercase">
                    AGE
                  </span>
                  <span className="font-bold text-[var(--h-ink)]">
                    {selectedUser.age ?? '—'}
                  </span>
                </div>
                <div className="p-2">
                  <span className="text-[8.5px] text-[var(--h-muted)] block uppercase">
                    HEIGHT
                  </span>
                  <span className="font-bold text-[var(--h-ink)]">
                    {selectedUser.heightCm ? `${selectedUser.heightCm} cm` : '—'}
                  </span>
                </div>
                <div className="p-2">
                  <span className="text-[8.5px] text-[var(--h-muted)] block uppercase">
                    WEIGHT
                  </span>
                  <span className="font-bold text-[var(--h-ink)]">
                    {selectedUser.bodyweight
                      ? `${selectedUser.bodyweight} ${selectedUser.unitPreference}`
                      : '—'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-y-1.5 font-mono text-[11px] uppercase pt-1">
                <span className="text-[var(--h-muted)]">PRIMARY GOAL</span>
                <span className="text-[var(--h-ink)] font-bold text-right">
                  {selectedUser.primaryGoal}
                </span>
                <span className="text-[var(--h-muted)]">EXPERIENCE</span>
                <span className="text-[var(--h-ink)] font-bold text-right">
                  {selectedUser.experienceLevel}
                </span>
                {selectedUser.heightCm && (
                  <>
                    <span className="text-[var(--h-muted)]">STATURE</span>
                    <span className="text-[var(--h-ink)] font-bold text-right normal-case">
                      {formatHeightCm(
                        selectedUser.heightCm,
                        selectedUser.unitPreference,
                      )}
                    </span>
                  </>
                )}
                {selectedUser.address && (
                  <>
                    <span className="text-[var(--h-muted)] inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[var(--h-accent)]" />
                      LOCATION
                    </span>
                    <span className="text-[var(--h-ink)] font-bold text-right normal-case break-words">
                      {selectedUser.address}
                    </span>
                  </>
                )}
              </div>

              {selectedUser.bio && (
                <p className="text-xs text-[var(--h-ink-body)] border-t border-[var(--h-rule-soft)] pt-2 mt-2 leading-relaxed break-words">
                  {selectedUser.bio}
                </p>
              )}

              {parseHobbiesList(selectedUser.hobbies).length > 0 && (
                <div className="border-t border-[var(--h-rule-soft)] pt-2.5 space-y-1.5">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[var(--h-gold)]" />
                    HOBBIES &amp; INTERESTS
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {parseHobbiesList(selectedUser.hobbies).map((hobby) => (
                      <span
                        key={hobby}
                        className="px-2 py-0.5 bg-[var(--h-band)] border border-[var(--h-rule-strong)] font-mono text-[9.5px] font-bold uppercase tracking-wider text-[var(--h-ink)]"
                      >
                        {hobby}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Linked Socials */}
            {getPopulatedSocials(selectedUser.socialLinks).length > 0 && (
              <div className="p-3 bg-[var(--h-surface)] border border-[var(--h-rule)] space-y-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" />
                  LINKED SOCIALS
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {getPopulatedSocials(selectedUser.socialLinks).map(
                    ({ meta, url, display }) => (
                      <a
                        key={meta.id}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-2 bg-[var(--h-band)] border border-[var(--h-rule-strong)] hover:border-[var(--h-accent)] flex items-center justify-between gap-2 transition-colors group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="h-8 w-8 bg-[var(--h-surface)] border border-[var(--h-rule)] text-[var(--h-accent)] flex items-center justify-center shrink-0">
                            <SocialBrandIcon
                              platform={meta.id}
                              className="w-4 h-4"
                            />
                          </span>
                          <div className="min-w-0">
                            <span className="block font-mono text-[9px] uppercase text-[var(--h-muted)] leading-none">
                              {meta.label}
                            </span>
                            <span className="block font-mono text-[10.5px] font-bold text-[var(--h-ink)] group-hover:text-[var(--h-accent)] truncate mt-0.5">
                              {display}
                            </span>
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-[var(--h-muted)] group-hover:text-[var(--h-accent)] shrink-0" />
                      </a>
                    ),
                  )}
                </div>
              </div>
            )}

            <div className="p-3 bg-[var(--h-surface)] border border-[var(--h-rule)] space-y-1.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] block">
                LINKED SIGN-IN METHODS
              </span>
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px] uppercase">
                {selectedUser.hasPassword && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-[var(--h-band)] border border-[var(--h-rule)] text-[var(--h-ink)]">
                    <Mail className="w-3 h-3 text-[var(--h-accent)]" />
                    EMAIL / PASSWORD
                  </span>
                )}
                {selectedUser.providers.map((p) => (
                  <span
                    key={p}
                    className="px-2 py-1 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] text-[var(--h-gold)] font-bold"
                  >
                    {p}
                  </span>
                ))}
                {!selectedUser.hasPassword &&
                  selectedUser.providers.length === 0 && (
                    <span className="text-[var(--h-muted)]">NONE LINKED</span>
                  )}
              </div>
            </div>

            {/* Admin RBAC Controls */}
            {isAdmin && (
              <div className="p-3.5 bg-[var(--h-band)] border border-[var(--h-rule-strong)] border-l-4 border-l-[var(--h-accent)] space-y-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)]">
                  <Shield className="w-3.5 h-3.5" />
                  ADMINISTRATION CONTROLS
                </div>

                {selectedUser.id === currentUser.id && (
                  <p className="font-mono text-[10px] text-[var(--h-muted)]">
                    Self-protection active: admins cannot demote or suspend
                    their own account.
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="admin-edit-role"
                      className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1"
                    >
                      ROLE
                    </label>
                    <HeraclesSelect
                      id="admin-edit-role"
                      value={editRole}
                      disabled={selectedUser.id === currentUser.id}
                      onChange={setEditRole}
                      options={ROLE_OPTIONS}
                      ariaLabel="Account role"
                      presentation="rollout"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-edit-status"
                      className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1"
                    >
                      STATUS
                    </label>
                    <HeraclesSelect
                      id="admin-edit-status"
                      value={editStatus}
                      disabled={selectedUser.id === currentUser.id}
                      onChange={setEditStatus}
                      options={STATUS_OPTIONS}
                      ariaLabel="Account status"
                      presentation="rollout"
                    />
                  </div>
                </div>

                {editStatus === 'suspended' &&
                  selectedUser.status !== 'suspended' && (
                    <p className="font-mono text-[10px] text-[var(--h-accent)]">
                      Suspending immediately revokes all active sessions and
                      blocks future logins.
                    </p>
                  )}

                {adminFeedback && (
                  <p className="font-mono text-[10px] font-bold text-[var(--h-ink)] bg-[var(--h-surface)] border border-[var(--h-rule)] px-2.5 py-1.5">
                    {adminFeedback}
                  </p>
                )}

                <Button
                  id="admin-save-user-btn"
                  fullWidth
                  size="sm"
                  disabled={
                    adminSaving ||
                    selectedUser.id === currentUser.id ||
                    (editRole === selectedUser.role &&
                      editStatus === selectedUser.status)
                  }
                  onClick={() => void handleAdminSaveUser()}
                >
                  {editStatus === 'suspended' ? (
                    <UserX className="w-3.5 h-3.5" />
                  ) : (
                    <UserCheck className="w-3.5 h-3.5" />
                  )}
                  {adminSaving ? 'Updating...' : 'Apply Role & Status'}
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Admin Add Champion Modal */}
      <Modal
        id="admin-create-user-modal"
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Champion to Hall"
        subtitle="ADMINISTRATION // DIRECT CHAMPION PROVISIONING"
        footer={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button
              id="admin-confirm-create-user-btn"
              type="submit"
              form="admin-create-user-form"
              className="flex-1"
              disabled={creating}
            >
              {creating ? 'Creating...' : 'Create Account'}
            </Button>
          </div>
        }
      >
        <form
          id="admin-create-user-form"
          onSubmit={handleCreateUser}
          className="space-y-3"
        >
          {createError && (
            <div className="p-2.5 bg-[var(--h-accent-soft)] border-l-4 border-l-[var(--h-accent)] font-mono text-[11px] text-[var(--h-ink)]">
              {createError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1">
                DISPLAY NAME *
              </label>
              <input
                type="text"
                required
                value={newDisplayName}
                onChange={(e) => setNewDisplayName(e.target.value)}
                placeholder="Ajax Telamon"
                className="w-full h-10 px-2.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)]"
              />
            </div>
            <div>
              <label className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1">
                USERNAME *
              </label>
              <input
                type="text"
                required
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value.toLowerCase())}
                placeholder="ajax.telamon"
                className="w-full h-10 px-2.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)]"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1">
              EMAIL ADDRESS *
            </label>
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="ajax@olympus.gym"
              className="w-full h-10 px-2.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)]"
            />
          </div>

          <div>
            <label className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1">
              INITIAL PASSWORD (OPTIONAL FOR OAUTH-ONLY)
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 8 chars, 1 letter & 1 number"
              className="w-full h-10 px-2.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1">
                ROLE
              </label>
              <HeraclesSelect
                value={newRole}
                onChange={setNewRole}
                options={ROLE_OPTIONS}
                ariaLabel="New account role"
                presentation="rollout"
              />
            </div>
            <div>
              <label className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1">
                VISIBILITY
              </label>
              <HeraclesSelect
                value={newVisibility}
                onChange={setNewVisibility}
                options={VISIBILITY_OPTIONS}
                ariaLabel="New account profile visibility"
                presentation="rollout"
              />
            </div>
            <div>
              <label className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1">
                PRIMARY GOAL
              </label>
              <HeraclesSelect
                value={newGoal}
                onChange={setNewGoal}
                options={CREATE_GOAL_OPTIONS}
                ariaLabel="New account primary goal"
                presentation="rollout"
              />
            </div>
            <div>
              <label className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1">
                EXPERIENCE / UNITS
              </label>
              <div className="grid grid-cols-2 gap-1">
                <HeraclesSelect
                  value={newLevel}
                  onChange={setNewLevel}
                  options={CREATE_LEVEL_OPTIONS}
                  ariaLabel="New account experience level"
                  presentation="rollout"
                />
                <HeraclesSelect
                  value={newUnit}
                  onChange={setNewUnit}
                  options={CREATE_UNIT_OPTIONS}
                  ariaLabel="New account unit preference"
                  presentation="rollout"
                />
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
