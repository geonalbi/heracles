import type { ComponentType, SVGProps } from 'react';
import type { AppTab } from '../types/fitness';
import {
  AtlasAstrolabeIcon,
  CarvedSteleIcon,
  DoricCodexIcon,
  ForgedAnvilIcon,
  PantheonHelmIcon,
} from './HeraclesIcons';

const NAV_STATIONS: ReadonlyArray<{
  id: AppTab;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}> = [
  { id: 'workout', label: 'Labour', Icon: ForgedAnvilIcon },
  { id: 'exercises', label: 'Codex', Icon: DoricCodexIcon },
  { id: 'history', label: 'Stele', Icon: CarvedSteleIcon },
  { id: 'reports', label: 'Atlas', Icon: AtlasAstrolabeIcon },
  { id: 'agora', label: 'Agora', Icon: PantheonHelmIcon },
];

interface BottomNavBarProps {
  tab: AppTab;
  hasActiveWorkout: boolean;
  isAuthenticated: boolean;
  unseenReactionsCount: number;
  navSparkTab: AppTab | null;
  onSelectTab: (next: AppTab) => void;
}

export function BottomNavBar({
  tab,
  hasActiveWorkout,
  isAuthenticated,
  unseenReactionsCount,
  navSparkTab,
  onSelectTab,
}: BottomNavBarProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-[var(--h-surface)]/88 backdrop-blur-xl border-t border-[var(--h-rule)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] z-30 safe-bottom safe-x-nav"
    >
      <div className="grid grid-cols-5 h-16">
        {NAV_STATIONS.map((station) => {
          const active = tab === station.id;
          const StationIcon = station.Icon;
          const isLiveLabour = station.id === 'workout' && hasActiveWorkout;
          const showAgoraAlert =
            station.id === 'agora' && isAuthenticated && unseenReactionsCount > 0;
          return (
            <button
              key={station.id}
              id={`nav-tab-${station.id}`}
              type="button"
              onClick={() => onSelectTab(station.id)}
              aria-current={active ? 'page' : undefined}
              className={[
                'relative flex flex-col items-center justify-center gap-1 transition-all duration-150 cursor-pointer px-1 active:scale-92',
                active
                  ? 'text-[var(--h-accent)]'
                  : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
              ].join(' ')}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-[2.5px] bg-[var(--h-accent)] rounded-b-sm transition-all duration-150"
                />
              )}

              <span
                className={[
                  'relative inline-flex items-center justify-center h-7 w-11 h-btn-stele transition-transform duration-150',
                  active ? 'bg-[var(--h-accent-soft)] scale-105' : '',
                  isLiveLabour ? 'ring-1 ring-[var(--h-done-accent)]/60 animate-pulse' : '',
                ].join(' ')}
              >
                <StationIcon className="w-[18px] h-[18px]" />

                {isLiveLabour && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0.5 right-1.5 h-2 w-2 rounded-full bg-[var(--h-done-accent)] ring-2 ring-[var(--h-surface)]"
                  />
                )}

                {showAgoraAlert && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0.5 right-2 h-2 w-2 rounded-full bg-[var(--h-accent)] ring-2 ring-[var(--h-surface)] animate-pulse"
                  />
                )}

                {navSparkTab === station.id && (
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 -right-1 w-4 h-4 text-[var(--h-gold)] animate-chisel-spark"
                  >
                    <path
                      d="M12 2v4M18 6l-3 3M22 12h-4"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </span>

              <span
                className={[
                  'font-sans text-[10.5px] leading-none transition-colors duration-150',
                  active ? 'font-bold text-[var(--h-ink)]' : 'font-medium',
                ].join(' ')}
              >
                {station.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
