import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { playForgeSound } from '../../utils/forgeAudio';
import { calculateBarbellPlates } from '../../utils/prHunter';
import { formatWeight } from '../../utils/workoutMath';

interface PlateCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  initialWeightKg: number;
  exerciseName?: string;
}

const BAR_WEIGHT_OPTIONS = [
  { kg: 20, label: '20 KG OLY' },
  { kg: 15, label: '15 KG BAR' },
  { kg: 10, label: '10 KG EZ' },
  { kg: 0, label: '0 KG SLEEVE' },
] as const;

export function PlateCalculatorModal({
  open,
  onClose,
  initialWeightKg,
  exerciseName,
}: PlateCalculatorModalProps) {
  const [targetKg, setTargetKg] = useState(() =>
    initialWeightKg > 0 ? initialWeightKg : 60,
  );
  const [barKg, setBarKg] = useState<number>(20);
  const [include25Kg, setInclude25Kg] = useState(false);

  const breakdown = calculateBarbellPlates(targetKg, barKg, include25Kg);

  const adjustWeight = (delta: number) => {
    playForgeSound('addPlate');
    setTargetKg((prev) => Math.max(0, Math.min(500, Math.round((prev + delta) * 100) / 100)));
  };

  return (
    <Modal
      id="plate-calculator-modal"
      open={open}
      onClose={onClose}
      title="Barbell Plate Loader"
      subtitle={
        exerciseName
          ? `PER-SIDE IRON // ${exerciseName.toUpperCase()}`
          : 'OLYMPIC METRIC PLATE BREAKDOWN'
      }
      footer={
        <Button fullWidth variant="secondary" sound="dismiss" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-4">
        {/* Target Weight Control */}
        <div className="border border-[var(--h-rule-strong)] bg-[var(--h-surface)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)]">
              TARGET LOAD (KG)
            </span>
            <span className="font-mono text-[10px] font-bold uppercase text-[var(--h-gold)] tabular-nums">
              {formatWeight(breakdown.perSideKg)} KG / SIDE
            </span>
          </div>

          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => adjustWeight(-5)}
              className="h-10 px-2.5 border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-accent)] font-mono text-xs font-extrabold text-[var(--h-ink)] active:scale-95 transition-all cursor-pointer"
            >
              -5
            </button>
            <button
              type="button"
              onClick={() => adjustWeight(-2.5)}
              aria-label="Subtract 2.5 kg"
              className="h-10 w-10 border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-accent)] flex items-center justify-center text-[var(--h-ink)] active:scale-95 transition-all cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>

            <input
              id="plate-calc-weight-input"
              type="number"
              inputMode="decimal"
              step="1.25"
              min="0"
              max="500"
              value={targetKg}
              onChange={(e) => {
                const parsed = Number.parseFloat(e.target.value);
                setTargetKg(Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
              }}
              aria-label="Target barbell load in kilograms"
              className="w-24 h-12 text-center bg-[var(--h-input)] border-2 border-[var(--h-accent)] font-condensed text-3xl font-extrabold text-[var(--h-ink)] tabular-nums focus:outline-none"
            />

            <button
              type="button"
              onClick={() => adjustWeight(2.5)}
              aria-label="Add 2.5 kg"
              className="h-10 w-10 border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-accent)] flex items-center justify-center text-[var(--h-ink)] active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => adjustWeight(5)}
              className="h-10 px-2.5 border border-[var(--h-rule-strong)] bg-[var(--h-band)] hover:border-[var(--h-accent)] font-mono text-xs font-extrabold text-[var(--h-ink)] active:scale-95 transition-all cursor-pointer"
            >
              +5
            </button>
          </div>

          {/* Bar Weight Selector */}
          <div className="grid grid-cols-4 gap-1 pt-1">
            {BAR_WEIGHT_OPTIONS.map((opt) => {
              const active = barKg === opt.kg;
              return (
                <button
                  key={opt.kg}
                  type="button"
                  onClick={() => {
                    playForgeSound('click');
                    setBarKg(opt.kg);
                  }}
                  className={[
                    'py-2 px-1 border font-mono text-[9px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer',
                    active
                      ? 'bg-[var(--h-ink)] border-[var(--h-ink)] text-[var(--h-canvas)]'
                      : 'bg-[var(--h-band)] border-[var(--h-rule)] text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={include25Kg}
            onClick={() => {
              playForgeSound('click');
              setInclude25Kg((prev) => !prev);
            }}
            className={[
              'w-full py-1.5 px-2.5 border font-mono text-[9.5px] font-extrabold uppercase tracking-wider flex items-center justify-between transition-colors cursor-pointer',
              include25Kg
                ? 'bg-[var(--h-accent-soft)] border-[var(--h-accent)] text-[var(--h-accent)]'
                : 'bg-[var(--h-band)] border-[var(--h-rule)] text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            <span>COMPETITION 25 KG RED PLATES</span>
            <span>{include25Kg ? 'ON' : 'OFF (MAX 20 KG)'}</span>
          </button>
        </div>

        {/* Visual Olympic Barbell Sleeve Diagram */}
        <div className="border border-[var(--h-rule)] bg-[var(--h-band)] p-4 space-y-3">
          <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-wider text-[var(--h-muted)]">
            <span>ONE SIDE OF BAR</span>
            <span className="font-bold text-[var(--h-ink)] tabular-nums">
              LOADED: {formatWeight(breakdown.achievableWeightKg)} KG
            </span>
          </div>

          <div className="h-28 flex items-center justify-center overflow-x-auto no-scrollbar py-2">
            <div className="inline-flex items-center">
              {/* Bar Shaft */}
              <div className="h-3.5 w-10 bg-[var(--h-muted)] border-y border-black/30 shrink-0" />
              {/* Collar */}
              <div className="h-8 w-2.5 bg-[var(--h-ink)] border border-black/40 shrink-0 mr-0.5" />

              {breakdown.platesPerSide.length === 0 ? (
                <div className="px-4 py-1.5 border border-dashed border-[var(--h-rule-strong)] font-mono text-[10px] font-bold uppercase text-[var(--h-muted)]">
                  EMPTY BAR ({barKg} KG)
                </div>
              ) : (
                <div className="inline-flex items-center gap-[3px] h-24">
                  {breakdown.platesPerSide.map((plate, idx) => (
                    <div
                      key={`${plate.weightKg}-${idx}`}
                      style={{
                        height: `${plate.heightPct}%`,
                        width: `${Math.max(plate.widthPx + 6, 22)}px`,
                        backgroundColor: plate.color,
                        color: plate.textColor,
                      }}
                      className="border border-black/35 flex items-center justify-center font-mono text-[9px] font-extrabold shadow-sm shrink-0"
                    >
                      <span className="-rotate-90 whitespace-nowrap leading-none">
                        {plate.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Sleeve Tip */}
              <div className="h-3 w-7 bg-[var(--h-muted)] border-y border-r border-black/30 shrink-0 ml-0.5" />
            </div>
          </div>

          {/* Exact Plate Checklist */}
          {breakdown.groupedCounts.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 border-t border-[var(--h-rule-soft)]">
              {breakdown.groupedCounts.map(({ plate, count }) => (
                <span
                  key={plate.weightKg}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[10.5px] font-extrabold text-[var(--h-ink)] tabular-nums"
                >
                  <span
                    className="h-2.5 w-2.5 border border-black/30 shrink-0"
                    style={{ backgroundColor: plate.color }}
                  />
                  {count}× {plate.label} kg
                </span>
              ))}
            </div>
          )}

          {breakdown.remainderKg > 0.01 && (
            <p className="text-center font-mono text-[10px] text-[var(--h-gold)] font-bold">
              Nearest Olympic plate match is {formatWeight(breakdown.achievableWeightKg)} kg
              ({formatWeight(breakdown.remainderKg)} kg short of {formatWeight(targetKg)} kg).
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
