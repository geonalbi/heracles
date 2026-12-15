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

/** Olympian Torch — Streaks, Intensity & Forge Fire (Replaces Flame) */
export function OlympianTorchIcon({ className = 'w-4 h-4', ...props }: IconProps) {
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
      <path d="M12 2.5c2.2 2.2 3 4.2 2 6.2-.7 1.3-2 1.8-2 1.8s-1.3-.5-2-1.8c-1-2-.2-4 2-6.2Z" />
      <path d="M8.5 11.5h7l-1.3 3.5H9.8l-1.3-3.5Z" />
      <path d="M10.5 15v6.5M13.5 15v6.5M9 21.5h6" />
    </svg>
  );
}

/** Bronze Sculptor's Chisel — Re-Carve Stele & Edit Codex (Replaces Pencil) */
export function BronzeChiselIcon({ className = 'w-4 h-4', ...props }: IconProps) {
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
      <path d="M16.5 3.5l4 4-9.5 9.5-4.5.5.5-4.5 9.5-9.5Z" />
      <path d="M14 6l4 4" />
      <path d="M4 20.5h7" />
    </svg>
  );
}

/** Hephaestus Forge Hammer — Forge Exercise & Craft (Replaces Hammer) */
export function ForgeHammerIcon({ className = 'w-4 h-4', ...props }: IconProps) {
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
      <path d="M4 6.5h9.5l2.5 2v2l-2.5 2H4v-6Z" />
      <path d="M9 12.5v9" />
      <path d="M16.5 4.5l3-1.5M18 8.5h3" />
    </svg>
  );
}

/** Panathenaic Amphora — Victory & Achievements (Replaces Trophy) */
export function AmphoraIcon({ className = 'w-4 h-4', ...props }: IconProps) {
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
      <path d="M9 3.5h6v2.5l2.5 3.5c1 2 .5 5.5-1.5 8.5L15 20.5H9L8 18c-2-3-2.5-6.5-1.5-8.5L9 6V3.5Z" />
      <path d="M9 6.5C6 6.5 5 8.5 6.5 11M15 6.5c3 0 4 2 2.5 4.5" />
      <path d="M8 20.5h8" />
    </svg>
  );
}

/** Hoplite Aspis Shield — Stronghold Security & Oracle Verdict (Replaces Shield) */
export function AspisShieldIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
    </svg>
  );
}

/** Hermes Herald Wing — Carve Poster & Share (Replaces Share2) */
export function HeraldWingIcon({ className = 'w-4 h-4', ...props }: IconProps) {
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
      <path d="M4 17c4-7 9-11 16-12-2 4-4.5 6.5-8 8l6 1c-2.5 2.5-6 3.5-10 3.5H4Z" />
      <path d="M4 20.5h12" />
    </svg>
  );
}

/** Labyrinth Key — Stronghold Auth & Credentials (Replaces KeyRound) */
export function LabyrinthKeyIcon({ className = 'w-4 h-4', ...props }: IconProps) {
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
      <rect x="3.5" y="7.5" width="7" height="7" />
      <path d="M10.5 11h10v3.5h-2.5V12.5h-2.5v2" />
    </svg>
  );
}

/** Spartan Spearhead — Begin Labour & Launch Scroll (Replaces Play) */
export function SpearheadIcon({ className = 'w-4 h-4', ...props }: IconProps) {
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
      <path d="M6 4.5L19.5 12 6 19.5l3-7.5-3-7.5Z" />
      <path d="M9 12h6" />
    </svg>
  );
}

/** Delphi Oracle Eye — Oracle Verdict & Muscle Focus (Replaces Sparkles / Crosshair) */
export function OracleEyeIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M2.5 12s3.8-6 9.5-6 9.5 6 9.5 6-3.8 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M12 2.5v1.5M12 20v1.5" />
    </svg>
  );
}

/** Olympic Bronze Discus — Codex Exercise & Load (Replaces Dumbbell) */
export function DiscusIcon({ className = 'w-4 h-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M7.5 7.5l2.5 2.5M14 14l2.5 2.5" />
    </svg>
  );
}

/** Archon Diadem — Champion Rank & Admin (Replaces Crown) */
export function ArchonDiademIcon({ className = 'w-4 h-4', ...props }: IconProps) {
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
      <path d="M3.5 16.5L5.5 7.5l4.5 4L12 5.5l2 6 4.5-4 2 9H3.5Z" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

/** Marble Sundial — Past Labours & History (Replaces History) */
export function SundialIcon({ className = 'w-4 h-4', ...props }: IconProps) {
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
      <path d="M4.5 13.5a7.5 7.5 0 0 1 15 0" />
      <path d="M3 16.5h18M6 19.5h12" />
      <path d="M12 13.5l4-5.5" />
    </svg>
  );
}

/** Playful Empty-State Vignette: Heracles squinting at a blank Stele with a tiny chisel */
export function SteleChiselVignette({ className = 'w-10 h-10', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* Blank Stone Stele */}
      <path
        d="M23 34V13l6-4 6 4v21H23Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="miter"
      />
      <path d="M26 18h6M26 22h4" stroke="currentColor" strokeWidth="1.4" opacity="0.4" />
      {/* Mini Heracles Head + Chisel */}
      <circle cx="10" cy="15" r="3" fill="currentColor" />
      <circle cx="13.5" cy="14" r="2.6" fill="currentColor" />
      <path
        d="M8 14 C10 12 14 12 16 14 L18 18 L16 19 L17 22 C17 25 14 27 11 27 L11 34 L7 34 L7 23 C7 19 7 16 8 14 Z"
        fill="currentColor"
      />
      <path d="M7 17 C10 15 14 14.5 17 15.5" stroke="#B82936" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M18 24 L23 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M21 18l1-1.5M23 19.5l1.5-.5" stroke="#C89B4B" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/** Playful Empty-State Vignette: Heracles peering through a Discus lens */
export function CodexSearchVignette({ className = 'w-10 h-10', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* Mini Heracles */}
      <circle cx="10" cy="16" r="3" fill="currentColor" />
      <circle cx="13.5" cy="15" r="2.6" fill="currentColor" />
      <path
        d="M8 15 C10 13 14 13 16 15 L18 19 L16 20 L17 23 C17 26 14 28 11 28 L11 34 L7 34 L7 24 C7 20 7 17 8 15 Z"
        fill="currentColor"
      />
      <path d="M7 18 C10 16 14 15.5 17 16.5" stroke="#B82936" strokeWidth="2.2" strokeLinecap="round" />
      {/* Magnifying Discus */}
      <circle cx="27" cy="19" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="27" cy="19" r="2" stroke="#C89B4B" strokeWidth="1.4" />
      <path d="M32 24 L36 28" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
