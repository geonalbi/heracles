import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { HeraclesLogo, type HeraclesMood } from './HeraclesLogo';

export type EmoteToastTone = 'gold' | 'crimson' | 'emerald' | 'neutral';

export interface HeraclesEmoteNotice {
  id: number;
  mood: HeraclesMood;
  kicker: string;
  title: string;
  subtitle?: string;
  tone?: EmoteToastTone;
}

interface HeraclesEmoteToastProps {
  notice: HeraclesEmoteNotice | null;
  onDismiss: () => void;
}

export function HeraclesEmoteToast({
  notice,
  onDismiss,
}: HeraclesEmoteToastProps) {
  if (!notice || typeof document === 'undefined') return null;

  const tone = notice.tone ?? 'neutral';

  const borderClass =
    tone === 'crimson'
      ? 'border-[var(--h-accent-border)]'
      : tone === 'gold'
        ? 'border-[var(--h-gold-border)]'
        : tone === 'emerald'
          ? 'border-[var(--h-done-border)]'
          : 'border-[var(--h-rule-strong)]';

  const kickerColor =
    tone === 'crimson'
      ? 'text-[var(--h-accent)]'
      : tone === 'gold'
        ? 'text-[var(--h-gold)]'
        : tone === 'emerald'
          ? 'text-[var(--h-done-accent)]'
          : 'text-[var(--h-muted)]';

  return createPortal(
    <div
      id="heracles-emote-toast"
      role="status"
      aria-live="polite"
      className="fixed top-[max(0.85rem,env(safe-area-inset-top))] inset-x-0 z-[90] pointer-events-none flex justify-center px-3"
    >
      <div
        key={notice.id}
        onClick={onDismiss}
        className={[
          'pointer-events-auto animate-step-in w-full max-w-sm rounded-2xl border-2 bg-[var(--h-surface)]/95 backdrop-blur-md shadow-2xl shadow-black/25 px-3 py-2.5 flex items-center gap-3 cursor-pointer active:scale-[0.98] transition-transform',
          borderClass,
        ].join(' ')}
      >
        <span
          className={[
            'rounded-[22%] overflow-hidden border shadow-sm shrink-0',
            borderClass,
          ].join(' ')}
        >
          <HeraclesLogo size={58} framed mood={notice.mood} />
        </span>

        <div className="min-w-0 flex-1">
          <span
            className={[
              'block font-mono text-[10px] font-bold uppercase tracking-[0.14em]',
              kickerColor,
            ].join(' ')}
          >
            {notice.kicker}
          </span>
          <p className="font-display text-[15px] font-extrabold text-[var(--h-ink)] leading-tight truncate mt-0.5">
            {notice.title}
          </p>
          {notice.subtitle && (
            <p className="font-sans text-[11.5px] text-[var(--h-muted)] leading-snug line-clamp-2 mt-0.5">
              {notice.subtitle}
            </p>
          )}
        </div>

        <button
          type="button"
          aria-label="Dismiss Heracles reaction"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-ink)] hover:bg-[var(--h-band)] shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>,
    document.body,
  );
}
