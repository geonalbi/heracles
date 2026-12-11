export type ExerciseNameVariant = 'hero' | 'list' | 'compact';

/**
 * Adaptive, wrap-first typography classes for exercise names across HERACLES.
 *
 * Uses condensed athletic typography (`font-condensed`) rather than ultra-wide
 * display glyphs so long exercise names (e.g. 40–50 chars) scale down cleanly
 * and wrap across balanced lines without ever clipping with "..." or
 * overflowing narrow mobile containers.
 */
export function getExerciseNameClass(
  name: string,
  variant: ExerciseNameVariant = 'list',
): string {
  const len = name.trim().length;

  let sizeClass: string;
  if (variant === 'hero') {
    if (len > 36) {
      sizeClass = 'text-[15.5px] sm:text-[17px] leading-[1.16] tracking-[0.02em]';
    } else if (len > 22) {
      sizeClass = 'text-[17px] sm:text-[19px] leading-[1.14] tracking-[0.025em]';
    } else {
      sizeClass = 'text-[19px] sm:text-[21px] leading-[1.12] tracking-[0.03em]';
    }
  } else if (variant === 'list') {
    if (len > 36) {
      sizeClass = 'text-[14px] sm:text-[15px] leading-[1.2] tracking-[0.02em]';
    } else if (len > 24) {
      sizeClass = 'text-[15px] sm:text-[16px] leading-[1.18] tracking-[0.025em]';
    } else {
      sizeClass = 'text-[16px] sm:text-[17px] leading-[1.16] tracking-[0.03em]';
    }
  } else {
    // 'compact' — dense ledgers, history summaries, PR cards, completed-workout headers
    if (len > 36) {
      sizeClass = 'text-[13px] sm:text-[13.5px] leading-[1.22] tracking-[0.02em]';
    } else if (len > 24) {
      sizeClass = 'text-[14px] sm:text-[14.5px] leading-[1.2] tracking-[0.025em]';
    } else {
      sizeClass = 'text-[15px] sm:text-[15.5px] leading-[1.18] tracking-[0.03em]';
    }
  }

  return [
    'font-condensed font-extrabold uppercase text-[var(--h-ink)]',
    'whitespace-normal break-words [overflow-wrap:anywhere] [text-wrap:balance]',
    sizeClass,
  ].join(' ');
}
