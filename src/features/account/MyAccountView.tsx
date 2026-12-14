import {
  AlertTriangle,
  Camera,
  Check,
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
import { HeraclesLogo } from '../../components/HeraclesLogo';
import {
  HeraclesSelect,
  type SelectOption,
} from '../../components/HeraclesSelect';
import { Modal } from '../../components/Modal';
import {
  SocialLinksPicker,
  type PendingSocialDraft,
  type SocialCommitResult,
} from '../../components/SocialLinksPicker';
import { UserAvatar } from '../../components/UserAvatar';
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
  const championTitle = useMemo(
    () => generateChampionTitle(completedWorkouts, 0, gender),
    [completedWorkouts, gender],
  );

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

  return (
    <div className="safe-x py-5 space-y-5 pb-8">
      {/* Identity Hero Strip with Circular Profile Photo */}
      <section className="bg-[var(--h-surface)] border border-[var(--h-rule-strong)] border-l-4 border-l-[var(--h-accent)] p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <UserAvatar
                src={user.avatarUrl}
                name={user.displayName}
                role={user.role}
                status={user.status}
                size={58}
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

            <div className="min-w-0">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--h-accent)] block">
                CHAMPION PROFILE // {formatChampionRole(user.role).toUpperCase()}
              </span>
              <h2 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] truncate mt-0.5">
                {user.displayName}
              </h2>
              <p className="font-mono text-[11px] text-[var(--h-muted)] truncate mt-0.5">
                @{user.username} · {user.email}
              </p>
            </div>
          </div>

          <Button
            id="account-signout-btn"
            variant="danger"
            size="sm"
            className="shrink-0 whitespace-nowrap"
            disabled={sessionBusy}
            onClick={() => void handleLogoutCurrent()}
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </Button>
        </div>

        {/* Atlas-Forged Funny Champion Epithet Ribbon */}
        <div
          id="profile-champion-title"
          className="px-3 py-2 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] flex items-center justify-between gap-2"
        >
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <Crown className="w-4 h-4 text-[var(--h-gold)] shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <span className="font-mono text-[8.5px] font-extrabold uppercase tracking-[0.16em] text-[var(--h-gold)] block">
                ATLAS EPITHET // {championTitle.badge}
              </span>
              <p className="font-display text-[12.5px] sm:text-sm font-extrabold uppercase tracking-[0.02em] text-[var(--h-ink)] leading-snug break-words">
                &ldquo;{championTitle.title}&rdquo;
              </p>
              <p className="font-mono text-[9.5px] text-[var(--h-muted)] leading-snug break-words mt-0.5">
                {championTitle.subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Photo Source Actions (Gallery / Camera + Crop) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--h-rule-soft)]">
          <div className="flex items-center gap-2">
            <button
              id="account-photo-gallery-btn"
              type="button"
              disabled={avatarBusy}
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-9 px-2.5 border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-accent)] active:scale-95 transition-all font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-ink)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[var(--h-accent)]" />
              Gallery
            </button>
            <button
              id="account-photo-camera-btn"
              type="button"
              disabled={avatarBusy}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-9 px-2.5 border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-accent)] active:scale-95 transition-all font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-ink)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5 text-[var(--h-accent)]" />
              Camera
            </button>
          </div>

          <div className="flex items-center gap-2 font-mono text-[10px] text-[var(--h-muted)]">
            <span className="hidden sm:inline truncate">
              {user.avatarUrl?.startsWith('data:image/')
                ? 'Custom photo'
                : user.avatarUrl
                  ? 'Account photo'
                  : 'Crop before saving'}
            </span>
            {user.avatarUrl && (
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => void handleClearAvatar()}
                className="min-h-9 px-2 text-[var(--h-accent)] font-bold uppercase tracking-wider hover:underline shrink-0 cursor-pointer disabled:opacity-50"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {avatarNotice && (
          <p className="font-mono text-[10px] font-bold text-[var(--h-done-accent)]">
            {avatarNotice}
          </p>
        )}
      </section>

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

      {/* Brand Crest & Home Screen App Icon Selector */}
      <section className="bg-[var(--h-surface)] border border-[var(--h-rule)] p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-12 h-12 rounded-[22.5%] overflow-hidden border border-[var(--h-rule-strong)] shadow-sm shrink-0 block">
            <HeraclesLogo size={48} framed />
          </span>
          <div className="min-w-0">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
              BRAND CREST // APP ICON
            </span>
            <h3 className="font-display text-sm sm:text-base font-extrabold uppercase text-[var(--h-ink)] truncate">
              {activeShapeMeta.label} · {activePaletteMeta.label}
            </h3>
            <p className="font-mono text-[10px] text-[var(--h-muted)] truncate">
              4 emblems × 4 colorways for app &amp; Home Screen
            </p>
          </div>
        </div>
        <Button
          id="account-open-crest-picker-btn"
          variant="secondary"
          size="md"
          className="shrink-0"
          onClick={() => setCrestPickerOpen(true)}
        >
          Change
        </Button>
      </section>

      <CrestPickerModal
        open={crestPickerOpen}
        onClose={() => setCrestPickerOpen(false)}
      />

      {/* Section 1: Privacy Visibility & Secret Champion ID-Code */}
      <section className="bg-[var(--h-surface)] border border-[var(--h-rule)] p-4 space-y-3.5">
        <div className="border-b border-[var(--h-rule-soft)] pb-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
            01 // PRIVACY &amp; CHAMPION SEAL
          </span>
          <h3 className="font-display text-base font-extrabold uppercase text-[var(--h-ink)]">
            Pantheon Visibility &amp; Secret ID-Code
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-[var(--h-band)] border border-[var(--h-rule-strong)] p-1">
          <button
            id="visibility-public-btn"
            type="button"
            disabled={visibilityBusy}
            onClick={() => void handleToggleVisibility('public')}
            className={[
              'py-2.5 px-2 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
              profileVisibility === 'public'
                ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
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
              'py-2.5 px-2 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
              profileVisibility === 'private'
                ? 'bg-[var(--h-badge-bg)] text-[var(--h-badge-ink)] chamfer-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            Private
          </button>
        </div>

        <p className="font-mono text-[10px] text-[var(--h-muted)] leading-relaxed">
          {profileVisibility === 'public'
            ? 'PUBLIC: Signed-in Champions can see your profile and training progress in the Hall of Champions.'
            : 'PRIVATE: Hidden from the Hall of Champions. Only Champions you share your secret ID-code with can link and view your progress.'}
        </p>

        {/* Secret ID-Code Display */}
        {user.friendCode && (
          <div className="p-3 bg-[var(--h-band)] border border-[var(--h-rule-strong)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]">
                YOUR SECRET ID-CODE
              </span>
              <span className="font-mono text-[9px] uppercase text-[var(--h-gold)] font-bold">
                SHARE WITH CHAMPIONS ONLY
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <code
                id="my-secret-friend-code"
                className="font-mono text-sm font-extrabold tracking-[0.12em] text-[var(--h-ink)] select-all whitespace-nowrap"
              >
                {user.friendCode}
              </code>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  id="copy-friend-code-btn"
                  type="button"
                  onClick={() => void handleCopyFriendCode()}
                  className="px-2.5 py-1.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] hover:border-[var(--h-accent)] font-mono text-[10px] font-bold uppercase text-[var(--h-ink)] inline-flex items-center gap-1 cursor-pointer"
                >
                  {codeCopied ? (
                    <>
                      <Check className="w-3 h-3 text-[var(--h-done-accent)]" />
                      COPIED
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      COPY
                    </>
                  )}
                </button>
                <button
                  id="rotate-friend-code-btn"
                  type="button"
                  disabled={codeBusy}
                  onClick={() => void handleRotateFriendCode()}
                  title="Generate a new secret ID-code"
                  className="px-2 py-1.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] hover:border-[var(--h-accent)] font-mono text-[10px] font-bold uppercase text-[var(--h-muted)] hover:text-[var(--h-ink)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${codeBusy ? 'animate-spin' : ''}`}
                  />
                  NEW
                </button>
              </div>
            </div>
          </div>
        )}

        {privacyFeedback && (
          <p className="p-2.5 bg-[var(--h-done-bg)] border border-[var(--h-done-border)] font-mono text-[10px] text-[var(--h-done-text)]">
            {privacyFeedback}
          </p>
        )}
      </section>

      {/* Section 2: Champion Dossier, Vitals & Linked Socials */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-[var(--h-surface)] border border-[var(--h-rule)] p-4 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[var(--h-rule-soft)] pb-2">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
              02 // CHAMPION DOSSIER
            </span>
            <h3 className="font-display text-base font-extrabold uppercase text-[var(--h-ink)]">
              Profile, Vitals &amp; Socials
            </h3>
          </div>
        </div>

        {profileError && (
          <div className="p-2.5 bg-[var(--h-accent-soft)] border-l-4 border-l-[var(--h-accent)] font-mono text-[11px] text-[var(--h-ink)]">
            {profileError}
          </div>
        )}
        {profileMessage && (
          <div className="p-2.5 bg-[var(--h-done-bg)] border border-[var(--h-done-border)] font-mono text-[11px] text-[var(--h-done-text)] flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" />
            {profileMessage}
          </div>
        )}

        {/* Identity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="profile-display-name"
              className="block font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
            >
              CHAMPION NAME
            </label>
            <input
              id="profile-display-name"
              type="text"
              required
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
            />
          </div>
          <div>
            <label
              htmlFor="profile-username"
              className="block font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
            >
              USERNAME (@HANDLE)
            </label>
            <input
              id="profile-username"
              type="text"
              required
              maxLength={24}
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
            />
          </div>
        </div>

        {/* Gender // Mythic Title Style */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]">
              GENDER // TITLE STYLE
            </span>
            <span className="font-mono text-[9px] text-[var(--h-gold)] truncate">
              {PROFILE_GENDER_OPTIONS.find((o) => o.value === gender)?.hint}
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="Gender and mythic title style"
            className="grid grid-cols-3 gap-1.5 bg-[var(--h-band)] border border-[var(--h-rule-strong)] p-1"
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
                    'min-h-10 px-2 py-1.5 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] transition-all active:scale-95 cursor-pointer',
                    active
                      ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
                      : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="font-mono text-[9.5px] text-[var(--h-faint)] leading-snug">
            Tailors your Champion Epithet &amp; auto-generated Stele workout titles. Neutral = prefer not to say.
          </p>
        </div>

        {/* Physical Vitals: Age, Height, Weight */}
        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label
              htmlFor="profile-age"
              className="block font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--h-muted)] mb-1"
            >
              AGE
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
              className="w-full h-10 px-2.5 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] tabular-nums focus:outline-none focus:border-[var(--h-accent)]"
            />
          </div>
          <div>
            <label
              htmlFor="profile-height"
              className="block font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--h-muted)] mb-1"
            >
              HEIGHT (CM)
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
              className="w-full h-10 px-2.5 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] tabular-nums focus:outline-none focus:border-[var(--h-accent)]"
            />
            {heightCm.trim() !== '' &&
              Number.isFinite(Number.parseFloat(heightCm)) &&
              Number.parseFloat(heightCm) >= 90 &&
              Number.parseFloat(heightCm) <= 260 && (
                <span className="block font-mono text-[8.5px] text-[var(--h-faint)] mt-0.5 tabular-nums">
                  {formatHeightCm(Number.parseFloat(heightCm), unitPreference)}
                </span>
              )}
          </div>
          <div>
            <label
              htmlFor="profile-bodyweight"
              className="block font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--h-muted)] mb-1"
            >
              WEIGHT ({unitPreference.toUpperCase()})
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
              className="w-full h-10 px-2.5 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] tabular-nums focus:outline-none focus:border-[var(--h-accent)]"
            />
          </div>
        </div>

        {/* Training Preferences */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label
              htmlFor="profile-unit"
              className="block font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
            >
              UNITS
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
            <label
              htmlFor="profile-experience"
              className="block font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
            >
              EXPERIENCE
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
            <label
              htmlFor="profile-goal"
              className="block font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
            >
              PRIMARY GOAL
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

        {/* Address / Location */}
        <div>
          <label
            htmlFor="profile-address"
            className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
          >
            <MapPin className="w-3 h-3 text-[var(--h-accent)]" />
            ADDRESS / LOCATION
          </label>
          <input
            id="profile-address"
            type="text"
            maxLength={120}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Athens, Greece · Home Gym or City"
            className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
          />
        </div>

        {/* Champion Bio */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="profile-bio"
              className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]"
            >
              CHAMPION BIO
            </label>
            <span className="font-mono text-[9px] text-[var(--h-faint)] tabular-nums">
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
            className="w-full p-2.5 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] resize-none focus:outline-none focus:border-[var(--h-accent)]"
          />
        </div>

        {/* Hobbies & Interests */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="profile-hobbies"
              className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]"
            >
              <Sparkles className="w-3 h-3 text-[var(--h-gold)]" />
              HOBBIES &amp; INTERESTS
            </label>
            <span className="font-mono text-[9px] text-[var(--h-faint)] tabular-nums">
              COMMA-SEPARATED
            </span>
          </div>
          <input
            id="profile-hobbies"
            type="text"
            maxLength={240}
            value={hobbies}
            onChange={(e) => setHobbies(e.target.value)}
            placeholder="Calisthenics, Trail Running, Boxing, Chess, Coffee..."
            className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
          />
          {parseHobbiesList(hobbies).length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {parseHobbiesList(hobbies).map((hobby) => (
                <span
                  key={hobby}
                  className="px-2 py-0.5 bg-[var(--h-band)] border border-[var(--h-rule-strong)] font-mono text-[9.5px] font-bold uppercase tracking-wider text-[var(--h-ink-body)]"
                >
                  {hobby}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Linked Socials Dropdown Picker */}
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
          disabled={profileSaving}
        >
          <Save className="w-4 h-4" />
          {profileSaving ? 'Saving Champion Dossier...' : 'Save Champion Profile'}
        </Button>
      </form>

      {/* Section 3: Connected Sign-In Methods */}
      <section className="bg-[var(--h-surface)] border border-[var(--h-rule)] p-4 space-y-3">
        <div className="border-b border-[var(--h-rule-soft)] pb-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
            03 // CREDENTIALS & OAUTH
          </span>
          <h3 className="font-display text-base font-extrabold uppercase text-[var(--h-ink)]">
            Sign-In Methods
          </h3>
        </div>

        <div className="space-y-2">
          <div className="p-3 bg-[var(--h-band)] border border-[var(--h-rule)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Mail className="w-4 h-4 text-[var(--h-accent)] shrink-0" />
              <div className="min-w-0">
                <span className="font-condensed text-sm font-extrabold uppercase text-[var(--h-ink)] block">
                  Email & Password
                </span>
                <span className="font-mono text-[10px] text-[var(--h-muted)] truncate block">
                  {user.email}
                </span>
              </div>
            </div>
            <span
              className={[
                'px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase border shrink-0',
                user.hasPassword
                  ? 'bg-[var(--h-done-bg)] border-[var(--h-done-border)] text-[var(--h-done-text)]'
                  : 'bg-[var(--h-surface)] border-[var(--h-rule)] text-[var(--h-muted)]',
              ].join(' ')}
            >
              {user.hasPassword ? 'ACTIVE' : 'NOT SET'}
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
                  className="apple-construction-btn w-full border transition-all active:scale-[0.99] cursor-pointer text-left"
                >
                  <span
                    className="apple-caution-tape w-full block"
                    aria-hidden="true"
                  />
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ProviderGlyph
                        provider={prov.provider}
                        className="w-4 h-4 text-[var(--h-muted)] opacity-75 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="font-condensed text-sm font-extrabold uppercase text-[var(--h-muted)] line-through decoration-[var(--h-gold)] block">
                          {prov.label}
                        </span>
                        <span className="font-mono text-[9px] uppercase text-[var(--h-gold)] block">
                          FORGING IN WORKSHOP
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[8.5px] font-extrabold uppercase tracking-wider border bg-[var(--h-gold-bg)] border-[var(--h-gold-border)] text-[var(--h-gold)] shrink-0">
                      <Construction className="w-3 h-3 shrink-0" />
                      UNDER CONSTRUCTION
                    </span>
                  </div>
                </button>
              );
            }
            return (
              <div
                key={prov.provider}
                className="p-3 bg-[var(--h-band)] border border-[var(--h-rule)] flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ProviderGlyph
                    provider={prov.provider}
                    className="w-4 h-4 text-[var(--h-ink)] shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="font-condensed text-sm font-extrabold uppercase text-[var(--h-ink)] block">
                      {prov.label}
                    </span>
                    <span className="font-mono text-[9px] uppercase text-[var(--h-muted)] block">
                      {linked
                        ? 'LINKED TO THIS ACCOUNT'
                        : prov.provider === 'meta' && prov.configured
                          ? 'INVITED META DEV TESTERS ONLY'
                          : prov.configured
                            ? 'READY TO CONNECT'
                            : 'ENV CREDENTIALS REQUIRED'}
                    </span>
                  </div>
                </div>
                {linked ? (
                  <span className="px-2 py-0.5 bg-[var(--h-done-bg)] border border-[var(--h-done-border)] text-[var(--h-done-text)] font-mono text-[9px] font-extrabold uppercase shrink-0">
                    LINKED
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
      </section>

      {/* Section 4: Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="bg-[var(--h-surface)] border border-[var(--h-rule)] p-4 space-y-3"
      >
        <div className="flex items-center justify-between border-b border-[var(--h-rule-soft)] pb-2">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
              04 // IRON SEAL
            </span>
            <h3 className="font-display text-base font-extrabold uppercase text-[var(--h-ink)]">
              {user.hasPassword ? 'Change Password' : 'Set Account Password'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[var(--h-muted)] hover:text-[var(--h-ink)] cursor-pointer"
          >
            {showPasswords ? (
              <>
                <EyeOff className="w-3.5 h-3.5" /> HIDE
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" /> SHOW
              </>
            )}
          </button>
        </div>

        {pwError && (
          <div className="p-2.5 bg-[var(--h-accent-soft)] border-l-4 border-l-[var(--h-accent)] font-mono text-[11px] text-[var(--h-ink)]">
            {pwError}
          </div>
        )}
        {pwMessage && (
          <div className="p-2.5 bg-[var(--h-done-bg)] border border-[var(--h-done-border)] font-mono text-[11px] text-[var(--h-done-text)]">
            {pwMessage}
          </div>
        )}

        {user.hasPassword && (
          <div>
            <label
              htmlFor="pw-current"
              className="block font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
            >
              CURRENT PASSWORD
            </label>
            <input
              id="pw-current"
              type={showPasswords ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)]"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="pw-new"
            className="block font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
          >
            NEW PASSWORD
          </label>
          <input
            id="pw-new"
            type={showPasswords ? 'text' : 'password'}
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min 8 chars, 1 letter & 1 number"
            className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-xs text-[var(--h-ink)]"
          />
          <PasswordStrengthMeter password={newPassword} />
        </div>

        <Button type="submit" variant="secondary" fullWidth disabled={pwSaving}>
          <KeyRound className="w-4 h-4" />
          {pwSaving ? 'Updating...' : 'Update Password & Revoke Other Sessions'}
        </Button>
      </form>

      {/* Section 5: Active Sessions */}
      <section className="bg-[var(--h-surface)] border border-[var(--h-rule)] p-4 space-y-3">
        <div className="flex items-end justify-between gap-2 border-b border-[var(--h-rule-soft)] pb-2">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
              05 // SESSION LEDGER
            </span>
            <h3 className="font-display text-base font-extrabold uppercase text-[var(--h-ink)]">
              Active Sessions ({sessions.length})
            </h3>
          </div>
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
          <div className="p-2 bg-[var(--h-band)] border border-[var(--h-rule)] font-mono text-[10px] text-[var(--h-ink)]">
            {sessionFeedback}
          </div>
        )}

        <ul className="space-y-2">
          {sessions.map((s) => (
            <li
              key={s.id}
              className="p-3 bg-[var(--h-band)] border border-[var(--h-rule)] flex items-start justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <MonitorSmartphone className="w-3.5 h-3.5 text-[var(--h-accent)] shrink-0" />
                  <span className="font-mono text-[10px] font-bold text-[var(--h-ink)] truncate">
                    {s.ipAddress}
                  </span>
                  {s.isCurrent && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[var(--h-done-bg)] border border-[var(--h-done-border)] text-[var(--h-done-text)] font-mono text-[8px] font-extrabold uppercase">
                      <ShieldCheck className="w-2.5 h-2.5" />
                      THIS DEVICE
                    </span>
                  )}
                </div>
                <p className="font-mono text-[10px] text-[var(--h-muted)] truncate mt-1">
                  {s.userAgent}
                </p>
                <p className="font-mono text-[9px] text-[var(--h-faint)] uppercase mt-0.5 tabular-nums">
                  STARTED {formatDate(s.createdAt)} · EXPIRES {formatDate(s.expiresAt)}
                </p>
              </div>
              <button
                type="button"
                disabled={sessionBusy}
                onClick={() => void handleRevokeSession(s.id)}
                aria-label="Revoke session"
                className="px-2 py-1 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] hover:border-[var(--h-accent)] hover:text-[var(--h-accent)] font-mono text-[9px] font-bold uppercase text-[var(--h-muted)] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3 h-3" />
                Revoke
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 6: Stronghold & Privacy (Data Export + Permanent Self-Deletion) */}
      <section
        id="account-stronghold-section"
        className="bg-[var(--h-surface)] border border-[var(--h-rule-strong)] border-l-4 border-l-[var(--h-gold)] p-4 space-y-3"
      >
        <div className="border-b border-[var(--h-rule-soft)] pb-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-gold)] block">
            06 // STRONGHOLD &amp; PRIVACY
          </span>
          <h3 className="font-display text-base font-extrabold uppercase text-[var(--h-ink)]">
            Data Ownership &amp; Account Erasure
          </h3>
          <p className="font-mono text-[10px] text-[var(--h-muted)] mt-1 leading-relaxed">
            Your passwords are scrypt-salted, sessions use SHA-256 HttpOnly cookies,
            and you own every workout you carve.
          </p>
        </div>

        {exportNotice && (
          <div className="p-2.5 bg-[var(--h-band)] border border-[var(--h-rule)] font-mono text-[10px] text-[var(--h-ink)]">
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
              setDeleteModalOpen(true);
            }}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            Delete Account
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-[var(--h-rule-soft)] font-mono text-[10px] font-bold uppercase tracking-wider">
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
      </section>

      <Modal
        id="delete-account-modal"
        open={deleteModalOpen}
        onClose={() => !deleteBusy && setDeleteModalOpen(false)}
        title="Shatter Account Permanently?"
        subtitle="IRREVERSIBLE ACTION // ALL DATA ERASED"
      >
        <form onSubmit={(e) => void handleDeleteMyAccount(e)} className="space-y-4">
          <div className="p-3 bg-[var(--h-danger-bg)] border border-[var(--h-danger-border)] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[var(--h-danger-ink)] shrink-0 mt-0.5" />
            <p className="font-mono text-[11px] text-[var(--h-danger-ink)] leading-relaxed">
              This permanently erases your Champion profile, all active sessions,
              all Stele workouts, forged Codex exercises, and Pantheon links.
              Export a JSON backup first if you want to keep a copy.
            </p>
          </div>

          {deleteError && (
            <div
              role="alert"
              className="px-3 py-2 bg-[var(--h-accent-soft)] border-l-4 border-l-[var(--h-accent)] font-mono text-[11px] text-[var(--h-ink)]"
            >
              {deleteError}
            </div>
          )}

          {user.hasPassword && (
            <div>
              <label
                htmlFor="delete-account-password"
                className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
              >
                CURRENT PASSWORD *
              </label>
              <input
                id="delete-account-password"
                type="password"
                autoComplete="current-password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                required
                className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="delete-account-confirm"
              className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
            >
              TYPE <span className="text-[var(--h-accent)]">DELETE</span> TO CONFIRM *
            </label>
            <input
              id="delete-account-confirm"
              type="text"
              autoComplete="off"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="DELETE"
              required
              className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs uppercase text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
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
              {deleteBusy ? 'Erasing...' : 'Erase Forever'}
            </Button>
          </div>
        </form>
      </Modal>

      <OAuthSetupModal
        provider={setupModalProvider}
        onClose={() => setSetupModalProvider(null)}
      />

      <AppleUnderConstructionModal
        open={appleConstructionOpen}
        onClose={() => setAppleConstructionOpen(false)}
        context="account"
      />
    </div>
  );
}
