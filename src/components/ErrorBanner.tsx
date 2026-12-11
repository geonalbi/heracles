import { AlertTriangle, X } from 'lucide-react';

interface ErrorBannerProps {
  message: string;
  tone?: 'error' | 'warning';
  onDismiss: () => void;
}

export function ErrorBanner({
  message,
  tone = 'error',
  onDismiss,
}: ErrorBannerProps) {
  const styles =
    tone === 'error'
      ? 'bg-[var(--h-danger-bg)] border-l-4 border-l-[var(--h-accent)] border-y border-r border-[var(--h-danger-border)] text-[var(--h-ink)]'
      : 'bg-[var(--h-gold-bg)] border-l-4 border-l-[var(--h-gold)] border-y border-r border-[var(--h-gold-border)] text-[var(--h-ink)]';

  const iconColor = tone === 'error' ? 'text-[var(--h-accent)]' : 'text-[var(--h-gold)]';

  return (
    <div
      role="alert"
      className={`mx-5 mt-3 px-3.5 py-2.5 flex items-center gap-2.5 font-mono text-[11px] leading-relaxed animate-fade-in ${styles}`}
    >
      <AlertTriangle className={`w-4 h-4 shrink-0 ${iconColor}`} />
      <p className="flex-1">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="h-9 w-9 flex items-center justify-center hover:bg-black/10 active:scale-95 transition-all cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
