import { Check, Trash2, X } from 'lucide-react';
import { useRef, useState, type TouchEvent } from 'react';
import { LaurelMedalIcon } from '../../components/HeraclesIcons';
import { NumericInput } from '../../components/NumericInput';
import type { PreviousSetSummary, SetEntry, SetType } from '../../types/fitness';
import { playForgeSound } from '../../utils/forgeAudio';
import { triggerForgeHaptic } from '../../utils/haptics';
import type { SetPersonalRecordBadge } from '../../utils/personalRecords';
import { formatWeight, isSetValidForCompletion } from '../../utils/workoutMath';

interface SetRowProps {
  set: SetEntry;
  normalSetNumber: number;
  previousSet?: PreviousSetSummary;
  canDelete: boolean;
  prBadge?: SetPersonalRecordBadge;
  willEarnPR?: boolean;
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

const EXTRA_KIND_LABEL: Record<string, string> = {
  weight: 'WEIGHT',
  est1rm: '1RM',
  volume: 'VOL',
  reps: 'REPS',
};

const SWIPE_COMPLETE_PX = 62;
const SWIPE_DELETE_PX = 72;

export function SetRow({
  set,
  normalSetNumber,
  previousSet,
  canDelete,
  prBadge,
  willEarnPR = false,
  onUpdate,
  onToggleComplete,
  onDelete,
}: SetRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [validationHint, setValidationHint] = useState<string | null>(null);
  const [swipeX, setSwipeX] = useState(0);
  const [swiping, setSwiping] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number; locked: 'x' | 'y' | null } | null>(
    null,
  );

  const badgeLabel =
    set.setType === 'normal'
      ? String(normalSetNumber)
      : SET_TYPE_META[set.setType].short;

  const hasPRMedal = Boolean(set.completed && prBadge);
  const [justCompletedBurst, setJustCompletedBurst] = useState(false);

  const handleCheckClick = () => {
    if (!set.completed && !isSetValidForCompletion(set)) {
      playForgeSound('error');
      triggerForgeHaptic('remove');
      setValidationHint('Enter at least 1 rep before sealing this set.');
      window.setTimeout(() => setValidationHint(null), 2600);
      return;
    }
    setValidationHint(null);
    if (set.completed) {
      playForgeSound('setUncheck');
      triggerForgeHaptic('tap');
    } else {
      playForgeSound(willEarnPR ? 'prMedal' : 'setComplete');
      triggerForgeHaptic(willEarnPR ? 'pr' : 'complete');
      setJustCompletedBurst(true);
      window.setTimeout(() => setJustCompletedBurst(false), 450);
    }
    onToggleComplete();
  };

  const handleApplyPrevious = () => {
    if (!previousSet) return;
    playForgeSound('addPlate');
    triggerForgeHaptic('tap');
    onUpdate({
      weightKg: previousSet.weightKg,
      reps: previousSet.reps,
    });
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, locked: null };
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    if (!start || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (!start.locked) {
      if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) {
        start.locked = 'y';
        return;
      }
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        start.locked = 'x';
        setSwiping(true);
      } else {
        return;
      }
    }

    if (start.locked === 'x') {
      const minX = canDelete ? -96 : 0;
      const maxX = 88;
      setSwipeX(Math.max(minX, Math.min(maxX, dx)));
    }
  };

  const handleTouchEnd = () => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.locked !== 'x') {
      setSwiping(false);
      setSwipeX(0);
      return;
    }

    const finalX = swipeX;
    setSwiping(false);
    setSwipeX(0);

    if (finalX >= SWIPE_COMPLETE_PX) {
      handleCheckClick();
    } else if (canDelete && finalX <= -SWIPE_DELETE_PX) {
      playForgeSound('remove');
      triggerForgeHaptic('remove');
      onDelete();
    }
  };

  return (
    <div className="relative overflow-hidden rounded-xl">
      {/* Native-style Swipe Action Underlay */}
      {swipeX !== 0 && (
        <div
          aria-hidden="true"
          className={[
            'absolute inset-0 flex items-center justify-between px-4 font-sans text-xs font-semibold pointer-events-none',
            swipeX > 0
              ? willEarnPR && !set.completed
                ? 'bg-[var(--h-gold)] text-[#1a1308]'
                : 'bg-[var(--h-done-accent)] text-[var(--h-done-ink)]'
              : 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]',
          ].join(' ')}
        >
          <span className="inline-flex items-center gap-1.5">
            {willEarnPR && !set.completed ? (
              <LaurelMedalIcon className="w-4 h-4" />
            ) : (
              <Check className="w-4 h-4 stroke-[2.5]" />
            )}
            {set.completed ? 'Undo' : willEarnPR ? 'New PR!' : 'Complete'}
          </span>
          {canDelete && (
            <span className="inline-flex items-center gap-1.5">
              Delete
              <Trash2 className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      )}

      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{
          transform: swipeX !== 0 ? `translate3d(${swipeX}px, 0, 0)` : undefined,
          transition: swiping ? 'none' : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={[
          'relative rounded-xl transition-all duration-200',
          hasPRMedal
            ? 'bg-[var(--h-gold-bg)] pr-set-glow'
            : set.completed
              ? 'bg-[var(--h-done-bg)]'
              : 'bg-[var(--h-canvas)]',
        ].join(' ')}
      >
        <div className="grid grid-cols-[44px_minmax(48px,1fr)_68px_60px_44px] items-center gap-1.5 px-2 py-1.5">
          <button
            type="button"
            onClick={() => {
              playForgeSound('click');
              triggerForgeHaptic('tap');
              setMenuOpen((prev) => !prev);
            }}
            aria-label={`Change set type (currently ${set.setType})`}
            aria-expanded={menuOpen}
            className={[
              'h-10 w-10 mx-auto rounded-xl border font-mono text-xs font-bold flex items-center justify-center transition-colors cursor-pointer',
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
                title="Tap to auto-fill previous weight & reps"
                className="w-full py-1.5 px-1.5 rounded-lg bg-[var(--h-band)]/70 hover:bg-[var(--h-band)] border border-transparent hover:border-[var(--h-rule)] font-mono text-[11px] font-medium text-[var(--h-muted)] hover:text-[var(--h-ink)] tabular-nums active:scale-95 transition-all cursor-pointer truncate"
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
            className={
              hasPRMedal
                ? 'border-[var(--h-gold-border)] bg-[var(--h-surface)]'
                : set.completed
                  ? 'border-[var(--h-done-border)] bg-[var(--h-done-input)]'
                  : ''
            }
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
            className={
              hasPRMedal
                ? 'border-[var(--h-gold-border)] bg-[var(--h-surface)]'
                : set.completed
                  ? 'border-[var(--h-done-border)] bg-[var(--h-done-input)]'
                  : ''
            }
          />

          <button
            type="button"
            onClick={handleCheckClick}
            aria-pressed={set.completed}
            aria-label={set.completed ? 'Mark set incomplete' : 'Complete set'}
            className={[
              'relative h-10 w-10 mx-auto rounded-xl flex items-center justify-center transition-all active:scale-90 cursor-pointer border',
              hasPRMedal
                ? 'bg-[var(--h-gold)] border-[var(--h-gold)] text-[#1a1308] shadow-sm'
                : set.completed
                  ? 'bg-[var(--h-done-accent)] border-[var(--h-done-accent)] text-[var(--h-accent-ink)]'
                  : 'bg-[var(--h-surface)] text-[var(--h-muted)] border-[var(--h-rule-strong)] hover:text-[var(--h-ink)] hover:border-[var(--h-ink)]/40',
            ].join(' ')}
          >
            {hasPRMedal ? (
              <LaurelMedalIcon className="w-5 h-5 animate-pr-stamp" />
            ) : (
              <Check className="w-5 h-5 stroke-[2.5]" />
            )}
            {justCompletedBurst && (
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 -right-2 w-5 h-5 text-[var(--h-gold)] animate-chisel-spark"
              >
                <path d="M12 2v4M18 6l-3 3M22 12h-4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>

        {/* Gleaming Personal Best / PR Wax-Seal Stamp Strip */}
        {hasPRMedal && prBadge && (
          <div
            data-pr-medal-badge="true"
            className="px-3 pb-2 pt-0.5 flex items-center justify-between gap-2 animate-pr-stamp"
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-[#1a1308]/30 bg-[var(--h-gold)] text-[#1a1308] font-sans text-[10px] font-extrabold uppercase tracking-wider shrink-0 animate-comic-stamp shadow-xs">
                <LaurelMedalIcon className="w-3 h-3 shrink-0" />
                {prBadge.shortLabel}
              </span>
              {prBadge.kinds.slice(1).map((extra) => (
                <span
                  key={extra}
                  className="px-1.5 py-0.5 rounded-full border border-[var(--h-gold-border)] bg-[var(--h-surface)] font-sans text-[10px] font-semibold text-[var(--h-gold)] shrink-0"
                >
                  +{EXTRA_KIND_LABEL[extra] ?? extra}
                </span>
              ))}
              <span className="font-mono text-[11px] font-semibold text-[var(--h-ink)] tabular-nums truncate">
                {prBadge.detailText}
              </span>
            </div>
            {prBadge.previousText && (
              <span className="font-mono text-[10px] text-[var(--h-muted)] tabular-nums shrink-0 hidden xs:inline sm:inline">
                {prBadge.previousText}
              </span>
            )}
          </div>
        )}
      </div>

      {validationHint && (
        <p className="px-3 pb-1.5 font-sans text-xs font-medium text-[var(--h-gold)]">
          {validationHint}
        </p>
      )}

      {menuOpen && (
        <div className="mx-2 mb-2 p-2 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule)] flex flex-wrap items-center justify-between gap-1.5 animate-fade-in">
          <div className="flex items-center gap-1.5">
            {(['normal', 'warmup', 'drop'] as SetType[]).map((type) => {
              const active = set.setType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    playForgeSound('click');
                    triggerForgeHaptic('tap');
                    onUpdate({ setType: type });
                    setMenuOpen(false);
                  }}
                  className={[
                    'px-2.5 py-1.5 rounded-lg font-sans text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]'
                      : 'bg-[var(--h-surface)] border border-[var(--h-rule)] text-[var(--h-ink)] hover:border-[var(--h-rule-strong)]',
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
                triggerForgeHaptic('remove');
                setMenuOpen(false);
                onDelete();
              }}
              aria-label="Remove set"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-sans text-xs font-medium text-[var(--h-muted)] hover:text-[var(--h-accent)] border border-[var(--h-rule)] bg-[var(--h-surface)] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
}
