import {
  Check,
  Crop,
  Move,
  RotateCcw,
  RotateCw,
  Shield,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { heraclesApi } from '../api/heraclesApi';
import {
  clampCropOffsets,
  getBaseCoverScale,
  paintCroppedAvatarCanvas,
  renderCroppedAvatarDataUrl,
} from '../utils/avatar';
import {
  MYTHIC_AI_ARCHETYPES,
  MYTHIC_FILTERS,
  MYTHIC_FRAMES,
  type MythicAiArchetype,
  type MythicFilterId,
  type MythicFrameId,
} from '../utils/mythicFilters';
import { Button } from './Button';
import { Modal } from './Modal';

interface AvatarCropModalProps {
  open: boolean;
  imageUrl: string | null;
  saving?: boolean;
  mythicAiConfigured?: boolean;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void | Promise<void>;
}

type StudioTab = 'crop' | 'mythos' | 'ai';

const STAGE_SIZE = 248;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;

export function AvatarCropModal({
  open,
  imageUrl,
  saving = false,
  mythicAiConfigured = false,
  onCancel,
  onConfirm,
}: AvatarCropModalProps) {
  const [studioTab, setStudioTab] = useState<StudioTab>('crop');
  const [natSize, setNatSize] = useState<{ w: number; h: number } | null>(null);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [dragging, setDragging] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Instant Greek Mythos filter & medallion frame state
  const [filterId, setFilterId] = useState<MythicFilterId>('none');
  const [frameId, setFrameId] = useState<MythicFrameId>('none');

  // Optional AI Olympian Armor forge state
  const [aiArchetype, setAiArchetype] = useState<MythicAiArchetype>('heracles');
  const [aiForgedUrl, setAiForgedUrl] = useState<string | null>(null);
  const [aiForging, setAiForging] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    mode: 'none' | 'pan' | 'pinch';
    startX: number;
    startY: number;
    startOffsetX: number;
    startOffsetY: number;
    startPinchDist: number;
    startZoom: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    startOffsetX: 0,
    startOffsetY: 0,
    startPinchDist: 1,
    startZoom: 1,
  });

  const activeImageUrl = aiForgedUrl ?? imageUrl;
  const usesStyledCanvas = filterId !== 'none' || frameId !== 'none';
  const busy = saving || aiForging;

  // Render live WYSIWYG Mythic filter + medallion frame preview directly onto canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const img = imgRef.current;
    if (!usesStyledCanvas || !canvas || !img || !natSize) return;

    try {
      paintCroppedAvatarCanvas(
        canvas,
        img,
        {
          offsetX: offset.x,
          offsetY: offset.y,
          zoom,
          rotationDeg,
          stageSize: STAGE_SIZE,
        },
        {
          filterId,
          frameId,
          outputSize: STAGE_SIZE,
        },
      );
    } catch {
      // Ignore transient image decode errors
    }
  }, [usesStyledCanvas, natSize, offset.x, offset.y, zoom, rotationDeg, filterId, frameId]);

  const applyClampedState = useCallback(
    (nextX: number, nextY: number, nextZoom: number, nextRot: number) => {
      const clampedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
      if (!natSize) {
        setZoom(clampedZoom);
        setOffset({ x: nextX, y: nextY });
        setRotationDeg(nextRot);
        return;
      }
      const clamped = clampCropOffsets(
        nextX,
        nextY,
        natSize.w,
        natSize.h,
        clampedZoom,
        nextRot,
        STAGE_SIZE,
      );
      setZoom(clampedZoom);
      setOffset({ x: clamped.offsetX, y: clamped.offsetY });
      setRotationDeg(nextRot);
    },
    [natSize],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!natSize || busy) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const pts = Array.from(activePointersRef.current.values());
    if (pts.length === 1) {
      setDragging(true);
      gestureRef.current = {
        mode: 'pan',
        startX: pts[0].x,
        startY: pts[0].y,
        startOffsetX: offset.x,
        startOffsetY: offset.y,
        startPinchDist: 1,
        startZoom: zoom,
      };
    } else if (pts.length >= 2) {
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const dist = Math.max(10, Math.hypot(dx, dy));
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      setDragging(true);
      gestureRef.current = {
        mode: 'pinch',
        startX: midX,
        startY: midY,
        startOffsetX: offset.x,
        startOffsetY: offset.y,
        startPinchDist: dist,
        startZoom: zoom,
      };
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!activePointersRef.current.has(e.pointerId) || !natSize) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const pts = Array.from(activePointersRef.current.values());
    const g = gestureRef.current;

    if (g.mode === 'pan' && pts.length === 1) {
      const dx = pts[0].x - g.startX;
      const dy = pts[0].y - g.startY;
      applyClampedState(
        g.startOffsetX + dx,
        g.startOffsetY + dy,
        zoom,
        rotationDeg,
      );
    } else if (pts.length >= 2) {
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const dist = Math.max(10, Math.hypot(dx, dy));
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;

      const scaleFactor = dist / Math.max(10, g.startPinchDist);
      const nextZoom = g.startZoom * scaleFactor;
      const panDx = midX - g.startX;
      const panDy = midY - g.startY;
      applyClampedState(
        g.startOffsetX + panDx,
        g.startOffsetY + panDy,
        nextZoom,
        rotationDeg,
      );
    }
  };

  const handlePointerUpOrCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    const pts = Array.from(activePointersRef.current.values());
    if (pts.length === 1) {
      gestureRef.current = {
        mode: 'pan',
        startX: pts[0].x,
        startY: pts[0].y,
        startOffsetX: offset.x,
        startOffsetY: offset.y,
        startPinchDist: 1,
        startZoom: zoom,
      };
    } else if (pts.length === 0) {
      gestureRef.current.mode = 'none';
      setDragging(false);
    }
  };

  const handleZoomSlider = (nextZoom: number) => {
    applyClampedState(offset.x, offset.y, nextZoom, rotationDeg);
  };

  const handleRotate = () => {
    const nextRot = (rotationDeg + 90) % 360;
    applyClampedState(offset.x, offset.y, zoom, nextRot);
  };

  const handleReset = () => {
    applyClampedState(0, 0, 1, 0);
  };

  const handleForgeAiArmor = async () => {
    const img = imgRef.current;
    if (!img || !natSize) return;
    setAiForging(true);
    setAiNotice(null);
    setLoadError(null);
    try {
      const croppedBase = renderCroppedAvatarDataUrl(
        img,
        {
          offsetX: offset.x,
          offsetY: offset.y,
          zoom,
          rotationDeg,
          stageSize: STAGE_SIZE,
        },
        { filterId: 'none', frameId: 'none', outputSize: 320 },
      );
      const res = await heraclesApi.forgeMythicAvatar({
        imageDataUrl: croppedBase,
        archetype: aiArchetype,
      });
      setAiForgedUrl(res.avatarDataUrl);
      setNatSize(null);
      setOffset({ x: 0, y: 0 });
      setZoom(1);
      setRotationDeg(0);
      setFilterId('none');
      setAiNotice(
        `Forged in Olympian armor (${res.remainingToday} AI forges remaining today).`,
      );
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'AI Olympian Armor forge failed. Try again or use Mythos filters.',
      );
    } finally {
      setAiForging(false);
    }
  };

  const handleRevertToSelfie = () => {
    setAiForgedUrl(null);
    setNatSize(null);
    setOffset({ x: 0, y: 0 });
    setZoom(1);
    setRotationDeg(0);
    setAiNotice(null);
  };

  const handleSave = () => {
    const img = imgRef.current;
    if (!img || !natSize) return;
    try {
      const dataUrl = renderCroppedAvatarDataUrl(
        img,
        {
          offsetX: offset.x,
          offsetY: offset.y,
          zoom,
          rotationDeg,
          stageSize: STAGE_SIZE,
        },
        { filterId, frameId, outputSize: 256 },
      );
      void onConfirm(dataUrl);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Could not crop selected photo.',
      );
    }
  };

  const baseScale = natSize
    ? getBaseCoverScale(natSize.w, natSize.h, rotationDeg, STAGE_SIZE)
    : 1;

  return (
    <Modal
      id="avatar-crop-modal"
      open={open}
      onClose={busy ? () => undefined : onCancel}
      title="Portrait Forge"
      subtitle="CROP // GREEK MYTHOS FILTERS & MEDALLIONS"
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            id="avatar-crop-cancel-btn"
            variant="secondary"
            size="md"
            fullWidth
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            id="avatar-crop-save-btn"
            variant="primary"
            size="md"
            fullWidth
            disabled={busy || !natSize || Boolean(loadError)}
            onClick={handleSave}
          >
            <Check className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Photo'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {loadError && (
          <div className="p-3 bg-[var(--h-danger-bg)] border border-[var(--h-danger-border)] font-mono text-[11px] text-[var(--h-danger-ink)]">
            {loadError}
          </div>
        )}

        {/* Interactive Circular Crop & Live Mythos Preview Stage */}
        <div className="flex flex-col items-center gap-2">
          <div
            id="avatar-crop-stage"
            role="application"
            aria-label="Drag or pinch to frame your profile photo"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{ width: STAGE_SIZE, height: STAGE_SIZE, touchAction: 'none' }}
            className={[
              'relative overflow-hidden bg-[#110D0E] border-2 border-[var(--h-rule-strong)] select-none',
              dragging ? 'cursor-grabbing' : 'cursor-grab',
            ].join(' ')}
          >
            {activeImageUrl && (
              <img
                ref={imgRef}
                src={activeImageUrl}
                alt="Crop preview"
                draggable={false}
                onLoad={(e) => {
                  const el = e.currentTarget;
                  setNatSize({
                    w: el.naturalWidth || el.width,
                    h: el.naturalHeight || el.height,
                  });
                  setLoadError(null);
                }}
                onError={() => {
                  setLoadError('Could not load this image file. Please try another photo.');
                }}
                style={
                  natSize
                    ? {
                        position: 'absolute',
                        left: '50%',
                        top: '50%',
                        width: natSize.w,
                        height: natSize.h,
                        maxWidth: 'none',
                        marginLeft: -natSize.w / 2,
                        marginTop: -natSize.h / 2,
                        transformOrigin: 'center center',
                        transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${baseScale * zoom}) rotate(${rotationDeg}deg)`,
                        opacity: usesStyledCanvas ? 0 : 1,
                      }
                    : { opacity: 0 }
                }
                className="pointer-events-none select-none will-change-transform"
              />
            )}

            {/* Live Styled Canvas Preview when Mythic Filter or Medallion Frame is active */}
            <canvas
              ref={previewCanvasRef}
              id="avatar-mythic-preview-canvas"
              width={STAGE_SIZE}
              height={STAGE_SIZE}
              className={[
                'pointer-events-none absolute inset-0 w-full h-full transition-opacity',
                usesStyledCanvas && natSize ? 'opacity-100' : 'opacity-0',
              ].join(' ')}
            />

            {/* Circular Spotlight Cutout Mask */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle closest-side, transparent 98.5%, rgba(12, 10, 11, 0.74) 100%)',
              }}
            />

            {/* Crisp Circular Guide Ring & Alignment Crosshairs */}
            <div
              aria-hidden="true"
              className={[
                'pointer-events-none absolute inset-0 rounded-full border-2 transition-colors',
                dragging ? 'border-[var(--h-accent)]' : 'border-white/85',
              ].join(' ')}
            >
              <span
                className={[
                  'absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/30 transition-opacity',
                  dragging ? 'opacity-100' : 'opacity-0',
                ].join(' ')}
              />
              <span
                className={[
                  'absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/30 transition-opacity',
                  dragging ? 'opacity-100' : 'opacity-0',
                ].join(' ')}
              />
            </div>

            {aiForging && (
              <div className="absolute inset-0 bg-[#110D0E]/80 flex flex-col items-center justify-center gap-2 text-center px-4">
                <Sparkles className="w-6 h-6 text-[var(--h-gold)] animate-pulse" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#F2ECE6]">
                  FORGING OLYMPIAN ARMOR...
                </span>
              </div>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--h-muted)]">
            <Move className="w-3 h-3 text-[var(--h-accent)]" />
            Drag to frame · Pinch or slide to zoom
          </span>
        </div>

        {/* Studio Mode Switcher (Crop / Mythos Filter / optional AI Armor) */}
        <div
          role="tablist"
          aria-label="Portrait editor mode"
          className={[
            'grid gap-1 p-1 border border-[var(--h-rule-strong)] bg-[var(--h-band)]',
            mythicAiConfigured ? 'grid-cols-3' : 'grid-cols-2',
          ].join(' ')}
        >
          <button
            id="avatar-studio-tab-crop"
            role="tab"
            type="button"
            aria-selected={studioTab === 'crop'}
            onClick={() => setStudioTab('crop')}
            className={[
              'min-h-10 px-2 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
              studioTab === 'crop'
                ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            <Crop className="w-3.5 h-3.5" />
            Crop
          </button>

          <button
            id="avatar-studio-tab-mythos"
            role="tab"
            type="button"
            aria-selected={studioTab === 'mythos'}
            onClick={() => setStudioTab('mythos')}
            className={[
              'min-h-10 px-2 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
              studioTab === 'mythos'
                ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            <Shield className="w-3.5 h-3.5" />
            Mythos
            {(filterId !== 'none' || frameId !== 'none') && (
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--h-gold)]" />
            )}
          </button>

          {mythicAiConfigured && (
            <button
              id="avatar-studio-tab-ai"
              role="tab"
              type="button"
              aria-selected={studioTab === 'ai'}
              onClick={() => setStudioTab('ai')}
              className={[
                'min-h-10 px-2 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
                studioTab === 'ai'
                  ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]'
                  : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
              ].join(' ')}
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Armor
            </button>
          )}
        </div>

        {/* Panel 1: Frame & Zoom */}
        {studioTab === 'crop' && (
          <div className="border border-[var(--h-rule)] bg-[var(--h-surface)] p-3.5 space-y-3">
            <div className="flex items-center gap-2.5">
              <button
                id="avatar-zoom-out-btn"
                type="button"
                disabled={busy || zoom <= MIN_ZOOM}
                onClick={() => handleZoomSlider(zoom - 0.25)}
                aria-label="Zoom out"
                className="h-10 w-10 border border-[var(--h-rule-strong)] bg-[var(--h-band)] flex items-center justify-center text-[var(--h-ink)] hover:border-[var(--h-accent)] active:scale-95 disabled:opacity-35 transition-all cursor-pointer shrink-0"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <div className="flex-1 flex flex-col gap-1">
                <div className="flex items-center justify-between font-mono text-[9.5px] font-bold uppercase tracking-wider text-[var(--h-muted)]">
                  <span>ZOOM</span>
                  <span className="text-[var(--h-ink)] tabular-nums">
                    {zoom.toFixed(2)}×
                  </span>
                </div>
                <input
                  id="avatar-zoom-slider"
                  type="range"
                  min={MIN_ZOOM}
                  max={MAX_ZOOM}
                  step={0.02}
                  value={zoom}
                  aria-label="Zoom profile photo"
                  onChange={(e) => handleZoomSlider(Number(e.target.value))}
                  className="w-full accent-[var(--h-accent)] cursor-pointer h-5"
                />
              </div>

              <button
                id="avatar-zoom-in-btn"
                type="button"
                disabled={busy || zoom >= MAX_ZOOM}
                onClick={() => handleZoomSlider(zoom + 0.25)}
                aria-label="Zoom in"
                className="h-10 w-10 border border-[var(--h-rule-strong)] bg-[var(--h-band)] flex items-center justify-center text-[var(--h-ink)] hover:border-[var(--h-accent)] active:scale-95 disabled:opacity-35 transition-all cursor-pointer shrink-0"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--h-rule-soft)]">
              <button
                id="avatar-rotate-btn"
                type="button"
                disabled={busy || !natSize}
                onClick={handleRotate}
                className="min-h-10 px-3 border border-[var(--h-rule-strong)] bg-[var(--h-band)] font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-ink)] hover:border-[var(--h-accent)] active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <RotateCw className="w-3.5 h-3.5 text-[var(--h-accent)]" />
                Rotate 90°
              </button>

              <button
                id="avatar-reset-crop-btn"
                type="button"
                disabled={
                  busy ||
                  (zoom === 1 &&
                    offset.x === 0 &&
                    offset.y === 0 &&
                    rotationDeg === 0)
                }
                onClick={handleReset}
                className="min-h-10 px-3 border border-[var(--h-rule-strong)] bg-[var(--h-band)] font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-ink)] hover:border-[var(--h-accent)] active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[var(--h-muted)]" />
                Reset Frame
              </button>
            </div>
          </div>
        )}

        {/* Panel 2: Instant On-Device Greek Mythos Portrait Filters & Medallion Frames */}
        {studioTab === 'mythos' && (
          <div className="border border-[var(--h-rule)] bg-[var(--h-surface)] p-3.5 space-y-3.5">
            <div className="space-y-2">
              <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
                01 // OLYMPIAN PORTRAIT GRADE
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {MYTHIC_FILTERS.map((preset) => {
                  const active = filterId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      id={`mythic-filter-${preset.id}`}
                      type="button"
                      aria-pressed={active}
                      disabled={busy}
                      onClick={() => setFilterId(preset.id)}
                      className={[
                        'min-h-12 px-2 py-2 border text-left transition-all active:scale-95 cursor-pointer',
                        active
                          ? 'bg-[var(--h-accent-soft)] border-[var(--h-accent)] text-[var(--h-ink)]'
                          : 'bg-[var(--h-band)] border-[var(--h-rule-strong)] text-[var(--h-ink)] hover:border-[var(--h-ink)]',
                      ].join(' ')}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-condensed text-xs font-extrabold uppercase tracking-wider truncate">
                          {preset.label}
                        </span>
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/30 shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${preset.swatchA} 50%, ${preset.swatchB} 50%)`,
                          }}
                        />
                      </div>
                      <span className="font-mono text-[8.5px] uppercase text-[var(--h-muted)] block truncate mt-0.5">
                        {preset.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--h-rule-soft)]">
              <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[var(--h-gold)] block">
                02 // CHAMPION MEDALLION FRAME
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {MYTHIC_FRAMES.map((frame) => {
                  const active = frameId === frame.id;
                  return (
                    <button
                      key={frame.id}
                      id={`mythic-frame-${frame.id}`}
                      type="button"
                      aria-pressed={active}
                      disabled={busy}
                      onClick={() => setFrameId(frame.id)}
                      className={[
                        'min-h-11 px-2.5 py-2 border text-left flex items-center justify-between gap-1.5 transition-all active:scale-95 cursor-pointer',
                        active
                          ? 'bg-[var(--h-gold-bg)] border-[var(--h-gold)] text-[var(--h-ink)]'
                          : 'bg-[var(--h-band)] border-[var(--h-rule-strong)] text-[var(--h-ink)] hover:border-[var(--h-ink)]',
                      ].join(' ')}
                    >
                      <div className="min-w-0">
                        <span className="font-condensed text-xs font-extrabold uppercase tracking-wider block leading-tight truncate">
                          {frame.label}
                        </span>
                        <span className="font-mono text-[8.5px] uppercase text-[var(--h-muted)] block truncate">
                          {frame.subtitle}
                        </span>
                      </div>
                      {active && (
                        <Check className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Panel 3: Generative AI Olympian Armor Portrait (active when GEMINI_API_KEY is configured) */}
        {studioTab === 'ai' && mythicAiConfigured && (
          <div className="border border-[var(--h-rule)] bg-[var(--h-surface)] p-3.5 space-y-3">
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[var(--h-gold)] block">
              CHOOSE OLYMPIAN ARMOR ARCHETYPE
            </span>

            <div className="grid grid-cols-2 gap-1.5">
              {MYTHIC_AI_ARCHETYPES.map((arch) => {
                const active = aiArchetype === arch.id;
                return (
                  <button
                    key={arch.id}
                    id={`mythic-ai-${arch.id}`}
                    type="button"
                    aria-pressed={active}
                    disabled={busy}
                    onClick={() => setAiArchetype(arch.id)}
                    className={[
                      'min-h-12 px-2.5 py-2 border text-left transition-all active:scale-95 cursor-pointer',
                      active
                        ? 'bg-[var(--h-accent-soft)] border-[var(--h-accent)] text-[var(--h-ink)]'
                        : 'bg-[var(--h-band)] border-[var(--h-rule-strong)] text-[var(--h-ink)] hover:border-[var(--h-ink)]',
                    ].join(' ')}
                  >
                    <span className="font-condensed text-xs font-extrabold uppercase tracking-wider block truncate">
                      {arch.label}
                    </span>
                    <span className="font-mono text-[8.5px] uppercase text-[var(--h-muted)] block truncate mt-0.5">
                      {arch.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <Button
                id="forge-ai-armor-btn"
                variant="primary"
                size="md"
                fullWidth
                disabled={busy || !natSize}
                onClick={() => void handleForgeAiArmor()}
              >
                <Sparkles className="w-4 h-4" />
                {aiForging ? 'Forging Armor...' : 'Forge in Olympian Armor'}
              </Button>
              {aiForgedUrl && (
                <Button
                  id="revert-ai-armor-btn"
                  variant="secondary"
                  size="md"
                  disabled={busy}
                  onClick={handleRevertToSelfie}
                >
                  Revert
                </Button>
              )}
            </div>

            {aiNotice && (
              <p className="font-mono text-[10px] font-bold text-[var(--h-done-accent)]">
                {aiNotice}
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
