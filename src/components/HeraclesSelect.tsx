import { Check, ChevronDown, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { playForgeSound } from '../utils/forgeAudio';
import { lockBodyScroll, unlockBodyScroll } from '../utils/scrollLock';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  triggerLabel?: string;
  badge?: string;
  description?: string;
}

interface HeraclesSelectProps<T extends string = string> {
  id?: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  ariaLabel: string;
  /** Header title shown in popup sheet mode (and optional rollout header) */
  sheetTitle?: string;
  sheetSubtitle?: string;
  /**
   * 'rollout' = sleek viewport-clamped floating micro-rollout anchored to the trigger.
   * 'sheet'   = crisp animated bottom/centered tile pop-up (ideal for muscle groups & equipment).
   */
  presentation?: 'rollout' | 'sheet';
  /** Number of columns in 'sheet' mode (default 2) */
  columns?: 1 | 2;
  /** Optional prefix label inside trigger button (e.g. "MUSCLE") */
  prefixLabel?: string;
  /** Optional icon inside trigger button */
  icon?: ReactNode;
  disabled?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

interface RolloutCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  direction: 'down' | 'up';
}

const EXIT_MS = 135;

export function HeraclesSelect<T extends string = string>({
  id,
  value,
  onChange,
  options,
  ariaLabel,
  sheetTitle,
  sheetSubtitle,
  presentation = 'rollout',
  columns = 2,
  prefixLabel,
  icon,
  disabled = false,
  size = 'md',
  className = '',
}: HeraclesSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [closing, setClosing] = useState(false);
  const [coords, setCoords] = useState<RolloutCoords | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const generatedId = useId();
  const listboxId = `${id ?? generatedId}-listbox`;

  const selectedOption =
    options.find((opt) => opt.value === value) ?? options[0];

  const computeRolloutPosition = useCallback((): RolloutCoords | null => {
    const trigger = triggerRef.current;
    if (!trigger) return null;

    const rect = trigger.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = vv ? vv.width : window.innerWidth;
    const vh = vv ? vv.height : window.innerHeight;
    const offsetLeft = vv ? vv.offsetLeft : 0;
    const offsetTop = vv ? vv.offsetTop : 0;

    const margin = 10;
    const gap = 6;
    const desiredWidth = Math.max(rect.width, Math.min(220, vw - margin * 2));
    const width = Math.min(desiredWidth, vw - margin * 2);

    // Clamp horizontally so the rollout is NEVER clipped or out of reach
    const rawLeft = rect.left + offsetLeft;
    const minLeft = offsetLeft + margin;
    const maxLeft = offsetLeft + vw - width - margin;
    const left = Math.max(minLeft, Math.min(rawLeft, maxLeft));

    const estimatedHeight = Math.min(options.length * 42 + 12, 260);
    const spaceBelow = offsetTop + vh - (rect.bottom + offsetTop) - margin - gap;
    const spaceAbove = rect.top - margin - gap;

    const openUp = spaceBelow < Math.min(estimatedHeight, 160) && spaceAbove > spaceBelow;
    const direction: 'down' | 'up' = openUp ? 'up' : 'down';
    const available = Math.max(120, Math.min(280, openUp ? spaceAbove : spaceBelow));

    const top = openUp
      ? Math.max(offsetTop + margin, rect.top + offsetTop - gap - Math.min(estimatedHeight, available))
      : Math.min(offsetTop + vh - margin - 120, rect.bottom + offsetTop + gap);

    return { top, left, width, maxHeight: available, direction };
  }, [options.length]);

  const clearExitTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const beginClose = useCallback(
    (playDismissSound = true) => {
      if (playDismissSound) {
        playForgeSound('dismiss');
      }
      clearExitTimer();
      setOpen(false);
      setClosing(true);
      closeTimerRef.current = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
        closeTimerRef.current = null;
      }, EXIT_MS);
    },
    [clearExitTimer],
  );

  const handleOpenToggle = () => {
    if (disabled) return;
    if (open) {
      beginClose(true);
      return;
    }

    // Dismiss any open mobile keyboard so the rollout/pop-up is never hidden behind it
    if (
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== triggerRef.current
    ) {
      document.activeElement.blur();
    }

    playForgeSound('rollout');
    clearExitTimer();
    if (presentation === 'rollout') {
      setCoords(computeRolloutPosition());
    }
    setRendered(true);
    setClosing(false);
    setOpen(true);
  };

  const handleSelect = (nextValue: T) => {
    playForgeSound('click');
    onChange(nextValue);
    beginClose(false);
  };

  useEffect(() => clearExitTimer, [clearExitTimer]);

  // Reposition rollout on resize/scroll while open
  useLayoutEffect(() => {
    if (!open || presentation !== 'rollout') return;
    const sync = () => setCoords(computeRolloutPosition());
    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, true);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync, true);
    };
  }, [open, presentation, computeRolloutPosition]);

  // Ref-counted body scroll lock (both sheet and rollout lock background cleanly) + Escape key
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        beginClose();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const currentIdx = options.findIndex((o) => o.value === value);
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const nextIdx =
          currentIdx < 0
            ? 0
            : (currentIdx + delta + options.length) % options.length;
        onChange(options[nextIdx].value);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        beginClose();
      }
    };

    lockBodyScroll();
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      unlockBodyScroll();
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, options, value, onChange, beginClose]);

  const isFilteredActive =
    value !== 'All' && value !== 'all' && Boolean(prefixLabel);

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={rendered ? listboxId : undefined}
        disabled={disabled}
        onClick={handleOpenToggle}
        className={[
          'w-full flex items-center justify-between gap-1.5 border text-left transition-all duration-150 cursor-pointer select-none',
          'active:scale-[0.985] focus:outline-none focus-visible:border-[var(--h-accent)] disabled:opacity-45 disabled:pointer-events-none',
          size === 'sm' ? 'h-9 px-2.5' : 'h-10 px-2.5',
          open
            ? 'bg-[var(--h-input-focus)] border-[var(--h-accent)] shadow-sm'
            : isFilteredActive
              ? 'bg-[var(--h-accent-soft)] border-[var(--h-accent)]'
              : 'bg-[var(--h-surface)] border-[var(--h-rule-strong)] hover:border-[var(--h-ink)]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span className="flex items-center gap-1.5 min-w-0 flex-1">
          {icon && (
            <span
              className={[
                'shrink-0',
                open || isFilteredActive
                  ? 'text-[var(--h-accent)]'
                  : 'text-[var(--h-muted)]',
              ].join(' ')}
            >
              {icon}
            </span>
          )}
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--h-ink)]">
            {prefixLabel ? (
              <>
                <span className="text-[var(--h-muted)] font-semibold mr-1">
                  {prefixLabel}:
                </span>
                <span
                  className={
                    isFilteredActive ? 'text-[var(--h-accent)]' : 'text-[var(--h-ink)]'
                  }
                >
                  {selectedOption?.triggerLabel ?? selectedOption?.label ?? value}
                </span>
              </>
            ) : (
              selectedOption?.triggerLabel ?? selectedOption?.label ?? value
            )}
          </span>
        </span>
        <ChevronDown
          className={[
            'w-3.5 h-3.5 shrink-0 transition-transform duration-200',
            open
              ? 'rotate-180 text-[var(--h-accent)]'
              : 'text-[var(--h-muted)]',
          ].join(' ')}
        />
      </button>

      {rendered &&
        typeof document !== 'undefined' &&
        createPortal(
          presentation === 'sheet' ? (
            <div
              className={[
                'fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-[var(--h-backdrop)] sm:backdrop-blur-[2px] overscroll-none',
                closing
                  ? 'animate-fade-out pointer-events-none'
                  : 'animate-fade-in',
              ].join(' ')}
              onClick={(event) => {
                if (!closing && event.target === event.currentTarget) {
                  beginClose();
                }
              }}
            >
              <div
                data-modal-dialog="true"
                className={[
                  'w-full max-w-lg bg-[var(--h-canvas)] border-t-2 border-t-[var(--h-accent)] sm:border border-[var(--h-rule-strong)]',
                  'shadow-2xl shadow-black/45 flex flex-col overflow-hidden max-h-[78dvh]',
                  closing ? 'animate-sheet-down' : 'animate-sheet-up',
                ].join(' ')}
              >
                {/* Tactile top grip on mobile */}
                <div className="sm:hidden flex justify-center pt-2 bg-[var(--h-band)] shrink-0">
                  <span className="w-9 h-1 bg-[var(--h-rule-strong)] opacity-60" />
                </div>

                {/* Sheet Header */}
                <div className="flex items-center justify-between gap-3 safe-x pt-2.5 sm:pt-3.5 pb-3 border-b border-[var(--h-rule)] bg-[var(--h-band)] shrink-0">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.05em] text-[var(--h-ink)] truncate">
                      {sheetTitle || ariaLabel}
                    </h3>
                    {sheetSubtitle && (
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--h-muted)] mt-0.5 truncate">
                        {sheetSubtitle}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => beginClose(true)}
                    aria-label="Close selector"
                    className="h-11 w-11 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] flex items-center justify-center text-[var(--h-ink-body)] hover:text-[var(--h-ink)] hover:border-[var(--h-accent)] active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Tactile Option Tiles */}
                <div
                  id={listboxId}
                  role="listbox"
                  aria-label={ariaLabel}
                  data-modal-scroll="true"
                  className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain safe-x py-3 safe-bottom"
                  style={{ WebkitOverflowScrolling: 'touch' }}
                >
                  <div
                    className={
                      columns === 2
                        ? 'grid grid-cols-2 gap-2'
                        : 'flex flex-col gap-1.5'
                    }
                  >
                    {options.map((option, idx) => {
                      const active = option.value === value;
                      const isAllTile =
                        columns === 2 &&
                        idx === 0 &&
                        (option.value === 'All' || option.value === 'all');
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => handleSelect(option.value)}
                          style={{
                            animationDelay: `${Math.min(idx, 10) * 14}ms`,
                          }}
                          className={[
                            'animate-option-item group relative px-3 py-3 border text-left transition-all duration-150 cursor-pointer',
                            'flex items-center justify-between gap-2 active:scale-[0.97]',
                            isAllTile ? 'col-span-2' : '',
                            active
                              ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)] shadow-sm'
                              : 'bg-[var(--h-surface)] border-[var(--h-rule-strong)] text-[var(--h-ink)] hover:border-[var(--h-accent)] hover:bg-[var(--h-hover)]',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="block font-condensed text-sm sm:text-base font-extrabold uppercase tracking-[0.04em] leading-tight whitespace-normal break-words [text-wrap:balance]">
                              {option.label}
                            </span>
                            {option.description && (
                              <span
                                className={[
                                  'block font-mono text-[9.5px] uppercase tracking-wider mt-0.5 leading-snug break-words',
                                  active
                                    ? 'text-[var(--h-accent-ink)]/80'
                                    : 'text-[var(--h-muted)]',
                                ].join(' ')}
                              >
                                {option.description}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {option.badge && (
                              <span
                                className={[
                                  'px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums',
                                  active
                                    ? 'bg-black/20 text-[var(--h-accent-ink)]'
                                    : 'bg-[var(--h-band)] text-[var(--h-muted)] border border-[var(--h-rule)]',
                                ].join(' ')}
                              >
                                {option.badge}
                              </span>
                            )}
                            {active && (
                              <Check className="w-4 h-4 stroke-[3] animate-pop-check shrink-0" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div
              className={[
                'fixed inset-0 z-[65] bg-black/20 overscroll-none',
                closing
                  ? 'animate-fade-out pointer-events-none'
                  : 'animate-fade-in',
              ].join(' ')}
              onClick={(event) => {
                if (!closing && event.target === event.currentTarget) {
                  beginClose();
                }
              }}
            >
              {coords && (
                <div
                  data-modal-dialog="true"
                  style={{
                    position: 'fixed',
                    top: `${coords.top}px`,
                    left: `${coords.left}px`,
                    width: `${coords.width}px`,
                  }}
                  className={[
                    'bg-[var(--h-canvas)] border border-[var(--h-rule-strong)] border-t-2 border-t-[var(--h-accent)]',
                    'shadow-2xl shadow-black/35 overflow-hidden flex flex-col',
                    closing
                      ? 'animate-rollout-exit'
                      : coords.direction === 'up'
                        ? 'animate-rollout-up'
                        : 'animate-rollout-down',
                  ].join(' ')}
                >
                  <div
                    id={listboxId}
                    role="listbox"
                    aria-label={ariaLabel}
                    data-modal-scroll="true"
                    style={{
                      maxHeight: `${coords.maxHeight}px`,
                      WebkitOverflowScrolling: 'touch',
                    }}
                    className="overflow-y-auto overscroll-y-contain divide-y divide-[var(--h-rule-soft)]"
                  >
                    {options.map((option, idx) => {
                      const active = option.value === value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => handleSelect(option.value)}
                          style={{
                            animationDelay: `${Math.min(idx, 8) * 14}ms`,
                          }}
                          className={[
                            'animate-option-item w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer active:scale-[0.985]',
                            active
                              ? 'bg-[var(--h-accent-soft)] text-[var(--h-accent)] border-l-3 border-l-[var(--h-accent)]'
                              : 'bg-[var(--h-surface)] text-[var(--h-ink)] hover:bg-[var(--h-band)] border-l-3 border-l-transparent',
                          ].join(' ')}
                        >
                          <span className="font-mono text-[11px] font-bold uppercase tracking-wider truncate">
                            {option.label}
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {option.badge && (
                              <span className="font-mono text-[10px] text-[var(--h-muted)] tabular-nums">
                                {option.badge}
                              </span>
                            )}
                            {active && (
                              <Check className="w-3.5 h-3.5 stroke-[3] text-[var(--h-accent)] animate-pop-check" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ),
          document.body,
        )}
    </>
  );
}
