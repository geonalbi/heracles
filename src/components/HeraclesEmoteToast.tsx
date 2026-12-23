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
  exiting?: boolean;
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
          : 'text-[var(--h-ink)]';

  const glowStyle =
    tone === 'crimson'
      ? 'radial-gradient(circle, rgba(184,41,54,0.45) 0%, transparent 70%)'
      : tone === 'gold'
        ? 'radial-gradient(circle, rgba(200,155,75,0.48) 0%, transparent 70%)'
        : tone === 'emerald'
          ? 'radial-gradient(circle, rgba(34,139,94,0.42) 0%, transparent 70%)'
          : 'radial-gradient(circle, rgba(160,145,125,0.36) 0%, transparent 70%)';

  return createPortal(
    <div
      id="heracles-emote-toast"
      role="status"
      aria-live="polite"
      aria-label={notice.kicker || notice.title}
      className="fixed inset-0 z-[90] pointer-events-none flex items-center justify-center p-4"
    >
      <div
        key={notice.id}
        onClick={onDismiss}
        className={[
          'pointer-events-auto relative flex flex-col items-center justify-center gap-2 cursor-pointer',
          notice.exiting ? 'animate-emote-out' : 'animate-emote-pop',
        ].join(' ')}
      >
        <span
          aria-hidden="true"
          style={{ background: glowStyle }}
          className="pointer-events-none absolute w-48 h-48 rounded-full blur-sm"
        />

        <span
          className={[
            'relative rounded-[24%] overflow-hidden border-2 bg-[var(--h-canvas)] shadow-2xl shadow-black/35',
            borderClass,
          ].join(' ')}
        >
          <HeraclesLogo size={112} framed mood={notice.mood} speed={2.5} />
        </span>

        {notice.kicker && (
          <span
            className={[
              'relative px-2.5 py-0.5 rounded-full border bg-[var(--h-surface)]/92 backdrop-blur-sm shadow-md font-mono text-[10.5px] font-extrabold uppercase tracking-[0.18em] leading-none whitespace-nowrap',
              borderClass,
              kickerColor,
            ].join(' ')}
          >
            {notice.kicker}
          </span>
        )}
      </div>
    </div>,
    document.body,
  );
}
