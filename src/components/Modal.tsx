import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxHeightClass?: string;
  id?: string;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxHeightClass = 'max-h-[88dvh]',
  id,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--h-backdrop)] backdrop-blur-[2px] animate-fade-in"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={[
          'w-full max-w-lg bg-[var(--h-canvas)] border-t-2 border-t-[var(--h-accent)] sm:border border-[var(--h-rule-strong)]',
          'shadow-2xl shadow-black/40 flex flex-col overflow-hidden animate-sheet-up',
          maxHeightClass,
        ].join(' ')}
      >
        <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3 border-b border-[var(--h-rule)] bg-[var(--h-band)] shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-base font-extrabold uppercase tracking-[0.04em] text-[var(--h-ink)] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--h-muted)] mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="h-9 w-9 -mt-1 -mr-1 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] flex items-center justify-center text-[var(--h-ink-body)] hover:text-[var(--h-ink)] hover:border-[var(--h-accent)] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>

        {footer && (
          <div className="px-4 py-3 border-t border-[var(--h-rule)] bg-[var(--h-band)] safe-bottom shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
