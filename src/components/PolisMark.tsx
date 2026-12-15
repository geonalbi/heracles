import { Check } from 'lucide-react';
import type { PatronPolis } from '../types/auth';
import { playForgeSound } from '../utils/forgeAudio';
import { getPatronPolisMeta, PATRON_POLIS_CATALOG } from '../utils/polis';
import { Modal } from './Modal';

interface PolisMarkProps {
  polis: PatronPolis;
  size?: number;
  className?: string;
}

/**
 * Razor-sharp, single-weight geometric monoline mark for each ancient city-state.
 * Pure architectural vector geometry — zero text, zero fills or heavy drop shadows.
 */
export function PolisMark({
  polis,
  size = 20,
  className = '',
}: PolisMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Hairline circular seal frame */}
      <circle cx="12" cy="12" r="10" strokeOpacity="0.45" strokeWidth="1.15" />

      {polis === 'sparta' && (
        /* Pure geometric hoplite chevron inside shield ring */
        <path d="M7.6 16.5 L12 6.8 L16.4 16.5 M9.8 16.5 H6.8 M17.2 16.5 H14.2" />
      )}

      {polis === 'athens' && (
        /* Minimalist geometric Owl of Athena outline */
        <>
          <path d="M7.8 8.2 L9.8 9.4 H14.2 L16.2 8.2 V13.2 C16.2 16 14.3 17.8 12 17.8 C9.7 17.8 7.8 16 7.8 13.2 Z" />
          <circle cx="10.2" cy="11.8" r="0.9" />
          <circle cx="13.8" cy="11.8" r="0.9" />
          <path d="M12 13 V14.6" />
        </>
      )}

      {polis === 'nemea' && (
        /* Clean geometric Nemean Lion crown/crest silhouette */
        <>
          <path d="M12 6.2 L14.4 8.2 L17.2 8.6 L16.2 11.4 L17.4 14 L14.8 15.8 L12 17.8 L9.2 15.8 L6.6 14 L7.8 11.4 L6.8 8.6 L9.6 8.2 Z" />
          <path d="M10 11.2 H11 M13 11.2 H14 M11 14 L12 13.2 L13 14" />
        </>
      )}

      {polis === 'thebes' && (
        /* Minimal Boeotian hourglass shield silhouette */
        <>
          <path d="M12 6 C14.8 6 16.4 7.7 16.2 10 C15 10.6 15 13.4 16.2 14 C16.4 16.3 14.8 18 12 18 C9.2 18 7.6 16.3 7.8 14 C9 13.4 9 10.6 7.8 10 C7.6 7.7 9.2 6 12 6 Z" />
          <circle cx="12" cy="12" r="1.4" />
        </>
      )}

      {polis === 'corinth' && (
        /* Single-line Corinthian helmet profile */
        <>
          <path d="M8.2 10.5 C8.2 7.4 10.4 6 12.8 6.4 C15.2 6.8 16.6 8.8 16.6 11.5 L16.2 16.8 L13.4 15.2 V12.4 H10.8 V16.8 L8.4 15.6 Z" />
          <path d="M9.6 6.4 C11.4 4.8 14.6 5 16.8 7.2" />
        </>
      )}

      {polis === 'delphi' && (
        /* Minimalist Pythian tripod mark */
        <>
          <path d="M7.6 9.2 H16.4 C16 11.8 14.3 13 12 13 C9.7 13 8 11.8 7.6 9.2 Z" />
          <path d="M9.6 12.6 L8.4 17.5 M14.4 12.6 L15.6 17.5 M12 13 V17.5" />
          <path d="M10.2 7.2 C10.8 6.2 13.2 6.2 13.8 7.2" />
        </>
      )}
    </svg>
  );
}

interface PolisBadgeProps {
  polis: PatronPolis;
  showLabel?: boolean;
  onClick?: () => void;
}

export function PolisBadge({
  polis,
  showLabel = true,
  onClick,
}: PolisBadgeProps) {
  const meta = getPatronPolisMeta(polis);
  const content = (
    <>
      <PolisMark polis={polis} size={15} className="text-[var(--h-ink)]" />
      {showLabel && (
        <span className="font-sans text-[11px] font-semibold tracking-wide text-[var(--h-ink)]">
          {meta.name}
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={`Patron Polis: ${meta.name} — ${meta.symbolTitle}`}
        className="min-h-8 px-2.5 rounded-full border border-[var(--h-rule-strong)] bg-[var(--h-canvas)] hover:border-[var(--h-ink)]/50 active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
      >
        {content}
      </button>
    );
  }

  return (
    <span
      title={`Patron Polis: ${meta.name} — ${meta.symbolTitle}`}
      className="px-2 py-0.5 rounded-full border border-[var(--h-rule)] bg-[var(--h-band)] inline-flex items-center gap-1 shrink-0"
    >
      {content}
    </span>
  );
}

interface PolisPickerModalProps {
  open: boolean;
  value: PatronPolis;
  saving?: boolean;
  onClose: () => void;
  onSelect: (polis: PatronPolis) => void;
}

export function PolisPickerModal({
  open,
  value,
  saving = false,
  onClose,
  onSelect,
}: PolisPickerModalProps) {
  return (
    <Modal
      id="polis-picker-modal"
      open={open}
      onClose={onClose}
      title="Patron Polis"
      subtitle="Quiet architectural mark for your profile, Pantheon & Stele posters"
      maxHeightClass="max-h-[85dvh]"
    >
      <div className="space-y-2">
        {PATRON_POLIS_CATALOG.map((item) => {
          const active = value === item.id;
          return (
            <button
              key={item.id}
              id={`polis-option-${item.id}`}
              type="button"
              disabled={saving}
              onClick={() => {
                playForgeSound('click');
                onSelect(item.id);
              }}
              className={[
                'w-full text-left p-3.5 rounded-xl border transition-all flex items-center gap-3.5 cursor-pointer disabled:opacity-50',
                active
                  ? 'border-[var(--h-ink)] bg-[var(--h-band)]'
                  : 'border-[var(--h-rule)] bg-[var(--h-surface)] hover:border-[var(--h-rule-strong)]',
              ].join(' ')}
            >
              <span
                className={[
                  'w-10 h-10 rounded-full border flex items-center justify-center shrink-0',
                  active
                    ? 'border-[var(--h-ink)] text-[var(--h-ink)] bg-[var(--h-surface)]'
                    : 'border-[var(--h-rule)] text-[var(--h-muted)] bg-[var(--h-canvas)]',
                ].join(' ')}
              >
                <PolisMark polis={item.id} size={22} />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-sans text-sm font-bold text-[var(--h-ink)]">
                    {item.name}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--h-muted)] truncate">
                    {item.symbolTitle}
                  </span>
                </div>
                <p className="font-sans text-xs text-[var(--h-muted)] mt-0.5 leading-snug">
                  {item.ethos}
                </p>
              </div>

              {active && (
                <Check className="w-4 h-4 text-[var(--h-ink)] shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
