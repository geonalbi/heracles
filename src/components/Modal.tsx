import { X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { playForgeSound } from '../utils/forgeAudio';
import { lockBodyScroll, unlockBodyScroll } from '../utils/scrollLock';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  titleClassName?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxHeightClass?: string;
  id?: string;
}

const EXIT_DURATION_MS = 150;

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  titleClassName,
  children,
  footer,
  maxHeightClass = 'max-h-[88dvh]',
  id,
}: ModalProps) {
  const [keepMounted, setKeepMounted] = useState(open);

  if (open && !keepMounted) {
    setKeepMounted(true);
  }

  const rendered = open || keepMounted;
  const closing = !open && keepMounted;

  // Keep latest onClose in a ref so parent re-renders (e.g. 1s timer ticks)
  // NEVER tear down and re-lock document scroll while the modal stays open.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (open || !keepMounted) return;
    const timerId = window.setTimeout(() => {
      setKeepMounted(false);
    }, EXIT_DURATION_MS);

    return () => window.clearTimeout(timerId);
  }, [open, keepMounted]);

  useEffect(() => {
    if (!open) return;

    playForgeSound('rollout');

    // Dismiss any open mobile virtual keyboard behind the modal so it doesn't
    // trap the iOS viewport behind a bottom sheet.
    if (
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
    ) {
      document.activeElement.blur();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        playForgeSound('dismiss');
        onCloseRef.current();
      }
    };

    lockBodyScroll();
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      unlockBodyScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!rendered || typeof document === 'undefined') return null;

  return createPortal(
    <div
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={[
        'fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--h-backdrop)] sm:backdrop-blur-[2px] overscroll-none',
        closing
          ? 'animate-fade-out pointer-events-none'
          : 'animate-fade-in',
      ].join(' ')}
      onClick={(event) => {
        if (!closing && event.target === event.currentTarget) {
          playForgeSound('dismiss');
          onCloseRef.current();
        }
      }}
    >
      <div
        data-modal-dialog="true"
        className={[
          'w-full max-w-lg bg-[var(--h-canvas)] border-t-2 border-t-[var(--h-accent)] sm:border border-[var(--h-rule-strong)]',
          'shadow-2xl shadow-black/40 flex flex-col overflow-hidden',
          closing ? 'animate-sheet-down' : 'animate-sheet-up',
          maxHeightClass,
        ].join(' ')}
      >
        {/* Subtle tactile handle indicator on mobile */}
        <div className="sm:hidden flex justify-center pt-2 bg-[var(--h-band)] shrink-0">
          <span className="w-9 h-1 bg-[var(--h-rule-strong)] opacity-60" />
        </div>

        <div className="flex items-start justify-between gap-3 safe-x pt-3 sm:pt-4 pb-3 border-b border-[var(--h-rule)] bg-[var(--h-band)] shrink-0">
          <div className="min-w-0 flex-1 pt-0.5">
            <h2
              className={
                titleClassName ??
                'font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.04em] text-[var(--h-ink)] leading-snug whitespace-normal break-words [overflow-wrap:anywhere] [text-wrap:balance]'
              }
            >
              {title}
            </h2>
            {subtitle && (
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[var(--h-muted)] mt-1 leading-snug break-words">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              playForgeSound('dismiss');
              onCloseRef.current();
            }}
            aria-label="Close dialog"
            className="h-11 w-11 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] flex items-center justify-center text-[var(--h-ink-body)] hover:text-[var(--h-ink)] hover:border-[var(--h-accent)] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          data-modal-scroll="true"
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain safe-x py-4"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {children}
        </div>

        {footer && (
          <div className="safe-x py-3 border-t border-[var(--h-rule)] bg-[var(--h-band)] safe-bottom shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
