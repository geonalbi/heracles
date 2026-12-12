import {
  Bell,
  BellOff,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import type { RestTimerState } from '../../types/fitness';
import { playForgeSound, primeHourglassChime } from '../../utils/forgeAudio';
import { formatTimerSeconds } from '../../utils/workoutMath';
import { REST_PRESETS_SEC } from './useRestTimer';

interface RestTimerSheetProps {
  open: boolean;
  onClose: () => void;
  timer: RestTimerState;
  onStart: (seconds?: number) => void;
  onSelectPreset: (seconds: number) => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onSkip: () => void;
  onAdjust: (deltaSec: number) => void;
  onToggleMute: () => void;
}

export function RestTimerSheet({
  open,
  onClose,
  timer,
  onStart,
  onSelectPreset,
  onPause,
  onResume,
  onReset,
  onSkip,
  onAdjust,
  onToggleMute,
}: RestTimerSheetProps) {
  const progress =
    timer.durationSec > 0
      ? Math.max(0, Math.min(1, timer.remainingSec / timer.durationSec))
      : 0;

  const isCompleted = timer.status === 'completed';
  const isRunning = timer.status === 'running';
  const isPaused = timer.status === 'paused';

  const handleTestBell = () => {
    primeHourglassChime();
    playForgeSound('hourglassChime', { force: true });
  };

  return (
    <Modal
      id="rest-timer-modal"
      open={open}
      onClose={onClose}
      title="Recovery Hourglass"
      subtitle="COMMAND YOUR BREATH BETWEEN TRIALS"
    >
      <div className="space-y-4">
        {isCompleted && (
          <div className="px-3.5 py-2.5 bg-[var(--h-done-bg)] border-l-4 border-l-[var(--h-done-accent)] border-y border-r border-[var(--h-done-border)] flex items-center gap-2.5 font-mono text-xs font-bold uppercase text-[var(--h-done-text)]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>RECOVERY COMPLETE — RETURN TO THE IRON</span>
          </div>
        )}

        {/* Chronograph Readout Slab */}
        <div className="border border-[var(--h-rule)] bg-[var(--h-surface)] p-5 text-center space-y-4">
          <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-[var(--h-muted)]">
            <span className="truncate">
              STATUS:{' '}
              <strong className="text-[var(--h-ink)]">
                {isRunning
                  ? 'RECOVERING'
                  : isPaused
                    ? 'PAUSED'
                    : isCompleted
                      ? 'READY'
                      : 'STANDBY'}
              </strong>
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                id="rest-timer-test-chime-btn"
                type="button"
                onClick={handleTestBell}
                title="Ring bronze temple bell"
                aria-label="Test completion chime"
                className="min-h-9 inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--h-rule-strong)] bg-[var(--h-band)] text-[10px] font-bold text-[var(--h-ink)] hover:border-[var(--h-accent)] hover:text-[var(--h-accent)] active:scale-95 transition-all cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[var(--h-gold)]" />
                TEST
              </button>
              <button
                id="rest-timer-mute-btn"
                type="button"
                onClick={onToggleMute}
                className="min-h-9 inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[var(--h-rule-strong)] bg-[var(--h-canvas)] text-[10px] font-bold text-[var(--h-ink)] hover:border-[var(--h-accent)] active:scale-95 transition-all cursor-pointer"
                aria-label={timer.muted ? 'Unmute completion chime' : 'Mute completion chime'}
              >
                {timer.muted ? (
                  <>
                    <BellOff className="w-3.5 h-3.5 text-[var(--h-muted)]" />
                    MUTED
                  </>
                ) : (
                  <>
                    <Bell className="w-3.5 h-3.5 text-[var(--h-accent)]" />
                    CHIME ON
                  </>
                )}
              </button>
            </div>
          </div>

          <div
            id="rest-timer-display"
            className={[
              'font-condensed text-7xl font-extrabold tracking-tight tabular-nums leading-none py-1',
              isCompleted ? 'text-[var(--h-done-accent)]' : 'text-[var(--h-ink)]',
            ].join(' ')}
          >
            {formatTimerSeconds(timer.remainingSec)}
          </div>

          <div className="h-2.5 w-full hatch-rest border border-[var(--h-rule)]">
            <div
              className={[
                'h-full transition-all duration-200',
                isCompleted ? 'bg-[var(--h-done-accent)]' : 'bg-[var(--h-accent)]',
              ].join(' ')}
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>

          <div className="flex items-center justify-center gap-3 pt-1">
            <Button
              variant="secondary"
              size="md"
              sound="none"
              onClick={() => onAdjust(-15)}
              aria-label="Subtract 15 seconds"
            >
              -15S
            </Button>
            <span className="font-mono text-[11px] text-[var(--h-muted)] tabular-nums">
              TARGET {formatTimerSeconds(timer.durationSec)}
            </span>
            <Button
              variant="secondary"
              size="md"
              sound="none"
              onClick={() => onAdjust(15)}
              aria-label="Add 15 seconds"
            >
              +15S
            </Button>
          </div>
        </div>

        <div>
          <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-muted)] mb-2">
            TRIAL INTERVALS
          </span>
          <div className="grid grid-cols-4 border border-[var(--h-rule-strong)] divide-x divide-[var(--h-rule-strong)]">
            {REST_PRESETS_SEC.map((sec) => {
              const active = timer.durationSec === sec && timer.status !== 'idle';
              return (
                <button
                  key={sec}
                  id={`rest-preset-${sec}s`}
                  type="button"
                  onClick={() => onSelectPreset(sec)}
                  className={[
                    'h-11 font-mono text-xs font-extrabold tabular-nums transition-colors cursor-pointer',
                    active
                      ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]'
                      : 'bg-[var(--h-surface)] text-[var(--h-ink)] hover:bg-[var(--h-band)]',
                  ].join(' ')}
                >
                  {sec}S
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {isRunning ? (
            <Button
              id="rest-timer-pause-btn"
              variant="primary"
              sound="none"
              onClick={onPause}
              className="col-span-3"
              size="lg"
            >
              <Pause className="w-4 h-4" />
              Pause
            </Button>
          ) : isPaused ? (
            <Button
              id="rest-timer-resume-btn"
              variant="primary"
              sound="none"
              onClick={onResume}
              className="col-span-3"
              size="lg"
            >
              <Play className="w-4 h-4" />
              Resume
            </Button>
          ) : (
            <Button
              id="rest-timer-start-btn"
              variant="primary"
              sound="none"
              onClick={() => onStart(timer.durationSec)}
              className="col-span-3"
              size="lg"
            >
              <Play className="w-4 h-4" />
              {isCompleted ? `Restart (${timer.durationSec}s)` : `Start ${timer.durationSec}s`}
            </Button>
          )}

          <Button
            id="rest-timer-reset-btn"
            variant="secondary"
            sound="none"
            onClick={onReset}
            className="col-span-1"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </Button>
          <Button
            id="rest-timer-skip-btn"
            variant="secondary"
            sound="none"
            onClick={() => {
              onSkip();
              onClose();
            }}
            className="col-span-2"
          >
            <SkipForward className="w-4 h-4" />
            Skip Rest
          </Button>
        </div>
      </div>
    </Modal>
  );
}
