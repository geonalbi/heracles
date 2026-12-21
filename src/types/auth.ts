export type UserRole = 'member' | 'coach' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type ProfileVisibility = 'public' | 'private';
export type UnitPreference = 'lb' | 'kg';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type PrimaryGoal = 'hypertrophy' | 'strength' | 'powerlifting' | 'general';
export type ChampionGender = 'male' | 'female' | 'neutral';
export type PatronPolis =
  | 'sparta'
  | 'athens'
  | 'nemea'
  | 'thebes'
  | 'corinth'
  | 'delphi';
export type OAuthProvider = 'apple' | 'google' | 'meta';

export type SocialPlatform =
  | 'instagram'
  | 'tiktok'
  | 'youtube'
  | 'x'
  | 'facebook'
  | 'strava'
  | 'website';

export type SocialLinks = Partial<Record<SocialPlatform, string>>;

export interface LinkedProviderSummary {
  provider: OAuthProvider;
  providerEmail: string | null;
  linkedAt: string;
}

export interface UserAccount {
  id: string;
  email: string;
  emailMasked: boolean;
  emailVerified: boolean;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  hasPassword: boolean;
  role: UserRole;
  status: UserStatus;
  profileVisibility: ProfileVisibility;
  friendCode?: string;
  isFriend: boolean;
  unitPreference: UnitPreference;
  experienceLevel: ExperienceLevel;
  primaryGoal: PrimaryGoal;
  gender: ChampionGender;
  patronPolis?: PatronPolis;
  bodyweight: number | null;
  age: number | null;
  heightCm: number | null;
  address: string;
  hobbies: string;
  socialLinks: SocialLinks;
  bio: string;
  onboardingCompleted: boolean;
  providers: OAuthProvider[];
  oauthAccounts?: LinkedProviderSummary[];
  workoutsCount: number;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LifterProgressSummary {
  userId: string;
  displayName: string;
  username: string;
  unitPreference: UnitPreference;
  rankTier: string;
  rankTitle: string;
  totalLabours: number;
  totalVolumeKg: number;
  totalSets: number;
  dominantMuscle: string | null;
  recentLabours: Array<{
    id: string;
    title: string;
    finishedAt: number;
    volumeKg: number;
    setsCount: number;
    durationMin: number;
  }>;
}

export interface SessionItem {
  id: string;
  userAgent: string;
  ipAddress: string;
  expiresAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface OAuthProviderMeta {
  provider: OAuthProvider;
  label: string;
  configured: boolean;
  callbackUrl: string;
  scopes: string[];
  requiredEnvVars: string[];
  missingEnvVars: string[];
  notes: string;
}

export interface AuditLogItem {
  id: string;
  userId: string | null;
  actorUsername: string | null;
  actorName: string | null;
  event: string;
  ipAddress: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface SystemStats {
  database: {
    engine: string;
    path: string;
    tables: {
      users: number;
      friendships: number;
      oauth_accounts: number;
      sessions: number;
      oauth_states: number;
      auth_audit_logs: number;
      workouts: number;
      user_exercises: number;
    };
  };
  providers: OAuthProviderMeta[];
  recentAuditLogs: AuditLogItem[];
  devMode: boolean;
}

export type PantheonReactionKind = 'salute' | 'flex' | 'clockIt';

export interface PantheonReactionItem {
  id: string;
  fromUserId: string;
  fromName: string;
  fromUsername?: string;
  fromPolis: PatronPolis;
  fromAvatarUrl?: string;
  kind: PantheonReactionKind;
  seen: boolean;
  createdAt: string;
}

export interface PolisLeaderboardEntry {
  polis: PatronPolis;
  champions: number;
  sessions7d: number;
  volume7dKg: number;
  totalVolumeKg: number;
}

export type AgoraSubTab = 'account' | 'pantheon' | 'oracle';
