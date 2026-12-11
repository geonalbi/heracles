export type MythicFilterId =
  | 'none'
  | 'spartan'
  | 'marble'
  | 'athena'
  | 'hades'
  | 'apollo';

export type MythicFrameId = 'none' | 'laurel' | 'meander' | 'aegis';

export type MythicAiArchetype = 'heracles' | 'athena' | 'ares' | 'apollo';

export interface MythicFilterPreset {
  id: MythicFilterId;
  label: string;
  subtitle: string;
  swatchA: string;
  swatchB: string;
}

export interface MythicFramePreset {
  id: MythicFrameId;
  label: string;
  subtitle: string;
}

export interface MythicAiArchetypePreset {
  id: MythicAiArchetype;
  label: string;
  subtitle: string;
}

export const MYTHIC_FILTERS: readonly MythicFilterPreset[] = [
  {
    id: 'none',
    label: 'Natural',
    subtitle: 'Original photo',
    swatchA: '#F2ECE6',
    swatchB: '#706865',
  },
  {
    id: 'spartan',
    label: 'Spartan',
    subtitle: 'Bronze cel',
    swatchA: '#C67D3B',
    swatchB: '#DC1E35',
  },
  {
    id: 'marble',
    label: 'Marble',
    subtitle: 'Statue ivory',
    swatchA: '#F5F0E8',
    swatchB: '#2A2527',
  },
  {
    id: 'athena',
    label: 'Athena',
    subtitle: 'Aegis gold',
    swatchA: '#E9C46A',
    swatchB: '#1E4E79',
  },
  {
    id: 'hades',
    label: 'Hades',
    subtitle: 'Obsidian ember',
    swatchA: '#171215',
    swatchB: '#EB2D44',
  },
  {
    id: 'apollo',
    label: 'Apollo',
    subtitle: 'Solar gold cel',
    swatchA: '#F5D076',
    swatchB: '#8C5319',
  },
] as const;

export const MYTHIC_FRAMES: readonly MythicFramePreset[] = [
  { id: 'none', label: 'None', subtitle: 'Clean circle' },
  { id: 'laurel', label: 'Laurel', subtitle: 'Olympic wreath' },
  { id: 'meander', label: 'Greek Key', subtitle: 'Temple bezel' },
  { id: 'aegis', label: 'Aegis', subtitle: 'Spartan armor' },
] as const;

export const MYTHIC_AI_ARCHETYPES: readonly MythicAiArchetypePreset[] = [
  { id: 'heracles', label: 'Heracles', subtitle: 'Nemean Bronze Armor' },
  { id: 'athena', label: 'Athena', subtitle: 'Ivory & Gold Aegis' },
  { id: 'ares', label: 'Ares', subtitle: 'Obsidian Spartan' },
  { id: 'apollo', label: 'Apollo / Artemis', subtitle: 'Solar Deity Armor' },
] as const;

function clamp255(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

type Rgb = [number, number, number];

function sampleTriTone(shadow: Rgb, mid: Rgb, highlight: Rgb, t: number): Rgb {
  const c = Math.max(0, Math.min(1, t));
  if (c < 0.5) {
    const k = c * 2;
    return [
      lerp(shadow[0], mid[0], k),
      lerp(shadow[1], mid[1], k),
      lerp(shadow[2], mid[2], k),
    ];
  }
  const k = (c - 0.5) * 2;
  return [
    lerp(mid[0], highlight[0], k),
    lerp(mid[1], highlight[1], k),
    lerp(mid[2], highlight[2], k),
  ];
}

/**
 * Applies an on-device Greek Mythos artistic cel-shader (soft posterization, tri-tone
 * mythological grading, subtle ink edge outlines, and radial Olympian rim lighting)
 * directly to a square canvas context.
 */
export function applyMythicFilterToCanvas(
  ctx: CanvasRenderingContext2D,
  size: number,
  filterId: MythicFilterId,
): void {
  if (filterId === 'none') return;

  const imgData = ctx.getImageData(0, 0, size, size);
  const src = imgData.data;
  const copy = new Uint8ClampedArray(src);

  // Precompute luminance buffer for fast Sobel comic/cel ink edge detection
  const luma = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const p = i * 4;
    luma[i] = (0.299 * copy[p] + 0.587 * copy[p + 1] + 0.114 * copy[p + 2]) / 255;
  }

  const profiles: Record<
    Exclude<MythicFilterId, 'none'>,
    {
      shadow: Rgb;
      mid: Rgb;
      highlight: Rgb;
      gradeMix: number;
      celLevels: number;
      celMix: number;
      inkStrength: number;
      contrast: number;
      glowColor: string;
      vignetteAlpha: number;
    }
  > = {
    spartan: {
      shadow: [26, 14, 15],
      mid: [178, 96, 52],
      highlight: [248, 218, 174],
      gradeMix: 0.52,
      celLevels: 7,
      celMix: 0.34,
      inkStrength: 0.36,
      contrast: 1.18,
      glowColor: 'rgba(220, 30, 53, 0.16)',
      vignetteAlpha: 0.36,
    },
    marble: {
      shadow: [24, 21, 22],
      mid: [158, 150, 142],
      highlight: [248, 243, 235],
      gradeMix: 0.92,
      celLevels: 9,
      celMix: 0.22,
      inkStrength: 0.24,
      contrast: 1.24,
      glowColor: 'rgba(221, 169, 82, 0.12)',
      vignetteAlpha: 0.34,
    },
    athena: {
      shadow: [22, 46, 82],
      mid: [198, 162, 108],
      highlight: [255, 247, 224],
      gradeMix: 0.44,
      celLevels: 7,
      celMix: 0.28,
      inkStrength: 0.28,
      contrast: 1.14,
      glowColor: 'rgba(233, 196, 106, 0.2)',
      vignetteAlpha: 0.28,
    },
    hades: {
      shadow: [14, 11, 14],
      mid: [110, 42, 54],
      highlight: [242, 196, 186],
      gradeMix: 0.68,
      celLevels: 6,
      celMix: 0.4,
      inkStrength: 0.45,
      contrast: 1.28,
      glowColor: 'rgba(235, 45, 68, 0.22)',
      vignetteAlpha: 0.46,
    },
    apollo: {
      shadow: [42, 24, 12],
      mid: [204, 144, 58],
      highlight: [255, 236, 174],
      gradeMix: 0.5,
      celLevels: 7,
      celMix: 0.3,
      inkStrength: 0.28,
      contrast: 1.15,
      glowColor: 'rgba(245, 208, 118, 0.24)',
      vignetteAlpha: 0.28,
    },
  };

  const prof = profiles[filterId];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const p = idx * 4;

      // Contrast stretch
      let r = ((copy[p] / 255 - 0.5) * prof.contrast + 0.5) * 255;
      let g = ((copy[p + 1] / 255 - 0.5) * prof.contrast + 0.5) * 255;
      let b = ((copy[p + 2] / 255 - 0.5) * prof.contrast + 0.5) * 255;

      // Gentle cel-shade quantization blended with smooth original
      const step = 255 / prof.celLevels;
      const qr = Math.round(r / step) * step;
      const qg = Math.round(g / step) * step;
      const qb = Math.round(b / step) * step;
      r = lerp(r, qr, prof.celMix);
      g = lerp(g, qg, prof.celMix);
      b = lerp(b, qb, prof.celMix);

      // Mythic tri-tone color grading based on luminance
      const yVal = Math.max(0, Math.min(1, (0.299 * r + 0.587 * g + 0.114 * b) / 255));
      const graded = sampleTriTone(prof.shadow, prof.mid, prof.highlight, yVal);
      r = lerp(r, graded[0], prof.gradeMix);
      g = lerp(g, graded[1], prof.gradeMix);
      b = lerp(b, graded[2], prof.gradeMix);

      // Subtle Sobel ink outlines for illustrated/anime feel
      if (x > 0 && x < size - 1 && y > 0 && y < size - 1) {
        const tl = luma[(y - 1) * size + (x - 1)];
        const tc = luma[(y - 1) * size + x];
        const tr = luma[(y - 1) * size + (x + 1)];
        const ml = luma[y * size + (x - 1)];
        const mr = luma[y * size + (x + 1)];
        const bl = luma[(y + 1) * size + (x - 1)];
        const bc = luma[(y + 1) * size + x];
        const br = luma[(y + 1) * size + (x + 1)];

        const gx = -tl - 2 * ml - bl + tr + 2 * mr + br;
        const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        const mag = Math.hypot(gx, gy);
        if (mag > 0.22) {
          const edge = Math.min(1, (mag - 0.22) * 1.45) * prof.inkStrength;
          r = lerp(r, 14, edge);
          g = lerp(g, 11, edge);
          b = lerp(b, 12, edge);
        }
      }

      src[p] = clamp255(r);
      src[p + 1] = clamp255(g);
      src[p + 2] = clamp255(b);
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Subtle divine radial rim glow + cinematic edge vignette
  const cx = size / 2;
  const cy = size / 2;
  const glow = ctx.createRadialGradient(cx, cy * 0.65, size * 0.08, cx, cy, size * 0.58);
  glow.addColorStop(0, prof.glowColor);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  const vig = ctx.createRadialGradient(cx, cy, size * 0.34, cx, cy, size * 0.54);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, `rgba(12, 9, 10, ${prof.vignetteAlpha})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);
}

/**
 * Draws a crisp vector Greek Mythos medallion/armor overlay inside the circular avatar bounds.
 */
export function drawMythicFrameOverlay(
  ctx: CanvasRenderingContext2D,
  size: number,
  frameId: MythicFrameId,
): void {
  if (frameId === 'none') return;

  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2;

  ctx.save();

  if (frameId === 'laurel') {
    // Burnished gold inner ring
    ctx.strokeStyle = 'rgba(221, 169, 82, 0.9)';
    ctx.lineWidth = size * 0.024;
    ctx.beginPath();
    ctx.arc(cx, cy, r - size * 0.022, 0, Math.PI * 2);
    ctx.stroke();

    // Symmetrical Olympic laurel leaves along both lower-side arcs
    const drawLeaf = (angle: number, side: 1 | -1) => {
      const leafR = r - size * 0.072;
      const lx = cx + Math.cos(angle) * leafR;
      const ly = cy + Math.sin(angle) * leafR;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle + (side === 1 ? -0.55 : 0.55));
      ctx.fillStyle = '#DDA952';
      ctx.strokeStyle = '#181210';
      ctx.lineWidth = size * 0.006;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.052, size * 0.02, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const leafAngles = [0.42, 0.65, 0.88, 1.11, 1.32];
    for (const a of leafAngles) {
      drawLeaf(Math.PI / 2 + a, 1);
      drawLeaf(Math.PI / 2 - a, -1);
    }

    // Center crimson clasp diamond at bottom
    const gemY = cy + r - size * 0.068;
    const gemS = size * 0.042;
    ctx.fillStyle = '#DC1E35';
    ctx.strokeStyle = '#F2ECE6';
    ctx.lineWidth = size * 0.008;
    ctx.beginPath();
    ctx.moveTo(cx, gemY - gemS);
    ctx.lineTo(cx + gemS * 0.85, gemY);
    ctx.lineTo(cx, gemY + gemS);
    ctx.lineTo(cx - gemS * 0.85, gemY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (frameId === 'meander') {
    // Dark obsidian bezel band with Greek key gold teeth
    ctx.strokeStyle = '#151213';
    ctx.lineWidth = size * 0.078;
    ctx.beginPath();
    ctx.arc(cx, cy, r - size * 0.039, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#DDA952';
    ctx.lineWidth = size * 0.012;
    ctx.beginPath();
    ctx.arc(cx, cy, r - size * 0.072, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r - size * 0.012, 0, Math.PI * 2);
    ctx.stroke();

    // Repeating geometric meander blocks around the rim
    const count = 24;
    ctx.strokeStyle = '#DDA952';
    ctx.lineWidth = size * 0.014;
    for (let i = 0; i < count; i++) {
      const a0 = (i / count) * Math.PI * 2;
      const a1 = ((i + 0.55) / count) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r - size * 0.042, a0, a1);
      ctx.stroke();
    }
  } else if (frameId === 'aegis') {
    // Forged Spartan crimson + bronze armor ring
    ctx.strokeStyle = '#141011';
    ctx.lineWidth = size * 0.064;
    ctx.beginPath();
    ctx.arc(cx, cy, r - size * 0.032, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#DC1E35';
    ctx.lineWidth = size * 0.022;
    ctx.beginPath();
    ctx.arc(cx, cy, r - size * 0.032, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#DDA952';
    ctx.lineWidth = size * 0.01;
    ctx.beginPath();
    ctx.arc(cx, cy, r - size * 0.062, 0, Math.PI * 2);
    ctx.stroke();

    // Twin bronze armor studs left & right
    for (const dir of [-1, 1]) {
      const sx = cx + dir * (r - size * 0.04);
      ctx.fillStyle = '#DDA952';
      ctx.strokeStyle = '#141011';
      ctx.lineWidth = size * 0.008;
      ctx.beginPath();
      ctx.arc(sx, cy, size * 0.024, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Bottom Spartan chevron plate
    const by = cy + r - size * 0.055;
    ctx.fillStyle = '#DDA952';
    ctx.strokeStyle = '#141011';
    ctx.lineWidth = size * 0.01;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.14, by + size * 0.01);
    ctx.lineTo(cx, by - size * 0.045);
    ctx.lineTo(cx + size * 0.14, by + size * 0.01);
    ctx.lineTo(cx + size * 0.11, by + size * 0.05);
    ctx.lineTo(cx, by + size * 0.005);
    ctx.lineTo(cx - size * 0.11, by + size * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
