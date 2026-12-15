import { useId } from 'react';

interface HeraclesLogoProps {
  size?: number;
  className?: string;
  /** Render inside a clean theme-matched tile frame (ideal for headers & cards). */
  framed?: boolean;
}

/**
 * Single canonical HERACLES emblem:
 * Minimalist ancient coin silhouette of Heracles wearing the Nemean Lion pelt
 * — luminous bone relief inside an obsidian disc with one restrained crimson spark.
 */
export function HeraclesLogo({
  size = 40,
  className = '',
  framed = false,
}: HeraclesLogoProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `heracles-coin-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="HERACLES emblem"
      className={`shrink-0 select-none ${className}`}
    >
      {framed && <rect width="100" height="100" fill="var(--h-canvas)" />}
      <defs>
        <clipPath id={clipId}>
          <circle cx="50" cy="50" r="41.2" />
        </clipPath>
      </defs>

      {/* Solid Obsidian Coin Disc */}
      <circle cx="50" cy="50" r="42" fill="#141112" />

      <g clipPath={`url(#${clipId})`}>
        {/* Nemean Lion Pelt Hood: blunt feline muzzle, subtle ear, crisp fang, sweeping mane */}
        <path
          fill="#F2ECE6"
          d="M 17 95 C 12 80, 12 62, 16.2 45 C 20.6 26.5, 34 14.8, 51.2 14.2 C 52.6 10.6, 57.6 10.8, 59.0 14.6 C 64.6 15.0, 69.6 16.8, 73.2 19.0 L 79.8 19.4 C 82.0 19.7, 83.4 21.5, 83.0 24.4 L 81.8 30.0 C 81.2 33.0, 78.4 34.8, 74.6 35.2 L 72.2 35.4 L 69.0 42.2 L 66.6 35.4 C 60.6 33.8, 52.2 34.4, 46.6 38.4 C 41.6 42.0, 39.6 49.8, 40.4 60.2 C 41.3 72.0, 43.6 83.5, 46.2 95 Z"
        />
        {/* Lion ear hollow & blunt feline nose bevel */}
        <path
          fill="#141112"
          d="M 53.0 14.5 C 54.0 12.7, 56.2 12.8, 56.8 14.6 C 55.6 15.6, 54.0 15.5, 53.0 14.5 Z"
        />
        <path
          fill="#141112"
          d="M 80.2 21.4 L 83.4 21.6 L 82.8 24.8 C 81.4 24.4, 80.5 23.1, 80.2 21.4 Z"
        />
        {/* Single restrained crimson lion eye spark */}
        <path
          fill="#B81D2C"
          d="M 63.2 21.0 L 72.4 23.6 L 68.6 26.0 L 62.2 23.2 Z"
        />
        {/* Two curved sculptural mane carves */}
        <path
          fill="#141112"
          d="M 39.8 23.2 C 30.6 32.6, 26.8 47.4, 28.4 64.2 C 29.4 73.6, 31.8 82.4, 35.0 90.2 C 33.4 80.2, 32.8 69.6, 33.4 58.6 C 34.2 44.8, 37.2 32.4, 43.0 24.8 Z"
        />
        <path
          fill="#141112"
          d="M 27.4 38.6 C 21.2 47.2, 18.6 58.6, 19.6 71.4 C 20.2 77.6, 21.6 83.2, 23.6 88.0 C 22.8 79.8, 22.8 71.2, 23.8 62.2 C 24.8 52.8, 26.6 44.8, 29.4 39.4 Z"
        />
        {/* Heracles: Noble Classical Greek Profile */}
        <path
          fill="#F2ECE6"
          d="M 48.4 41.8 C 53.4 38.2, 60.0 38.0, 64.8 40.0 L 66.8 45.2 L 72.8 55.2 C 73.3 56.1, 72.7 57.3, 71.3 57.7 L 68.0 58.2 C 69.4 59.4, 69.4 60.8, 68.0 61.9 C 69.2 62.9, 69.2 64.3, 67.8 65.4 C 69.2 67.8, 69.0 71.5, 66.8 74.0 C 64.6 76.4, 60.8 77.2, 55.6 76.2 L 52.8 75.6 L 60.2 95 L 49.2 95 C 46.4 82.4, 44.6 69.2, 44.8 55.8 C 45.0 48.4, 46.2 43.6, 48.4 41.8 Z"
        />
        {/* Stoic classical Greek brow & calm carved eye */}
        <path
          fill="#141112"
          d="M 57.0 46.6 C 60.4 45.4, 64.0 45.8, 65.8 47.0 C 63.6 47.8, 60.2 47.8, 57.0 46.6 Z"
        />
        <path
          fill="#141112"
          d="M 59.4 49.2 C 61.2 48.8, 63.2 49.0, 64.2 50.0 C 62.6 50.8, 60.6 50.8, 59.4 49.2 Z"
        />
      </g>

      {/* Hairline coin rim (gives clean separation in both Bone and Dark themes) */}
      <circle
        cx="50"
        cy="50"
        r="41.5"
        stroke="var(--h-rule-strong)"
        strokeOpacity="0.45"
        strokeWidth="1.4"
      />
    </svg>
  );
}
