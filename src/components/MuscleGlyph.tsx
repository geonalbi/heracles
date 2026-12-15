import type { MuscleGroup } from '../types/fitness';

interface MuscleGlyphProps {
  muscle: MuscleGroup;
  size?: 'sm' | 'md';
}

interface GlyphSpec {
  bgClass: string;
  textClass: string;
  borderClass: string;
}

const MUSCLE_GLYPH_STYLE: Record<MuscleGroup, GlyphSpec> = {
  Chest: {
    bgClass: 'bg-[#991B22]/10 dark:bg-[#991B22]/22',
    textClass: 'text-[#991B22] dark:text-[#F87171]',
    borderClass: 'border-[#991B22]/25 dark:border-[#F87171]/30',
  },
  Back: {
    bgClass: 'bg-[#0F766E]/10 dark:bg-[#0F766E]/22',
    textClass: 'text-[#0F766E] dark:text-[#2DD4BF]',
    borderClass: 'border-[#0F766E]/25 dark:border-[#2DD4BF]/30',
  },
  Shoulders: {
    bgClass: 'bg-[#B45309]/10 dark:bg-[#B45309]/22',
    textClass: 'text-[#B45309] dark:text-[#FBBF24]',
    borderClass: 'border-[#B45309]/25 dark:border-[#FBBF24]/30',
  },
  Biceps: {
    bgClass: 'bg-[#9A3412]/10 dark:bg-[#9A3412]/22',
    textClass: 'text-[#9A3412] dark:text-[#FB923C]',
    borderClass: 'border-[#9A3412]/25 dark:border-[#FB923C]/30',
  },
  Triceps: {
    bgClass: 'bg-[#9F1239]/10 dark:bg-[#9F1239]/22',
    textClass: 'text-[#9F1239] dark:text-[#FB7185]',
    borderClass: 'border-[#9F1239]/25 dark:border-[#FB7185]/30',
  },
  Forearms: {
    bgClass: 'bg-[#78350F]/10 dark:bg-[#78350F]/24',
    textClass: 'text-[#78350F] dark:text-[#F59E0B]',
    borderClass: 'border-[#78350F]/25 dark:border-[#F59E0B]/30',
  },
  Neck: {
    bgClass: 'bg-[#57534E]/12 dark:bg-[#57534E]/28',
    textClass: 'text-[#57534E] dark:text-[#D6D3D1]',
    borderClass: 'border-[#57534E]/25 dark:border-[#D6D3D1]/25',
  },
  Quadriceps: {
    bgClass: 'bg-[#1D4ED8]/10 dark:bg-[#1D4ED8]/22',
    textClass: 'text-[#1D4ED8] dark:text-[#60A5FA]',
    borderClass: 'border-[#1D4ED8]/25 dark:border-[#60A5FA]/30',
  },
  Hamstrings: {
    bgClass: 'bg-[#3730A3]/10 dark:bg-[#3730A3]/22',
    textClass: 'text-[#3730A3] dark:text-[#818CF8]',
    borderClass: 'border-[#3730A3]/25 dark:border-[#818CF8]/30',
  },
  Glutes: {
    bgClass: 'bg-[#86198F]/10 dark:bg-[#86198F]/22',
    textClass: 'text-[#86198F] dark:text-[#E879F9]',
    borderClass: 'border-[#86198F]/25 dark:border-[#E879F9]/30',
  },
  Calves: {
    bgClass: 'bg-[#0E7490]/10 dark:bg-[#0E7490]/22',
    textClass: 'text-[#0E7490] dark:text-[#22D3EE]',
    borderClass: 'border-[#0E7490]/25 dark:border-[#22D3EE]/30',
  },
  Core: {
    bgClass: 'bg-[#4D7C0F]/10 dark:bg-[#4D7C0F]/22',
    textClass: 'text-[#4D7C0F] dark:text-[#A3E635]',
    borderClass: 'border-[#4D7C0F]/25 dark:border-[#A3E635]/30',
  },
  'Full Body': {
    bgClass: 'bg-[var(--h-gold-bg)]',
    textClass: 'text-[var(--h-gold-ink)]',
    borderClass: 'border-[var(--h-gold-border)]',
  },
};

function renderMicroAnatomy(muscle: MuscleGroup) {
  switch (muscle) {
    case 'Chest':
      return (
        <>
          {/* Torso frame */}
          <path
            d="M7 6.5 L12 5 L17 6.5 L19 10 L17 20 H7 L5 10 Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Twin sculpted pectorals */}
          <path
            d="M7.2 8.2 Q9.5 7.4 11.4 8.6 V13.2 Q9.2 13.8 7.2 12.6 Z"
            fill="currentColor"
          />
          <path
            d="M16.8 8.2 Q14.5 7.4 12.6 8.6 V13.2 Q14.8 13.8 16.8 12.6 Z"
            fill="currentColor"
          />
        </>
      );

    case 'Back':
      return (
        <>
          {/* Posterior torso outline */}
          <path
            d="M5.5 7 L12 5 L18.5 7 L17 19.5 H7 Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* V-taper lats & upper back */}
          <path
            d="M6.8 7.6 L11.3 9.2 V16.4 L8.4 15.2 Z"
            fill="currentColor"
          />
          <path
            d="M17.2 7.6 L12.7 9.2 V16.4 L15.6 15.2 Z"
            fill="currentColor"
          />
        </>
      );

    case 'Shoulders':
      return (
        <>
          {/* Upper torso base */}
          <path
            d="M8.2 7.5 H15.8 L15.2 19 H8.8 Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.38"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Twin capped deltoids */}
          <path
            d="M8.4 7 C5.5 7.2 4 9.2 4.3 12.6 C5.7 13.2 7.4 12.5 8.4 11.2 Z"
            fill="currentColor"
          />
          <path
            d="M15.6 7 C18.5 7.2 20 9.2 19.7 12.6 C18.3 13.2 16.6 12.5 15.6 11.2 Z"
            fill="currentColor"
          />
        </>
      );

    case 'Biceps':
      return (
        <>
          {/* Flexed arm contour */}
          <path
            d="M6 17.5 C6 13 7 9.5 9.5 7.5 L12.5 8.5 L11.2 13 L17.5 12.5 C19 12.8 19.5 15.5 18 17.5 Z"
            fill="currentColor"
            fillOpacity="0.15"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Peaked bicep belly */}
          <path
            d="M9.6 14.5 C10.6 10.6 14.8 10.2 16.4 13.8 C15 16.2 11 16.5 9.6 14.5 Z"
            fill="currentColor"
          />
        </>
      );

    case 'Triceps':
      return (
        <>
          {/* Arm silhouette */}
          <path
            d="M9 5.5 H14.5 L15.5 13 L14 19.5 H10.5 L9.5 13 Z"
            fill="currentColor"
            fillOpacity="0.15"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Posterior horseshoe tricep */}
          <path
            d="M13.8 6.8 C16.6 8 17 11.8 14.6 14.4 L12.4 12.6 C13.2 10.8 13.4 8.8 13.8 6.8 Z"
            fill="currentColor"
          />
        </>
      );

    case 'Forearms':
      return (
        <>
          {/* Upper arm & wrist outline */}
          <path
            d="M9 4.5 H14.8 L15.2 10.5 L13.8 19.5 H10.2 L8.8 10.5 Z"
            fill="currentColor"
            fillOpacity="0.15"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Highlighted tapered forearm */}
          <path
            d="M9.1 11.2 C10.8 10.4 13.2 10.4 14.9 11.2 L13.7 18.8 H10.3 Z"
            fill="currentColor"
          />
        </>
      );

    case 'Neck':
      return (
        <>
          {/* Head & shoulders silhouette */}
          <circle
            cx="12"
            cy="7"
            r="3"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeOpacity="0.42"
            strokeWidth="1.2"
          />
          <path
            d="M5 18.5 C6 15.2 8.2 14.2 10 13.8 H14 C15.8 14.2 18 15.2 19 18.5 Z"
            fill="currentColor"
            fillOpacity="0.15"
            stroke="currentColor"
            strokeOpacity="0.38"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Highlighted neck & upper traps */}
          <path
            d="M10.1 9.8 H13.9 L16.2 14.8 L12 15.8 L7.8 14.8 Z"
            fill="currentColor"
          />
        </>
      );

    case 'Quadriceps':
      return (
        <>
          {/* Lower body leg silhouette */}
          <path
            d="M6.8 5.5 H17.2 L16.5 19.5 H13.2 L12 13 L10.8 19.5 H7.5 Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.38"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Twin sculpted quads */}
          <path
            d="M7.2 7.2 Q9.5 6.8 11.3 8.2 L10.7 14.4 Q8.4 14.8 7.4 13.2 Z"
            fill="currentColor"
          />
          <path
            d="M16.8 7.2 Q14.5 6.8 12.7 8.2 L13.3 14.4 Q15.6 14.8 16.6 13.2 Z"
            fill="currentColor"
          />
        </>
      );

    case 'Hamstrings':
      return (
        <>
          {/* Posterior legs outline */}
          <path
            d="M6.8 5.5 H17.2 L16.4 19.5 H13.2 L12 13 L10.8 19.5 H7.6 Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.38"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Rear thigh sweeps */}
          <path
            d="M7.8 9.2 H11.1 L10.6 15.4 Q8.6 15.6 7.8 14.2 Z"
            fill="currentColor"
          />
          <path
            d="M16.2 9.2 H12.9 L13.4 15.4 Q15.4 15.6 16.2 14.2 Z"
            fill="currentColor"
          />
        </>
      );

    case 'Glutes':
      return (
        <>
          {/* Hip & upper leg contour */}
          <path
            d="M6.8 6 H17.2 L16.2 19 H13.2 L12 13.8 L10.8 19 H7.8 Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.38"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Twin sculpted glutes */}
          <path
            d="M6.8 7.6 C6 10.2 6.8 12.8 9.5 13.2 C10.8 13.2 11.5 12.4 11.6 11.2 V7.6 Z"
            fill="currentColor"
          />
          <path
            d="M17.2 7.6 C18 10.2 17.2 12.8 14.5 13.2 C13.2 13.2 12.5 12.4 12.4 11.2 V7.6 Z"
            fill="currentColor"
          />
        </>
      );

    case 'Calves':
      return (
        <>
          {/* Lower leg frame */}
          <path
            d="M7.4 5 H16.6 L15.8 19.5 H13.2 L12 11.5 L10.8 19.5 H8.2 Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.38"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Twin gastrocnemius diamonds */}
          <path
            d="M8.6 12.2 C7.4 14 7.8 16.4 9.4 18.2 C10.8 16.4 11 14 10.2 12.2 Z"
            fill="currentColor"
          />
          <path
            d="M15.4 12.2 C16.6 14 16.2 16.4 14.6 18.2 C13.2 16.4 13 14 13.8 12.2 Z"
            fill="currentColor"
          />
        </>
      );

    case 'Core':
      return (
        <>
          {/* Torso frame */}
          <path
            d="M6.8 5.5 H17.2 L16 19.5 H8 Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.38"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* 6-pack carved abdominal grid */}
          <rect x="9.3" y="8.2" width="2.2" height="2.4" rx="0.6" fill="currentColor" />
          <rect x="12.5" y="8.2" width="2.2" height="2.4" rx="0.6" fill="currentColor" />
          <rect x="9.3" y="11.4" width="2.2" height="2.4" rx="0.6" fill="currentColor" />
          <rect x="12.5" y="11.4" width="2.2" height="2.4" rx="0.6" fill="currentColor" />
          <rect x="9.5" y="14.6" width="2" height="2.5" rx="0.6" fill="currentColor" />
          <rect x="12.5" y="14.6" width="2" height="2.5" rx="0.6" fill="currentColor" />
        </>
      );

    case 'Full Body':
    default:
      return (
        <>
          {/* Vitruvian full-body athletic silhouette */}
          <circle cx="12" cy="5.6" r="2.1" fill="currentColor" />
          <path
            d="M6.4 9.5 L12 8.4 L17.6 9.5 L16.2 12.2 L14.4 11.6 L14.8 15.2 L16 20 H13.4 L12 15.8 L10.6 20 H8 L9.2 15.2 L9.6 11.6 L7.8 12.2 Z"
            fill="currentColor"
          />
        </>
      );
  }
}

export function MuscleGlyph({ muscle, size = 'md' }: MuscleGlyphProps) {
  const spec = MUSCLE_GLYPH_STYLE[muscle] ?? MUSCLE_GLYPH_STYLE['Full Body'];
  const dimClass = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl';
  const iconClass = size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';

  return (
    <span
      aria-hidden="true"
      title={muscle}
      className={[
        'shrink-0 inline-flex items-center justify-center border select-none',
        dimClass,
        spec.bgClass,
        spec.textClass,
        spec.borderClass,
      ].join(' ')}
    >
      <svg
        viewBox="0 0 24 24"
        className={iconClass}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {renderMicroAnatomy(muscle)}
      </svg>
    </span>
  );
}
