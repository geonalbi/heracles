import type { SocialLinks, SocialPlatform, UnitPreference, UserRole } from '../types/auth';

export interface SocialPlatformMeta {
  id: SocialPlatform;
  label: string;
  shortLabel: string;
  placeholder: string;
}

export const SOCIAL_PLATFORM_LIST: readonly SocialPlatformMeta[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    shortLabel: 'IG',
    placeholder: '@handle or instagram.com/...',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    shortLabel: 'TT',
    placeholder: '@handle or tiktok.com/@...',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    shortLabel: 'YT',
    placeholder: '@channel or youtube.com/@...',
  },
  {
    id: 'x',
    label: 'X / Twitter',
    shortLabel: 'X',
    placeholder: '@handle or x.com/...',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    shortLabel: 'FB',
    placeholder: 'username or facebook.com/...',
  },
  {
    id: 'strava',
    label: 'Strava',
    shortLabel: 'STR',
    placeholder: 'athlete ID or strava.com/...',
  },
  {
    id: 'website',
    label: 'Website',
    shortLabel: 'WEB',
    placeholder: 'https://yourdomain.com',
  },
] as const;

export function formatChampionRole(role: UserRole): string {
  if (role === 'admin') return 'Admin';
  if (role === 'coach') return 'Coach';
  return 'Champion';
}

export function parseHobbiesList(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[,;|\n]+/)) {
    const cleaned = part.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

export function formatHeightCm(
  heightCm: number | null | undefined,
  unit: UnitPreference = 'kg',
): string {
  if (heightCm === null || heightCm === undefined || !Number.isFinite(heightCm)) {
    return 'UNSET';
  }
  const roundedCm = Math.round(heightCm * 10) / 10;
  const totalInches = Math.round(roundedCm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  if (unit === 'lb') {
    return `${feet}'${inches}" (${roundedCm} cm)`;
  }
  return `${roundedCm} cm (${feet}'${inches}")`;
}

export function formatSocialDisplay(
  platform: SocialPlatform,
  url: string,
): string {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (platform === 'website') {
      const host = parsed.hostname.replace(/^www\./, '');
      const tail = segments.length > 0 ? `/${segments[0]}` : '';
      return `${host}${tail}`;
    }
    const last = segments[segments.length - 1];
    if (last) {
      return last.startsWith('@') ? last : `@${last}`;
    }
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function getPopulatedSocials(
  links: SocialLinks | null | undefined,
): Array<{ meta: SocialPlatformMeta; url: string; display: string }> {
  if (!links) return [];
  const list: Array<{ meta: SocialPlatformMeta; url: string; display: string }> = [];
  for (const meta of SOCIAL_PLATFORM_LIST) {
    const url = links[meta.id];
    if (typeof url === 'string' && url.trim()) {
      list.push({
        meta,
        url: url.trim(),
        display: formatSocialDisplay(meta.id, url.trim()),
      });
    }
  }
  return list;
}
