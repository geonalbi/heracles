import {
  ChevronRight,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Plus,
  Search,
  Shield,
  SlidersHorizontal,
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
import { Modal } from '../../components/Modal';
import type {
  ExperienceLevel,
  LifterProgressSummary,
  PrimaryGoal,
  ProfileVisibility,
  UnitPreference,
  UserAccount,
  UserRole,
  UserStatus,
} from '../../types/auth';
import { formatVolume, formatWorkoutDate } from '../../utils/workoutMath';

interface UserCatalogViewProps {
  currentUser: UserAccount;
  onUsersMutated: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'H';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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
          ? `Already companions with ${res.friend.displayName} (@${res.friend.username}).`
          : `Companion linked: ${res.friend.displayName} (@${res.friend.username}) is now visible in your Pantheon.`,
      });
      await loadUsers();
      onUsersMutated();
    } catch (err) {
      setFriendNotice({
        tone: 'err',
        text:
          err instanceof ApiRequestError
            ? err.message
            : 'Could not link companion code.',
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
          : 'Lifter record updated.',
      );
      await loadUsers();
      onUsersMutated();
    } catch (err) {
      setAdminFeedback(
        err instanceof Error ? err.message : 'Failed to update lifter.',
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
          : 'Could not create lifter.',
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
      {/* Pantheon Header */}
      <div className="px-4 pt-4 pb-3 border-b border-[var(--h-rule)] bg-[var(--h-surface)] flex items-end justify-between gap-2">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--h-accent)] block">
            AGORA // HALL OF CHAMPIONS
          </span>
          <h2 className="font-display text-xl font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] leading-none mt-1">
            Pantheon
          </h2>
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
            Add Lifter
          </Button>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-[var(--h-band)] border border-[var(--h-rule)] font-mono text-[9px] font-bold uppercase tracking-wider text-[var(--h-muted)] shrink-0">
            <Globe className="w-3 h-3 text-[var(--h-gold)]" />
            PUBLIC &amp; FRIENDS
          </span>
        )}
      </div>

      {/* Add Companion by Secret ID-Code Bar */}
      <form
        onSubmit={handleAddFriend}
        className="px-4 py-3 border-b border-[var(--h-rule)] bg-[var(--h-surface)] space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="add-companion-code-input"
            className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] flex items-center gap-1.5"
          >
            <KeyRound className="w-3 h-3 text-[var(--h-accent)]" />
            LINK PRIVATE COMPANION BY SECRET ID-CODE
          </label>
        </div>
        <div className="flex gap-2">
          <input
            id="add-companion-code-input"
            type="text"
            value={friendCodeInput}
            onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
            placeholder="HRC-XXXX-XXXX"
            maxLength={16}
            className="flex-1 h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-xs uppercase tracking-[0.12em] text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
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
              'px-2.5 py-1.5 font-mono text-[10px] border',
              friendNotice.tone === 'ok'
                ? 'bg-[var(--h-done-bg)] border-[var(--h-done-border)] text-[var(--h-done-text)]'
                : 'bg-[var(--h-accent-soft)] border-[var(--h-accent-border)] text-[var(--h-ink)]',
            ].join(' ')}
          >
            {friendNotice.text}
          </p>
        )}
      </form>

      {/* Search & Multi-Facet Filters */}
      <div className="px-4 py-3.5 border-b border-[var(--h-rule)] bg-[var(--h-band)] space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--h-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="user-catalog-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isAdmin
                ? 'SEARCH BY NAME, @HANDLE, OR EMAIL...'
                : 'SEARCH BY NAME OR @HANDLE...'
            }
            className="w-full h-10 pl-9 pr-9 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scope Chips: ALL / COMPANIONS / PUBLIC */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                { id: 'all', label: 'ALL VISIBLE' },
                { id: 'friends', label: 'COMPANIONS' },
                { id: 'public', label: 'PUBLIC' },
              ] as const
            ).map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScopeFilter(sc.id)}
                className={[
                  'px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider border cursor-pointer',
                  scopeFilter === sc.id
                    ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)]'
                    : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)]',
                ].join(' ')}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-[var(--h-muted)] tabular-nums shrink-0">
            <span className="inline-flex items-center gap-1">
              <SlidersHorizontal className="w-3 h-3 text-[var(--h-accent)]" />
              {users.length} {users.length === 1 ? 'LIFTER' : 'LIFTERS'}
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
                className="text-[var(--h-gold)] font-bold hover:underline cursor-pointer"
              >
                RESET
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-9 px-2 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[10px] uppercase text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
          >
            <option value="all">ALL ROLES</option>
            <option value="admin">ADMIN</option>
            <option value="coach">COACH</option>
            <option value="member">MEMBER</option>
          </select>

          <select
            aria-label="Filter by goal"
            value={goalFilter}
            onChange={(e) => setGoalFilter(e.target.value)}
            className="h-9 px-2 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[10px] uppercase text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
          >
            <option value="all">ALL GOALS</option>
            <option value="strength">STRENGTH</option>
            <option value="hypertrophy">HYPERTROPHY</option>
            <option value="powerlifting">POWERLIFTING</option>
            <option value="general">GENERAL</option>
          </select>

          <select
            aria-label="Filter by auth provider"
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="h-9 px-2 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[10px] uppercase text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
          >
            <option value="all">ALL PROVIDERS</option>
            <option value="email">EMAIL / PASSWORD</option>
            <option value="apple">APPLE</option>
            <option value="google">GOOGLE</option>
            <option value="meta">META</option>
          </select>

          <select
            aria-label="Sort lifters"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'newest' | 'active' | 'name')
            }
            className="h-9 px-2 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[10px] uppercase text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
          >
            <option value="newest">SORT: NEWEST</option>
            <option value="active">SORT: LAST ACTIVE</option>
            <option value="name">SORT: NAME A-Z</option>
          </select>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-1 pt-0.5">
            {(['all', 'active', 'suspended'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={[
                  'px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider border cursor-pointer',
                  statusFilter === st
                    ? 'bg-[var(--h-badge-bg)] border-[var(--h-badge-bg)] text-[var(--h-badge-ink)]'
                    : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)]',
                ].join(' ')}
              >
                STATUS: {st}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results List */}
      {error ? (
        <div className="p-4">
          <div className="p-3 bg-[var(--h-accent-soft)] border-l-4 border-l-[var(--h-accent)] font-mono text-xs text-[var(--h-ink)]">
            {error}
          </div>
        </div>
      ) : loading ? (
        <div className="px-4 py-12 text-center font-mono text-[11px] uppercase tracking-widest text-[var(--h-muted)]">
          CONSULTING THE PANTHEON...
        </div>
      ) : users.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title={
              scopeFilter === 'friends'
                ? 'No Companions Linked Yet'
                : 'No Lifters Found'
            }
            description={
              scopeFilter === 'friends'
                ? 'Enter a friend’s secret ID-code above to view their private profile and training progress.'
                : 'No visible champions match the active Pantheon filters.'
            }
          />
        </div>
      ) : (
        <ul className="divide-y divide-[var(--h-rule)] bg-[var(--h-canvas)]">
          {users.map((user) => {
            const isSelf = currentUser.id === user.id;
            return (
              <li key={user.id}>
                <button
                  type="button"
                  onClick={() => openUserDetail(user)}
                  className="w-full text-left px-4 py-3.5 hover:bg-[var(--h-hover)] transition-colors flex items-start gap-3 cursor-pointer"
                >
                  {/* Monogram Avatar */}
                  <div
                    className={[
                      'h-10 w-10 shrink-0 flex items-center justify-center font-display text-xs font-extrabold uppercase chamfer-sm border',
                      user.status === 'suspended'
                        ? 'bg-[var(--h-band)] text-[var(--h-faint)] border-[var(--h-rule-strong)]'
                        : user.role === 'admin'
                          ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] border-[var(--h-accent)]'
                          : 'bg-[var(--h-badge-bg)] text-[var(--h-badge-ink)] border-[var(--h-rule-strong)]',
                    ].join(' ')}
                  >
                    {getInitials(user.displayName)}
                  </div>

                  {/* Main Metadata */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-condensed text-base font-extrabold uppercase tracking-wide text-[var(--h-ink)] truncate">
                        {user.displayName}
                      </span>
                      {isSelf && (
                        <span className="px-1.5 py-0.5 bg-[var(--h-done-bg)] border border-[var(--h-done-border)] text-[var(--h-done-text)] font-mono text-[8px] font-extrabold uppercase">
                          YOU
                        </span>
                      )}
                      {user.isFriend && (
                        <span className="px-1.5 py-0.5 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] text-[var(--h-gold)] font-mono text-[8px] font-extrabold uppercase">
                          COMPANION
                        </span>
                      )}
                      <span
                        className={[
                          'px-1.5 py-0.5 font-mono text-[8px] font-extrabold uppercase tracking-wider',
                          roleBadgeClass(user.role),
                        ].join(' ')}
                      >
                        {user.role}
                      </span>
                      {user.profileVisibility === 'private' && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] text-[var(--h-muted)] font-mono text-[8px] font-bold uppercase">
                          <Lock className="w-2.5 h-2.5" />
                          PRIVATE
                        </span>
                      )}
                      {user.status === 'suspended' && (
                        <span className="px-1.5 py-0.5 bg-[var(--h-accent-soft)] border border-[var(--h-accent-border)] text-[var(--h-accent)] font-mono text-[8px] font-extrabold uppercase">
                          SUSPENDED
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 font-mono text-[10px] text-[var(--h-muted)] flex-wrap">
                      <span className="text-[var(--h-ink-body)] font-semibold">
                        @{user.username}
                      </span>
                      <span className="text-[var(--h-faint)]">·</span>
                      <span className="inline-flex items-center gap-1 truncate">
                        {user.emailMasked && (
                          <Lock className="w-2.5 h-2.5 text-[var(--h-faint)] shrink-0" />
                        )}
                        {user.email}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5 font-mono text-[9px] uppercase tracking-wider">
                      <span className="px-1.5 py-0.5 bg-[var(--h-surface)] border border-[var(--h-rule)] text-[var(--h-ink-body)]">
                        {user.primaryGoal}
                      </span>
                      <span className="px-1.5 py-0.5 bg-[var(--h-surface)] border border-[var(--h-rule)] text-[var(--h-muted)]">
                        {user.experienceLevel} · {user.unitPreference}
                      </span>
                      {user.hasPassword && (
                        <span className="px-1.5 py-0.5 bg-[var(--h-band)] text-[var(--h-ink-body)]">
                          EMAIL
                        </span>
                      )}
                      {user.providers.map((p) => (
                        <span
                          key={p}
                          className="px-1.5 py-0.5 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] text-[var(--h-gold)]"
                        >
                          {p}
                        </span>
                      ))}
                    </div>

                    <div className="font-mono text-[9px] text-[var(--h-faint)] uppercase tabular-nums pt-0.5">
                      {user.workoutsCount}{' '}
                      {user.workoutsCount === 1 ? 'LABOUR' : 'LABOURS'} · LAST
                      LOGIN: {formatShortTimestamp(user.lastLoginAt)}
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
            ? `@${selectedUser.username} // ${selectedUser.profileVisibility.toUpperCase()} · ${selectedUser.role.toUpperCase()}`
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
            <div className="p-3.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] border-l-4 border-l-[var(--h-accent)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] flex items-center gap-1.5">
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

            <div className="p-3 bg-[var(--h-surface)] border border-[var(--h-rule)] space-y-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
                LIFTER PROFILE
              </span>
              <div className="grid grid-cols-2 gap-y-1.5 font-mono text-[11px] uppercase">
                <span className="text-[var(--h-muted)]">PRIMARY GOAL</span>
                <span className="text-[var(--h-ink)] font-bold text-right">
                  {selectedUser.primaryGoal}
                </span>
                <span className="text-[var(--h-muted)]">EXPERIENCE</span>
                <span className="text-[var(--h-ink)] font-bold text-right">
                  {selectedUser.experienceLevel}
                </span>
                <span className="text-[var(--h-muted)]">UNITS</span>
                <span className="text-[var(--h-ink)] font-bold text-right">
                  {selectedUser.unitPreference}
                </span>
                <span className="text-[var(--h-muted)]">BODYWEIGHT</span>
                <span className="text-[var(--h-ink)] font-bold text-right">
                  {selectedUser.bodyweight
                    ? `${selectedUser.bodyweight} ${selectedUser.unitPreference}`
                    : 'UNSET'}
                </span>
              </div>
              {selectedUser.bio && (
                <p className="text-xs text-[var(--h-ink-body)] border-t border-[var(--h-rule-soft)] pt-2 mt-2 leading-relaxed">
                  {selectedUser.bio}
                </p>
              )}
            </div>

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
                    <select
                      id="admin-edit-role"
                      value={editRole}
                      disabled={selectedUser.id === currentUser.id}
                      onChange={(e) => setEditRole(e.target.value as UserRole)}
                      className="w-full h-10 px-2 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-xs uppercase text-[var(--h-ink)] disabled:opacity-50"
                    >
                      <option value="member">MEMBER</option>
                      <option value="coach">COACH</option>
                      <option value="admin">ADMIN</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-edit-status"
                      className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1"
                    >
                      STATUS
                    </label>
                    <select
                      id="admin-edit-status"
                      value={editStatus}
                      disabled={selectedUser.id === currentUser.id}
                      onChange={(e) =>
                        setEditStatus(e.target.value as UserStatus)
                      }
                      className="w-full h-10 px-2 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-xs uppercase text-[var(--h-ink)] disabled:opacity-50"
                    >
                      <option value="active">ACTIVE</option>
                      <option value="suspended">SUSPENDED</option>
                    </select>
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

      {/* Admin Add Lifter Modal */}
      <Modal
        id="admin-create-user-modal"
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Lifter to Pantheon"
        subtitle="ADMINISTRATION // DIRECT ACCOUNT PROVISIONING"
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
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="w-full h-10 px-2 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-xs uppercase text-[var(--h-ink)]"
              >
                <option value="member">MEMBER</option>
                <option value="coach">COACH</option>
                <option value="admin">ADMIN</option>
              </select>
            </div>
            <div>
              <label className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1">
                VISIBILITY
              </label>
              <select
                value={newVisibility}
                onChange={(e) =>
                  setNewVisibility(e.target.value as ProfileVisibility)
                }
                className="w-full h-10 px-2 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-xs uppercase text-[var(--h-ink)]"
              >
                <option value="public">PUBLIC</option>
                <option value="private">PRIVATE</option>
              </select>
            </div>
            <div>
              <label className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1">
                PRIMARY GOAL
              </label>
              <select
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value as PrimaryGoal)}
                className="w-full h-10 px-2 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-xs uppercase text-[var(--h-ink)]"
              >
                <option value="strength">STRENGTH</option>
                <option value="hypertrophy">HYPERTROPHY</option>
                <option value="powerlifting">POWERLIFTING</option>
                <option value="general">GENERAL</option>
              </select>
            </div>
            <div>
              <label className="block font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] mb-1">
                EXPERIENCE / UNITS
              </label>
              <div className="grid grid-cols-2 gap-1">
                <select
                  value={newLevel}
                  onChange={(e) =>
                    setNewLevel(e.target.value as ExperienceLevel)
                  }
                  className="h-10 px-1.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[10px] uppercase text-[var(--h-ink)]"
                >
                  <option value="beginner">BEG</option>
                  <option value="intermediate">INT</option>
                  <option value="advanced">ADV</option>
                </select>
                <select
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value as UnitPreference)}
                  className="h-10 px-1.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[10px] uppercase text-[var(--h-ink)]"
                >
                  <option value="kg">KG</option>
                  <option value="lb">LB</option>
                </select>
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
