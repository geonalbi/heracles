export type ThemeMode = 'bone' | 'dark';

export const THEME_MODES: readonly {
  id: ThemeMode;
  label: string;
  swatch: string;
  swatchAccent: string;
}[] = [
  { id: 'bone', label: 'Bone', swatch: '#F2ECE6', swatchAccent: '#D91E36' },
  { id: 'dark', label: 'Dark', swatch: '#1B181A', swatchAccent: '#EB2D44' },
] as const;

const STORAGE_KEY = 'heracles_theme_mode_v1';

const THEME_META: Record<
  ThemeMode,
  {
    metaColor: string;
    faviconBg: string;
    faviconPrimary: string;
    faviconAccent: string;
    donutColors: string[];
  }
> = {
  bone: {
    metaColor: '#F2ECE6',
    faviconBg: '#F2ECE6',
    faviconPrimary: '#141112',
    faviconAccent: '#D91E36',
    donutColors: [
      '#D91E36',
      '#1A1618',
      '#9E6B14',
      '#8F1629',
      '#5C4F4A',
      '#C44932',
      '#9A8A7E',
    ],
  },
  dark: {
    metaColor: '#1B181A',
    faviconBg: '#1B181A',
    faviconPrimary: '#F2ECE6',
    faviconAccent: '#EB2D44',
    donutColors: [
      '#EB2D44',
      '#F2ECE6',
      '#DDA952',
      '#A82035',
      '#E26148',
      '#78313D',
      '#9E908B',
    ],
  },
};

export function loadSavedTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'bone' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage restriction
  }
  return 'bone';
}

export function saveTheme(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage restriction
  }
}

export function getDonutColors(mode: ThemeMode): string[] {
  return THEME_META[mode].donutColors;
}

export function applyThemeToDocument(mode: ThemeMode): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', mode);

  const meta = THEME_META[mode];

  const themeColorTag = document.querySelector('meta[name="theme-color"]');
  if (themeColorTag) {
    themeColorTag.setAttribute('content', meta.metaColor);
  }

  const statusBarTag = document.querySelector(
    'meta[name="apple-mobile-web-app-status-bar-style"]',
  );
  if (statusBarTag) {
    statusBarTag.setAttribute(
      'content',
      mode === 'dark' ? 'black-translucent' : 'default',
    );
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${meta.faviconBg}"/><polygon points="14,38 33,38 33,88 14,88" fill="${meta.faviconPrimary}"/><polygon points="14,31 35,10 61,10 65,16 65,10 89,34 73,34 62,23 44,23 55,34 55,81 39,65 39,31" fill="${meta.faviconPrimary}"/><polygon points="62,39 78,39 78,63 62,47" fill="${meta.faviconAccent}"/><polygon points="62,56 78,72 78,88 62,88" fill="${meta.faviconPrimary}"/></svg>`;
  const iconLink = document.querySelector<HTMLLinkElement>(
    'link[rel="icon"][type="image/svg+xml"]',
  );
  if (iconLink) {
    iconLink.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
}
