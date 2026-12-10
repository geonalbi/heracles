let activeLocks = 0;
let savedHtmlOverflow = '';
let savedBodyOverflow = '';
let touchStartY = 0;

function isScrollableElement(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  const canScrollY =
    (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
    el.scrollHeight > el.clientHeight + 1;
  if (canScrollY) return true;

  const canScrollX =
    (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
    el.scrollWidth > el.clientWidth + 1;
  return canScrollX;
}

function handleTouchStart(event: TouchEvent): void {
  if (event.touches.length === 1) {
    touchStartY = event.touches[0].clientY;
  }
}

function handleTouchMove(event: TouchEvent): void {
  // Allow pinch-zoom or multi-touch gestures naturally
  if (event.touches.length > 1) return;

  const target = event.target;
  if (!(target instanceof Element)) {
    event.preventDefault();
    return;
  }

  // Never interfere with tiny tap jitter or native form controls
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  ) {
    return;
  }
  const deltaY = Math.abs(event.touches[0].clientY - touchStartY);
  if (deltaY < 4) return;

  const dialog = target.closest('[data-modal-dialog="true"]');
  if (!dialog) {
    // Vertical drag on backdrop outside modal dialog
    event.preventDefault();
    return;
  }

  // Walk from target up to the modal dialog looking for an actually scrollable container
  let current: HTMLElement | null =
    target instanceof HTMLElement ? target : target.parentElement;
  while (current && dialog.contains(current)) {
    if (isScrollableElement(current)) {
      return;
    }
    if (current === dialog) break;
    current = current.parentElement;
  }

  // Drag inside a non-scrollable modal region (header, footer, or short sheet like RestTimerSheet):
  // block background scroll bleed-through on iOS WebKit without mutating body position.
  event.preventDefault();
}

/**
 * Ref-counted, iOS-safe body scroll lock for modals and bottom sheets.
 * Safe for nested modals (e.g. CustomExerciseModal inside ExercisePickerModal)
 * and immune to parent re-renders (e.g. 1-second workout/rest timer ticks).
 */
export function lockBodyScroll(): void {
  if (typeof document === 'undefined') return;

  if (activeLocks === 0) {
    savedHtmlOverflow = document.documentElement.style.overflow;
    savedBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
  }
  activeLocks += 1;
}

export function unlockBodyScroll(): void {
  if (typeof document === 'undefined') return;
  if (activeLocks === 0) return;

  activeLocks -= 1;
  if (activeLocks === 0) {
    document.removeEventListener('touchstart', handleTouchStart);
    document.removeEventListener('touchmove', handleTouchMove);
    document.documentElement.style.overflow = savedHtmlOverflow;
    document.body.style.overflow = savedBodyOverflow;
    savedHtmlOverflow = '';
    savedBodyOverflow = '';
  }
}

export function getActiveScrollLockCount(): number {
  return activeLocks;
}
