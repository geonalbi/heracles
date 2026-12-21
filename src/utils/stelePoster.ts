import type { PatronPolis } from '../types/auth';
import type { MuscleGroup, WorkoutSession } from '../types/fitness';
import type { SessionPRSummary } from './personalRecords';
import { getPatronPolisMeta } from './polis';
import {
  calculateExerciseVolume,
  calculateWorkoutVolume,
  countCompletedSets,
  formatVolume,
  formatWorkoutDate,
  formatWorkoutDuration,
} from './workoutMath';

export type PosterFinish =
  | 'bone'
  | 'obsidian'
  | 'terracotta'
  | 'crimson'
  | 'sticker';

export interface TonnageComparison {
  headline: string;
  detail: string;
}

/**
 * Translates total kg lifted into a funny, memorable ancient-Greek or real-world comparison!
 */
export function getTonnageComparison(volumeKg: number): TonnageComparison {
  if (volumeKg <= 0) {
    return {
      headline: 'PURE BODYWEIGHT GRIT',
      detail: 'No iron plates needed — gravity was the barbell.',
    };
  }
  if (volumeKg < 600) {
    const amphorae = Math.max(1, Math.round(volumeKg / 28));
    return {
      headline: `${amphorae} OLIVE-OIL AMPHORAE`,
      detail: `Equal to hoisting ${amphorae} full Attic amphorae up the Acropolis.`,
    };
  }
  if (volumeKg < 2000) {
    const bears = Math.max(1, Math.round((volumeKg / 270) * 10) / 10);
    return {
      headline: `${bears} GRIZZLY BEARS`,
      detail: `You literally moved ${bears} full-grown grizzly bears in iron.`,
    };
  }
  if (volumeKg < 5500) {
    const puntos = Math.max(1, Math.round((volumeKg / 1080) * 10) / 10);
    return {
      headline: `${puntos} FIAT PUNTOS`,
      detail: `Equivalent to deadlifting ${puntos} compact hatchbacks off the street.`,
    };
  }
  if (volumeKg < 11000) {
    const elephants = Math.max(1, Math.round((volumeKg / 5400) * 10) / 10);
    return {
      headline: `${elephants} AFRICAN ELEPHANTS`,
      detail: `Forklift-certified: ${elephants} bull elephants hoisted this session.`,
    };
  }
  if (volumeKg < 22000) {
    const columns = Math.max(1, Math.round((volumeKg / 7200) * 10) / 10);
    return {
      headline: `${columns} PARTHENON COLUMNS`,
      detail: `Ancient marble tonnage — ${columns} carved Doric columns moved.`,
    };
  }
  const buses = Math.max(1, Math.round((volumeKg / 12500) * 10) / 10);
  return {
    headline: `${buses} ATHENS CITY BUSES`,
    detail: `Olympian industrial force — ${buses} full city buses hoisted by hand.`,
  };
}

function wrapAllWords(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

function fitWrappedCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  fontSizes: readonly number[],
  preferredMaxLines: number,
  fontWeight = 700,
  fontFamily = '"Barlow Condensed", sans-serif',
): { lines: string[]; fontSize: number; lineHeight: number } {
  let lastResult = {
    lines: [text],
    fontSize: fontSizes[fontSizes.length - 1] ?? 18,
    lineHeight: Math.round((fontSizes[fontSizes.length - 1] ?? 18) * 1.15),
  };

  for (const size of fontSizes) {
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
    const lines = wrapAllWords(ctx, text, maxWidth);
    lastResult = {
      lines,
      fontSize: size,
      lineHeight: Math.round(size * 1.16),
    };
    if (lines.length <= preferredMaxLines) {
      return lastResult;
    }
  }

  return lastResult;
}

function drawGreekMeanderLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string,
): void {
  const step = 28;
  const h = 10;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let cx = x; cx + step <= x + width; cx += step) {
    ctx.moveTo(cx, y + h);
    ctx.lineTo(cx + 12, y + h);
    ctx.lineTo(cx + 12, y);
    ctx.lineTo(cx + 22, y);
    ctx.lineTo(cx + 22, y + h);
    ctx.lineTo(cx + step, y + h);
    ctx.moveTo(cx + 16, y + h);
    ctx.lineTo(cx + 16, y + 4);
    ctx.lineTo(cx + 19, y + 4);
  }
  ctx.stroke();
  ctx.restore();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawHeraclesEmblemOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: {
    canvas: string;
    ink: string;
    border: string;
    crimson: string;
    gold: string;
  },
): void {
  ctx.save();
  roundRectPath(ctx, x, y, size, size, size * 0.22);
  ctx.fillStyle = colors.canvas;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = colors.border;
  ctx.stroke();
  ctx.clip();

  const s = size / 100;
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.translate(-8, 2);
  ctx.scale(1.12, 1.12);

  // Silhouette curls & chiseled profile
  ctx.fillStyle = colors.ink;
  const curls: Array<[number, number, number]> = [
    [38, 28, 8],
    [48, 23, 8.5],
    [59, 25, 7],
    [31, 38, 8],
    [30, 49, 6.5],
  ];
  for (const [cx, cy, cr] of curls) {
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fill(
    new Path2D(
      'M 48 22 C 58 21 65 25 67 34 L 74 47 C 74 49 71 50 68 50 L 70 54 L 67 56 L 69 59 C 70 66 66 74 56 76 L 55 76 L 55 98 L 29 98 L 30 60 C 30 48 37 26 48 22 Z',
    ),
  );

  // Raised smirk brow
  ctx.strokeStyle = colors.canvas;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D('M 55 36.8 Q 60 34.2 65 37.0'));

  // Round ball eye
  ctx.fillStyle = colors.canvas;
  ctx.beginPath();
  ctx.arc(60.5, 42.2, 2, 0, Math.PI * 2);
  ctx.fill();

  // Silhouette-aligned profile smile cut-in
  ctx.lineWidth = 1.8;
  ctx.stroke(new Path2D('M 68.6 56.1 Q 65.0 56.1 62.0 54.8'));

  // Crimson fillet headband
  ctx.strokeStyle = colors.crimson;
  ctx.lineWidth = 4.5;
  ctx.stroke(new Path2D('M 29 40 C 40 32 54 29 67 32'));

  // Gold victory spark
  ctx.fillStyle = colors.gold;
  ctx.fill(
    new Path2D(
      'M 79 20 L 81 25 L 86 27 L 81 29 L 79 34 L 77 29 L 72 27 L 77 25 Z',
    ),
  );

  ctx.restore();
}

function drawStoneTexture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isBone: boolean,
): void {
  ctx.save();
  // Subtle diagonal marble veining
  ctx.strokeStyle = isBone
    ? 'rgba(158, 134, 112, 0.09)'
    : 'rgba(242, 236, 230, 0.04)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i += 1) {
    const startY = 180 + i * 290;
    ctx.beginPath();
    ctx.moveTo(0, startY);
    ctx.bezierCurveTo(
      w * 0.3,
      startY - 65 + (i % 2) * 90,
      w * 0.65,
      startY + 85 - (i % 3) * 50,
      w,
      startY - 35,
    );
    ctx.stroke();
  }

  // Deterministic subtle travertine mineral speckle
  ctx.fillStyle = isBone
    ? 'rgba(20, 17, 18, 0.028)'
    : 'rgba(242, 236, 230, 0.032)';
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 950; i += 1) {
    const px = Math.floor(rand() * w);
    const py = Math.floor(rand() * h);
    const sz = rand() > 0.72 ? 2 : 1.2;
    ctx.fillRect(px, py, sz, sz);
  }
  ctx.restore();
}

function drawMiniMuscleSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  trainedMuscles: Set<MuscleGroup>,
  palette: {
    base: string;
    stroke: string;
    hot: string;
    gold: string;
    muted: string;
  },
): void {
  const fillFor = (m: MuscleGroup, alt?: MuscleGroup) => {
    if (trainedMuscles.has(m) || (alt && trainedMuscles.has(alt))) {
      return palette.hot;
    }
    if (trainedMuscles.has('Full Body')) {
      return palette.gold;
    }
    return palette.base;
  };

  const paintPath = (d: string, fill: string, strokeWidth = 1.4) => {
    const p = new Path2D(d);
    ctx.fillStyle = fill;
    ctx.fill(p);
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = palette.stroke;
    ctx.stroke(p);
  };

  // Sculpted Greco-Roman twin figures (viewBox 160x272 mapped cleanly)
  const drawFigure = (cx: number, isBack: boolean) => {
    const scale = Math.min((w * 0.48) / 140, (h - 28) / 260);
    ctx.save();
    ctx.translate(cx - 80 * scale, y + 4);
    ctx.scale(scale, scale);

    // Classical Head
    paintPath(
      'M80 10 C89 10 94 17 93 27 C92 34 86 41 80 42 C74 41 68 34 67 27 C66 17 71 10 80 10 Z',
      palette.base,
    );

    // Neck
    paintPath(
      isBack
        ? 'M72 39 C72 45 65 50 56 54 L80 61 L104 54 C95 50 88 45 88 39 C85 42 75 42 72 39 Z'
        : 'M72 40 C73 45 68 50 58 54 L70 57 L80 54 L90 57 L102 54 C92 50 87 45 88 40 C85 43 75 43 72 40 Z',
      fillFor('Neck'),
    );

    // Shoulders
    paintPath(
      'M57 54 C46 55 37 62 35 74 C36 81 42 84 48 82 C51 74 55 64 59 57 Z',
      fillFor('Shoulders'),
    );
    paintPath(
      'M103 54 C114 55 123 62 125 74 C124 81 118 84 112 82 C109 74 105 64 101 57 Z',
      fillFor('Shoulders'),
    );

    // Upper Arms (Biceps / Triceps)
    const armFill = fillFor(isBack ? 'Triceps' : 'Biceps');
    paintPath(
      'M36 77 C32 88 31 102 33 114 C38 117 44 116 47 111 C49 100 50 89 48 82 C43 84 39 82 36 77 Z',
      armFill,
    );
    paintPath(
      'M124 77 C128 88 129 102 127 114 C122 117 116 116 113 111 C111 100 110 89 112 82 C117 84 121 82 124 77 Z',
      armFill,
    );

    // Forearms
    const forearmFill = fillFor('Forearms');
    paintPath(
      'M33 115 C28 126 26 141 25 153 C28 156 33 156 36 153 C40 142 44 128 46 115 C42 118 37 118 33 115 Z',
      forearmFill,
    );
    paintPath(
      'M127 115 C132 126 134 141 135 153 C132 156 127 156 124 153 C120 142 116 128 114 115 C118 118 123 118 127 115 Z',
      forearmFill,
    );

    if (isBack) {
      // V-Taper Back
      paintPath(
        'M59 57 L80 62 L101 57 C109 67 111 81 106 96 C102 108 99 119 98 128 C90 131 70 131 62 128 C61 119 58 108 54 96 C49 81 51 67 59 57 Z',
        fillFor('Back'),
      );
      // Glutes
      paintPath(
        'M61 129 C54 136 53 149 58 158 C65 162 74 161 79 156 L79 131 C73 131 66 130 61 129 Z',
        fillFor('Glutes'),
      );
      paintPath(
        'M99 129 C106 136 107 149 102 158 C95 162 86 161 81 156 L81 131 C87 131 94 130 99 129 Z',
        fillFor('Glutes'),
      );
      // Hamstrings
      paintPath(
        'M57 160 C52 174 52 189 56 201 C62 204 70 203 74 198 C77 186 78 171 78 159 C71 163 63 163 57 160 Z',
        fillFor('Hamstrings'),
      );
      paintPath(
        'M103 160 C108 174 108 189 104 201 C98 204 90 203 86 198 C83 186 82 171 82 159 C89 163 97 163 103 160 Z',
        fillFor('Hamstrings'),
      );
    } else {
      // Chest
      paintPath(
        'M59 57 C66 56 74 57 79 60 L79 86 C71 89 58 88 52 82 C51 74 54 64 59 57 Z',
        fillFor('Chest'),
      );
      paintPath(
        'M101 57 C94 56 86 57 81 60 L81 86 C89 89 102 88 108 82 C109 74 106 64 101 57 Z',
        fillFor('Chest'),
      );
      // Core
      paintPath(
        'M55 86 C64 90 96 90 105 86 C104 103 101 120 99 132 C92 141 85 144 80 144 C75 144 68 141 61 132 C59 120 56 103 55 86 Z',
        fillFor('Core'),
      );
      // Quadriceps
      paintPath(
        'M59 135 C51 150 49 175 54 198 C59 203 69 203 74 196 C77 180 78 159 79 146 C72 145 65 141 59 135 Z',
        fillFor('Quadriceps'),
      );
      paintPath(
        'M101 135 C109 150 111 175 106 198 C101 203 91 203 86 196 C83 180 82 159 81 146 C88 145 95 141 101 135 Z',
        fillFor('Quadriceps'),
      );
    }

    // Calves
    paintPath(
      'M55 204 C51 217 52 232 56 248 L67 248 C70 233 73 218 72 204 C66 207 60 207 55 204 Z',
      fillFor('Calves'),
    );
    paintPath(
      'M105 204 C109 217 108 232 104 248 L93 248 C90 233 87 218 88 204 C94 207 100 207 105 204 Z',
      fillFor('Calves'),
    );

    ctx.restore();

    // Label below figure
    ctx.fillStyle = palette.muted;
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isBack ? 'POSTERIOR' : 'ANTERIOR', cx, y + h - 4);
  };

  drawFigure(x + w * 0.26, false);
  drawFigure(x + w * 0.74, true);
}

export interface RenderStelePosterOptions {
  workout: WorkoutSession;
  prSummary?: SessionPRSummary;
  championName?: string;
  championEpithet?: string;
  patronPolis?: PatronPolis;
  finish: PosterFinish;
  /** Optional minimalist Heracles silhouette stamp obeying canonical emblem invariants. */
  showHeraclesStamp?: boolean;
  /** Count of unlocked XII Labours challenges (0..12). */
  unlockedLaboursCount?: number;
}

/**
 * Draws the canonical F1-3 Heracles profile silhouette stamp onto the Story Poster
 * (unified continuous Head+Neck, strict round-ball eye, crimson fillet headband).
 */
function drawHeraclesStampOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  canvasBg: string,
  inkColor: string,
  borderColor: string,
): void {
  const s = size / 100;
  ctx.save();
  ctx.translate(x, y);
  // Rounded squircle frame (rx = 22)
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, size * 0.22);
  ctx.fillStyle = canvasBg;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, size * 0.025);
  ctx.strokeStyle = borderColor;
  ctx.stroke();
  ctx.clip();

  ctx.save();
  ctx.scale(s, s);
  ctx.translate(-8, 2);
  ctx.scale(1.12, 1.12);

  // Sculpted curls + unified Head+Neck path
  ctx.fillStyle = inkColor;
  const curls: Array<[number, number, number]> = [
    [38, 28, 8],
    [48, 23, 8.5],
    [59, 25, 7],
    [31, 38, 8],
    [30, 49, 6.5],
  ];
  for (const [cx, cy, r] of curls) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const profile = new Path2D(
    'M 48 22 C 58 21 65 25 67 34 L 74 47 C 74 49 71 50 68 50 L 70 54 L 67 56 L 69 59 C 70 66 66 74 56 76 L 55 76 L 55 98 L 29 98 L 30 60 C 30 48 37 26 48 22 Z',
  );
  ctx.fill(profile);

  // Brow (marble cutout)
  ctx.strokeStyle = canvasBg;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(55, 36.8);
  ctx.quadraticCurveTo(60, 34.2, 65, 37.0);
  ctx.stroke();

  // Fixed round-ball eye (4.0x4.0 at 60.5, 42.2)
  ctx.fillStyle = canvasBg;
  ctx.beginPath();
  ctx.arc(60.5, 42.2, 2, 0, Math.PI * 2);
  ctx.fill();

  // Silhouette-aligned subtle smirk
  ctx.strokeStyle = canvasBg;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(68.6, 56.1);
  ctx.quadraticCurveTo(65.0, 56.1, 62.0, 54.8);
  ctx.stroke();

  // Crimson fillet headband
  ctx.strokeStyle = '#B82936';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(29, 40);
  ctx.bezierCurveTo(40, 32, 54, 29, 67, 32);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

/**
 * Draws a crisp, single-weight geometric Polis mark directly onto the 1080x1920
 * Canvas in normalized 24x24 coordinates — infinitely sharp, zero text.
 */
function drawPolisSealOnCanvas(
  ctx: CanvasRenderingContext2D,
  polis: PatronPolis,
  cx: number,
  cy: number,
  size: number,
  strokeColor: string,
): void {
  const scale = size / 24;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(scale, scale);
  ctx.strokeStyle = strokeColor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer hairline seal ring
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(12, 12, 10.2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.65;
  const strokePath = (d: string) => ctx.stroke(new Path2D(d));

  if (polis === 'sparta') {
    strokePath('M7.6 16.5 L12 6.8 L16.4 16.5 M9.8 16.5 H6.8 M17.2 16.5 H14.2');
  } else if (polis === 'athens') {
    strokePath(
      'M7.8 8.2 L9.8 9.4 H14.2 L16.2 8.2 V13.2 C16.2 16 14.3 17.8 12 17.8 C9.7 17.8 7.8 16 7.8 13.2 Z',
    );
    ctx.beginPath();
    ctx.arc(10.2, 11.8, 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(13.8, 11.8, 0.9, 0, Math.PI * 2);
    ctx.stroke();
    strokePath('M12 13 V14.6');
  } else if (polis === 'nemea') {
    strokePath(
      'M12 6.2 L14.4 8.2 L17.2 8.6 L16.2 11.4 L17.4 14 L14.8 15.8 L12 17.8 L9.2 15.8 L6.6 14 L7.8 11.4 L6.8 8.6 L9.6 8.2 Z',
    );
    strokePath('M10 11.2 H11 M13 11.2 H14 M11 14 L12 13.2 L13 14');
  } else if (polis === 'thebes') {
    strokePath(
      'M12 6 C14.8 6 16.4 7.7 16.2 10 C15 10.6 15 13.4 16.2 14 C16.4 16.3 14.8 18 12 18 C9.2 18 7.6 16.3 7.8 14 C9 13.4 9 10.6 7.8 10 C7.6 7.7 9.2 6 12 6 Z',
    );
    ctx.beginPath();
    ctx.arc(12, 12, 1.4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (polis === 'corinth') {
    strokePath(
      'M8.2 10.5 C8.2 7.4 10.4 6 12.8 6.4 C15.2 6.8 16.6 8.8 16.6 11.5 L16.2 16.8 L13.4 15.2 V12.4 H10.8 V16.8 L8.4 15.6 Z',
    );
    strokePath('M9.6 6.4 C11.4 4.8 14.6 5 16.8 7.2');
  } else {
    strokePath(
      'M7.6 9.2 H16.4 C16 11.8 14.3 13 12 13 C9.7 13 8 11.8 7.6 9.2 Z',
    );
    strokePath('M9.6 12.6 L8.4 17.5 M14.4 12.6 L15.6 17.5 M12 13 V17.5');
    strokePath('M10.2 7.2 C10.8 6.2 13.2 6.2 13.8 7.2');
  }

  ctx.restore();
}

/**
 * Renders a 1080×1920 (9:16) editorial HERACLES Stele Story Poster
 * (Bone, Obsidian, Attic Terracotta, or Transparent Story Sticker PNG).
 */
export function renderStelePosterDataUrl(
  options: RenderStelePosterOptions,
): string | null {
  if (typeof document === 'undefined') return null;

  const {
    workout,
    prSummary,
    championName,
    championEpithet,
    patronPolis = 'sparta',
    finish,
  } = options;
  const polisMeta = getPatronPolisMeta(patronPolis);
  const W = 1080;
  const H = 1920;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isSticker = finish === 'sticker';
  const isBone = finish === 'bone';
  const isTerracotta = finish === 'terracotta';
  const isCrimson = finish === 'crimson';
  const pal = isSticker
    ? {
        bg: 'transparent',
        surface: 'rgba(16, 13, 15, 0.56)',
        band: 'rgba(16, 13, 15, 0.68)',
        ink: '#ffffff',
        inkBody: '#f2ece6',
        muted: '#d8cdc4',
        rule: 'rgba(255, 255, 255, 0.24)',
        ruleStrong: 'rgba(255, 255, 255, 0.42)',
        accent: '#ff3b52',
        accentInk: '#ffffff',
        gold: '#f4c259',
        goldBg: 'rgba(24, 18, 10, 0.66)',
        goldBorder: 'rgba(244, 194, 89, 0.72)',
        muscleIdle: 'rgba(255, 255, 255, 0.22)',
      }
    : isBone
      ? {
          bg: '#f2ece6',
          surface: '#f7f3ee',
          band: '#e8dfd5',
          ink: '#141112',
          inkBody: '#3b302c',
          muted: '#63554e',
          rule: '#c8b8a8',
          ruleStrong: '#9f8d7d',
          accent: '#b81d2c',
          accentInk: '#f7f3ee',
          gold: '#9e6b14',
          goldBg: '#f6ebd6',
          goldBorder: '#d2b278',
          muscleIdle: '#dfd5ca',
        }
      : isTerracotta
        ? {
            bg: '#151210',
            surface: '#1D1815',
            band: '#110E0D',
            ink: '#F4EFE8',
            inkBody: '#DDD4C9',
            muted: '#A89B8E',
            rule: '#352B25',
            ruleStrong: '#574439',
            accent: '#C65D3B',
            accentInk: '#FAF6F0',
            gold: '#D49A5A',
            goldBg: '#231A15',
            goldBorder: '#6B4935',
            muscleIdle: '#2C2420',
          }
        : isCrimson
          ? {
              bg: '#2A090F',
              surface: '#3B0F17',
              band: '#1E060A',
              ink: '#FAF3E8',
              inkBody: '#EBDCD0',
              muted: '#D3B09F',
              rule: '#5B1F2A',
              ruleStrong: '#8E3947',
              accent: '#F0BC4E',
              accentInk: '#1F070A',
              gold: '#F0BC4E',
              goldBg: '#46161E',
              goldBorder: '#B78930',
              muscleIdle: '#511A24',
            }
          : {
              bg: '#161315',
              surface: '#211d1f',
              band: '#120f11',
              ink: '#f2ece6',
              inkBody: '#d9cfc8',
              muted: '#9b8f89',
              rule: '#362f33',
              ruleStrong: '#52474d',
              accent: '#eb2d44',
              accentInk: '#f7f3ee',
              gold: '#dda952',
              goldBg: '#2b2215',
              goldBorder: '#6e552c',
              muscleIdle: '#302a2d',
            };

  if (isSticker) {
    // True alpha-transparent PNG for overlaying on gym photos in IG Stories
    ctx.clearRect(0, 0, W, H);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 3;
  } else {
    // 1. Matte Editorial Stone / Obsidian / Attic Terracotta Surface
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    drawStoneTexture(ctx, W, H, isBone);

    // Clean 2px architectural museum exhibition border
    ctx.strokeStyle = isTerracotta ? pal.ruleStrong : pal.ruleStrong;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    // Restrained 6px top accent rule & 4px bottom gold/terracotta rule
    ctx.fillStyle = pal.accent;
    ctx.fillRect(42, 42, W - 84, 6);
    ctx.fillStyle = pal.gold;
    ctx.fillRect(42, H - 46, W - 84, 4);

    // Quiet hairline Greek-key geometric meander line inside top & bottom frame
    const meanderColor = isBone
      ? 'rgba(158, 107, 20, 0.28)'
      : isTerracotta
        ? 'rgba(198, 93, 59, 0.34)'
        : 'rgba(221, 169, 82, 0.26)';
    drawGreekMeanderLine(ctx, 68, 62, W - 136, meanderColor);
    drawGreekMeanderLine(ctx, 68, H - 72, W - 136, meanderColor);
  }

  const PAD = 82;
  const INNER_W = W - PAD * 2;
  let y = isSticker ? 124 : 122;

  // 2. Editorial Masthead Row with Monoline Polis Seal (Pure English)
  drawPolisSealOnCanvas(ctx, patronPolis, PAD + 22, y - 8, 44, pal.accent);

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.accent;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(
    isSticker
      ? `HERACLES · ${polisMeta.name.toUpperCase()}`
      : `HERACLES · ${polisMeta.name.toUpperCase()}`,
    PAD + 58,
    y,
  );

  const ts = workout.finishedAt ?? workout.startedAt;
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.muted;
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.fillText(formatWorkoutDate(ts).toUpperCase(), W - PAD, y);

  y += 28;
  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, y);
  ctx.lineTo(W - PAD, y);
  ctx.stroke();

  if (isSticker) {
    // Keep crisp readability without blurry fills on translucent boxes
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
  }

  // 3. Centerpiece Victory Stele Plaque (matches LabourVictoryModal aesthetic)
  y += 28;
  const totalVol = calculateWorkoutVolume(workout);
  const totalSets = countCompletedSets(workout);
  const durationLabel = formatWorkoutDuration(workout.startedAt, workout.finishedAt);
  const comp = getTonnageComparison(totalVol);

  ctx.textAlign = 'center';
  const titleFit = fitWrappedCanvasText(
    ctx,
    workout.title.toUpperCase(),
    INNER_W - 88,
    [56, 48, 42, 36],
    2,
    800,
    '"Syne", "Barlow Condensed", sans-serif',
  );

  const hasEpithet = Boolean(championEpithet || championName);
  const plaqueH =
    158 +
    titleFit.lines.length * titleFit.lineHeight +
    (hasEpithet ? 56 : 0) +
    182 +
    54;

  // Rounded Victory Plaque Surface
  ctx.save();
  roundRectPath(ctx, PAD, y, INNER_W, plaqueH, 30);
  ctx.fillStyle = pal.surface;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = pal.ruleStrong;
  ctx.stroke();
  ctx.restore();

  // Top Crest Row: Smirking Heracles Emblem + PR Medal / Amphora Circle
  let py = y + 34;
  const emblemSize = 92;
  const hasPRs = Boolean(prSummary && prSummary.totalMedals > 0);
  if (hasPRs) {
    const gap = 18;
    const startX = W / 2 - (emblemSize * 2 + gap) / 2;
    drawHeraclesEmblemOnCanvas(ctx, startX, py, emblemSize, {
      canvas: isBone ? '#F4EFE6' : pal.band,
      ink: isBone ? '#12100E' : '#F4EFE6',
      border: pal.goldBorder,
      crimson: pal.accent,
      gold: pal.gold,
    });

    // PR Medal Circle
    const cx = startX + emblemSize + gap + emblemSize / 2;
    const cy = py + emblemSize / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, emblemSize / 2, 0, Math.PI * 2);
    ctx.fillStyle = pal.goldBg;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = pal.goldBorder;
    ctx.stroke();
    // Star / Medal inside
    ctx.fillStyle = pal.gold;
    ctx.font = '800 40px "Syne", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', cx, cy + 14);
    ctx.restore();
  } else {
    drawHeraclesEmblemOnCanvas(ctx, W / 2 - emblemSize / 2, py, emblemSize, {
      canvas: isBone ? '#F4EFE6' : pal.band,
      ink: isBone ? '#12100E' : '#F4EFE6',
      border: pal.ruleStrong,
      crimson: pal.accent,
      gold: pal.gold,
    });
  }

  py += emblemSize + 32;

  // Eyebrow: RECORDED
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.muted;
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('RECORDED', W / 2, py);
  py += 46;

  // Monumental Centered Workout Title
  ctx.fillStyle = pal.ink;
  ctx.font = `800 ${titleFit.fontSize}px "Syne", "Barlow Condensed", sans-serif`;
  for (const line of titleFit.lines) {
    ctx.fillText(line, W / 2, py, INNER_W - 88);
    py += titleFit.lineHeight;
  }

  // Champion Epithet / Name Pill
  if (hasEpithet) {
    const pillText = championEpithet
      ? `“${championEpithet.toUpperCase()}”`
      : `CHAMPION // ${championName!.toUpperCase()}`;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    const textW = Math.min(INNER_W - 100, ctx.measureText(pillText).width + 44);
    const pillX = W / 2 - textW / 2;
    ctx.save();
    roundRectPath(ctx, pillX, py - 4, textW, 38, 19);
    ctx.fillStyle = pal.goldBg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = pal.goldBorder;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = pal.gold;
    ctx.fillText(pillText, W / 2, py + 21, textW - 20);
    py += 54;
  } else {
    py += 12;
  }

  // 4. 3-Column Rounded Hairline Telemetry Card inside the Plaque
  const slabPad = 36;
  const slabX = PAD + slabPad;
  const slabW = INNER_W - slabPad * 2;
  const slabH = 148;
  ctx.save();
  roundRectPath(ctx, slabX, py, slabW, slabH, 20);
  ctx.fillStyle = isSticker ? 'rgba(12, 10, 12, 0.52)' : pal.band;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = pal.rule;
  ctx.stroke();
  ctx.restore();

  const colW = slabW / 3;
  const stats = [
    { label: 'TONNAGE', value: formatVolume(totalVol).toUpperCase(), color: pal.accent },
    { label: 'FORGE TIME', value: durationLabel.toUpperCase(), color: pal.ink },
    { label: 'SEALED SETS', value: String(totalSets), color: pal.gold },
  ];

  stats.forEach((st, idx) => {
    const cx = slabX + idx * colW;
    if (idx > 0) {
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, py + 18);
      ctx.lineTo(cx, py + slabH - 18);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.muted;
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(st.label, cx + colW / 2, py + 46);

    ctx.fillStyle = st.color;
    ctx.font = '800 46px "Barlow Condensed", sans-serif';
    ctx.fillText(st.value, cx + colW / 2, py + 110);
  });

  py += slabH + 40;

  // Tonnage Equivalent Footer inside Plaque
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.accent;
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.fillText(`≈ ${comp.headline}`, W / 2, py, INNER_W - 80);

  y += plaqueH + 28;

  // 6. Middle Row: Glowing Muscle Silhouette (Left) + Exercises Ledger (Right)
  const trainedMuscles = new Set<MuscleGroup>(
    workout.exercises.map((e) => e.primaryMuscle),
  );
  const leftW = 340;
  const rightX = PAD + leftW + 28;
  const rightW = INNER_W - leftW - 28;

  const displayExercises = workout.exercises.slice(0, 5);
  const trialNameMaxW = rightW - 196;

  // Pre-measure every exercise name so no words are ever truncated
  const measuredTrials = displayExercises.map((ex) => {
    const exVol = calculateExerciseVolume(ex);
    const fit = fitWrappedCanvasText(
      ctx,
      ex.exerciseName.toUpperCase(),
      trialNameMaxW,
      [25, 22, 19, 17],
      2,
      700,
    );
    const rowHeight = Math.max(
      52,
      fit.lines.length * fit.lineHeight + 20,
    );
    return { ex, exVol, fit, rowHeight };
  });

  const trialsContentH =
    56 +
    measuredTrials.reduce((sum, t) => sum + t.rowHeight, 0) +
    (workout.exercises.length > 5 ? 36 : 12);
  const midH = Math.max(380, Math.min(470, trialsContentH));

  // Left card: Muscle Sculpture
  ctx.fillStyle = pal.surface;
  ctx.fillRect(PAD, y, leftW, midH);
  ctx.strokeStyle = pal.rule;
  ctx.strokeRect(PAD, y, leftW, midH);

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.muted;
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('ARMOR FORGED', PAD + 20, y + 34);

  drawMiniMuscleSilhouette(ctx, PAD + 10, y + 52, leftW - 20, midH - 66, trainedMuscles, {
    base: pal.muscleIdle,
    stroke: pal.ruleStrong,
    hot: pal.accent,
    gold: pal.gold,
    muted: pal.muted,
  });

  // Right card: Top Trials Ledger
  ctx.fillStyle = pal.surface;
  ctx.fillRect(rightX, y, rightW, midH);
  ctx.strokeStyle = pal.rule;
  ctx.strokeRect(rightX, y, rightW, midH);

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.muted;
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('TRIALS CARVED', rightX + 24, y + 34);

  let ey = y + 72;
  for (const trial of measuredTrials) {
    ctx.fillStyle = pal.accent;
    ctx.font = '800 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${trial.ex.sets.length}×`, rightX + 22, ey);

    ctx.fillStyle = pal.ink;
    ctx.font = `700 ${trial.fit.fontSize}px "Barlow Condensed", sans-serif`;
    trial.fit.lines.forEach((line, lineIdx) => {
      ctx.fillText(
        line,
        rightX + 74,
        ey + lineIdx * trial.fit.lineHeight,
        trialNameMaxW,
      );
    });

    ctx.fillStyle = pal.gold;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(formatVolume(trial.exVol), rightX + rightW - 20, ey);

    ey += trial.rowHeight;
  }
  if (workout.exercises.length > 5) {
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.muted;
    ctx.font = '700 19px "JetBrains Mono", monospace';
    ctx.fillText(
      `+${workout.exercises.length - 5} MORE TRIALS`,
      rightX + 22,
      Math.min(ey + 2, y + midH - 16),
    );
  }

  y += midH + 34;

  // 7. Personal Records Medal Showcase (if any)
  if (prSummary && prSummary.totalMedals > 0) {
    const maxBottomY = H - 172;
    const rawPrList = prSummary.records.slice(0, 4);

    // Pre-measure PR rows so full exercise names never truncate or collide with detailText
    const measuredPRs: Array<{
      rec: (typeof rawPrList)[number];
      fit: ReturnType<typeof fitWrappedCanvasText>;
      singleRow: boolean;
      cardH: number;
    }> = [];

    let projectedH = 74 + 18;
    for (const rec of rawPrList) {
      ctx.font = '700 20px "JetBrains Mono", monospace';
      const detailW = ctx.measureText(rec.detailText).width;
      const singleLineMaxW = Math.max(220, INNER_W - 260 - detailW);

      ctx.font = '800 25px "Barlow Condensed", sans-serif';
      const singleLineFits =
        ctx.measureText(rec.exerciseName.toUpperCase()).width <= singleLineMaxW;

      if (singleLineFits) {
        const cardH = 62;
        if (y + projectedH + cardH + 12 > maxBottomY && measuredPRs.length > 0) {
          break;
        }
        measuredPRs.push({
          rec,
          fit: {
            lines: [rec.exerciseName.toUpperCase()],
            fontSize: 25,
            lineHeight: 28,
          },
          singleRow: true,
          cardH,
        });
        projectedH += cardH + 12;
      } else {
        const stackedMaxW = INNER_W - 246;
        const fit = fitWrappedCanvasText(
          ctx,
          rec.exerciseName.toUpperCase(),
          stackedMaxW,
          [23, 20, 18],
          2,
          800,
        );
        const cardH = Math.max(76, 36 + fit.lines.length * fit.lineHeight + 12);
        if (y + projectedH + cardH + 12 > maxBottomY && measuredPRs.length > 0) {
          break;
        }
        measuredPRs.push({
          rec,
          fit,
          singleRow: false,
          cardH,
        });
        projectedH += cardH + 12;
      }
    }

    if (measuredPRs.length > 0) {
      const prCardH = projectedH;
      ctx.fillStyle = pal.goldBg;
      ctx.fillRect(PAD, y, INNER_W, prCardH);
      ctx.strokeStyle = pal.goldBorder;
      ctx.lineWidth = 3;
      ctx.strokeRect(PAD, y, INNER_W, prCardH);

      ctx.textAlign = 'left';
      ctx.fillStyle = pal.gold;
      ctx.font = '800 22px "JetBrains Mono", monospace';
      ctx.fillText(
        prSummary.brokenCount > 0
          ? `★ PERSONAL RECORDS SHATTERED (${prSummary.totalMedals})`
          : `★ PERSONAL BEST BENCHMARKS (${prSummary.totalMedals})`,
        PAD + 28,
        y + 44,
      );

      let py = y + 74;
      for (const item of measuredPRs) {
        const { rec, fit, singleRow, cardH } = item;
        ctx.fillStyle = pal.surface;
        ctx.fillRect(PAD + 24, py, INNER_W - 48, cardH);
        ctx.strokeStyle = pal.goldBorder;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(PAD + 24, py, INNER_W - 48, cardH);

        // Gold badge pill
        ctx.fillStyle = pal.gold;
        ctx.fillRect(PAD + 38, py + 14, 152, 34);
        ctx.fillStyle = '#141112';
        ctx.textAlign = 'center';
        ctx.font = '800 18px "JetBrains Mono", monospace';
        ctx.fillText(rec.shortLabel, PAD + 38 + 76, py + 37);

        if (singleRow) {
          ctx.textAlign = 'left';
          ctx.fillStyle = pal.ink;
          ctx.font = `800 ${fit.fontSize}px "Barlow Condensed", sans-serif`;
          ctx.fillText(fit.lines[0], PAD + 208, py + 39);

          ctx.textAlign = 'right';
          ctx.fillStyle = pal.accent;
          ctx.font = '700 20px "JetBrains Mono", monospace';
          ctx.fillText(rec.detailText, W - PAD - 38, py + 39);
        } else {
          ctx.textAlign = 'left';
          ctx.fillStyle = pal.ink;
          ctx.font = `800 ${fit.fontSize}px "Barlow Condensed", sans-serif`;
          fit.lines.forEach((line, lineIdx) => {
            ctx.fillText(
              line,
              PAD + 208,
              py + 30 + lineIdx * fit.lineHeight,
              INNER_W - 246,
            );
          });

          ctx.textAlign = 'left';
          ctx.fillStyle = pal.accent;
          ctx.font = '700 18px "JetBrains Mono", monospace';
          ctx.fillText(
            rec.detailText,
            PAD + 208,
            py + 30 + fit.lines.length * fit.lineHeight + 2,
            INNER_W - 246,
          );
        }

        py += cardH + 12;
      }
    }
  }

  // 8. Museum Engraved Footer Seal (+ Optional Heracles Stamp & XII Labours Count)
  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, H - 160);
  ctx.lineTo(W - PAD, H - 160);
  ctx.stroke();

  const stampOffset = options.showHeraclesStamp ? 86 : 0;
  if (options.showHeraclesStamp) {
    drawHeraclesStampOnCanvas(
      ctx,
      PAD,
      H - 140,
      70,
      '#F4EFE6',
      '#12100E',
      pal.goldBorder,
    );
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.ink;
  ctx.font = '800 32px "Syne", sans-serif';
  ctx.fillText('HERACLES', PAD + stampOffset, H - 96);

  const laboursLabel =
    typeof options.unlockedLaboursCount === 'number' && options.unlockedLaboursCount > 0
      ? `${options.unlockedLaboursCount}/12 LABOURS // CARVED IN STONE`
      : 'XII LABOURS // CARVED IN STONE';
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.muted;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(laboursLabel, W - PAD, H - 98);

  return canvas.toDataURL('image/png');
}
