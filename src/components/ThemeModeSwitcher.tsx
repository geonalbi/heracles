import { playForgeSound } from '../utils/forgeAudio';
import { THEME_MODES, type ThemeMode } from '../utils/theme';

interface ThemeModeSwitcherProps {
  mode: ThemeMode;
  onChange: (mode: ThemeMode) => void;
}

/**
 * Clean binary architectural toggle (Bone / Dark) with crisp two-tone swatches.
 */
export function ThemeModeSwitcher({ mode, onChange }: ThemeModeSwitcherProps) {
  const current = THEME_MODES.find((item) => item.id === mode) ?? THEME_MODES[0];
  const next = THEME_MODES.find((item) => item.id !== mode) ?? THEME_MODES[1];

  const handleSelect = (nextMode: ThemeMode) => {
    playForgeSound('click');
    onChange(nextMode);
  };

  return (
    <>
      {/* Compact 1-tap architectural toggle on mobile (leaves generous room for profile avatar at 360px) */}
      <button
        id="theme-mode-mobile-toggle"
        type="button"
        onClick={() => handleSelect(next.id)}
        aria-label={`Switch to ${next.label} mode`}
        title={`Switch to ${next.label} mode`}
        className="sm:hidden h-9 px-2.5 border border-[var(--h-rule-strong)] bg-[var(--h-band)] inline-flex items-center gap-1.5 font-mono text-[9px] font-extrabold uppercase tracking-wider text-[var(--h-ink)] active:scale-95 transition-all cursor-pointer shrink-0"
      >
        <span
          className="h-3 w-3 border border-black/30 relative overflow-hidden shrink-0"
          style={{ backgroundColor: current.swatch }}
        >
          <span
            className="absolute bottom-0 right-0 h-1.5 w-1.5"
            style={{ backgroundColor: current.swatchAccent }}
          />
        </span>
        <span>{current.label}</span>
      </button>

      {/* Full dual-swatch toggle on wider screens */}
      <div
        role="group"
        aria-label="Theme mode"
        className="hidden sm:inline-flex items-center border border-[var(--h-rule-strong)] bg-[var(--h-band)] p-0.5 shrink-0"
      >
        {THEME_MODES.map((item) => {
          const active = item.id === mode;
          return (
            <button
              key={item.id}
              id={`theme-mode-${item.id}`}
              type="button"
              aria-pressed={active}
              aria-label={`${item.label} mode`}
              title={`${item.label} Mode`}
              onClick={() => handleSelect(item.id)}
              className={[
                'h-8 px-2 inline-flex items-center gap-1 font-mono text-[9px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer',
                active
                  ? 'bg-[var(--h-ink)] text-[var(--h-canvas)]'
                  : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
              ].join(' ')}
            >
              <span
                className="h-2.5 w-2.5 border border-black/30 relative overflow-hidden shrink-0"
                style={{ backgroundColor: item.swatch }}
              >
                <span
                  className="absolute bottom-0 right-0 h-1.5 w-1.5"
                  style={{ backgroundColor: item.swatchAccent }}
                />
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
