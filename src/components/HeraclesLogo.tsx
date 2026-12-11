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
  // Minimalist Greek coin-profile Heracles wearing the Nemean Lion pelt
  monolith: {
    cx: 46.2,
    cy: 48.0,
    paths: [
      {
        role: 'primary',
        d: 'M47 35.5 L65 32 L70 40.5 L74.5 33 L84 33 Q88 32 88 26 L87 19.5 Q85 15.5 78 15.5 L68 15 Q62 10 52 10 C48.5 5.5 39.5 6 38.5 13.5 Q27 15 19 24 Q12.5 32 11 41 L19 37 Q11.5 48 11 59 L19.5 54.5 Q13 66.5 15.5 77 L25 72.5 Q23.5 82 29 89 L44 89 Q44.5 78 42.5 71 Q38.5 57 40 44.5 Q41.5 37.5 47 35.5 Z',
      },
      {
        role: 'bg',
        d: 'M41.5 12 Q44.5 9.2 47.2 12.4 Q44.5 15 41.5 12 Z',
      },
      {
        role: 'accent',
        d: 'M62 19.5 L74 20.5 L69.5 26.2 L61 24.5 Z',
      },
      {
        role: 'bg',
        d: 'M35 22 Q27 34 26 48 Q25.5 58 29 67 Q29.5 57 30.5 47 Q32 35 38 25 Z',
      },
      {
        role: 'primary',
        d: 'M54.5 41.5 L68 40.5 L75.5 53.5 Q76 55.5 72.5 56 L67 55.5 L67 52.5 L71 52.5 L65.2 43.8 L54.5 44.5 Z',
      },
      {
        role: 'primary',
        d: 'M56.5 46.8 L64.5 46.3 L63.5 49.6 L57 49.2 Z',
      },
      {
        role: 'primary',
        d: 'M44 54.5 Q51.5 58.2 62.5 58.2 L72.5 58.8 L70 62.2 L64.5 62.2 L71 64.5 Q71 73.5 64 78.5 Q55 81.5 47 76.5 Q43 68.5 44 54.5 Z',
      },
      {
        role: 'accent',
        d: 'M47 81.5 Q57 84 67 81 L73 89 L47 89 Z',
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
