import { Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { heraclesApi } from '../api/heraclesApi';
import type { PatronPolis, PolisLeaderboardEntry } from '../types/auth';
import { getPatronPolisMeta } from '../utils/polis';
import { formatVolume } from '../utils/workoutMath';
import { PolisMark } from './PolisMark';

interface PolisLeaderboardCardProps {
  userPolis?: PatronPolis;
}

export function PolisLeaderboardCard({ userPolis }: PolisLeaderboardCardProps) {
  const [entries, setEntries] = useState<PolisLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await heraclesApi.getPolisLeaderboard();
        if (!cancelled && Array.isArray(data.leaderboard)) {
          setEntries(data.leaderboard);
        }
      } catch {
        if (!cancelled) {
          setError('Could not load Polis rankings right now.');
          setEntries([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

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

      {loading ? (
        <div className="space-y-2 animate-pulse" aria-label="Loading Polis rivalry">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-11 rounded-xl bg-[var(--h-band)]" />
          ))}
        </div>
      ) : error ? (
        <p className="font-sans text-xs text-[var(--h-muted)]">{error}</p>
      ) : entries.length === 0 ? (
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
                    className="h-full rounded-full bg-[var(--h-accent)] transition-all duration-300 ease-out"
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
