import type { MuscleGroup } from '../types/fitness';

interface MuscleGlyphProps {
  muscle: MuscleGroup;
  size?: 'sm' | 'md';
}

interface GlyphSpec {
  code: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

const MUSCLE_GLYPH_MAP: Record<MuscleGroup, GlyphSpec> = {
  Chest: {
    code: 'CH',
    bgClass: 'bg-[#991B22]/10 dark:bg-[#991B22]/22',
    textClass: 'text-[#991B22] dark:text-[#F87171]',
    borderClass: 'border-[#991B22]/25 dark:border-[#F87171]/30',
  },
  Back: {
    code: 'BK',
    bgClass: 'bg-[#0F766E]/10 dark:bg-[#0F766E]/22',
    textClass: 'text-[#0F766E] dark:text-[#2DD4BF]',
    borderClass: 'border-[#0F766E]/25 dark:border-[#2DD4BF]/30',
  },
  Shoulders: {
    code: 'SH',
    bgClass: 'bg-[#B45309]/10 dark:bg-[#B45309]/22',
    textClass: 'text-[#B45309] dark:text-[#FBBF24]',
    borderClass: 'border-[#B45309]/25 dark:border-[#FBBF24]/30',
  },
  Biceps: {
    code: 'BI',
    bgClass: 'bg-[#9A3412]/10 dark:bg-[#9A3412]/22',
    textClass: 'text-[#9A3412] dark:text-[#FB923C]',
    borderClass: 'border-[#9A3412]/25 dark:border-[#FB923C]/30',
  },
  Triceps: {
    code: 'TR',
    bgClass: 'bg-[#9F1239]/10 dark:bg-[#9F1239]/22',
    textClass: 'text-[#9F1239] dark:text-[#FB7185]',
    borderClass: 'border-[#9F1239]/25 dark:border-[#FB7185]/30',
  },
  Forearms: {
    code: 'FA',
    bgClass: 'bg-[#78350F]/10 dark:bg-[#78350F]/24',
    textClass: 'text-[#78350F] dark:text-[#F59E0B]',
    borderClass: 'border-[#78350F]/25 dark:border-[#F59E0B]/30',
  },
  Neck: {
    code: 'NK',
    bgClass: 'bg-[#57534E]/12 dark:bg-[#57534E]/28',
    textClass: 'text-[#57534E] dark:text-[#D6D3D1]',
    borderClass: 'border-[#57534E]/25 dark:border-[#D6D3D1]/25',
  },
  Quadriceps: {
    code: 'QD',
    bgClass: 'bg-[#1D4ED8]/10 dark:bg-[#1D4ED8]/22',
    textClass: 'text-[#1D4ED8] dark:text-[#60A5FA]',
    borderClass: 'border-[#1D4ED8]/25 dark:border-[#60A5FA]/30',
  },
  Hamstrings: {
    code: 'HM',
    bgClass: 'bg-[#3730A3]/10 dark:bg-[#3730A3]/22',
    textClass: 'text-[#3730A3] dark:text-[#818CF8]',
    borderClass: 'border-[#3730A3]/25 dark:border-[#818CF8]/30',
  },
  Glutes: {
    code: 'GL',
    bgClass: 'bg-[#86198F]/10 dark:bg-[#86198F]/22',
    textClass: 'text-[#86198F] dark:text-[#E879F9]',
    borderClass: 'border-[#86198F]/25 dark:border-[#E879F9]/30',
  },
  Calves: {
    code: 'CV',
    bgClass: 'bg-[#0E7490]/10 dark:bg-[#0E7490]/22',
    textClass: 'text-[#0E7490] dark:text-[#22D3EE]',
    borderClass: 'border-[#0E7490]/25 dark:border-[#22D3EE]/30',
  },
  Core: {
    code: 'CR',
    bgClass: 'bg-[#4D7C0F]/10 dark:bg-[#4D7C0F]/22',
    textClass: 'text-[#4D7C0F] dark:text-[#A3E635]',
    borderClass: 'border-[#4D7C0F]/25 dark:border-[#A3E635]/30',
  },
  'Full Body': {
    code: 'FB',
    bgClass: 'bg-[var(--h-gold-bg)]',
    textClass: 'text-[var(--h-gold-ink)]',
    borderClass: 'border-[var(--h-gold-border)]',
  },
};

export function MuscleGlyph({ muscle, size = 'md' }: MuscleGlyphProps) {
  const spec = MUSCLE_GLYPH_MAP[muscle] ?? MUSCLE_GLYPH_MAP['Full Body'];
  const dimClass = size === 'sm' ? 'w-8 h-8 rounded-lg text-[10px]' : 'w-10 h-10 rounded-xl text-[11px]';

  return (
    <span
      aria-hidden="true"
      className={[
        'shrink-0 inline-flex flex-col items-center justify-center border font-mono font-bold tracking-wider select-none leading-none',
        dimClass,
        spec.bgClass,
        spec.textClass,
        spec.borderClass,
      ].join(' ')}
    >
      <span>{spec.code}</span>
      <span className="mt-0.5 w-3 h-[1.5px] rounded-full bg-current opacity-55" />
    </span>
  );
}
