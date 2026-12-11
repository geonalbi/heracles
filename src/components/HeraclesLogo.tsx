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
  // Minimalist front-facing symmetrical Heracles wearing the Nemean Lion head
  monolith: {
    cx: 50.0,
    cy: 48.0,
    paths: [
      {
        role: 'primary',
        d: 'M50 7.8 Q38.2 8.2 30.8 15.2 Q27.8 18 26 21 C19.5 17.8 16.5 25.5 21.6 32.8 Q14 47.5 13.8 70.5 Q19 68 23 61.5 Q23.8 75.5 32.8 86.8 Q34 74 32.2 60.5 Q31 50.5 34.2 42.5 Q42.5 45.4 50 41.2 Q57.5 45.4 65.8 42.5 Q69 50.5 67.8 60.5 Q66 74 67.2 86.8 Q76.2 75.5 77 61.5 Q81 68 86.2 70.5 Q86 47.5 78.4 32.8 C83.5 25.5 80.5 17.8 74 21 Q72.2 18 69.2 15.2 Q61.8 8.2 50 7.8 Z',
      },
      {
        role: 'bg',
        d: 'M22.8 22.6 Q26 23.2 25.8 27.2 Q23.4 29.2 21.2 26.5 Q20.8 23.8 22.8 22.6 Z',
      },
      {
        role: 'bg',
        d: 'M77.2 22.6 Q74 23.2 74.2 27.2 Q76.6 29.2 78.8 26.5 Q79.2 23.8 77.2 22.6 Z',
      },
      {
        role: 'bg',
        d: 'M33.8 16.5 Q24.5 30 22.8 56.5 L26.6 52.5 Q28 32.5 36.8 19.5 Z',
      },
      {
        role: 'bg',
        d: 'M66.2 16.5 Q75.5 30 77.2 56.5 L73.4 52.5 Q72 32.5 63.2 19.5 Z',
      },
      {
        role: 'bg',
        d: 'M41 20.5 L50 24.2 L59 20.5 L57.2 23.2 L50 26.6 L42.8 23.2 Z',
      },
      {
        role: 'accent',
        d: 'M34.2 26.2 L43.4 29.8 L40 33 L33 29.4 Z',
      },
      {
        role: 'accent',
        d: 'M65.8 26.2 L56.6 29.8 L60 33 L67 29.4 Z',
      },
      {
        role: 'bg',
        d: 'M43.8 33.2 L56.2 33.2 L51 38.6 L51 42.2 L49 42.2 L49 38.6 Z',
      },
      {
        role: 'bg',
        d: 'M34 36.2 Q39 37.8 43.2 39.8 L42.2 41.5 Q37.8 39.5 33.6 38 Z',
      },
      {
        role: 'bg',
        d: 'M66 36.2 Q61 37.8 56.8 39.8 L57.8 41.5 Q62.2 39.5 66.4 38 Z',
      },
      {
        role: 'primary',
        d: 'M37.8 42.2 L43.2 43.4 Q43 50.4 40.8 55.2 Q37.8 49.8 37.8 42.2 Z',
      },
      {
        role: 'primary',
        d: 'M62.2 42.2 L56.8 43.4 Q57 50.4 59.2 55.2 Q62.2 49.8 62.2 42.2 Z',
      },
      {
        role: 'primary',
        d: 'M50 44.8 L47.2 45.2 L45.8 53.6 L41.2 56.8 L35.8 52.8 L34.6 58 L35.8 73.8 L42.6 84.8 L50 89.6 L57.4 84.8 L64.2 73.8 L65.4 58 L64.2 52.8 L58.8 56.8 L54.2 53.6 L52.8 45.2 Z',
      },
      {
        role: 'bg',
        d: 'M45.4 57.6 L50 58.8 L54.6 57.6 L53.4 59.8 L50 60.4 L46.6 59.8 Z',
      },
      {
        role: 'bg',
        d: 'M42.2 65 L46.8 63.6 L53.2 63.6 L57.8 65 L56.4 66.4 L52.8 65.4 L47.2 65.4 L43.6 66.4 Z',
      },
      {
        role: 'bg',
        d: 'M46 69.2 L54 69.2 L52.2 71.2 L47.8 71.2 Z',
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
