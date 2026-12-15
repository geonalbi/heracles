import type { PatronPolis, UserAccount } from '../types/auth';

export interface PatronPolisMeta {
  id: PatronPolis;
  name: string;
  symbolTitle: string;
  motto: string;
  ethos: string;
}

export const PATRON_POLIS_CATALOG: readonly PatronPolisMeta[] = [
  {
    id: 'sparta',
    name: 'Sparta',
    symbolTitle: 'Hoplite Chevron Shield',
    motto: 'With it, or on it',
    ethos: 'Disciplined iron, relentless grit, zero excess.',
  },
  {
    id: 'athens',
    name: 'Athens',
    symbolTitle: 'Owl of Athena',
    motto: 'Strength through craft',
    ethos: 'Measured programming, sharp form, clear mind.',
  },
  {
    id: 'nemea',
    name: 'Nemea',
    symbolTitle: 'Nemean Lion Crest',
    motto: 'Unbroken resolve',
    ethos: 'Heavy singles, PR hunting, raw output.',
  },
  {
    id: 'thebes',
    name: 'Thebes',
    symbolTitle: 'Boeotian Shield',
    motto: 'Birthplace of Heracles',
    ethos: 'Classic heavy compounds forged from the ground up.',
  },
  {
    id: 'corinth',
    name: 'Corinth',
    symbolTitle: 'Corinthian Helm',
    motto: 'Built for flight',
    ethos: 'Explosive power, athletic speed, clean lines.',
  },
  {
    id: 'delphi',
    name: 'Delphi',
    symbolTitle: 'Pythian Tripod',
    motto: 'Know thyself',
    ethos: 'Balanced proportion, recovery, and longevity.',
  },
] as const;

const GUEST_POLIS_KEY = 'heracles_guest_patron_polis';

export function isPatronPolis(value: unknown): value is PatronPolis {
  return (
    typeof value === 'string' &&
    PATRON_POLIS_CATALOG.some((p) => p.id === value)
  );
}

export function getPatronPolisMeta(polis?: PatronPolis | null): PatronPolisMeta {
  return (
    PATRON_POLIS_CATALOG.find((p) => p.id === polis) ?? PATRON_POLIS_CATALOG[0]
  );
}

export function getGuestPatronPolis(): PatronPolis {
  if (typeof window === 'undefined') return 'sparta';
  try {
    const raw = window.localStorage.getItem(GUEST_POLIS_KEY);
    return isPatronPolis(raw) ? raw : 'sparta';
  } catch {
    return 'sparta';
  }
}

export function saveGuestPatronPolis(polis: PatronPolis): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_POLIS_KEY, polis);
  } catch {
    // Ignore storage restrictions
  }
}

export function resolveActivePatronPolis(
  user?: UserAccount | null,
): PatronPolis {
  if (user?.patronPolis && isPatronPolis(user.patronPolis)) {
    return user.patronPolis;
  }
  return getGuestPatronPolis();
}
