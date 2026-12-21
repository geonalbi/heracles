import { Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PatronPolis } from '../types/auth';
import { getPatronPolisMeta } from '../utils/polis';
import { formatVolume } from '../utils/workoutMath';
import { PolisMark } from './PolisMark';

export interface PolisLeaderboardEntry {
  polis: PatronPolis;
  champions: number;
  sessions7d: number;
  volume7dKg: number;
  totalVolumeKg: number;
}

interface PolisLeaderboardCardProps {
  userPolis?: PatronPolis;
}

export function PolisLeaderboardCard({ userPolis }: PolisLeaderboardCardProps) {
  const [entries, setEntries] = useState<PolisLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/polis/leaderboard', { credentials: 'include' });
        if (!res.ok) {
          if (!cancelled) setEntries([]);
          return;
        }
        const data = (await res.json()) as { leaderboard?: PolisLeaderboardEntry[] };
        if (!cancelled && Array.isArray(data.leaderboard)) {
          setEntries(data.leaderboard);
        }
      } catch {
        if (!cancelled) setEntries([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return null;
  }

  const maxVol = Math.max(1, ...entries.map((e) => e.volume7dKg || e.totalVolumeKg));

  return (
    <section
      id="polis-leaderboard-card"
      className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-sans text-sm font-bold text-[var(--h-ink)] flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-[var(--h-gold)] shrink-0" />
            Polis Rivalry
          </h2>
          <p className="font-sans text-xs text-[var(--h-muted)] mt-0.5">
            Weekly iron hoisted by city-state
          </p>
        </div>
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--h-gold-bg)] text-[var(--h-gold)]">
          7D
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="font-sans text-xs text-[var(--h-muted)]">
          No labours recorded this week yet — carve a session to put your Polis on top.
        </p>
      ) : (
        <div className="space-y-2">
          {entries.slice(0, 6).map((entry, idx) => {
            const meta = getPatronPolisMeta(entry.polis);
            const active = userPolis === entry.polis;
            const displayVol = entry.volume7dKg || entry.totalVolumeKg;
            const pct = Math.max(4, Math.round((displayVol / maxVol) * 100));
            return (
              <div
                key={entry.polis}
                className={[
                  'rounded-xl border px-3 py-2 space-y-1.5',
                  active
                    ? 'border-[var(--h-gold-border)] bg-[var(--h-gold-bg)]'
                    : 'border-[var(--h-rule)] bg-[var(--h-canvas)]',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[11px] font-bold text-[var(--h-muted)] w-4 tabular-nums">
                      #{idx + 1}
                    </span>
                    <PolisMark polis={entry.polis} size={18} />
                    <span className="font-sans text-xs font-bold text-[var(--h-ink)] truncate">
                      {meta.name}
                    </span>
                    {active && (
                      <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[var(--h-gold)] text-[#1a1308]">
                        You
                      </span>
                    )}
                  </div>
                  <div className="text-right font-mono text-[11px] tabular-nums shrink-0">
                    <span className="font-bold text-[var(--h-ink)]">
                      {formatVolume(displayVol)}
                    </span>
                    <span className="text-[var(--h-muted)] ml-1.5 text-[10px]">
                      {entry.sessions7d}×
                    </span>
                  </div>
                </div>
                <div className="h-1 w-full rounded-full bg-[var(--h-band)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--h-accent)] transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
