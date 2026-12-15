import {
  AlertTriangle,
  Camera,
  Check,
  ChevronRight,
  Construction,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MonitorSmartphone,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { ApiRequestError, heraclesApi } from '../../api/heraclesApi';
import { AvatarCropModal } from '../../components/AvatarCropModal';
import { Button } from '../../components/Button';
import { CrestPickerModal } from '../../components/CrestPickerModal';
import { FoilCard } from '../../components/FoilCard';
import { HeraclesLogo } from '../../components/HeraclesLogo';
import {
  HeraclesSelect,
  type SelectOption,
} from '../../components/HeraclesSelect';
import { Modal } from '../../components/Modal';
import {
  OlympianRankBadge,
  OlympianRankCrest,
} from '../../components/OlympianRankBadge';
import {
  SocialLinksPicker,
  type PendingSocialDraft,
  type SocialCommitResult,
} from '../../components/SocialLinksPicker';
import { UserAvatar } from '../../components/UserAvatar';
import { computeOlympianRank } from '../../utils/olympianRank';
import {
  formatChampionRole,
  formatHeightCm,
  parseHobbiesList,
} from '../../utils/championProfile';
import {
  getCrestPaletteMeta,
  getCrestShapeMeta,
  useActiveCrest,
} from '../../utils/crest';
import { playForgeSound } from '../../utils/forgeAudio';
import { generateChampionTitle } from '../../utils/mythicTitles';
import { buildHistoricalPRSummaryMap } from '../../utils/personalRecords';
import { calculateWorkoutVolume, formatVolume } from '../../utils/workoutMath';
import type {
  ChampionGender,
  ExperienceLevel,
  OAuthProviderMeta,
  PrimaryGoal,
  ProfileVisibility,
  SessionItem,
  SocialLinks,
  UnitPreference,
  UserAccount,
} from '../../types/auth';
import type { WorkoutSession } from '../../types/fitness';
import {
  AppleUnderConstructionModal,
  OAuthSetupModal,
  ProviderGlyph,
} from '../auth/OAuthBrandIcons';
import { PasswordStrengthMeter } from '../auth/PasswordStrengthMeter';

const PROFILE_GENDER_OPTIONS: readonly {
  value: ChampionGender;
  label: string;
  hint: string;
}[] = [
  { value: 'male', label: 'Male', hint: 'Lord / Warlord / King' },
  { value: 'female', label: 'Female', hint: 'Goddess / Valkyrie / Queen' },
  { value: 'neutral', label: 'Neutral', hint: 'Titan / Sovereign / Legend' },
];

const PROFILE_UNIT_OPTIONS: readonly SelectOption<UnitPreference>[] = [
  { value: 'kg', label: 'Kilograms (KG)' },
  { value: 'lb', label: 'Pounds (LB)' },
];

const PROFILE_EXPERIENCE_OPTIONS: readonly SelectOption<ExperienceLevel>[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const PROFILE_GOAL_OPTIONS: readonly SelectOption<PrimaryGoal>[] = [
  { value: 'strength', label: 'Strength' },
  { value: 'hypertrophy', label: 'Hypertrophy' },
  { value: 'powerlifting', label: 'Powerlifting' },
  { value: 'general', label: 'General' },
];

interface MyAccountViewProps {
  user: UserAccount;
  completedWorkouts: WorkoutSession[];
  sessions: SessionItem[];
  providers: OAuthProviderMeta[];
  mythicAiConfigured?: boolean;
  onUserUpdated: (user: UserAccount) => void;
  onSessionsUpdated: (sessions: SessionItem[]) => void;
  onLoggedOut: () => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function MyAccountView({
  user,
  completedWorkouts,
  sessions,
  providers,
  mythicAiConfigured = false,
  onUserUpdated,
  onSessionsUpdated,
  onLoggedOut,
}: MyAccountViewProps) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [profileVisibility, setProfileVisibility] = useState<ProfileVisibility>(
    user.profileVisibility,
  );
  const [unitPreference, setUnitPreference] = useState<UnitPreference>(
    user.unitPreference,
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    user.experienceLevel,
  );
  const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoal>(user.primaryGoal);
  const [gender, setGender] = useState<ChampionGender>(
    user.gender ?? 'neutral',
  );
  const [bodyweight, setBodyweight] = useState(
    user.bodyweight !== null ? String(user.bodyweight) : '',
  );
  const [age, setAge] = useState(user.age !== null ? String(user.age) : '');
  const [heightCm, setHeightCm] = useState(
    user.heightCm !== null ? String(user.heightCm) : '',
  );
  const [address, setAddress] = useState(user.address ?? '');
  const [hobbies, setHobbies] = useState(user.hobbies ?? '');
  const [bio, setBio] = useState(user.bio);
  const currentSocialLinks: SocialLinks = user.socialLinks ?? {};
  const pendingSocialDraftRef = useRef<PendingSocialDraft | null>(null);
  const [socialPickerResetKey, setSocialPickerResetKey] = useState(0);

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [medallionOpen, setMedallionOpen] = useState(false);

  const athletePassport = useMemo(() => {
    const totalTonnage = completedWorkouts.reduce(
      (sum, w) => sum + calculateWorkoutVolume(w),
      0,
    );
    const prMap = buildHistoricalPRSummaryMap(completedWorkouts);
    let totalPRMedals = 0;
    for (const summary of prMap.values()) {
      totalPRMedals += summary.totalMedals;
    }
    return {
      totalTonnage,
      totalPRMedals,
      rank: computeOlympianRank(totalTonnage),
    };
  }, [completedWorkouts]);

  // Privacy / secret ID-code state
  const [visibilityBusy, setVisibilityBusy] = useState(false);
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [privacyFeedback, setPrivacyFeedback] = useState<string | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  // Session actions
  const [sessionBusy, setSessionBusy] = useState(false);
  const [sessionFeedback, setSessionFeedback] = useState<string | null>(null);
  const [setupModalProvider, setSetupModalProvider] =
    useState<OAuthProviderMeta | null>(null);
  const [appleConstructionOpen, setAppleConstructionOpen] = useState(false);

  const handleCommitSocialLinks = async (
    next: SocialLinks,
  ): Promise<SocialCommitResult> => {
    try {
      const res = await heraclesApi.updateMe({ socialLinks: next });
      const savedLinks = res.user.socialLinks ?? {};
      onUserUpdated(res.user);
      return { error: null, socialLinks: savedLinks };
    } catch (err) {
      return {
        error:
          err instanceof ApiRequestError
            ? err.message
            : 'Could not save social link.',
      };
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileMessage(null);
    setProfileSaving(true);

    try {
      const parsedBw =
        bodyweight.trim() === '' ? null : Number.parseFloat(bodyweight.trim());
      const parsedAge =
        age.trim() === '' ? null : Number.parseInt(age.trim(), 10);
      const parsedHeight =
        heightCm.trim() === '' ? null : Number.parseFloat(heightCm.trim());

      // Flush any unsaved social handle/URL typed inside the Link Socials dropdown
      const mergedSocials: SocialLinks = { ...currentSocialLinks };
      const pendingDraft = pendingSocialDraftRef.current;
      if (pendingDraft) {
        const trimmedDraft = pendingDraft.value.trim();
        if (trimmedDraft) {
          mergedSocials[pendingDraft.platform] = trimmedDraft;
        } else {
          delete mergedSocials[pendingDraft.platform];
        }
      }

      const res = await heraclesApi.updateMe({
        displayName: displayName.trim(),
        username: username.trim().toLowerCase(),
        profileVisibility,
        unitPreference,
        experienceLevel,
        primaryGoal,
        gender,
        bodyweight: parsedBw,
        age: parsedAge,
        heightCm: parsedHeight,
        address: address.trim(),
        hobbies: hobbies.trim(),
        socialLinks: mergedSocials,
        bio: bio.trim(),
      });
      onUserUpdated(res.user);
      if (pendingDraft) {
        pendingSocialDraftRef.current = null;
        setSocialPickerResetKey((k) => k + 1);
      }
      playForgeSound('seal');
      setProfileMessage('Champion dossier inscribed.');
    } catch (err) {
      playForgeSound('error');
      setProfileError(
        err instanceof ApiRequestError
          ? err.message
          : 'Could not update Champion profile.',
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const handleToggleVisibility = async (next: ProfileVisibility) => {
    if (next === profileVisibility || visibilityBusy) return;
    playForgeSound('click');
    setProfileVisibility(next);
    setVisibilityBusy(true);
    setPrivacyFeedback(null);
    try {
      const res = await heraclesApi.updateMe({ profileVisibility: next });
      onUserUpdated(res.user);
      setPrivacyFeedback(
        next === 'private'
          ? 'Champion profile set to PRIVATE. Only Champions with your secret ID-code can find you and view your progress.'
          : 'Champion profile set to PUBLIC. Visible in the Hall of Champions.',
      );
    } catch (err) {
      playForgeSound('error');
      setProfileVisibility(user.profileVisibility);
      setPrivacyFeedback(
        err instanceof Error ? err.message : 'Could not update visibility.',
      );
    } finally {
      setVisibilityBusy(false);
    }
  };

  const handleCopyFriendCode = async () => {
    if (!user.friendCode) return;
    playForgeSound('click');
    try {
      await navigator.clipboard.writeText(user.friendCode);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 1800);
    } catch {
      // Clipboard blocked in sandbox
    }
  };

  const handleRotateFriendCode = async () => {
    setCodeBusy(true);
    setPrivacyFeedback(null);
    try {
      const res = await heraclesApi.rotateFriendCode();
      onUserUpdated(res.user);
      playForgeSound('seal');
      setPrivacyFeedback(
        'Secret ID-code regenerated. Your previous code is no longer valid.',
      );
    } catch (err) {
      playForgeSound('error');
      setPrivacyFeedback(
        err instanceof Error ? err.message : 'Could not rotate secret ID-code.',
      );
    } finally {
      setCodeBusy(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwMessage(null);
    setPwSaving(true);
    try {
      const res = await heraclesApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      onSessionsUpdated(res.sessions);
      onUserUpdated({ ...user, hasPassword: true });
      playForgeSound('seal');
      setPwMessage(
        res.revokedOtherSessions > 0
          ? `Password updated. Revoked ${res.revokedOtherSessions} other active ${res.revokedOtherSessions === 1 ? 'session' : 'sessions'}.`
          : 'Password updated.',
      );
    } catch (err) {
      playForgeSound('error');
      setPwError(
        err instanceof ApiRequestError
          ? err.message
          : 'Could not change password.',
      );
    } finally {
      setPwSaving(false);
    }
  };

  const handleLogoutCurrent = async () => {
    setSessionBusy(true);
    try {
      await heraclesApi.logout();
      onLoggedOut();
    } finally {
      setSessionBusy(false);
    }
  };

  const handleLogoutOthers = async () => {
    setSessionBusy(true);
    setSessionFeedback(null);
    try {
      const res = await heraclesApi.logoutAll(false);
      onSessionsUpdated(res.sessions);
      setSessionFeedback(
        res.revokedCount > 0
          ? `Signed out ${res.revokedCount} other ${res.revokedCount === 1 ? 'session' : 'sessions'}.`
          : 'No other active sessions to revoke.',
      );
    } catch (err) {
      setSessionFeedback(
        err instanceof Error ? err.message : 'Failed to revoke other sessions.',
      );
    } finally {
      setSessionBusy(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setSessionBusy(true);
    setSessionFeedback(null);
    try {
      const res = await heraclesApi.revokeSession(sessionId);
      if (res.revokedCurrent) {
        onLoggedOut();
      } else {
        onSessionsUpdated(res.sessions);
        setSessionFeedback('Session revoked.');
      }
    } catch (err) {
      setSessionFeedback(
        err instanceof Error ? err.message : 'Could not revoke session.',
      );
    } finally {
      setSessionBusy(false);
    }
  };

  const handleConnectProvider = (prov: OAuthProviderMeta) => {
    if (prov.provider === 'apple' && !prov.configured) {
      playForgeSound('click');
      setAppleConstructionOpen(true);
      return;
    }
    if (!prov.configured) {
      setSetupModalProvider(prov);
      return;
    }
    window.location.assign(`/api/auth/oauth/${prov.provider}/start?mode=link`);
  };

  const activeCrest = useActiveCrest();
  const activeShapeMeta = getCrestShapeMeta(activeCrest.shape);
  const activePaletteMeta = getCrestPaletteMeta(activeCrest.palette);
  const [crestPickerOpen, setCrestPickerOpen] = useState(false);
  const [openSheet, setOpenSheet] = useState<
    'profile' | 'security' | 'privacy' | null
  >(null);
  const championTitle = useMemo(
    () => generateChampionTitle(completedWorkouts, 0, gender),
    [completedWorkouts, gender],
  );
  const profileSummary = useMemo(() => {
    const parts: string[] = [];
    const expLabel = PROFILE_EXPERIENCE_OPTIONS.find(
      (o) => o.value === experienceLevel,
    )?.label;
    const goalLabel = PROFILE_GOAL_OPTIONS.find(
      (o) => o.value === primaryGoal,
    )?.label;
    if (expLabel) parts.push(expLabel);
    if (goalLabel) parts.push(goalLabel);
    if (bodyweight.trim()) {
      parts.push(`${bodyweight.trim()} ${unitPreference}`);
    } else {
      parts.push(unitPreference.toUpperCase());
    }
    return parts.join(' · ');
  }, [experienceLevel, primaryGoal, bodyweight, unitPreference]);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingCrop, setPendingCrop] = useState<{
    id: number;
    url: string;
  } | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarNotice, setAvatarNotice] = useState<string | null>(null);

  // Stronghold: Data Export & Permanent Account Deletion
  const [exportBusy, setExportBusy] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleExportMyData = async () => {
    setExportBusy(true);
    setExportNotice(null);
    try {
      const data = await heraclesApi.exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `heracles-export-${user.username}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      playForgeSound('seal');
      setExportNotice('Full Champion data archive exported (JSON).');
    } catch (err) {
      playForgeSound('error');
      setExportNotice(
        err instanceof Error ? err.message : 'Could not export account data.',
      );
    } finally {
      setExportBusy(false);
    }
  };

  const handleDeleteMyAccount = async (e: FormEvent) => {
    e.preventDefault();
    setDeleteError(null);
    if (deleteConfirm.trim().toUpperCase() !== 'DELETE') {
      playForgeSound('error');
      setDeleteError('Type DELETE in all caps to confirm.');
      return;
    }
    setDeleteBusy(true);
    try {
      await heraclesApi.deleteMyAccount({
        confirm: deleteConfirm.trim().toUpperCase(),
        ...(user.hasPassword ? { currentPassword: deletePassword } : {}),
      });
      playForgeSound('remove');
      setDeleteModalOpen(false);
      onLoggedOut();
    } catch (err) {
      playForgeSound('error');
      setDeleteError(
        err instanceof ApiRequestError
          ? err.message
          : 'Could not delete your account. Please try again.',
      );
    } finally {
      setDeleteBusy(false);
    }
  };

  useEffect(() => {
    const url = pendingCrop?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [pendingCrop]);

  const handleAvatarFilePicked = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarNotice(null);
    const url = URL.createObjectURL(file);
    setPendingCrop({ id: Date.now(), url });
  };

  const handleConfirmCroppedAvatar = async (croppedDataUrl: string) => {
    setAvatarBusy(true);
    setAvatarNotice(null);
    try {
      const res = await heraclesApi.updateMe({ avatarUrl: croppedDataUrl });
      onUserUpdated(res.user);
      setPendingCrop(null);
      playForgeSound('seal');
      setAvatarNotice('Profile photo cropped & saved.');
    } catch (err) {
      playForgeSound('error');
      setAvatarNotice(
        err instanceof Error ? err.message : 'Could not update profile photo.',
      );
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleClearAvatar = async () => {
    setAvatarBusy(true);
    setAvatarNotice(null);
    try {
      const res = await heraclesApi.updateMe({ avatarUrl: null });
      onUserUpdated(res.user);
      playForgeSound('remove');
      setAvatarNotice('Profile photo cleared.');
    } catch (err) {
      playForgeSound('error');
      setAvatarNotice(
        err instanceof Error ? err.message : 'Could not clear profile photo.',
      );
    } finally {
      setAvatarBusy(false);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-sans text-base sm:text-[13px] text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)] focus:ring-2 focus:ring-[var(--h-accent-soft)] transition-all';
  const numInputClass =
    'w-full h-11 px-3 rounded-xl bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-[13px] text-[var(--h-ink)] tabular-nums placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)] focus:ring-2 focus:ring-[var(--h-accent-soft)] transition-all';
  const labelClass =
    'block font-sans text-[12px] font-semibold text-[var(--h-muted)] mb-1.5';

  return (
    <div className="safe-x py-5 space-y-4 pb-10">
      {/* Athlete Hero Card with Interactive Gold-Foil Collector Sheen */}
      <FoilCard
        maxTilt={3}
        className="bento-card rounded-2xl bg-[var(--h-surface)] border border-[var(--h-rule)]"
      >
      <section className="p-5 space-y-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            <UserAvatar
              src={user.avatarUrl}
              name={user.displayName}
              role={user.role}
              status={user.status}
              size={64}
              ring
            />
            <button
              id="account-upload-avatar-btn"
              type="button"
              disabled={avatarBusy}
              onClick={() => galleryInputRef.current?.click()}
              aria-label="Choose and crop profile photo"
              title="Choose & crop profile photo"
              className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-[var(--h-ink)] text-[var(--h-canvas)] border-2 border-[var(--h-surface)] flex items-center justify-center hover:bg-[var(--h-accent)] active:scale-90 transition-all cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={galleryInputRef}
              id="account-avatar-gallery-input"
              type="file"
              accept="image/*"
              onChange={handleAvatarFilePicked}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              id="account-avatar-camera-input"
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleAvatarFilePicked}
              className="hidden"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-[-0.01em] text-[var(--h-ink)] truncate">
                {user.displayName}
              </h2>
              {user.role !== 'member' && (
                <span className="px-2 py-0.5 rounded-full bg-[var(--h-accent-soft)] font-sans text-[10px] font-semibold text-[var(--h-accent)] shrink-0">
                  {formatChampionRole(user.role)}
                </span>
              )}
            </div>
            <p className="font-sans text-[12px] text-[var(--h-muted)] truncate mt-0.5">
              @{user.username} · {user.email}
            </p>
            <p className="font-sans text-[11px] text-[var(--h-faint)] truncate mt-1">
              {profileSummary}
            </p>
          </div>
        </div>

        {/* Athlete Passport Stats */}
        <div
          id="agora-athlete-passport"
          className="grid grid-cols-3 gap-2"
        >
          <div className="px-3 py-2.5 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule-soft)] text-center">
            <p className="font-mono text-base font-bold tabular-nums text-[var(--h-ink)] leading-tight">
              {completedWorkouts.length}
            </p>
            <p className="font-sans text-[10px] font-semibold uppercase tracking-wider text-[var(--h-muted)] mt-0.5">
              Labours
            </p>
          </div>
          <div className="px-3 py-2.5 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule-soft)] text-center">
            <p className="font-mono text-base font-bold tabular-nums text-[var(--h-ink)] leading-tight truncate">
              {formatVolume(athletePassport.totalTonnage)}
            </p>
            <p className="font-sans text-[10px] font-semibold uppercase tracking-wider text-[var(--h-muted)] mt-0.5">
              Tonnage
            </p>
          </div>
          <div className="px-3 py-2.5 rounded-xl bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] text-center">
            <p className="font-mono text-base font-bold tabular-nums text-[var(--h-gold-ink)] leading-tight">
              {athletePassport.totalPRMedals}
            </p>
            <p className="font-sans text-[10px] font-semibold uppercase tracking-wider text-[var(--h-gold-ink)]/85 mt-0.5">
              PR Medals
            </p>
          </div>
        </div>

        {/* Evolving Olympian Rank Medallion & Progress */}
        <OlympianRankBadge
          totalVolumeKg={athletePassport.totalTonnage}
          variant="progress"
        />

        {/* Champion Epithet Ribbon */}
        <div
          id="profile-champion-title"
          className="px-3.5 py-3 rounded-xl bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] flex items-start gap-2.5"
        >
          <Crown className="w-4 h-4 text-[var(--h-gold)] shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <span className="font-sans text-[11px] font-semibold text-[var(--h-gold)] block">
              Champion Epithet · {championTitle.badge}
            </span>
            <p className="font-display text-sm font-extrabold tracking-[-0.01em] text-[var(--h-ink)] leading-snug break-words mt-0.5">
              &ldquo;{championTitle.title}&rdquo;
            </p>
            <p className="font-sans text-[11px] text-[var(--h-muted)] leading-snug break-words mt-0.5">
              {championTitle.subtitle}
            </p>
          </div>
        </div>

        {/* Photo Actions + Medallion + Quick Friend Code Copy */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--h-rule-soft)]">
          <div className="flex items-center flex-wrap gap-1.5">
            <button
              id="account-photo-gallery-btn"
              type="button"
              disabled={avatarBusy}
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-8 px-3 rounded-full border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-accent)] active:scale-95 transition-all font-sans text-[12px] font-semibold text-[var(--h-ink)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[var(--h-accent)]" />
              Gallery
            </button>
            <button
              id="account-photo-camera-btn"
              type="button"
              disabled={avatarBusy}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-8 px-3 rounded-full border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-accent)] active:scale-95 transition-all font-sans text-[12px] font-semibold text-[var(--h-ink)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5 text-[var(--h-accent)]" />
              Camera
            </button>
            <button
              id="account-open-medallion-btn"
              type="button"
              onClick={() => {
                playForgeSound('seal');
                setMedallionOpen(true);
              }}
              className="min-h-8 px-3 rounded-full border border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] hover:border-[var(--h-gold)] active:scale-95 transition-all font-sans text-[12px] font-semibold text-[var(--h-gold-ink)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--h-gold)]" />
              Medallion
            </button>
            {user.avatarUrl && (
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => void handleClearAvatar()}
                className="min-h-8 px-2.5 rounded-full font-sans text-[12px] font-semibold text-[var(--h-muted)] hover:text-[var(--h-accent)] transition-colors cursor-pointer disabled:opacity-50"
              >
                Reset
              </button>
            )}
          </div>

          {user.friendCode && (
            <button
              type="button"
              onClick={() => void handleCopyFriendCode()}
              title="Copy your friend code"
              className="min-h-8 px-3 rounded-full bg-[var(--h-band)] border border-[var(--h-rule)] hover:border-[var(--h-accent)] active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span className="font-mono text-[11px] font-bold text-[var(--h-ink)] tracking-wider">
                {user.friendCode}
              </span>
              {codeCopied ? (
                <Check className="w-3.5 h-3.5 text-[var(--h-done-accent)]" />
              ) : (
                <Copy className="w-3 h-3 text-[var(--h-muted)]" />
              )}
            </button>
          )}
        </div>

        {avatarNotice && (
          <p className="font-sans text-[12px] font-medium text-[var(--h-done-text)]">
            {avatarNotice}
          </p>
        )}
      </section>
      </FoilCard>

      {/* Grouped Native Settings List */}
      <section className="rounded-2xl bg-[var(--h-surface)] border border-[var(--h-rule)] divide-y divide-[var(--h-rule-soft)] overflow-hidden">
        <button
          id="account-open-profile-sheet-btn"
          type="button"
          onClick={() => {
            playForgeSound('click');
            setProfileMessage(null);
            setProfileError(null);
            setOpenSheet('profile');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--h-band)] active:bg-[var(--h-band)] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule-soft)] flex items-center justify-center shrink-0">
              <UserRound className="w-4 h-4 text-[var(--h-accent)]" />
            </span>
            <div className="min-w-0">
              <span className="font-sans text-[14px] font-semibold text-[var(--h-ink)] block truncate">
                Edit Profile &amp; Body Stats
              </span>
              <span className="font-sans text-[12px] text-[var(--h-muted)] block truncate mt-0.5">
                {profileSummary} · Title style, bio &amp; socials
              </span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--h-faint)] shrink-0" />
        </button>

        <button
          id="account-open-security-sheet-btn"
          type="button"
          onClick={() => {
            playForgeSound('click');
            setPwMessage(null);
            setPwError(null);
            setSessionFeedback(null);
            setOpenSheet('security');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--h-band)] active:bg-[var(--h-band)] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule-soft)] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-[var(--h-accent)]" />
            </span>
            <div className="min-w-0">
              <span className="font-sans text-[14px] font-semibold text-[var(--h-ink)] block truncate">
                Sign-In &amp; Security
              </span>
              <span className="font-sans text-[12px] text-[var(--h-muted)] block truncate mt-0.5">
                Password, connected accounts &amp; {sessions.length} active{' '}
                {sessions.length === 1 ? 'session' : 'sessions'}
              </span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--h-faint)] shrink-0" />
        </button>

        <button
          id="account-open-crest-picker-btn"
          type="button"
          onClick={() => {
            playForgeSound('click');
            setCrestPickerOpen(true);
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--h-band)] active:bg-[var(--h-band)] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-[22.5%] overflow-hidden border border-[var(--h-rule-strong)] shrink-0 block">
              <HeraclesLogo size={36} framed />
            </span>
            <div className="min-w-0">
              <span className="font-sans text-[14px] font-semibold text-[var(--h-ink)] block truncate">
                App Icon &amp; Crest
              </span>
              <span className="font-sans text-[12px] text-[var(--h-muted)] block truncate mt-0.5">
                {activeShapeMeta.label} · {activePaletteMeta.label}
              </span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--h-faint)] shrink-0" />
        </button>

        <button
          id="account-open-privacy-sheet-btn"
          type="button"
          onClick={() => {
            playForgeSound('click');
            setPrivacyFeedback(null);
            setExportNotice(null);
            setOpenSheet('privacy');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--h-band)] active:bg-[var(--h-band)] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule-soft)] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-[var(--h-gold)]" />
            </span>
            <div className="min-w-0">
              <span className="font-sans text-[14px] font-semibold text-[var(--h-ink)] block truncate">
                Privacy &amp; Data
              </span>
              <span className="font-sans text-[12px] text-[var(--h-muted)] block truncate mt-0.5">
                {profileVisibility === 'public' ? 'Public' : 'Private'} profile
                · Friend code, export &amp; deletion
              </span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--h-faint)] shrink-0" />
        </button>
      </section>

      {/* Sign Out */}
      <Button
        id="account-signout-btn"
        variant="danger"
        size="lg"
        fullWidth
        disabled={sessionBusy}
        onClick={() => void handleLogoutCurrent()}
      >
        <LogOut className="w-4 h-4" />
        Sign Out
      </Button>

      {/* Sheet 1: Edit Profile & Body Stats */}
      <Modal
        id="account-profile-modal"
        open={openSheet === 'profile'}
        onClose={() => setOpenSheet(null)}
        title="Edit Profile & Body Stats"
        subtitle="Identity, vitals, training goal & social links"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          {profileError && (
            <div className="p-3 rounded-xl bg-[var(--h-accent-soft)] border border-[var(--h-accent)]/30 font-sans text-[12px] text-[var(--h-ink)]">
              {profileError}
            </div>
          )}
          {profileMessage && (
            <div className="p-3 rounded-xl bg-[var(--h-done-bg)] border border-[var(--h-done-border)] font-sans text-[12px] font-medium text-[var(--h-done-text)] flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              {profileMessage}
            </div>
          )}

          {/* Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="profile-display-name" className={labelClass}>
                Display name
              </label>
              <input
                id="profile-display-name"
                type="text"
                required
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="profile-username" className={labelClass}>
                Username (@handle)
              </label>
              <input
                id="profile-username"
                type="text"
                required
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                className={inputClass}
              />
            </div>
          </div>

          {/* Gender / Title Style */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-sans text-[12px] font-semibold text-[var(--h-muted)]">
                Title style
              </span>
              <span className="font-sans text-[11px] font-medium text-[var(--h-gold)] truncate">
                {PROFILE_GENDER_OPTIONS.find((o) => o.value === gender)?.hint}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Gender and mythic title style"
              className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule)] p-1"
            >
              {PROFILE_GENDER_OPTIONS.map((opt) => {
                const active = gender === opt.value;
                return (
                  <button
                    key={opt.value}
                    id={`profile-gender-${opt.value}`}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      playForgeSound('ironTap');
                      setGender(opt.value);
                    }}
                    className={[
                      'min-h-9 px-2 py-1.5 rounded-lg font-sans text-[12px] font-semibold transition-all active:scale-95 cursor-pointer',
                      active
                        ? 'bg-[var(--h-surface)] text-[var(--h-ink)] shadow-sm border border-[var(--h-rule)]'
                        : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="font-sans text-[11px] text-[var(--h-faint)] leading-snug">
              Tailors your Champion Epithet and auto-generated workout titles.
            </p>
          </div>

          {/* Physical Vitals */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="profile-age" className={labelClass}>
                Age
              </label>
              <input
                id="profile-age"
                type="number"
                inputMode="numeric"
                min="13"
                max="120"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="26"
                className={numInputClass}
              />
            </div>
            <div>
              <label htmlFor="profile-height" className={labelClass}>
                Height (cm)
              </label>
              <input
                id="profile-height"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="90"
                max="260"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="180"
                className={numInputClass}
              />
              {heightCm.trim() !== '' &&
                Number.isFinite(Number.parseFloat(heightCm)) &&
                Number.parseFloat(heightCm) >= 90 &&
                Number.parseFloat(heightCm) <= 260 && (
                  <span className="block font-mono text-[10px] text-[var(--h-faint)] mt-1 tabular-nums">
                    {formatHeightCm(
                      Number.parseFloat(heightCm),
                      unitPreference,
                    )}
                  </span>
                )}
            </div>
            <div>
              <label htmlFor="profile-bodyweight" className={labelClass}>
                Weight ({unitPreference})
              </label>
              <input
                id="profile-bodyweight"
                type="number"
                inputMode="decimal"
                step="0.1"
                min="20"
                max="500"
                value={bodyweight}
                onChange={(e) => setBodyweight(e.target.value)}
                placeholder="82"
                className={numInputClass}
              />
            </div>
          </div>

          {/* Training Preferences */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="profile-unit" className={labelClass}>
                Units
              </label>
              <HeraclesSelect
                id="profile-unit"
                value={unitPreference}
                onChange={setUnitPreference}
                options={PROFILE_UNIT_OPTIONS}
                ariaLabel="Unit preference"
                presentation="rollout"
              />
            </div>
            <div>
              <label htmlFor="profile-experience" className={labelClass}>
                Experience
              </label>
              <HeraclesSelect
                id="profile-experience"
                value={experienceLevel}
                onChange={setExperienceLevel}
                options={PROFILE_EXPERIENCE_OPTIONS}
                ariaLabel="Experience level"
                presentation="rollout"
              />
            </div>
            <div>
              <label htmlFor="profile-goal" className={labelClass}>
                Primary goal
              </label>
              <HeraclesSelect
                id="profile-goal"
                value={primaryGoal}
                onChange={setPrimaryGoal}
                options={PROFILE_GOAL_OPTIONS}
                ariaLabel="Primary goal"
                presentation="rollout"
              />
            </div>
          </div>

          {/* Location */}
          <div>
            <label
              htmlFor="profile-address"
              className="flex items-center gap-1.5 font-sans text-[12px] font-semibold text-[var(--h-muted)] mb-1.5"
            >
              <MapPin className="w-3.5 h-3.5 text-[var(--h-accent)]" />
              Location
            </label>
            <input
              id="profile-address"
              type="text"
              maxLength={120}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Athens, Greece · Home Gym or City"
              className={inputClass}
            />
          </div>

          {/* Bio */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="profile-bio"
                className="font-sans text-[12px] font-semibold text-[var(--h-muted)]"
              >
                Bio
              </label>
              <span className="font-mono text-[10px] text-[var(--h-faint)] tabular-nums">
                {bio.length} / 320
              </span>
            </div>
            <textarea
              id="profile-bio"
              rows={2}
              maxLength={320}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Training focus, PR goals, or motto..."
              className="w-full p-3 rounded-xl bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-sans text-base sm:text-[13px] text-[var(--h-ink)] placeholder:text-[var(--h-faint)] resize-none focus:outline-none focus:border-[var(--h-accent)] focus:ring-2 focus:ring-[var(--h-accent-soft)] transition-all"
            />
          </div>

          {/* Hobbies */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="profile-hobbies"
                className="flex items-center gap-1.5 font-sans text-[12px] font-semibold text-[var(--h-muted)]"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--h-gold)]" />
                Hobbies &amp; interests
              </label>
              <span className="font-sans text-[11px] text-[var(--h-faint)]">
                Comma-separated
              </span>
            </div>
            <input
              id="profile-hobbies"
              type="text"
              maxLength={240}
              value={hobbies}
              onChange={(e) => setHobbies(e.target.value)}
              placeholder="Calisthenics, Trail Running, Boxing, Chess..."
              className={inputClass}
            />
            {parseHobbiesList(hobbies).length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {parseHobbiesList(hobbies).map((hobby) => (
                  <span
                    key={hobby}
                    className="px-2.5 py-0.5 rounded-full bg-[var(--h-band)] border border-[var(--h-rule)] font-sans text-[11px] font-medium text-[var(--h-ink-body)]"
                  >
                    {hobby}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Linked Socials */}
          <SocialLinksPicker
            key={socialPickerResetKey}
            socialLinks={currentSocialLinks}
            saving={profileSaving}
            onCommit={handleCommitSocialLinks}
            onPendingDraftChange={(draft) => {
              pendingSocialDraftRef.current = draft;
            }}
          />

          <Button
            id="save-profile-btn"
            type="submit"
            sound="none"
            fullWidth
            size="lg"
            disabled={profileSaving}
          >
            <Save className="w-4 h-4" />
            {profileSaving ? 'Saving Profile...' : 'Save Profile'}
          </Button>
        </form>
      </Modal>

      {/* Sheet 2: Sign-In & Security */}
      <Modal
        id="account-security-modal"
        open={openSheet === 'security'}
        onClose={() => setOpenSheet(null)}
        title="Sign-In & Security"
        subtitle="Connected accounts, password & active sessions"
      >
        <div className="space-y-6">
          {/* Connected Sign-In Methods */}
          <div className="space-y-2.5">
            <h4 className="font-sans text-[12px] font-semibold text-[var(--h-muted)]">
              Sign-in methods
            </h4>

            <div className="p-3.5 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <Mail className="w-4 h-4 text-[var(--h-accent)] shrink-0" />
                <div className="min-w-0">
                  <span className="font-sans text-[13px] font-semibold text-[var(--h-ink)] block">
                    Email &amp; Password
                  </span>
                  <span className="font-sans text-[11px] text-[var(--h-muted)] truncate block">
                    {user.email}
                  </span>
                </div>
              </div>
              <span
                className={[
                  'px-2.5 py-0.5 rounded-full font-sans text-[11px] font-semibold border shrink-0',
                  user.hasPassword
                    ? 'bg-[var(--h-done-bg)] border-[var(--h-done-border)] text-[var(--h-done-text)]'
                    : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)]',
                ].join(' ')}
              >
                {user.hasPassword ? 'Active' : 'Not set'}
              </span>
            </div>

            {providers.map((prov) => {
              const linked = user.providers.includes(prov.provider);
              const isAppleUnderConstruction =
                prov.provider === 'apple' && !prov.configured && !linked;
              if (isAppleUnderConstruction) {
                return (
                  <button
                    key={prov.provider}
                    id="account-oauth-apple-construction"
                    type="button"
                    onClick={() => handleConnectProvider(prov)}
                    aria-label="Apple sign-in under construction"
                    className="apple-construction-btn w-full rounded-xl overflow-hidden border transition-all active:scale-[0.99] cursor-pointer text-left"
                  >
                    <span
                      className="apple-caution-tape w-full block"
                      aria-hidden="true"
                    />
                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <ProviderGlyph
                          provider={prov.provider}
                          className="w-4 h-4 text-[var(--h-muted)] opacity-75 shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="font-sans text-[13px] font-semibold text-[var(--h-muted)] line-through decoration-[var(--h-gold)] block">
                            {prov.label}
                          </span>
                          <span className="font-sans text-[11px] text-[var(--h-gold)] block">
                            Forging in workshop
                          </span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-sans text-[10px] font-semibold border bg-[var(--h-gold-bg)] border-[var(--h-gold-border)] text-[var(--h-gold)] shrink-0">
                        <Construction className="w-3 h-3 shrink-0" />
                        Under Construction
                      </span>
                    </div>
                  </button>
                );
              }
              return (
                <div
                  key={prov.provider}
                  className="p-3.5 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule)] flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ProviderGlyph
                      provider={prov.provider}
                      className="w-4 h-4 text-[var(--h-ink)] shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="font-sans text-[13px] font-semibold text-[var(--h-ink)] block">
                        {prov.label}
                      </span>
                      <span className="font-sans text-[11px] text-[var(--h-muted)] block">
                        {linked
                          ? 'Connected to your account'
                          : prov.provider === 'meta' && prov.configured
                            ? 'Invited Meta Dev testers only'
                            : prov.configured
                              ? 'Ready to connect'
                              : 'Not configured'}
                      </span>
                    </div>
                  </div>
                  {linked ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--h-done-bg)] border border-[var(--h-done-border)] text-[var(--h-done-text)] font-sans text-[11px] font-semibold shrink-0">
                      Linked
                    </span>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleConnectProvider(prov)}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      {prov.configured ? 'Connect' : 'Setup'}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Change / Set Password */}
          <form
            onSubmit={handleChangePassword}
            className="pt-5 border-t border-[var(--h-rule-soft)] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-sans text-[13px] font-bold text-[var(--h-ink)]">
                {user.hasPassword ? 'Change Password' : 'Set Account Password'}
              </h4>
              <button
                type="button"
                onClick={() => setShowPasswords((v) => !v)}
                className="inline-flex items-center gap-1 font-sans text-[12px] font-semibold text-[var(--h-muted)] hover:text-[var(--h-ink)] cursor-pointer"
              >
                {showPasswords ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" /> Hide
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" /> Show
                  </>
                )}
              </button>
            </div>

            {pwError && (
              <div className="p-3 rounded-xl bg-[var(--h-accent-soft)] border border-[var(--h-accent)]/30 font-sans text-[12px] text-[var(--h-ink)]">
                {pwError}
              </div>
            )}
            {pwMessage && (
              <div className="p-3 rounded-xl bg-[var(--h-done-bg)] border border-[var(--h-done-border)] font-sans text-[12px] text-[var(--h-done-text)]">
                {pwMessage}
              </div>
            )}

            {user.hasPassword && (
              <div>
                <label htmlFor="pw-current" className={labelClass}>
                  Current password
                </label>
                <input
                  id="pw-current"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label htmlFor="pw-new" className={labelClass}>
                New password
              </label>
              <input
                id="pw-new"
                type={showPasswords ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, 1 letter & 1 number"
                className={inputClass}
              />
              <PasswordStrengthMeter password={newPassword} />
            </div>

            <Button
              type="submit"
              variant="secondary"
              fullWidth
              disabled={pwSaving}
            >
              <KeyRound className="w-4 h-4" />
              {pwSaving
                ? 'Updating...'
                : 'Update Password & Revoke Other Sessions'}
            </Button>
          </form>

          {/* Active Sessions */}
          <div className="pt-5 border-t border-[var(--h-rule-soft)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-sans text-[13px] font-bold text-[var(--h-ink)]">
                Active Sessions ({sessions.length})
              </h4>
              {sessions.length > 1 && (
                <Button
                  variant="danger"
                  size="sm"
                  disabled={sessionBusy}
                  onClick={() => void handleLogoutOthers()}
                >
                  Sign Out Others
                </Button>
              )}
            </div>

            {sessionFeedback && (
              <div className="p-2.5 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule)] font-sans text-[12px] text-[var(--h-ink)]">
                {sessionFeedback}
              </div>
            )}

            <ul className="space-y-2">
              {sessions.map((s) => (
                <li
                  key={s.id}
                  className="p-3 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule)] flex items-start justify-between gap-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <MonitorSmartphone className="w-3.5 h-3.5 text-[var(--h-accent)] shrink-0" />
                      <span className="font-mono text-[11px] font-semibold text-[var(--h-ink)] truncate">
                        {s.ipAddress}
                      </span>
                      {s.isCurrent && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--h-done-bg)] border border-[var(--h-done-border)] text-[var(--h-done-text)] font-sans text-[10px] font-semibold">
                          This device
                        </span>
                      )}
                    </div>
                    <p className="font-sans text-[11px] text-[var(--h-muted)] truncate mt-1">
                      {s.userAgent}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--h-faint)] mt-0.5 tabular-nums">
                      Started {formatDate(s.createdAt)} · Expires{' '}
                      {formatDate(s.expiresAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={sessionBusy}
                    onClick={() => void handleRevokeSession(s.id)}
                    aria-label="Revoke session"
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--h-rule-strong)] bg-[var(--h-surface)] hover:border-[var(--h-accent)] hover:text-[var(--h-accent)] font-sans text-[11px] font-semibold text-[var(--h-muted)] inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                    Revoke
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Modal>

      {/* Sheet 3: Privacy & Data */}
      <Modal
        id="account-privacy-modal"
        open={openSheet === 'privacy'}
        onClose={() => setOpenSheet(null)}
        title="Privacy & Data"
        subtitle="Profile visibility, friend code, export & deletion"
      >
        <div id="account-stronghold-section" className="space-y-5">
          {/* Pantheon Visibility */}
          <div className="space-y-2.5">
            <span className="font-sans text-[12px] font-semibold text-[var(--h-muted)] block">
              Pantheon visibility
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule)] p-1">
              <button
                id="visibility-public-btn"
                type="button"
                disabled={visibilityBusy}
                onClick={() => void handleToggleVisibility('public')}
                className={[
                  'py-2 px-3 rounded-lg font-sans text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                  profileVisibility === 'public'
                    ? 'bg-[var(--h-surface)] text-[var(--h-ink)] shadow-sm border border-[var(--h-rule)]'
                    : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                ].join(' ')}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                Public
              </button>
              <button
                id="visibility-private-btn"
                type="button"
                disabled={visibilityBusy}
                onClick={() => void handleToggleVisibility('private')}
                className={[
                  'py-2 px-3 rounded-lg font-sans text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                  profileVisibility === 'private'
                    ? 'bg-[var(--h-surface)] text-[var(--h-ink)] shadow-sm border border-[var(--h-rule)]'
                    : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                ].join(' ')}
              >
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Private
              </button>
            </div>
            <p className="font-sans text-[12px] text-[var(--h-muted)] leading-relaxed">
              {profileVisibility === 'public'
                ? 'Signed-in members can see your profile and training progress in the Pantheon.'
                : 'Hidden from the Pantheon. Only friends with your secret ID-code can link and view your progress.'}
            </p>
          </div>

          {/* Secret Friend Code */}
          {user.friendCode && (
            <div className="p-3.5 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-[11px] font-semibold text-[var(--h-muted)]">
                  Your secret friend code
                </span>
                <span className="font-sans text-[11px] font-medium text-[var(--h-gold)]">
                  Share with friends only
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <code
                  id="my-secret-friend-code"
                  className="font-mono text-sm font-bold tracking-[0.12em] text-[var(--h-ink)] select-all whitespace-nowrap"
                >
                  {user.friendCode}
                </code>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    id="copy-friend-code-btn"
                    type="button"
                    onClick={() => void handleCopyFriendCode()}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--h-surface)] border border-[var(--h-rule-strong)] hover:border-[var(--h-accent)] font-sans text-[11px] font-semibold text-[var(--h-ink)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {codeCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--h-done-accent)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    id="rotate-friend-code-btn"
                    type="button"
                    disabled={codeBusy}
                    onClick={() => void handleRotateFriendCode()}
                    title="Generate a new secret ID-code"
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--h-surface)] border border-[var(--h-rule-strong)] hover:border-[var(--h-accent)] font-sans text-[11px] font-semibold text-[var(--h-muted)] hover:text-[var(--h-ink)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${codeBusy ? 'animate-spin' : ''}`}
                    />
                    New
                  </button>
                </div>
              </div>
            </div>
          )}

          {privacyFeedback && (
            <p className="p-3 rounded-xl bg-[var(--h-done-bg)] border border-[var(--h-done-border)] font-sans text-[12px] text-[var(--h-done-text)]">
              {privacyFeedback}
            </p>
          )}

          {/* Data Export & Account Erasure */}
          <div className="pt-4 border-t border-[var(--h-rule-soft)] space-y-3">
            <div>
              <h4 className="font-sans text-[13px] font-bold text-[var(--h-ink)]">
                Data ownership &amp; security
              </h4>
              <p className="font-sans text-[12px] text-[var(--h-muted)] mt-1 leading-relaxed">
                Passwords are scrypt-salted, sessions use SHA-256 HttpOnly
                cookies, and you can export or erase all your data anytime.
              </p>
            </div>

            {exportNotice && (
              <div className="p-3 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule)] font-sans text-[12px] text-[var(--h-ink)]">
                {exportNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button
                id="account-export-data-btn"
                variant="secondary"
                size="md"
                fullWidth
                disabled={exportBusy}
                sound="none"
                onClick={() => void handleExportMyData()}
              >
                <Download className="w-4 h-4 text-[var(--h-accent)] shrink-0" />
                {exportBusy ? 'Exporting...' : 'Export My Data (JSON)'}
              </Button>
              <Button
                id="account-open-delete-modal-btn"
                variant="danger"
                size="md"
                fullWidth
                onClick={() => {
                  setDeleteConfirm('');
                  setDeletePassword('');
                  setDeleteError(null);
                  setOpenSheet(null);
                  setDeleteModalOpen(true);
                }}
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                Delete Account
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-[var(--h-rule-soft)] font-sans text-[12px] font-medium">
              <a
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--h-muted)] hover:text-[var(--h-ink)] underline underline-offset-4"
              >
                Privacy Policy
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="/data-deletion"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--h-muted)] hover:text-[var(--h-ink)] underline underline-offset-4"
              >
                Data Deletion Info
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </Modal>

      {/* Avatar Cropper */}
      {pendingCrop && (
        <AvatarCropModal
          key={pendingCrop.id}
          open
          imageUrl={pendingCrop.url}
          saving={avatarBusy}
          mythicAiConfigured={mythicAiConfigured}
          onCancel={() => setPendingCrop(null)}
          onConfirm={handleConfirmCroppedAvatar}
        />
      )}

      {/* Brand Crest Picker */}
      <CrestPickerModal
        open={crestPickerOpen}
        onClose={() => setCrestPickerOpen(false)}
      />

      {/* Permanent Account Deletion Modal */}
      <Modal
        id="delete-account-modal"
        open={deleteModalOpen}
        onClose={() => !deleteBusy && setDeleteModalOpen(false)}
        title="Shatter Account Permanently?"
        subtitle="Irreversible action · All data erased"
      >
        <form
          onSubmit={(e) => void handleDeleteMyAccount(e)}
          className="space-y-4"
        >
          <div className="p-3.5 rounded-xl bg-[var(--h-danger-bg)] border border-[var(--h-danger-border)] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[var(--h-danger-ink)] shrink-0 mt-0.5" />
            <p className="font-sans text-[12px] text-[var(--h-danger-ink)] leading-relaxed">
              This permanently erases your Champion profile, all active
              sessions, all Stele labours, forged Codex trials, and Pantheon
              links. Export a JSON backup first if you want to keep a copy.
            </p>
          </div>

          {deleteError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[var(--h-accent-soft)] border border-[var(--h-accent)]/30 font-sans text-[12px] text-[var(--h-ink)]"
            >
              {deleteError}
            </div>
          )}

          {user.hasPassword && (
            <div>
              <label htmlFor="delete-account-password" className={labelClass}>
                Current password
              </label>
              <input
                id="delete-account-password"
                type="password"
                autoComplete="current-password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                required
                className={inputClass}
              />
            </div>
          )}

          <div>
            <label htmlFor="delete-account-confirm" className={labelClass}>
              Type <span className="text-[var(--h-accent)] font-bold">DELETE</span> to confirm
            </label>
            <input
              id="delete-account-confirm"
              type="text"
              autoComplete="off"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="DELETE"
              required
              className={`${inputClass} uppercase font-mono`}
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              disabled={deleteBusy}
              onClick={() => setDeleteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              id="confirm-delete-account-btn"
              type="submit"
              variant="danger"
              className="flex-1"
              disabled={deleteBusy}
            >
              {deleteBusy ? 'Deleting...' : 'Delete Forever'}
            </Button>
          </div>
        </form>
      </Modal>

      <OAuthSetupModal
        provider={setupModalProvider}
        onClose={() => setSetupModalProvider(null)}
      />

      <Modal
        id="champion-medallion-modal"
        open={medallionOpen}
        onClose={() => setMedallionOpen(false)}
        title="Champion Medallion"
        subtitle="Drag or tilt to catch the gold foil"
        maxHeightClass="max-h-[88dvh]"
      >
        <div className="space-y-4">
          <FoilCard
            maxTilt={7}
            className="rounded-3xl border border-[#C69B3A]/60 bg-gradient-to-br from-[#23191B] via-[#171214] to-[#2B1F11] text-[#FAF4EA] p-5 shadow-2xl shadow-black/40"
          >
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg overflow-hidden border border-[#D4AF37]/40 shrink-0 block">
                  <HeraclesLogo size={28} framed />
                </span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#E6BC5A] truncate">
                  HERACLES // OLYMPIAN PASS
                </span>
              </div>
              <span className="font-mono text-[10px] font-bold text-[#E6BC5A] px-2 py-0.5 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/12 shrink-0">
                TIER {athletePassport.rank.tier.roman}
              </span>
            </div>

            <div className="py-5 flex flex-col items-center text-center space-y-3">
              <div className="relative">
                <UserAvatar
                  src={user.avatarUrl}
                  name={user.displayName}
                  role={user.role}
                  status={user.status}
                  size={80}
                  ring
                />
                <span className="absolute -bottom-2 -right-2 drop-shadow-lg">
                  <OlympianRankCrest tier={athletePassport.rank.tier} size={34} />
                </span>
              </div>

              <div className="space-y-0.5">
                <h3 className="font-display text-xl font-extrabold tracking-[-0.015em] text-[#FFFBF4]">
                  {user.displayName}
                </h3>
                <p className="font-mono text-[11px] text-[#C8B9AE]">
                  @{user.username} · {athletePassport.rank.tier.name}
                </p>
              </div>

              <div className="w-full px-3.5 py-2.5 rounded-2xl bg-white/5 border border-[#D4AF37]/30">
                <span className="font-mono text-[9.5px] font-bold uppercase tracking-widest text-[#E6BC5A] block">
                  {championTitle.badge}
                </span>
                <p className="font-display text-sm font-extrabold text-[#FFF9EE] mt-0.5 break-words">
                  &ldquo;{championTitle.title}&rdquo;
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-center">
              <div className="px-2 py-2 rounded-xl bg-white/5">
                <p className="font-mono text-sm font-bold tabular-nums text-[#FFFBF4]">
                  {completedWorkouts.length}
                </p>
                <p className="font-mono text-[9px] uppercase tracking-wider text-[#B8A89E]">
                  Labours
                </p>
              </div>
              <div className="px-2 py-2 rounded-xl bg-white/5">
                <p className="font-mono text-sm font-bold tabular-nums text-[#F4C259] truncate">
                  {formatVolume(athletePassport.totalTonnage)}
                </p>
                <p className="font-mono text-[9px] uppercase tracking-wider text-[#B8A89E]">
                  Tonnage
                </p>
              </div>
              <div className="px-2 py-2 rounded-xl bg-white/5">
                <p className="font-mono text-sm font-bold tabular-nums text-[#FFFBF4]">
                  {athletePassport.totalPRMedals}
                </p>
                <p className="font-mono text-[9px] uppercase tracking-wider text-[#B8A89E]">
                  PR Medals
                </p>
              </div>
            </div>
          </FoilCard>

          <OlympianRankBadge
            totalVolumeKg={athletePassport.totalTonnage}
            variant="progress"
          />
        </div>
      </Modal>

      <AppleUnderConstructionModal
        open={appleConstructionOpen}
        onClose={() => setAppleConstructionOpen(false)}
        context="account"
      />
    </div>
  );
}
