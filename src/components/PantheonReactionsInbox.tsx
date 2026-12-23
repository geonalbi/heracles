import { Bell, Check } from 'lucide-react';
import { useState } from 'react';
import type { PantheonReactionItem } from '../types/auth';
import { formatWorkoutDate } from '../utils/workoutMath';
import { HeraclesLogo } from './HeraclesLogo';
import { PolisMark } from './PolisMark';

interface PantheonReactionsInboxProps {
  reactions: PantheonReactionItem[];
  unseenCount: number;
  onMarkSeen: () => Promise<void>;
}

const KIND_COPY = {
  salute: { label: 'Saluted You', tone: 'text-[var(--h-gold)]' },
  flex: { label: 'Sent a Flex', tone: 'text-[var(--h-done-accent)]' },
  clockIt: { label: 'Clocked / Roasted You', tone: 'text-[var(--h-accent)]' },
} as const;

function formatReactionDate(iso: string): string {
  const ts = Date.parse(iso);
  return Number.isNaN(ts) ? 'Recently' : formatWorkoutDate(ts);
}

export function PantheonReactionsInbox({
  reactions,
  unseenCount,
  onMarkSeen,
}: PantheonReactionsInboxProps) {
  const [marking, setMarking] = useState(false);
  const [markError, setMarkError] = useState<string | null>(null);

  if (reactions.length === 0) return null;

  const handleMarkSeen = async () => {
    setMarking(true);
    setMarkError(null);
    try {
      await onMarkSeen();
    } catch {
      setMarkError('Could not mark reactions as read. Please try again.');
    } finally {
      setMarking(false);
    }
  };

  return (
    <section
      id="pantheon-reactions-inbox"
      className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] p-4 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Bell className="w-4 h-4 text-[var(--h-gold)] shrink-0" />
          <h3 className="font-sans text-sm font-bold text-[var(--h-ink)] truncate">
            Hype &amp; Roasts
          </h3>
          {unseenCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--h-accent)] text-[var(--h-accent-ink)] font-mono text-[10px] font-bold tabular-nums">
              {unseenCount} new
            </span>
          )}
        </div>
        {unseenCount > 0 && (
          <button
            type="button"
            disabled={marking}
            onClick={() => void handleMarkSeen()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-gold-border)] font-sans text-[11px] font-semibold text-[var(--h-ink)] cursor-pointer active:scale-95 transition disabled:opacity-50"
          >
            <Check className="w-3 h-3" />
            {marking ? 'Clearing...' : 'Mark read'}
          </button>
        )}
      </div>

      {markError && (
        <p className="font-sans text-[11px] text-[var(--h-accent)]" role="alert">
          {markError}
        </p>
      )}

      <ul className="divide-y divide-[var(--h-rule-soft)]">
        {reactions.slice(0, 6).map((rx) => {
          const meta = KIND_COPY[rx.kind];
          return (
            <li
              key={rx.id}
              className="py-2 flex items-center gap-2.5"
            >
              <span className="rounded-[22%] overflow-hidden border border-[var(--h-rule-strong)] shrink-0">
                <HeraclesLogo size={34} framed mood={rx.kind} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-sans text-xs font-bold text-[var(--h-ink)] truncate">
                    {rx.fromName}
                  </span>
                  <PolisMark polis={rx.fromPolis} size={13} />
                  {!rx.seen && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--h-accent)]" />
                  )}
                </div>
                <p className={`font-sans text-[11.5px] font-semibold ${meta.tone}`}>
                  {meta.label}
                  <span className="font-normal text-[var(--h-muted)] ml-1.5 font-mono text-[10px]">
                    {formatReactionDate(rx.createdAt)}
                  </span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
