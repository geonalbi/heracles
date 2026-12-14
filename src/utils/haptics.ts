export type HapticPattern = 'tap' | 'complete' | 'pr' | 'seal' | 'remove';

const PATTERNS: Record<HapticPattern, number | number[]> = {
  tap: 10,
  complete: 18,
  pr: [24, 38, 42],
  seal: [18, 30, 28],
  remove: [12, 24, 12],
};

/**
 * Fires subtle tactile haptic feedback on devices supporting the Vibration API
 * (Android Chrome / installed PWAs). Silently no-ops on unsupported platforms.
 */
export function triggerForgeHaptic(pattern: HapticPattern): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(PATTERNS[pattern]);
  } catch {
    // Ignore when blocked by browser autoplay/user-gesture policy
  }
}
