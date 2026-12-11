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

const SHAPE_POLYGONS: Record<
  CrestShape,
  {
    cx: number;
    cy: number;
    polygons: Array<{ role: 'primary' | 'accent'; points: string }>;
  }
> = {
  monolith: {
    cx: 48.4,
    cy: 50.0,
    polygons: [
      { role: 'primary', points: '17,39 36,39 36,89 17,89' },
      {
        role: 'primary',
        points:
          '17,32 38,11 64,11 68,17 68,11 92,35 76,35 65,24 47,24 58,35 58,82 42,66 42,32',
      },
      { role: 'accent', points: '65,40 81,40 81,64 65,48' },
      { role: 'primary', points: '65,57 81,73 81,89 65,89' },
    ],
  },
  spartan: {
    cx: 50.0,
    cy: 51.8,
    polygons: [
      { role: 'accent', points: '31,25 38,11 62,11 69,25' },
      {
        role: 'primary',
        points:
          '18,39 29,29 71,29 82,39 82,45 54.5,45 54.5,67 50,72.5 45.5,67 45.5,45 18,45',
      },
      { role: 'primary', points: '18,50 34,50 41.5,57.5 41.5,89 27.5,89 18,76' },
      { role: 'primary', points: '82,50 66,50 58.5,57.5 58.5,89 72.5,89 82,76' },
    ],
  },
  barbell: {
    cx: 50.0,
    cy: 50.0,
    polygons: [
      { role: 'accent', points: '10,45 16,45 16,55 10,55' },
      { role: 'primary', points: '18,28 24,22 28,22 28,78 24,78 18,72' },
      { role: 'primary', points: '32,17 38,11 43,11 43,89 38,89 32,83' },
      { role: 'accent', points: '43,44 57,44 57,56 43,56' },
      { role: 'primary', points: '57,11 62,11 68,17 68,83 62,89 57,89' },
      { role: 'primary', points: '72,22 76,22 82,28 82,72 76,78 72,78' },
      { role: 'accent', points: '84,45 90,45 90,55 84,55' },
    ],
  },
  temple: {
    cx: 50.0,
    cy: 52.8,
    polygons: [
      { role: 'primary', points: '12,34 50,11 88,34 88,40 12,40' },
      { role: 'accent', points: '36,35 50,24 64,35' },
      { role: 'primary', points: '19,45 33,45 33,75 19,75' },
      { role: 'primary', points: '43,45 57,45 57,75 43,75' },
      { role: 'primary', points: '67,45 81,45 81,75 67,75' },
      { role: 'primary', points: '15,79 85,79 85,83.5 15,83.5' },
      { role: 'primary', points: '11,85.5 89,85.5 89,90 11,90' },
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
  const spec = SHAPE_POLYGONS[resolvedShape];
  const pal = getCrestPaletteMeta(resolvedPalette);

  const scale = framed ? 0.78 : 0.92;
  const primaryFill = framed ? pal.primary : 'var(--h-logo-primary)';
  const accentFill = framed ? pal.accent : 'var(--h-logo-accent)';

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
        {spec.polygons.map((poly, idx) => (
          <polygon
            key={`${resolvedShape}-${idx}`}
            points={poly.points}
            fill={poly.role === 'accent' ? accentFill : primaryFill}
          />
        ))}
      </g>
    </svg>
  );
}
