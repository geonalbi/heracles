import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { NumericInput } from '../../components/NumericInput';
import type { PreviousSetSummary, SetEntry, SetType } from '../../types/fitness';
import { playForgeSound } from '../../utils/forgeAudio';
import { formatWeight, isSetValidForCompletion } from '../../utils/workoutMath';

interface SetRowProps {
  set: SetEntry;
  normalSetNumber: number;
  previousSet?: PreviousSetSummary;
  canDelete: boolean;
  onUpdate: (patch: Partial<SetEntry>) => void;
  onToggleComplete: () => void;
  onDelete: () => void;
}

const SET_TYPE_META: Record<
  SetType,
  { short: string; label: string; badgeClass: string }
> = {
  normal: {
    short: 'N',
    label: 'Working',
    badgeClass: 'bg-[var(--h-surface)] text-[var(--h-ink)] border-[var(--h-rule-strong)]',
  },
  warmup: {
    short: 'W',
    label: 'Kindle (W)',
    badgeClass: 'bg-[var(--h-gold-bg)] text-[var(--h-gold)] border-[var(--h-gold-border)]',
  },
  drop: {
    short: 'D',
    label: 'Hydra Drop',
    badgeClass:
      'bg-[var(--h-accent-soft)] text-[var(--h-accent)] border-[var(--h-accent-border)]',
  },
};

export function SetRow({
  set,
  normalSetNumber,
  previousSet,
  canDelete,
  onUpdate,
  onToggleComplete,
  onDelete,
}: SetRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [validationHint, setValidationHint] = useState<string | null>(null);

  const badgeLabel =
    set.setType === 'normal'
      ? String(normalSetNumber)
      : SET_TYPE_META[set.setType].short;

  const handleCheckClick = () => {
    if (!set.completed && !isSetValidForCompletion(set)) {
      playForgeSound('error');
      setValidationHint('Enter at least 1 rep before sealing this set.');
      window.setTimeout(() => setValidationHint(null), 2600);
      return;
    }
    setValidationHint(null);
    playForgeSound(set.completed ? 'setUncheck' : 'setComplete');
    onToggleComplete();
  };

  const handleApplyPrevious = () => {
    if (!previousSet) return;
    playForgeSound('addPlate');
    onUpdate({
      weightKg: previousSet.weightKg,
      reps: previousSet.reps,
    });
  };

  return (
    <div className="relative">
      <div
        className={[
          'grid grid-cols-[44px_minmax(48px,1fr)_68px_60px_44px] items-center gap-1.5 px-2 py-1.5 transition-colors border-l-2',
          set.completed
            ? 'bg-[var(--h-done-bg)] border-l-[var(--h-done-accent)]'
            : 'bg-transparent border-l-transparent',
        ].join(' ')}
      >
        <button
          type="button"
          onClick={() => {
            playForgeSound('click');
            setMenuOpen((prev) => !prev);
          }}
          aria-label={`Change set type (currently ${set.setType})`}
          aria-expanded={menuOpen}
          className={[
            'h-11 w-11 border font-mono text-xs font-extrabold flex items-center justify-center transition-colors cursor-pointer',
            SET_TYPE_META[set.setType].badgeClass,
          ].join(' ')}
        >
          {badgeLabel}
        </button>

        <div className="min-w-0 text-center">
          {previousSet ? (
            <button
              type="button"
              onClick={handleApplyPrevious}
              title="Tap to copy previous weight & reps"
              className="w-full py-1.5 px-1 font-mono text-xs text-[var(--h-muted)] hover:text-[var(--h-ink)] hover:bg-[var(--h-band)] tabular-nums transition-colors cursor-pointer truncate"
            >
              {formatWeight(previousSet.weightKg)}×{previousSet.reps}
            </button>
          ) : (
            <span className="font-mono text-xs text-[var(--h-faint)]">—</span>
          )}
        </div>

        <NumericInput
          value={set.weightKg}
          allowDecimal
          max={1500}
          placeholder={previousSet ? formatWeight(previousSet.weightKg) : '0'}
          ariaLabel={`Weight in kilograms for set ${badgeLabel}`}
          onChange={(weightKg) => onUpdate({ weightKg })}
          className={set.completed ? 'border-[var(--h-done-border)] bg-[var(--h-done-input)]' : ''}
        />

        <NumericInput
          value={set.reps}
          allowDecimal={false}
          max={500}
          placeholder={previousSet ? String(previousSet.reps) : '0'}
          ariaLabel={`Reps for set ${badgeLabel}`}
          onChange={(reps) => {
            setValidationHint(null);
            onUpdate({ reps });
          }}
          className={set.completed ? 'border-[var(--h-done-border)] bg-[var(--h-done-input)]' : ''}
        />

        <button
          type="button"
          onClick={handleCheckClick}
          aria-pressed={set.completed}
          aria-label={set.completed ? 'Mark set incomplete' : 'Complete set'}
          className={[
            'h-11 w-11 flex items-center justify-center transition-colors cursor-pointer border',
            set.completed
              ? 'bg-[var(--h-done-accent)] border-[var(--h-done-accent)] text-[var(--h-accent-ink)]'
              : 'bg-[var(--h-surface)] text-[var(--h-muted)] border-[var(--h-rule-strong)] hover:text-[var(--h-ink)] hover:border-[var(--h-accent)]',
          ].join(' ')}
        >
          <Check className="w-5 h-5 stroke-[3]" />
        </button>
      </div>

      {validationHint && (
        <p className="px-3 pb-1.5 font-mono text-[10px] font-bold text-[var(--h-gold)]">
          {validationHint}
        </p>
      )}

      {menuOpen && (
        <div className="mx-2 mb-2 p-2 bg-[var(--h-band)] border border-[var(--h-rule-strong)] flex flex-wrap items-center justify-between gap-1.5 animate-fade-in">
          <div className="flex items-center gap-1.5">
            {(['normal', 'warmup', 'drop'] as SetType[]).map((type) => {
              const active = set.setType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    playForgeSound('click');
                    onUpdate({ setType: type });
                    setMenuOpen(false);
                  }}
                  className={[
                    'px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer',
                    active
                      ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]'
                      : 'bg-[var(--h-surface)] border border-[var(--h-rule-strong)] text-[var(--h-ink)] hover:border-[var(--h-accent)]',
                  ].join(' ')}
                >
                  {SET_TYPE_META[type].label}
                </button>
              );
            })}
          </div>
          {canDelete && (
            <button
              type="button"
              onClick={() => {
                playForgeSound('remove');
                setMenuOpen(false);
                onDelete();
              }}
              aria-label="Remove set"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-[var(--h-muted)] hover:text-[var(--h-ink)] border border-[var(--h-rule-strong)] hover:border-[var(--h-ink)] transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
              Remove
            </button>
          )}
        </div>
      )}
    </div>
  );
}
