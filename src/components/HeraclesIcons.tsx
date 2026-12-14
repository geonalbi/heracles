import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/**
 * Bespoke HERACLES SVG brand iconography — classical architectural linework
 * designed specifically for the XII Labours visual system.
 */

/** Forged Blacksmith Anvil — 01 LABOUR / Begin Labour */
export function ForgedAnvilIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M2 8.5h6V7h13v2.5c0 2-1.8 3.5-4.2 3.5H15v3l3 2.5V20H6v-1.5L9 16v-3H6.5C3.8 13 2 11 2 8.5Z" />
      <path d="M9 10.5h6" strokeWidth="1.4" opacity="0.65" />
    </svg>
  );
}

/** Fluted Doric Temple Column — 02 CODEX */
export function DoricCodexIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M4 5h16M5.5 8h13M5.5 18h13M4 20.5h16" />
      <path d="M7.5 8v10M12 8v10M16.5 8v10" />
    </svg>
  );
}

/** Pediment Carved Stone Stele — 03 STELE */
export function CarvedSteleIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M5 20.5V8l7-4.5L19 8v12.5H5Z" />
      <path d="M8.5 11h7M8.5 14.5h7M8.5 18h4.5" strokeWidth="1.5" />
    </svg>
  );
}

/** Celestial Armillary / Atlas Sphere — 04 ATLAS */
export function AtlasAstrolabeIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="8.5" />
      <ellipse cx="12" cy="12" rx="8.5" ry="3.4" transform="rotate(-24 12 12)" />
      <ellipse cx="12" cy="12" rx="3.4" ry="8.5" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </svg>
  );
}

/** Corinthian Spartan Helmet — 05 PANTHEON */
export function PantheonHelmIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M12 2.5c-4.2 0-7.5 3.1-7.5 7.5 0 4.3 1.7 8 4.8 10.5l1.2-5.5h-2.5V12h8v3h-2.5l1.2 5.5c3.1-2.5 4.8-6.2 4.8-10.5 0-4.4-3.3-7.5-7.5-7.5Z" />
      <path d="M12 12v4" />
    </svg>
  );
}

/** Olympic Laurel PR Medal — Personal Bests & Shattered PRs */
export function LaurelMedalIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M6.5 19.5C3.5 16.5 3 11 5.5 6.5" />
      <path d="M17.5 19.5c3-3 3.5-8.5 1-13" />
      <path d="M4.3 10.5l2.2.8M4.3 14.5l2.4-.2M19.7 10.5l-2.2.8M19.7 14.5l-2.4-.2" />
      <path d="M8.5 20.5h7" />
      <polygon
        points="12,5.5 13.7,9.5 18,9.8 14.7,12.6 15.8,16.8 12,14.5 8.2,16.8 9.3,12.6 6,9.8 10.3,9.5"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

/** Wax-Sealed War Scroll — Routine Templates */
export function WaxScrollIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M6 4h11a2.5 2.5 0 0 1 0 5H6a2.5 2.5 0 0 1 0-5Z" />
      <path d="M6 9v10.5a2 2 0 0 0 2 2h9.5v-12" />
      <circle cx="15" cy="16.5" r="2.2" fill="currentColor" stroke="none" />
      <path d="M9 12.5h5M9 15.5h3" strokeWidth="1.4" />
    </svg>
  );
}

/** Stacked Olympic Iron Plates — Plate Loader & Tonnage */
export function IronPlatesIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="square"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" strokeWidth="1.3" opacity="0.7" />
      <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
      <path d="M12 3v3M12 18v3" strokeWidth="1.3" />
    </svg>
  );
}
