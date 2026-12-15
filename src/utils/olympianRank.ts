export type OlympianRankId =
  | 'bronze-hoplite'
  | 'iron-spartan'
  | 'silver-myrmidon'
  | 'gilded-titan'
  | 'obsidian-demigod'
  | 'marble-olympian';

export interface OlympianRankTier {
  id: OlympianRankId;
  roman: string;
  name: string;
  minKg: number;
  tagline: string;
  /** Primary & secondary hex stops for metallic emblem SVG & bar fill */
  metalFrom: string;
  metalMid: string;
  metalTo: string;
  accentHex: string;
  badgeClass: string;
}

export const OLYMPIAN_RANK_TIERS: readonly OlympianRankTier[] = [
  {
    id: 'bronze-hoplite',
    roman: 'I',
    name: 'Bronze Hoplite',
    minKg: 0,
    tagline: 'First iron struck on the anvil',
    metalFrom: '#C68642',
    metalMid: '#9B5F26',
    metalTo: '#6B3E16',
    accentHex: '#B87333',
    badgeClass:
      'bg-[#B87333]/12 text-[#8E531A] dark:text-[#E2A86C] border-[#B87333]/35',
  },
  {
    id: 'iron-spartan',
    roman: 'II',
    name: 'Iron Spartan',
    minKg: 10_000,
    tagline: 'Tempered under disciplined volume',
    metalFrom: '#8A939E',
    metalMid: '#58606B',
    metalTo: '#31363D',
    accentHex: '#64748B',
    badgeClass:
      'bg-[#64748B]/14 text-[#334155] dark:text-[#CBD5E1] border-[#64748B]/35',
  },
  {
    id: 'silver-myrmidon',
    roman: 'III',
    name: 'Silver Myrmidon',
    minKg: 50_000,
    tagline: 'Relentless steel, battle-hardened',
    metalFrom: '#F1F5F9',
    metalMid: '#B8C4D4',
    metalTo: '#6D7C90',
    accentHex: '#94A3B8',
    badgeClass:
      'bg-[#94A3B8]/16 text-[#334155] dark:text-[#E2E8F0] border-[#94A3B8]/45',
  },
  {
    id: 'gilded-titan',
    roman: 'IV',
    name: 'Gilded Titan',
    minKg: 150_000,
    tagline: 'Bearing weight worthy of myth',
    metalFrom: '#F7D774',
    metalMid: '#D4AF37',
    metalTo: '#8C6712',
    accentHex: '#D4AF37',
    badgeClass:
      'bg-[var(--h-gold-bg)] text-[var(--h-gold-ink)] border-[var(--h-gold-border)]',
  },
  {
    id: 'obsidian-demigod',
    roman: 'V',
    name: 'Obsidian Demigod',
    minKg: 400_000,
    tagline: 'Volcanic iron & crimson resolve',
    metalFrom: '#3B2F34',
    metalMid: '#1C1619',
    metalTo: '#991B22',
    accentHex: '#D91E36',
    badgeClass:
      'bg-[var(--h-accent-soft)] text-[var(--h-accent)] border-[var(--h-accent-border)]',
  },
  {
    id: 'marble-olympian',
    roman: 'VI',
    name: 'Marble Olympian',
    minKg: 1_000_000,
    tagline: 'Carved immortal atop Mount Olympus',
    metalFrom: '#FBF7F0',
    metalMid: '#E8DEC8',
    metalTo: '#D4AF37',
    accentHex: '#D4AF37',
    badgeClass:
      'bg-[var(--h-gold-bg)] text-[var(--h-gold-ink)] border-[var(--h-gold)]',
  },
] as const;

export interface OlympianRankStatus {
  tier: OlympianRankTier;
  tierIndex: number;
  nextTier: OlympianRankTier | null;
  totalVolumeKg: number;
  progressPct: number;
  remainingKg: number;
  isMaxTier: boolean;
}

export function computeOlympianRank(totalVolumeKg: number): OlympianRankStatus {
  const safeKg = Math.max(0, Math.round(totalVolumeKg));
  let tierIndex = 0;
  for (let i = OLYMPIAN_RANK_TIERS.length - 1; i >= 0; i -= 1) {
    if (safeKg >= OLYMPIAN_RANK_TIERS[i].minKg) {
      tierIndex = i;
      break;
    }
  }

  const tier = OLYMPIAN_RANK_TIERS[tierIndex];
  const nextTier = OLYMPIAN_RANK_TIERS[tierIndex + 1] ?? null;

  if (!nextTier) {
    return {
      tier,
      tierIndex,
      nextTier: null,
      totalVolumeKg: safeKg,
      progressPct: 100,
      remainingKg: 0,
      isMaxTier: true,
    };
  }

  const span = Math.max(1, nextTier.minKg - tier.minKg);
  const progressInTier = Math.max(0, safeKg - tier.minKg);
  const progressPct = Math.min(100, Math.max(0, Math.round((progressInTier / span) * 100)));
  const remainingKg = Math.max(0, nextTier.minKg - safeKg);

  return {
    tier,
    tierIndex,
    nextTier,
    totalVolumeKg: safeKg,
    progressPct,
    remainingKg,
    isMaxTier: false,
  };
}
