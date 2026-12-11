import {
  getCrestPaletteMeta,
  useActiveCrest,
  type CrestPalette,
  type CrestShape,
} from '../utils/crest';

interface HeraclesLogoProps {
  size?: number;
  className?: string;
  shape?: CrestShape;
  palette?: CrestPalette;
  /** Render as a framed icon tile with its palette background (great for header/previews). */
  framed?: boolean;
}

type PathRole = 'primary' | 'accent' | 'bg';

interface CrestShapeGeometry {
  cx: number;
  cy: number;
  paths: Array<{ role: PathRole; d: string }>;
}

const SHAPE_GEOMETRY: Record<CrestShape, CrestShapeGeometry> = {
  // Minimalist Greek coin-relief Heracles wearing the Nemean Lion pelt
  monolith: {
    cx: 47.1,
    cy: 47.8,
    paths: [
      {
        role: 'primary',
        d: 'M45.8 33.8 Q55.5 30 65.5 31 Q68.8 36 70.4 40.4 Q73.2 35.5 74.5 30.8 Q80.5 31.2 83.2 28 L84.5 22.8 L82.8 17 Q79 14.2 72.2 14.5 Q66.5 9.8 55.8 10.6 C52.4 5 42.8 5.4 41.2 12.6 Q26.2 13.5 17.2 24.8 Q11 33.5 12.2 43 Q17.8 38.2 22.8 36.8 Q13 47.8 11.8 59.8 Q17.8 55.5 22.8 53.8 Q14.8 65.8 17 77.8 Q22.8 73.8 27 71.2 Q24 81.2 28.5 89.2 L42.8 89.2 Q40.2 76.2 39.2 65.2 Q38.2 51 41 40.5 Q42.2 35.8 45.8 33.8 Z',
      },
      {
        role: 'bg',
        d: 'M44 11.8 Q46.8 8.8 49.4 12 Q46.8 14.6 44 11.8 Z',
      },
      {
        role: 'accent',
        d: 'M61.2 17.6 L73.5 20.8 L68.5 25 L60.8 21.6 Z',
      },
      {
        role: 'bg',
        d: 'M36.8 20.5 Q27.2 33.2 26.5 49.2 Q26.2 61.8 30.6 71.8 Q30.8 60.8 31.8 49.5 Q33.4 36.2 39.8 24 Z',
      },
      {
        role: 'primary',
        d: 'M47.2 37.2 Q55.5 34 64.2 35.2 L67.6 39.8 L77.6 52.8 L76 55.2 L70.8 55.4 L73.2 57.6 L71 59.4 L72.8 61.2 L71.2 63.2 L74 65.8 L73.2 73.4 L66.8 76.2 L48 70.6 L43.2 63.2 L44.2 46.2 Q45.2 40.5 47.2 37.2 Z',
      },
      {
        role: 'bg',
        d: 'M55.2 42.4 L66.5 41.6 L67.2 44 L56.2 44.6 Z',
      },
      {
        role: 'bg',
        d: 'M58.4 46.2 L65.2 46 L63.8 48.6 L58.8 48.3 Z',
      },
      {
        role: 'primary',
        d: 'M46 73.2 L64.8 78.8 L67 83.2 L46 83.2 Z',
      },
      {
        role: 'accent',
        d: 'M46 85.2 L68.5 85.2 L71.2 89.2 L46 89.2 Z',
      },
    ],
  },
  spartan: {
    cx: 50.0,
    cy: 51.8,
    paths: [
      { role: 'accent', d: 'M31 25 L38 11 L62 11 L69 25 Z' },
      {
        role: 'primary',
        d: 'M18 39 L29 29 L71 29 L82 39 L82 45 L54.5 45 L54.5 67 L50 72.5 L45.5 67 L45.5 45 L18 45 Z',
      },
      {
        role: 'primary',
        d: 'M18 50 L34 50 L41.5 57.5 L41.5 89 L27.5 89 L18 76 Z',
      },
      {
        role: 'primary',
        d: 'M82 50 L66 50 L58.5 57.5 L58.5 89 L72.5 89 L82 76 Z',
      },
    ],
  },
  barbell: {
    cx: 50.0,
    cy: 50.0,
    paths: [
      { role: 'accent', d: 'M10 45 L16 45 L16 55 L10 55 Z' },
      { role: 'primary', d: 'M18 28 L24 22 L28 22 L28 78 L24 78 L18 72 Z' },
      { role: 'primary', d: 'M32 17 L38 11 L43 11 L43 89 L38 89 L32 83 Z' },
      { role: 'accent', d: 'M43 44 L57 44 L57 56 L43 56 Z' },
      { role: 'primary', d: 'M57 11 L62 11 L68 17 L68 83 L62 89 L57 89 Z' },
      { role: 'primary', d: 'M72 22 L76 22 L82 28 L82 72 L76 78 L72 78 Z' },
      { role: 'accent', d: 'M84 45 L90 45 L90 55 L84 55 Z' },
    ],
  },
  temple: {
    cx: 50.0,
    cy: 52.8,
    paths: [
      { role: 'primary', d: 'M12 34 L50 11 L88 34 L88 40 L12 40 Z' },
      { role: 'accent', d: 'M36 35 L50 24 L64 35 Z' },
      { role: 'primary', d: 'M19 45 L33 45 L33 75 L19 75 Z' },
      { role: 'primary', d: 'M43 45 L57 45 L57 75 L43 75 Z' },
      { role: 'primary', d: 'M67 45 L81 45 L81 75 L67 75 Z' },
      { role: 'primary', d: 'M15 79 L85 79 L85 83.5 L15 83.5 Z' },
      { role: 'primary', d: 'M11 85.5 L89 85.5 L89 90 L11 90 Z' },
    ],
  },
};

/**
 * Optically centered HERACLES Brand Crest.
 * Automatically reflects the user's selected emblem shape & colorway, or accepts explicit overrides.
 */
export function HeraclesLogo({
  size = 40,
  className = '',
  shape,
  palette,
  framed = false,
}: HeraclesLogoProps) {
  const active = useActiveCrest();
  const resolvedShape = shape ?? active.shape;
  const resolvedPalette = palette ?? active.palette;
  const spec = SHAPE_GEOMETRY[resolvedShape];
  const pal = getCrestPaletteMeta(resolvedPalette);

  const scale = framed ? 0.78 : 0.9;
  const fills: Record<PathRole, string> = {
    primary: framed ? pal.primary : 'var(--h-logo-primary)',
    accent: framed ? pal.accent : 'var(--h-logo-accent)',
    bg: framed ? pal.bg : 'var(--h-canvas)',
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={`Heracles ${resolvedShape} emblem`}
      className={`shrink-0 select-none ${className}`}
    >
      {framed && <rect width="100" height="100" fill={pal.bg} />}
      <g
        transform={`translate(50 50) scale(${scale}) translate(${-spec.cx} ${-spec.cy})`}
      >
        {spec.paths.map((item, idx) => (
          <path
            key={`${resolvedShape}-${idx}`}
            d={item.d}
            fill={fills[item.role]}
          />
        ))}
      </g>
    </svg>
  );
}
