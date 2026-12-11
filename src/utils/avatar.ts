import {
  applyMythicFilterToCanvas,
  drawMythicFrameOverlay,
  type MythicFilterId,
  type MythicFrameId,
} from './mythicFilters';

export function getDisplayInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'H').slice(0, 2).toUpperCase();
}

export interface AvatarCropTransform {
  offsetX: number;
  offsetY: number;
  zoom: number;
  rotationDeg: number;
  stageSize: number;
}

export function getOrientedDimensions(
  natW: number,
  natH: number,
  rotationDeg: number,
): { effW: number; effH: number } {
  const normalized = ((rotationDeg % 360) + 360) % 360;
  if (normalized === 90 || normalized === 270) {
    return { effW: natH, effH: natW };
  }
  return { effW: natW, effH: natH };
}

export function getBaseCoverScale(
  natW: number,
  natH: number,
  rotationDeg: number,
  stageSize: number,
): number {
  const { effW, effH } = getOrientedDimensions(natW, natH, rotationDeg);
  if (effW <= 0 || effH <= 0) return 1;
  return Math.max(stageSize / effW, stageSize / effH);
}

export function clampCropOffsets(
  offsetX: number,
  offsetY: number,
  natW: number,
  natH: number,
  zoom: number,
  rotationDeg: number,
  stageSize: number,
): { offsetX: number; offsetY: number } {
  const { effW, effH } = getOrientedDimensions(natW, natH, rotationDeg);
  const baseScale = getBaseCoverScale(natW, natH, rotationDeg, stageSize);
  const dispW = effW * baseScale * zoom;
  const dispH = effH * baseScale * zoom;
  const maxX = Math.max(0, (dispW - stageSize) / 2);
  const maxY = Math.max(0, (dispH - stageSize) / 2);

  return {
    offsetX: Math.max(-maxX, Math.min(maxX, offsetX)),
    offsetY: Math.max(-maxY, Math.min(maxY, offsetY)),
  };
}

export function paintCroppedAvatarCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  crop: AvatarCropTransform,
  options?: {
    filterId?: MythicFilterId;
    frameId?: MythicFrameId;
    outputSize?: number;
  },
): void {
  const outputSize = options?.outputSize ?? 256;
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (natW <= 0 || natH <= 0) {
    throw new Error('Could not read image dimensions.');
  }

  if (canvas.width !== outputSize) canvas.width = outputSize;
  if (canvas.height !== outputSize) canvas.height = outputSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas is unavailable in this browser.');
  }

  const baseScale = getBaseCoverScale(natW, natH, crop.rotationDeg, crop.stageSize);
  const clamped = clampCropOffsets(
    crop.offsetX,
    crop.offsetY,
    natW,
    natH,
    crop.zoom,
    crop.rotationDeg,
    crop.stageSize,
  );
  const ratio = outputSize / crop.stageSize;
  const totalScale = baseScale * crop.zoom * ratio;

  ctx.fillStyle = '#110D0E';
  ctx.fillRect(0, 0, outputSize, outputSize);

  ctx.save();
  ctx.translate(
    outputSize / 2 + clamped.offsetX * ratio,
    outputSize / 2 + clamped.offsetY * ratio,
  );
  ctx.scale(totalScale, totalScale);
  ctx.rotate((crop.rotationDeg * Math.PI) / 180);
  ctx.drawImage(img, -natW / 2, -natH / 2, natW, natH);
  ctx.restore();

  if (options?.filterId && options.filterId !== 'none') {
    applyMythicFilterToCanvas(ctx, outputSize, options.filterId);
  }
  if (options?.frameId && options.frameId !== 'none') {
    drawMythicFrameOverlay(ctx, outputSize, options.frameId);
  }
}

/**
 * Renders the exact user-cropped viewport (pan, zoom, 90-degree rotation) plus optional
 * Greek Mythos filter & medallion frame into a crisp 256x256 JPEG data URI.
 */
export function renderCroppedAvatarDataUrl(
  img: HTMLImageElement,
  crop: AvatarCropTransform,
  options?: {
    filterId?: MythicFilterId;
    frameId?: MythicFrameId;
    outputSize?: number;
  },
): string {
  const canvas = document.createElement('canvas');
  paintCroppedAvatarCanvas(canvas, img, crop, options);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  if (dataUrl.length > 175_000) {
    return canvas.toDataURL('image/jpeg', 0.68);
  }
  return dataUrl;
}
