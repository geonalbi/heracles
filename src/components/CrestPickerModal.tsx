import { Check, CheckCircle2, RefreshCw, Smartphone } from 'lucide-react';
import {
  CREST_PALETTES,
  CREST_SHAPES,
  formatCrestId,
  getCrestPaletteMeta,
  getCrestShapeMeta,
  isUrlArmedWithCrest,
  setActiveCrest,
  useActiveCrest,
  type CrestPalette,
  type CrestShape,
} from '../utils/crest';
import { playForgeSound } from '../utils/forgeAudio';
import { Button } from './Button';
import { HeraclesLogo } from './HeraclesLogo';
import { Modal } from './Modal';

interface CrestPickerModalProps {
  open: boolean;
  onClose: () => void;
}

export function CrestPickerModal({ open, onClose }: CrestPickerModalProps) {
  const crest = useActiveCrest();
  const shapeMeta = getCrestShapeMeta(crest.shape);
  const paletteMeta = getCrestPaletteMeta(crest.palette);
  const crestId = formatCrestId(crest);
  const urlArmed = isUrlArmedWithCrest(crest);

  const handleSelectShape = (shape: CrestShape) => {
    playForgeSound('ironTap');
    setActiveCrest({ ...crest, shape });
  };

  const handleSelectPalette = (palette: CrestPalette) => {
    playForgeSound('click');
    setActiveCrest({ ...crest, palette });
  };

  const handleArmForHomeScreen = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('crest', crestId);
    window.location.assign(url.toString());
  };

  return (
    <Modal
      id="crest-picker-modal"
      open={open}
      onClose={onClose}
      title="Crest & App Icon"
      subtitle="OPTICALLY CENTERED // 4 EMBLEMS × 4 COLORWAYS"
      footer={
        <Button fullWidth variant="secondary" sound="dismiss" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Live iOS / Android Home Screen Squircle Preview */}
        <div className="border border-[var(--h-rule-strong)] bg-[#191517] px-4 py-5 flex flex-col items-center justify-center gap-2.5">
          <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#a59a94]">
            HOME SCREEN PREVIEW
          </span>

          <div className="flex flex-col items-center gap-1.5">
            <div className="w-[74px] h-[74px] rounded-[22.5%] overflow-hidden shadow-xl shadow-black/50 ring-1 ring-white/15">
              <HeraclesLogo
                size={74}
                shape={crest.shape}
                palette={crest.palette}
                framed
              />
            </div>
            <span className="font-sans text-[11px] font-medium text-[#f2ece6] tracking-tight">
              HERACLES
            </span>
          </div>

          <p className="font-mono text-[10px] uppercase tracking-wider text-[#d4a34a] font-bold">
            {shapeMeta.label} · {paletteMeta.label}
          </p>
        </div>

        {/* 1. Emblem Shape Picker */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)]">
              01 // EMBLEM SHAPE
            </span>
            <span className="font-mono text-[10px] text-[var(--h-muted)] uppercase">
              {shapeMeta.subtitle}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {CREST_SHAPES.map((item) => {
              const active = crest.shape === item.id;
              return (
                <button
                  key={item.id}
                  id={`crest-shape-${item.id}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectShape(item.id)}
                  className={[
                    'min-h-14 px-3 py-2.5 border text-left flex items-center gap-2.5 transition-all active:scale-[0.98] cursor-pointer',
                    active
                      ? 'bg-[var(--h-accent-soft)] border-[var(--h-accent)] text-[var(--h-ink)]'
                      : 'bg-[var(--h-surface)] border-[var(--h-rule-strong)] text-[var(--h-ink)] hover:border-[var(--h-ink)]',
                  ].join(' ')}
                >
                  <div className="w-9 h-9 rounded-[22%] overflow-hidden border border-black/15 shrink-0">
                    <HeraclesLogo
                      size={36}
                      shape={item.id}
                      palette={crest.palette}
                      framed
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="font-condensed text-sm font-extrabold uppercase tracking-wider block leading-tight truncate">
                      {item.label}
                    </span>
                    <span className="font-mono text-[9px] uppercase text-[var(--h-muted)] block truncate mt-0.5">
                      {item.subtitle}
                    </span>
                  </div>
                  {active && (
                    <Check className="w-4 h-4 text-[var(--h-accent)] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Colorway Picker */}
        <section className="space-y-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
            02 // ICON COLORWAY
          </span>

          <div className="grid grid-cols-2 gap-2">
            {CREST_PALETTES.map((pal) => {
              const active = crest.palette === pal.id;
              return (
                <button
                  key={pal.id}
                  id={`crest-palette-${pal.id}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectPalette(pal.id)}
                  className={[
                    'min-h-12 px-3 py-2 border text-left flex items-center justify-between gap-2 transition-all active:scale-[0.98] cursor-pointer',
                    active
                      ? 'bg-[var(--h-accent-soft)] border-[var(--h-accent)] text-[var(--h-ink)]'
                      : 'bg-[var(--h-surface)] border-[var(--h-rule-strong)] text-[var(--h-ink)] hover:border-[var(--h-ink)]',
                  ].join(' ')}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-6 h-6 border border-black/25 relative shrink-0"
                      style={{ backgroundColor: pal.bg }}
                    >
                      <span
                        className="absolute inset-x-1 top-1 h-1.5"
                        style={{ backgroundColor: pal.primary }}
                      />
                      <span
                        className="absolute right-1 bottom-1 w-2 h-2"
                        style={{ backgroundColor: pal.accent }}
                      />
                    </span>
                    <span className="font-condensed text-sm font-extrabold uppercase tracking-wider truncate">
                      {pal.label}
                    </span>
                  </div>
                  {active && (
                    <Check className="w-4 h-4 text-[var(--h-accent)] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. iPhone / Android Home Screen Shortcut Helper */}
        <section className="border border-[var(--h-rule-strong)] bg-[var(--h-band)] p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[var(--h-accent)] shrink-0" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-ink)]">
                PIN TO HOME SCREEN
              </span>
            </div>
            {urlArmed && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[var(--h-done-bg)] border border-[var(--h-done-border)] font-mono text-[9px] font-extrabold uppercase text-[var(--h-done-accent)] shrink-0">
                <CheckCircle2 className="w-3 h-3" />
                READY
              </span>
            )}
          </div>

          <p className="font-mono text-[10.5px] leading-relaxed text-[var(--h-muted)]">
            {urlArmed
              ? 'This tab is armed with your chosen icon. Tap Safari Share → Add to Home Screen (iOS) or Chrome Menu → Add to Home Screen (Android) now.'
              : 'Your in-app logo updates immediately. To pin this exact icon to your iPhone or Android Home Screen, arm the page first and then tap Add to Home Screen.'}
          </p>

          {!urlArmed && (
            <Button
              id="arm-home-icon-btn"
              variant="primary"
              size="md"
              sound="seal"
              fullWidth
              onClick={handleArmForHomeScreen}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Arm Icon for Home Screen
            </Button>
          )}
        </section>
      </div>
    </Modal>
  );
}
