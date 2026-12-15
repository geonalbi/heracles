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

export type AuditEvent =
  | 'register'
  | 'login_success'
  | 'login_failed'
  | 'logout'
  | 'password_changed'
  | 'oauth_login'
  | 'data_exported'
  | 'account_deleted'
  | 'admin_created_user'
  | 'admin_updated_user';

export const USER_ROLES: readonly UserRole[] = ['member', 'coach', 'admin'] as const;
export const USER_STATUSES: readonly UserStatus[] = ['active', 'suspended'] as const;
export const PROFILE_VISIBILITIES: readonly ProfileVisibility[] = [
  'public',
  'private',
] as const;
export const UNIT_PREFERENCES: readonly UnitPreference[] = ['kg', 'lb'] as const;
export const EXPERIENCE_LEVELS: readonly ExperienceLevel[] = [
  'beginner',
  'intermediate',
  'advanced',
] as const;
export const PRIMARY_GOALS: readonly PrimaryGoal[] = [
  'hypertrophy',
  'strength',
  'powerlifting',
  'general',
] as const;
export const CHAMPION_GENDERS: readonly ChampionGender[] = [
  'male',
  'female',
  'neutral',
] as const;
export const PATRON_POLISES: readonly PatronPolis[] = [
  'sparta',
  'athens',
  'nemea',
  'thebes',
  'corinth',
  'delphi',
] as const;
export const OAUTH_PROVIDERS: readonly OAuthProvider[] = [
  'apple',
  'google',
  'meta',
] as const;

export type SocialPlatform =
  | 'instagram'
  | 'tiktok'
  | 'youtube'
  | 'x'
  | 'facebook'
  | 'strava'
  | 'website';

export const SOCIAL_PLATFORMS: readonly SocialPlatform[] = [
  'instagram',
  'tiktok',
  'youtube',
  'x',
  'facebook',
  'strava',
  'website',
] as const;

export type SocialLinks = Partial<Record<SocialPlatform, string>>;

export interface UserRow {
  id: string;
  email: string;
  email_verified: number;
  username: string;
  display_name: string;
  avatar_url: string | null;
  password_hash: string | null;
  role: UserRole;
  status: UserStatus;
  profile_visibility: ProfileVisibility;
  friend_code: string;
  unit_preference: UnitPreference;
  experience_level: ExperienceLevel;
  primary_goal: PrimaryGoal;
  gender: ChampionGender;
  patron_polis?: PatronPolis;
  bodyweight: number | null;
  age: number | null;
  height_cm: number | null;
  address: string;
  hobbies: string;
  social_links_json: string;
  bio: string;
  onboarding_completed: number;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OAuthAccountRow {
  id: string;
  user_id: string;
  provider: OAuthProvider;
  provider_user_id: string;
  provider_email: string | null;
  created_at: string;
}

export interface SessionRow {
  id: string;
  user_id: string;
  token_hash: string;
  user_agent: string;
  ip_address: string;
  expires_at: string;
  created_at: string;
}

export interface OAuthStateRow {
  state: string;
  provider: OAuthProvider;
  code_verifier: string | null;
  nonce: string | null;
  link_user_id: string | null;
  expires_at: string;
}

export interface AuthAuditLogRow {
  id: string;
  user_id: string | null;
  event: AuditEvent;
  ip_address: string;
  metadata: string;
  created_at: string;
}

export interface LinkedProviderSummary {
  provider: OAuthProvider;
  providerEmail: string | null;
  linkedAt: string;
}

export interface PublicUser {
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
  patronPolis: PatronPolis;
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

export interface SessionInfo {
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

export interface ServerConfig {
  port: number;
  appOrigin: string;
  dbPath: string;
  tursoDatabaseUrl: string;
  tursoAuthToken: string;
  isProduction: boolean;
  sessionTtlDays: number;
  googleClientId: string;
  googleClientSecret: string;
  appleClientId: string;
  appleTeamId: string;
  appleKeyId: string;
  applePrivateKey: string;
  metaAppId: string;
  metaAppSecret: string;
  geminiApiKey: string;
}
