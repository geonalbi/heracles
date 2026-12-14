import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crown,
  Dumbbell,
  Flame,
  Globe,
  Lock,
  MapPin,
  Ruler,
  Sparkles,
  Target,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ApiRequestError, heraclesApi } from '../../api/heraclesApi';
import { Button } from '../../components/Button';
import { HeraclesLogo } from '../../components/HeraclesLogo';
import { UserAvatar } from '../../components/UserAvatar';
import type {
  ChampionGender,
  ExperienceLevel,
  PrimaryGoal,
  ProfileVisibility,
  UnitPreference,
  UserAccount,
} from '../../types/auth';
import { playForgeSound } from '../../utils/forgeAudio';
import { generateChampionTitle } from '../../utils/mythicTitles';
import { formatHeightCm } from '../../utils/championProfile';

interface OnboardingWizardViewProps {
  user: UserAccount;
  onCompleted: (updatedUser: UserAccount) => void;
}

const TOTAL_STEPS = 4;

const GENDER_OPTIONS: readonly {
  value: ChampionGender;
  label: string;
  archetype: string;
  desc: string;
}[] = [
  {
    value: 'male',
    label: 'Male',
    archetype: 'Lord / Warlord / King',
    desc: 'Masculine mythic epithets & banter',
  },
  {
    value: 'female',
    label: 'Female',
    archetype: 'Goddess / Valkyrie / Queen',
    desc: 'Feminine mythic epithets & banter',
  },
  {
    value: 'neutral',
    label: 'Neutral',
    archetype: 'Titan / Sovereign / Legend',
    desc: 'Universal gender-neutral titles',
  },
];

const EXPERIENCE_CARDS: readonly {
  value: ExperienceLevel;
  label: string;
  tag: string;
  desc: string;
}[] = [
  {
    value: 'beginner',
    label: 'Initiate (Beginner)',
    tag: '0–1 YR',
    desc: 'Mastering form, building habits, first PRs',
  },
  {
    value: 'intermediate',
    label: 'Hoplites (Intermediate)',
    tag: '1–3 YRS',
    desc: 'Structured splits, progressive overload, chasing milestones',
  },
  {
    value: 'advanced',
    label: 'Olympian (Advanced)',
    tag: '3+ YRS',
    desc: 'Dialed volume, heavy iron, peaking & precision metrics',
  },
];

const GOAL_CARDS: readonly {
  value: PrimaryGoal;
  label: string;
  desc: string;
  icon: typeof Dumbbell;
}[] = [
  {
    value: 'hypertrophy',
    label: 'Hypertrophy',
    desc: 'Sculpt muscle & chase high-volume pumps',
    icon: Flame,
  },
  {
    value: 'strength',
    label: 'Strength',
    desc: 'Build raw barbell & compound force',
    icon: Dumbbell,
  },
  {
    value: 'powerlifting',
    label: 'Powerlifting',
    desc: 'Peak Squat, Bench & Deadlift totals',
    icon: Trophy,
  },
  {
    value: 'general',
    label: 'General Fitness',
    desc: 'Stay athletic, resilient & consistent',
    icon: Target,
  },
];

export function OnboardingWizardView({
  user,
  onCompleted,
}: OnboardingWizardViewProps) {
  const [step, setStep] = useState(1);

  // Step 1: Identity & Gender/Title Style
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [gender, setGender] = useState<ChampionGender>(
    user.gender ?? 'neutral',
  );

  // Step 2: Units & Body Metrics
  const [unitPreference, setUnitPreference] = useState<UnitPreference>(
    user.unitPreference ?? 'kg',
  );
  const [age, setAge] = useState(user.age !== null ? String(user.age) : '');
  const [heightCm, setHeightCm] = useState(
    user.heightCm !== null ? String(user.heightCm) : '',
  );
  const [bodyweight, setBodyweight] = useState(
    user.bodyweight !== null ? String(user.bodyweight) : '',
  );

  // Step 3: Experience & Primary Goal
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    user.experienceLevel ?? 'intermediate',
  );
  const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoal>(
    user.primaryGoal ?? 'strength',
  );

  // Step 4: Sanctuary, Bio & Visibility
  const [address, setAddress] = useState(user.address ?? '');
  const [hobbies, setHobbies] = useState(user.hobbies ?? '');
  const [bio, setBio] = useState(user.bio ?? '');
  const [profileVisibility, setProfileVisibility] = useState<ProfileVisibility>(
    user.profileVisibility ?? 'public',
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewTitle = useMemo(
    () => generateChampionTitle([], 0, gender),
    [gender],
  );

  const validateCurrentStep = (): string | null => {
    if (step === 1) {
      if (displayName.trim().length < 2) {
        return 'Champion name must be at least 2 characters.';
      }
      if (!/^[a-z0-9._-]{3,24}$/.test(username.trim().toLowerCase())) {
        return 'Username must be 3–24 characters using lowercase letters, numbers, ".", "_", or "-".';
      }
    }
    if (step === 2) {
      if (age.trim() !== '') {
        const n = Number.parseInt(age.trim(), 10);
        if (!Number.isFinite(n) || n < 13 || n > 120) {
          return 'Age must be between 13 and 120 (or leave blank).';
        }
      }
      if (heightCm.trim() !== '') {
        const n = Number.parseFloat(heightCm.trim());
        if (!Number.isFinite(n) || n < 90 || n > 260) {
          return 'Height must be between 90 and 260 cm (or leave blank).';
        }
      }
      if (bodyweight.trim() !== '') {
        const n = Number.parseFloat(bodyweight.trim());
        if (!Number.isFinite(n) || n <= 0 || n > 999) {
          return 'Bodyweight must be a valid positive number (or leave blank).';
        }
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateCurrentStep();
    if (err) {
      playForgeSound('error');
      setError(err);
      return;
    }
    setError(null);
    playForgeSound('nav');
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  };

  const handleBack = () => {
    setError(null);
    playForgeSound('nav');
    setStep((s) => Math.max(1, s - 1));
  };

  const handleFinish = async () => {
    const err = validateCurrentStep();
    if (err) {
      playForgeSound('error');
      setError(err);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const parsedAge =
        age.trim() === '' ? null : Number.parseInt(age.trim(), 10);
      const parsedHeight =
        heightCm.trim() === '' ? null : Number.parseFloat(heightCm.trim());
      const parsedBw =
        bodyweight.trim() === '' ? null : Number.parseFloat(bodyweight.trim());

      const res = await heraclesApi.updateMe({
        displayName: displayName.trim(),
        username: username.trim().toLowerCase(),
        gender,
        unitPreference,
        age: parsedAge,
        heightCm: parsedHeight,
        bodyweight: parsedBw,
        experienceLevel,
        primaryGoal,
        address: address.trim(),
        hobbies: hobbies.trim(),
        bio: bio.trim(),
        profileVisibility,
        onboardingCompleted: true,
      });
      playForgeSound('seal');
      onCompleted(res.user);
    } catch (err) {
      playForgeSound('error');
      const msg =
        err instanceof ApiRequestError
          ? err.message
          : 'Could not save your Champion initialization.';
      setError(msg);
      if (
        err instanceof ApiRequestError &&
        (err.fieldErrors.username || err.fieldErrors.displayName)
      ) {
        setStep(1);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSkipAll = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await heraclesApi.updateMe({ onboardingCompleted: true });
      playForgeSound('nav');
      onCompleted(res.user);
    } catch {
      onCompleted({ ...user, onboardingCompleted: true });
    } finally {
      setSaving(false);
    }
  };

  const progressPct = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <div
      id="onboarding-wizard-view"
      className="min-h-dvh bg-[var(--h-outer)] flex justify-center"
    >
      <div className="w-full max-w-lg min-h-dvh bg-[var(--h-canvas)] flex flex-col border-x border-[var(--h-rule)] relative overflow-x-clip">
        {/* Sticky Wizard Progress Header */}
        <header className="sticky top-0 z-20 bg-[var(--h-surface)] border-b border-[var(--h-rule-strong)]">
          <div className="safe-x py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-[22.5%] overflow-hidden border border-[var(--h-rule-strong)] shrink-0 block">
                <HeraclesLogo size={32} framed />
              </span>
              <div className="min-w-0 leading-none">
                <span className="font-mono text-[9px] font-extrabold uppercase tracking-[0.2em] text-[var(--h-accent)] block">
                  STEP 0{step} / 0{TOTAL_STEPS}
                </span>
                <span className="font-display text-xs sm:text-sm font-extrabold uppercase text-[var(--h-ink)] block mt-0.5 truncate">
                  Champion Setup
                </span>
              </div>
            </div>

            <button
              id="onboarding-skip-btn"
              type="button"
              disabled={saving}
              onClick={() => void handleSkipAll()}
              className="min-h-9 px-2.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-muted)] hover:text-[var(--h-ink)] cursor-pointer disabled:opacity-50 shrink-0"
            >
              Skip
            </button>
          </div>

          {/* Animated Forge Step Progress Bar */}
          <div className="h-[3px] w-full bg-[var(--h-band)] overflow-hidden">
            <div
              className="h-full transition-all duration-300 ease-out"
              style={{
                width: `${progressPct}%`,
                background:
                  'linear-gradient(90deg, var(--h-accent) 0%, var(--h-gold) 100%)',
              }}
            />
          </div>
        </header>

        {/* Wizard Step Content */}
        <main className="flex-1 safe-x py-5 space-y-5">
          {error && (
            <div
              role="alert"
              className="px-3 py-2.5 bg-[var(--h-accent-soft)] border-l-4 border-l-[var(--h-accent)] font-mono text-[11px] text-[var(--h-ink)]"
            >
              {error}
            </div>
          )}

          {/* STEP 1: IDENTITY & GENDER / TITLE STYLE */}
          {step === 1 && (
            <section
              key="wizard-step-1"
              className="space-y-4 animate-step-in"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-extrabold uppercase tracking-[0.2em] text-[var(--h-accent)]">
                  <UserCheck className="w-3.5 h-3.5" />
                  01 // IDENTITY &amp; MYTHIC STYLE
                </span>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold uppercase text-[var(--h-ink)] leading-tight">
                  Name Your Champion
                </h1>
                <p className="font-mono text-[11px] text-[var(--h-muted)] leading-relaxed">
                  Confirm your handle and choose how Heracles tailors your
                  mythic epithets and Stele workout titles.
                </p>
              </div>

              <div className="bg-[var(--h-surface)] border border-[var(--h-rule-strong)] p-4 space-y-4">
                <div className="flex items-center gap-3 pb-3 border-b border-[var(--h-rule-soft)]">
                  <UserAvatar
                    name={displayName || user.displayName}
                    src={user.avatarUrl}
                    role={user.role}
                    status={user.status}
                    size={52}
                  />
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-gold)] flex items-center gap-1">
                      <Crown className="w-3 h-3 shrink-0" />
                      STARTER EPITHET PREVIEW
                    </span>
                    <p
                      id="onboarding-epithet-preview"
                      className="font-display text-xs sm:text-sm font-extrabold uppercase text-[var(--h-ink)] leading-snug break-words mt-0.5"
                    >
                      &ldquo;{previewTitle.title}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="onboarding-display-name"
                      className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
                    >
                      CHAMPION NAME *
                    </label>
                    <input
                      id="onboarding-display-name"
                      type="text"
                      maxLength={60}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Athena of Athens"
                      className="w-full h-11 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="onboarding-username"
                      className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
                    >
                      USERNAME (@HANDLE) *
                    </label>
                    <input
                      id="onboarding-username"
                      type="text"
                      maxLength={24}
                      value={username}
                      onChange={(e) =>
                        setUsername(
                          e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''),
                        )
                      }
                      placeholder="athena.lifts"
                      className="w-full h-11 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] focus:outline-none focus:border-[var(--h-accent)]"
                    />
                  </div>
                </div>

                {/* Gender // Title Style Cards */}
                <div className="space-y-2">
                  <span className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]">
                    GENDER // MYTHIC TITLE STYLE
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Gender and mythic title style"
                    className="space-y-2"
                  >
                    {GENDER_OPTIONS.map((opt) => {
                      const active = gender === opt.value;
                      return (
                        <button
                          key={opt.value}
                          id={`onboarding-gender-${opt.value}`}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            playForgeSound('ironTap');
                            setGender(opt.value);
                          }}
                          className={[
                            'w-full px-3.5 py-2.5 border text-left transition-all active:scale-[0.99] cursor-pointer flex items-center justify-between gap-3',
                            active
                              ? 'bg-[var(--h-accent-soft)] border-[var(--h-accent)] border-l-4'
                              : 'bg-[var(--h-band)] border-[var(--h-rule-strong)] hover:border-[var(--h-ink)]',
                          ].join(' ')}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center flex-wrap gap-2">
                              <span className="font-condensed text-sm font-extrabold uppercase tracking-[0.1em] text-[var(--h-ink)]">
                                {opt.label}
                              </span>
                              <span className="font-mono text-[9px] font-bold uppercase text-[var(--h-gold)]">
                                {opt.archetype}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-[var(--h-muted)] block mt-0.5">
                              {opt.desc}
                            </span>
                          </div>
                          <span
                            className={[
                              'w-5 h-5 border flex items-center justify-center shrink-0',
                              active
                                ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)]'
                                : 'border-[var(--h-rule-strong)]',
                            ].join(' ')}
                          >
                            {active && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* STEP 2: UNITS & BODY METRICS */}
          {step === 2 && (
            <section
              key="wizard-step-2"
              className="space-y-4 animate-step-in"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-extrabold uppercase tracking-[0.2em] text-[var(--h-accent)]">
                  <Ruler className="w-3.5 h-3.5" />
                  02 // BODY STATS &amp; UNITS
                </span>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold uppercase text-[var(--h-ink)] leading-tight">
                  Calibrate Your Vitals
                </h1>
                <p className="font-mono text-[11px] text-[var(--h-muted)] leading-relaxed">
                  Pick your preferred weight unit and optionally record your
                  starting stats. You can edit these anytime in your Dossier.
                </p>
              </div>

              <div className="bg-[var(--h-surface)] border border-[var(--h-rule-strong)] p-4 space-y-4">
                {/* Units Toggle */}
                <div className="space-y-1.5">
                  <span className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]">
                    WEIGHT UNITS
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 bg-[var(--h-band)] border border-[var(--h-rule-strong)] p-1">
                    {(['kg', 'lb'] as const).map((unit) => {
                      const active = unitPreference === unit;
                      return (
                        <button
                          key={unit}
                          id={`onboarding-unit-${unit}`}
                          type="button"
                          onClick={() => {
                            playForgeSound('ironTap');
                            setUnitPreference(unit);
                          }}
                          className={[
                            'min-h-11 font-condensed text-sm font-extrabold uppercase tracking-[0.14em] transition-all cursor-pointer',
                            active
                              ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
                              : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                          ].join(' ')}
                        >
                          {unit === 'kg' ? 'Kilograms (KG)' : 'Pounds (LB)'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Vitals Grid */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor="onboarding-age"
                      className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-[var(--h-muted)] mb-1"
                    >
                      AGE
                    </label>
                    <input
                      id="onboarding-age"
                      type="number"
                      inputMode="numeric"
                      min="13"
                      max="120"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="26"
                      className="w-full h-11 px-2.5 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] tabular-nums focus:outline-none focus:border-[var(--h-accent)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="onboarding-height"
                      className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-[var(--h-muted)] mb-1"
                    >
                      HEIGHT (CM)
                    </label>
                    <input
                      id="onboarding-height"
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      min="90"
                      max="260"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      placeholder="178"
                      className="w-full h-11 px-2.5 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] tabular-nums focus:outline-none focus:border-[var(--h-accent)]"
                    />
                    {heightCm.trim() !== '' &&
                      Number.isFinite(Number.parseFloat(heightCm)) &&
                      Number.parseFloat(heightCm) >= 90 &&
                      Number.parseFloat(heightCm) <= 260 && (
                        <span className="block font-mono text-[8.5px] text-[var(--h-gold)] mt-1 tabular-nums">
                          {formatHeightCm(
                            Number.parseFloat(heightCm),
                            unitPreference,
                          )}
                        </span>
                      )}
                  </div>
                  <div>
                    <label
                      htmlFor="onboarding-bodyweight"
                      className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-[var(--h-muted)] mb-1"
                    >
                      WEIGHT ({unitPreference.toUpperCase()})
                    </label>
                    <input
                      id="onboarding-bodyweight"
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min="20"
                      max="500"
                      value={bodyweight}
                      onChange={(e) => setBodyweight(e.target.value)}
                      placeholder={unitPreference === 'kg' ? '78' : '172'}
                      className="w-full h-11 px-2.5 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] tabular-nums focus:outline-none focus:border-[var(--h-accent)]"
                    />
                  </div>
                </div>

                <p className="font-mono text-[10px] text-[var(--h-faint)] leading-relaxed pt-1 border-t border-[var(--h-rule-soft)]">
                  All physical metrics are optional — leave any field blank if
                  you prefer to keep it private.
                </p>
              </div>
            </section>
          )}

          {/* STEP 3: EXPERIENCE & GOALS */}
          {step === 3 && (
            <section
              key="wizard-step-3"
              className="space-y-4 animate-step-in"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-extrabold uppercase tracking-[0.2em] text-[var(--h-accent)]">
                  <Target className="w-3.5 h-3.5" />
                  03 // TRAINING OATH &amp; GOALS
                </span>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold uppercase text-[var(--h-ink)] leading-tight">
                  Define Your Quest
                </h1>
                <p className="font-mono text-[11px] text-[var(--h-muted)] leading-relaxed">
                  Tell the Forge your experience tier and primary lifting focus.
                </p>
              </div>

              {/* Experience Level */}
              <div className="bg-[var(--h-surface)] border border-[var(--h-rule-strong)] p-4 space-y-2.5">
                <span className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]">
                  EXPERIENCE LEVEL
                </span>
                <div className="space-y-2">
                  {EXPERIENCE_CARDS.map((item) => {
                    const active = experienceLevel === item.value;
                    return (
                      <button
                        key={item.value}
                        id={`onboarding-exp-${item.value}`}
                        type="button"
                        onClick={() => {
                          playForgeSound('ironTap');
                          setExperienceLevel(item.value);
                        }}
                        className={[
                          'w-full px-3.5 py-2.5 border text-left transition-all active:scale-[0.99] cursor-pointer flex items-center justify-between gap-2.5',
                          active
                            ? 'bg-[var(--h-accent-soft)] border-[var(--h-accent)] border-l-4'
                            : 'bg-[var(--h-band)] border-[var(--h-rule-strong)] hover:border-[var(--h-ink)]',
                        ].join(' ')}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-condensed text-sm font-extrabold uppercase tracking-[0.08em] text-[var(--h-ink)]">
                              {item.label}
                            </span>
                            <span className="px-1.5 py-0.5 bg-[var(--h-surface)] border border-[var(--h-rule)] font-mono text-[8.5px] font-bold text-[var(--h-gold)]">
                              {item.tag}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-[var(--h-muted)] block mt-0.5">
                            {item.desc}
                          </span>
                        </div>
                        <span
                          className={[
                            'w-5 h-5 border flex items-center justify-center shrink-0',
                            active
                              ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)]'
                              : 'border-[var(--h-rule-strong)]',
                          ].join(' ')}
                        >
                          {active && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary Goal */}
              <div className="bg-[var(--h-surface)] border border-[var(--h-rule-strong)] p-4 space-y-2.5">
                <span className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]">
                  PRIMARY GOAL
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {GOAL_CARDS.map(({ value, label, desc, icon: Icon }) => {
                    const active = primaryGoal === value;
                    return (
                      <button
                        key={value}
                        id={`onboarding-goal-${value}`}
                        type="button"
                        onClick={() => {
                          playForgeSound('ironTap');
                          setPrimaryGoal(value);
                        }}
                        className={[
                          'p-3 border text-left transition-all active:scale-[0.98] cursor-pointer space-y-1',
                          active
                            ? 'bg-[var(--h-accent-soft)] border-[var(--h-accent)] border-t-4'
                            : 'bg-[var(--h-band)] border-[var(--h-rule-strong)] hover:border-[var(--h-ink)]',
                        ].join(' ')}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <Icon
                            className={[
                              'w-4 h-4 shrink-0',
                              active
                                ? 'text-[var(--h-accent)]'
                                : 'text-[var(--h-muted)]',
                            ].join(' ')}
                          />
                          {active && (
                            <Check className="w-3.5 h-3.5 text-[var(--h-accent)]" />
                          )}
                        </div>
                        <span className="font-condensed text-sm font-extrabold uppercase tracking-[0.08em] text-[var(--h-ink)] block">
                          {label}
                        </span>
                        <span className="font-mono text-[9.5px] text-[var(--h-muted)] leading-snug block">
                          {desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* STEP 4: SANCTUARY, VISIBILITY & OATH SEAL */}
          {step === 4 && (
            <section
              key="wizard-step-4"
              className="space-y-4 animate-step-in"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-extrabold uppercase tracking-[0.2em] text-[var(--h-accent)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  04 // SANCTUARY &amp; FINAL SEAL
                </span>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold uppercase text-[var(--h-ink)] leading-tight">
                  Ready to Enter the Forge
                </h1>
                <p className="font-mono text-[11px] text-[var(--h-muted)] leading-relaxed">
                  Add optional sanctuary details and pick your Pantheon
                  visibility before sealing your Champion Dossier.
                </p>
              </div>

              <div className="bg-[var(--h-surface)] border border-[var(--h-rule-strong)] p-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="onboarding-address"
                    className="flex items-center gap-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
                  >
                    <MapPin className="w-3 h-3 text-[var(--h-accent)]" />
                    CITY / HOME GYM (OPTIONAL)
                  </label>
                  <input
                    id="onboarding-address"
                    type="text"
                    maxLength={120}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Athens, Greece · Iron Temple"
                    className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="onboarding-hobbies"
                    className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
                  >
                    HOBBIES / OTHER SPORTS (OPTIONAL)
                  </label>
                  <input
                    id="onboarding-hobbies"
                    type="text"
                    maxLength={160}
                    value={hobbies}
                    onChange={(e) => setHobbies(e.target.value)}
                    placeholder="Running, Boxing, Hiking, Chess"
                    className="w-full h-10 px-3 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="onboarding-bio"
                    className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)] mb-1"
                  >
                    TRAINING MOTTO / BIO (OPTIONAL)
                  </label>
                  <textarea
                    id="onboarding-bio"
                    rows={2}
                    maxLength={320}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Chasing clean reps, big PRs, and zero skipped leg days."
                    className="w-full px-3 py-2 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)] resize-none"
                  />
                </div>

                {/* Pantheon Visibility */}
                <div className="space-y-1.5 pt-1">
                  <span className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]">
                    PANTHEON VISIBILITY
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 bg-[var(--h-band)] border border-[var(--h-rule-strong)] p-1">
                    <button
                      id="onboarding-vis-public"
                      type="button"
                      onClick={() => {
                        playForgeSound('ironTap');
                        setProfileVisibility('public');
                      }}
                      className={[
                        'min-h-10 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 cursor-pointer transition-colors',
                        profileVisibility === 'public'
                          ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
                          : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                      ].join(' ')}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      Public
                    </button>
                    <button
                      id="onboarding-vis-private"
                      type="button"
                      onClick={() => {
                        playForgeSound('ironTap');
                        setProfileVisibility('private');
                      }}
                      className={[
                        'min-h-10 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 cursor-pointer transition-colors',
                        profileVisibility === 'private'
                          ? 'bg-[var(--h-badge-bg)] text-[var(--h-badge-ink)] chamfer-sm'
                          : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                      ].join(' ')}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Private
                    </button>
                  </div>
                </div>
              </div>

              {/* Champion Seal Summary Card */}
              <div className="bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] border-l-4 border-l-[var(--h-gold)] p-3.5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <UserAvatar
                    name={displayName || user.displayName}
                    src={user.avatarUrl}
                    role={user.role}
                    status={user.status}
                    size={44}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-extrabold uppercase text-[var(--h-ink)] truncate">
                      {displayName.trim() || user.displayName}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--h-muted)] truncate">
                      @{username.trim().toLowerCase() || user.username} ·{' '}
                      {primaryGoal.toUpperCase()} ·{' '}
                      {experienceLevel.toUpperCase()}
                    </p>
                  </div>
                </div>
                <p className="font-mono text-[10px] font-bold uppercase text-[var(--h-gold)]">
                  EPITHET: &ldquo;{previewTitle.title}&rdquo;
                </p>
              </div>
            </section>
          )}
        </main>

        {/* Bottom Sticky Wizard Footer Actions */}
        <footer className="sticky bottom-0 z-20 bg-[var(--h-surface)] border-t border-[var(--h-rule-strong)] safe-x py-3 safe-bottom">
          <div className="flex items-center gap-2.5">
            {step > 1 && (
              <Button
                id="onboarding-back-btn"
                variant="secondary"
                size="lg"
                disabled={saving}
                onClick={handleBack}
                className="shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            )}

            {step < TOTAL_STEPS ? (
              <Button
                id="onboarding-next-btn"
                variant="primary"
                size="lg"
                fullWidth
                disabled={saving}
                onClick={handleNext}
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                id="onboarding-complete-btn"
                variant="primary"
                size="lg"
                fullWidth
                disabled={saving}
                onClick={() => void handleFinish()}
              >
                <Sparkles className="w-4 h-4" />
                {saving ? 'Sealing Champion Oath...' : 'Enter the Forge'}
              </Button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
