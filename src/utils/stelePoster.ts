import type { MuscleGroup, WorkoutSession } from '../types/fitness';
import type { SessionPRSummary } from './personalRecords';
import {
  calculateExerciseVolume,
  calculateWorkoutVolume,
  countCompletedSets,
  formatVolume,
  formatWorkoutDate,
  formatWorkoutDuration,
} from './workoutMath';

export type PosterFinish = 'bone' | 'obsidian';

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

  // Draw two stylized architectural silhouettes: FRONT (left) & BACK (right)
  const drawFigure = (cx: number, isBack: boolean) => {
    const scale = Math.min(w / 260, h / 250);
    ctx.save();
    ctx.translate(cx, y + 14);
    ctx.scale(scale, scale);

    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.stroke;

    // Head
    ctx.beginPath();
    ctx.arc(0, 16, 12, 0, Math.PI * 2);
    ctx.fillStyle = palette.base;
    ctx.fill();
    ctx.stroke();

    // Neck
    ctx.fillStyle = fillFor('Neck');
    ctx.fillRect(-7, 27, 14, 9);
    ctx.strokeRect(-7, 27, 14, 9);

    // Shoulders / Delts
    ctx.fillStyle = fillFor('Shoulders');
    ctx.fillRect(-40, 36, 18, 22);
    ctx.strokeRect(-40, 36, 18, 22);
    ctx.fillRect(22, 36, 18, 22);
    ctx.strokeRect(22, 36, 18, 22);

    // Upper Torso (Chest on Front / Back on Back)
    ctx.fillStyle = fillFor(isBack ? 'Back' : 'Chest');
    ctx.beginPath();
    ctx.moveTo(-22, 36);
    ctx.lineTo(22, 36);
    ctx.lineTo(18, 76);
    ctx.lineTo(-18, 76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lower Torso (Core on Front / Lower Back on Back)
    ctx.fillStyle = fillFor(isBack ? 'Back' : 'Core');
    ctx.fillRect(-16, 78, 32, 30);
    ctx.strokeRect(-16, 78, 32, 30);

    // Upper Arms (Biceps on Front / Triceps on Back)
    ctx.fillStyle = fillFor(isBack ? 'Triceps' : 'Biceps');
    ctx.fillRect(-42, 60, 14, 30);
    ctx.strokeRect(-42, 60, 14, 30);
    ctx.fillRect(28, 60, 14, 30);
    ctx.strokeRect(28, 60, 14, 30);

    // Forearms
    ctx.fillStyle = fillFor('Forearms');
    ctx.fillRect(-43, 92, 12, 26);
    ctx.strokeRect(-43, 92, 12, 26);
    ctx.fillRect(31, 92, 12, 26);
    ctx.strokeRect(31, 92, 12, 26);

    if (isBack) {
      // Glutes
      ctx.fillStyle = fillFor('Glutes');
      ctx.fillRect(-20, 110, 19, 26);
      ctx.strokeRect(-20, 110, 19, 26);
      ctx.fillRect(1, 110, 19, 26);
      ctx.strokeRect(1, 110, 19, 26);

      // Hamstrings
      ctx.fillStyle = fillFor('Hamstrings');
      ctx.fillRect(-20, 138, 17, 46);
      ctx.strokeRect(-20, 138, 17, 46);
      ctx.fillRect(3, 138, 17, 46);
      ctx.strokeRect(3, 138, 17, 46);
    } else {
      // Quads
      ctx.fillStyle = fillFor('Quadriceps');
      ctx.fillRect(-20, 112, 17, 72);
      ctx.strokeRect(-20, 112, 17, 72);
      ctx.fillRect(3, 112, 17, 72);
      ctx.strokeRect(3, 112, 17, 72);
    }

    // Calves
    ctx.fillStyle = fillFor('Calves');
    ctx.fillRect(-19, 188, 15, 42);
    ctx.strokeRect(-19, 188, 15, 42);
    ctx.fillRect(4, 188, 15, 42);
    ctx.strokeRect(4, 188, 15, 42);

    ctx.restore();

    // Label below figure
    ctx.fillStyle = palette.muted;
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isBack ? 'POSTERIOR' : 'ANTERIOR', cx, y + h - 4);
  };

  drawFigure(x + w * 0.27, false);
  drawFigure(x + w * 0.73, true);
}

export interface RenderStelePosterOptions {
  workout: WorkoutSession;
  prSummary?: SessionPRSummary;
  championName?: string;
  championEpithet?: string;
  finish: PosterFinish;
}

/**
 * Renders a 1080×1920 (9:16) museum-grade HERACLES Stele Story Poster onto an
 * offscreen HTMLCanvasElement and returns a PNG data URL.
 */
export function renderStelePosterDataUrl(
  options: RenderStelePosterOptions,
): string | null {
  if (typeof document === 'undefined') return null;

  const { workout, prSummary, championName, championEpithet, finish } = options;
  const W = 1080;
  const H = 1920;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isBone = finish === 'bone';
  const pal = isBone
    ? {
        bg: '#f2ece6',
        surface: '#f7f3ee',
        band: '#e8dfd5',
        ink: '#141112',
        inkBody: '#3b302c',
        muted: '#63554e',
        rule: '#c8b8a8',
        ruleStrong: '#9f8d7d',
        accent: '#d91e36',
        accentInk: '#f7f3ee',
        gold: '#9e6b14',
        goldBg: '#f6ebd6',
        goldBorder: '#d2b278',
        muscleIdle: '#dfd5ca',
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

  // 1. Stone / Obsidian Background + Subtle Architectural Border
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  // Outer carved frame
  ctx.strokeStyle = pal.ruleStrong;
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Top crimson heritage bar
  ctx.fillStyle = pal.accent;
  ctx.fillRect(36, 36, W - 72, 16);

  // Subtle architectural corner notches
  ctx.fillStyle = pal.gold;
  ctx.fillRect(36, H - 48, W - 72, 12);

  const PAD = 82;
  const INNER_W = W - PAD * 2;
  let y = 110;

  // 2. Brand Masthead Row
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.accent;
  ctx.font = '800 24px "JetBrains Mono", monospace';
  ctx.fillText('HERACLES // INSCRIBED STELE', PAD, y);

  const ts = workout.finishedAt ?? workout.startedAt;
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.muted;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(formatWorkoutDate(ts).toUpperCase(), W - PAD, y);

  y += 26;
  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, y);
  ctx.lineTo(W - PAD, y);
  ctx.stroke();

  // 3. Monumental Workout Title
  y += 74;
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.ink;
  const titleFit = fitWrappedCanvasText(
    ctx,
    workout.title.toUpperCase(),
    INNER_W,
    [66, 56, 48, 42],
    2,
    800,
    '"Syne", "Barlow Condensed", sans-serif',
  );
  ctx.font = `800 ${titleFit.fontSize}px "Syne", "Barlow Condensed", sans-serif`;
  for (const line of titleFit.lines) {
    ctx.fillText(line, PAD, y, INNER_W);
    y += titleFit.lineHeight;
  }

  // Champion Identity + Funny Epithet Strip
  if (championName || championEpithet) {
    y += 6;
    const stripH = championEpithet ? 92 : 56;
    ctx.fillStyle = pal.goldBg;
    ctx.fillRect(PAD, y, INNER_W, stripH);
    ctx.fillStyle = pal.gold;
    ctx.fillRect(PAD, y, 8, stripH);
    ctx.strokeStyle = pal.goldBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(PAD, y, INNER_W, stripH);

    if (championName) {
      ctx.fillStyle = pal.muted;
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(`CHAMPION // ${championName.toUpperCase()}`, PAD + 26, y + 34);
    }
    if (championEpithet) {
      ctx.fillStyle = pal.ink;
      const epithetText = `“${championEpithet.toUpperCase()}”`;
      ctx.font =
        epithetText.length > 30
          ? '800 25px "Syne", "Barlow Condensed", sans-serif'
          : '800 30px "Syne", "Barlow Condensed", sans-serif';
      ctx.fillText(
        epithetText,
        PAD + 26,
        y + (championName ? 72 : 38),
        INNER_W - 44,
      );
    }
    y += stripH + 34;
  } else {
    y += 20;
  }

  // 4. 3-Column Monumental Telemetry Slab
  const totalVol = calculateWorkoutVolume(workout);
  const totalSets = countCompletedSets(workout);
  const durationLabel = formatWorkoutDuration(workout.startedAt, workout.finishedAt);

  const slabH = 166;
  ctx.fillStyle = pal.surface;
  ctx.fillRect(PAD, y, INNER_W, slabH);
  ctx.strokeStyle = pal.ruleStrong;
  ctx.lineWidth = 2;
  ctx.strokeRect(PAD, y, INNER_W, slabH);

  const colW = INNER_W / 3;
  const stats = [
    { label: 'TONNAGE', value: formatVolume(totalVol).toUpperCase(), color: pal.accent },
    { label: 'FORGE TIME', value: durationLabel.toUpperCase(), color: pal.ink },
    { label: 'SEALED SETS', value: String(totalSets), color: pal.gold },
  ];

  stats.forEach((st, idx) => {
    const cx = PAD + idx * colW;
    if (idx > 0) {
      ctx.strokeStyle = pal.rule;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx, y + slabH);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.muted;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(st.label, cx + colW / 2, y + 48);

    ctx.fillStyle = st.color;
    ctx.font = '800 54px "Barlow Condensed", sans-serif';
    ctx.fillText(st.value, cx + colW / 2, y + 118);
  });

  y += slabH + 26;

  // 5. Absurd Tonnage Equivalent Banner
  const comp = getTonnageComparison(totalVol);
  const compH = 104;
  ctx.fillStyle = pal.band;
  ctx.fillRect(PAD, y, INNER_W, compH);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(PAD, y, 8, compH);
  ctx.strokeStyle = pal.rule;
  ctx.strokeRect(PAD, y, INNER_W, compH);

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.accent;
  ctx.font = '800 19px "JetBrains Mono", monospace';
  ctx.fillText('TONNAGE EQUIVALENT', PAD + 26, y + 36);

  ctx.fillStyle = pal.ink;
  ctx.font = '800 36px "Barlow Condensed", sans-serif';
  ctx.fillText(comp.headline, PAD + 26, y + 80);

  y += compH + 34;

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

  // 8. Museum Engraved Footer Seal
  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, H - 150);
  ctx.lineTo(W - PAD, H - 150);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.ink;
  ctx.font = '800 32px "Syne", sans-serif';
  ctx.fillText('HERACLES', PAD, H - 96);

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.muted;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('XII LABOURS // CARVED IN STONE', W - PAD, H - 98);

  return canvas.toDataURL('image/png');
}
