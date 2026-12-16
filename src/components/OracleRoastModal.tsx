import { Check } from 'lucide-react';
import { Button } from './Button';
import { AspisShieldIcon, OlympianTorchIcon } from './HeraclesIcons';
import { HeraclesLogo } from './HeraclesLogo';
import { Modal } from './Modal';
import type { OracleRoast } from '../utils/oracleRoast';

interface OracleRoastModalProps {
  open: boolean;
  roast: OracleRoast | null;
  onClose: () => void;
  onProveItWrong?: (roast: OracleRoast) => void;
}

export function OracleRoastModal({
  open,
  roast,
  onClose,
  onProveItWrong,
}: OracleRoastModalProps) {
  if (!roast) return null;

  const isCleanVerdict = roast.tone === 'emerald';

  const accentBorder =
    roast.tone === 'crimson'
      ? 'bg-[var(--h-accent-soft)] border-[var(--h-accent-border)]'
      : isCleanVerdict
        ? 'bg-[var(--h-done-bg)] border-[var(--h-done-border)]'
        : 'bg-[var(--h-gold-bg)] border-[var(--h-gold-border)]';

  const badgeTone =
    roast.tone === 'crimson'
      ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]'
      : isCleanVerdict
        ? 'bg-[var(--h-done-accent)] text-[var(--h-done-ink)]'
        : 'bg-[var(--h-gold)] text-[#1a1308]';

  return (
    <Modal
      id="oracle-roast-modal"
      open={open}
      onClose={onClose}
      title="Oracle's Verdict"
      subtitle="Based on your Atlas & workout calendar"
      footer={
        isCleanVerdict ? (
          <Button
            id="oracle-roast-clean-close-btn"
            variant="secondary"
            sound="dismiss"
            fullWidth
            onClick={onClose}
          >
            <Check className="w-4 h-4 text-[var(--h-done-accent)]" />
            Carry On, Champion
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              id="oracle-roast-dismiss-btn"
              variant="secondary"
              sound="dismiss"
              className="flex-1"
              onClick={onClose}
            >
              Fair Enough
            </Button>
            {onProveItWrong && (
              <Button
                id="oracle-roast-forge-btn"
                variant="primary"
                shape="tabula"
                sound="forgeStart"
                className="flex-1"
                onClick={() => {
                  onClose();
                  onProveItWrong(roast);
                }}
              >
                <OlympianTorchIcon className="w-4 h-4" />
                Prove It Wrong
              </Button>
            )}
          </div>
        )
      }
    >
      <div className="space-y-3.5">
        <div className={`p-4 rounded-2xl border space-y-2.5 ${accentBorder}`}>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-sans text-[11px] font-bold ${badgeTone}`}
            >
              <AspisShieldIcon className="w-3 h-3 shrink-0" />
              {roast.badge}
            </span>
            <span className="font-mono text-[11px] font-medium text-[var(--h-muted)] tabular-nums">
              {roast.statPill}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-[22%] overflow-hidden border border-[var(--h-rule-strong)] shrink-0">
              <HeraclesLogo
                size={44}
                framed
                mood={
                  isCleanVerdict
                    ? 'nod'
                    : roast.tone === 'crimson'
                      ? 'clockIt'
                      : 'sideEye'
                }
              />
            </span>
            <h3 className="font-sans text-lg font-bold text-[var(--h-ink)] leading-snug">
              {roast.title}
            </h3>
          </div>

          <p className="font-sans text-sm text-[var(--h-ink-body)] leading-relaxed">
            {roast.roast}
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--h-surface)] border border-[var(--h-rule)] space-y-1">
          <span className="font-sans text-xs font-semibold text-[var(--h-gold)] block">
            Oracle Prescription
          </span>
          <p className="font-sans text-xs text-[var(--h-muted)] leading-relaxed">
            {roast.prescription}
          </p>
        </div>
      </div>
    </Modal>
  );
}
