import { useSyncExternalStore } from 'react';

export type CrestShape = 'monolith' | 'spartan' | 'barbell' | 'temple';
export type CrestPalette = 'bone' | 'obsidian' | 'crimson' | 'gold';

export interface CrestConfig {
  shape: CrestShape;
  palette: CrestPalette;
}

export interface CrestShapeMeta {
  id: CrestShape;
  label: string;
  subtitle: string;
}

export interface CrestPaletteMeta {
  id: CrestPalette;
  label: string;
  bg: string;
  primary: string;
  accent: string;
}

export const CREST_SHAPES: readonly CrestShapeMeta[] = [
  { id: 'monolith', label: 'Monolith', subtitle: 'Signature H-Crest' },
  { id: 'spartan', label: 'Spartan', subtitle: 'Spartan Helm' },
  { id: 'barbell', label: 'Atlas Bar', subtitle: 'Olympic Plate H' },
  { id: 'temple', label: 'Temple', subtitle: 'Doric Pediment' },
] as const;

export const CREST_PALETTES: readonly CrestPaletteMeta[] = [
  { id: 'bone', label: 'Bone', bg: '#F2ECE6', primary: '#110D0E', accent: '#DC1E35' },
  { id: 'obsidian', label: 'Obsidian', bg: '#110D0E', primary: '#F2ECE6', accent: '#EB2D44' },
  { id: 'crimson', label: 'Crimson', bg: '#DC1E35', primary: '#F2ECE6', accent: '#110D0E' },
  { id: 'gold', label: 'Olympic Gold', bg: '#161314', primary: '#DDA952', accent: '#EB2D44' },
] as const;

export const DEFAULT_CREST: CrestConfig = {
  shape: 'monolith',
  palette: 'bone',
};

const CREST_STORAGE_KEY = 'heracles_crest_v1';

const VALID_SHAPES = new Set<string>(CREST_SHAPES.map((s) => s.id));
const VALID_PALETTES = new Set<string>(CREST_PALETTES.map((p) => p.id));

export function parseCrestId(raw?: string | null): CrestConfig | null {
  if (!raw) return null;
  const parts = raw.trim().toLowerCase().split('-');
  if (parts.length !== 2) return null;
  const [shape, palette] = parts;
  if (!VALID_SHAPES.has(shape) || !VALID_PALETTES.has(palette)) {
    return null;
  }
  return {
    shape: shape as CrestShape,
    palette: palette as CrestPalette,
  };
}

export function formatCrestId(crest: CrestConfig): string {
  return `${crest.shape}-${crest.palette}`;
}

export function getCrestPaletteMeta(palette: CrestPalette): CrestPaletteMeta {
  return (
    CREST_PALETTES.find((item) => item.id === palette) ?? CREST_PALETTES[0]
  );
}

export function getCrestShapeMeta(shape: CrestShape): CrestShapeMeta {
  return CREST_SHAPES.find((item) => item.id === shape) ?? CREST_SHAPES[0];
}

function readInitialCrest(): CrestConfig {
  if (typeof window === 'undefined') return DEFAULT_CREST;

  // 1. URL query param (?crest=spartan-obsidian) takes precedence so pinned shortcuts keep their crest
  try {
    const urlParam = new URLSearchParams(window.location.search).get('crest');
    const fromUrl = parseCrestId(urlParam);
    if (fromUrl) {
      window.localStorage.setItem(CREST_STORAGE_KEY, formatCrestId(fromUrl));
      return fromUrl;
    }
  } catch {
    // Ignore storage/URL errors
  }

  // 2. Saved localStorage preference
  try {
    const saved = window.localStorage.getItem(CREST_STORAGE_KEY);
    const parsed = parseCrestId(saved);
    if (parsed) return parsed;
  } catch {
    // Ignore storage errors
  }

  return DEFAULT_CREST;
}

let currentCrest: CrestConfig = readInitialCrest();
const listeners = new Set<() => void>();

export function applyCrestToDocument(crest: CrestConfig): void {
  if (typeof document === 'undefined') return;
  const id = formatCrestId(crest);

  document.documentElement.dataset.crestShape = crest.shape;
  document.documentElement.dataset.crestPalette = crest.palette;

  // Update vector favicon in live browser tab
  const svgIcon = document.querySelector<HTMLLinkElement>(
    'link[rel="icon"][type="image/svg+xml"]',
  );
  if (svgIcon) {
    svgIcon.href = `/icons/${id}/favicon.svg`;
  }

  // Update Apple Touch Icons for iOS Safari
  const appleLinks = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="apple-touch-icon"]',
  );
  appleLinks.forEach((link) => {
    link.href = `/icons/${id}/apple-touch-icon.png`;
  });

  // Update Web App Manifest link for Android / Chromium PWA install
  const manifestLink = document.querySelector<HTMLLinkElement>(
    'link[rel="manifest"]',
  );
  if (manifestLink) {
    manifestLink.href = `/api/manifest.webmanifest?crest=${encodeURIComponent(id)}`;
  }
}

export function setActiveCrest(next: CrestConfig): void {
  if (
    next.shape === currentCrest.shape &&
    next.palette === currentCrest.palette
  ) {
    return;
  }
  currentCrest = next;
  try {
    window.localStorage.setItem(CREST_STORAGE_KEY, formatCrestId(next));
  } catch {
    // Ignore storage errors
  }
  applyCrestToDocument(next);
  listeners.forEach((listener) => listener());
}

export function getActiveCrest(): CrestConfig {
  return currentCrest;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useActiveCrest(): CrestConfig {
  return useSyncExternalStore(subscribe, getActiveCrest, () => DEFAULT_CREST);
}

export function isUrlArmedWithCrest(crest: CrestConfig): boolean {
  if (typeof window === 'undefined') return false;
  const urlParam = new URLSearchParams(window.location.search).get('crest');
  return urlParam === formatCrestId(crest);
}
