import {
  Check,
  Move,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  useCallback,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  clampCropOffsets,
  getBaseCoverScale,
  renderCroppedAvatarDataUrl,
} from '../utils/avatar';
import { Button } from './Button';
import { Modal } from './Modal';

interface AvatarCropModalProps {
  open: boolean;
  imageUrl: string | null;
  saving?: boolean;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void | Promise<void>;
}

const STAGE_SIZE = 260;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;

export function AvatarCropModal({
  open,
  imageUrl,
  saving = false,
  onCancel,
  onConfirm,
}: AvatarCropModalProps) {
  const [natSize, setNatSize] = useState<{ w: number; h: number } | null>(null);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [dragging, setDragging] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const imgRef = useRef<HTMLImageElement | null>(null);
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
    if (!natSize || saving) return;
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
      // Seamlessly fall back to 1-finger pan after lifting one pinch finger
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

  const handleSave = () => {
    const img = imgRef.current;
    if (!img || !natSize) return;
    try {
      const dataUrl = renderCroppedAvatarDataUrl(img, {
        offsetX: offset.x,
        offsetY: offset.y,
        zoom,
        rotationDeg,
        stageSize: STAGE_SIZE,
      });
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
      onClose={saving ? () => undefined : onCancel}
      title="Crop Profile Photo"
      subtitle="DRAG TO FRAME // PINCH OR SLIDE TO ZOOM"
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            id="avatar-crop-cancel-btn"
            variant="secondary"
            size="md"
            fullWidth
            disabled={saving}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            id="avatar-crop-save-btn"
            variant="primary"
            size="md"
            fullWidth
            disabled={saving || !natSize || Boolean(loadError)}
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

        {/* Interactive Circular Crop Stage */}
        <div className="flex flex-col items-center gap-2.5">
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
            {imageUrl && (
              <img
                ref={imgRef}
                src={imageUrl}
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
                      }
                    : { opacity: 0 }
                }
                className="pointer-events-none select-none will-change-transform"
              />
            )}

            {/* Circular Spotlight Cutout Mask */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle closest-side, transparent 98.5%, rgba(12, 10, 11, 0.72) 100%)',
              }}
            />

            {/* Crisp Circular Guide Ring & Subtle Alignment Crosshairs */}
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
          </div>

          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--h-muted)]">
            <Move className="w-3 h-3 text-[var(--h-accent)]" />
            Drag to position · Pinch or use slider to zoom
          </span>
        </div>

        {/* Zoom & Rotate Controls */}
        <div className="border border-[var(--h-rule)] bg-[var(--h-surface)] p-3.5 space-y-3">
          <div className="flex items-center gap-2.5">
            <button
              id="avatar-zoom-out-btn"
              type="button"
              disabled={saving || zoom <= MIN_ZOOM}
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
              disabled={saving || zoom >= MAX_ZOOM}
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
              disabled={saving || !natSize}
              onClick={handleRotate}
              className="min-h-10 px-3 border border-[var(--h-rule-strong)] bg-[var(--h-band)] font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-ink)] hover:border-[var(--h-accent)] active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <RotateCw className="w-3.5 h-3.5 text-[var(--h-accent)]" />
              Rotate 90°
            </button>

            <button
              id="avatar-reset-crop-btn"
              type="button"
              disabled={saving || (zoom === 1 && offset.x === 0 && offset.y === 0 && rotationDeg === 0)}
              onClick={handleReset}
              className="min-h-10 px-3 border border-[var(--h-rule-strong)] bg-[var(--h-band)] font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-ink)] hover:border-[var(--h-accent)] active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[var(--h-muted)]" />
              Reset Frame
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
