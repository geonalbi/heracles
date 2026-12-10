import type { MuscleGroup, WorkoutSession } from '../../types/fitness';
import {
  calculateExerciseVolume,
  calculateWorkoutVolume,
  countCompletedSets,
  formatVolume,
} from '../../utils/workoutMath';

export const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export interface MuscleDistributionItem {
  muscle: MuscleGroup;
  volumeKg: number;
  setsCount: number;
  sharePct: number;
}

export interface ExerciseAnalyticsItem {
  exerciseId: string;
  name: string;
  primaryMuscle: MuscleGroup;
  sessionsCount: number;
  totalSets: number;
  totalVolumeKg: number;
  bestWeightKg: number;
  bestRepsAtMax: number;
  bestEstimated1RM: number;
  startWeightKg: number;
  gainKg: number;
}

export interface MonthlyPersonalRecord {
  exerciseId: string;
  exerciseName: string;
  newBestWeightKg: number;
  previousBestWeightKg: number;
  reps: number;
  achievedAt: number;
}

export interface HeatmapDayCell {
  day: number;
  dateKey: string;
  workoutsCount: number;
  volumeKg: number;
  intensity: 0 | 1 | 2 | 3 | 4;
  workouts: WorkoutSession[];
}

export interface VolumeBucket {
  key: string;
  label: string;
  sublabel?: string;
  volumeKg: number;
  workoutsCount: number;
  setsCount: number;
  durationMin: number;
  monthIndex?: number;
}

export interface MonthlyReportData {
  year: number;
  monthIndex: number; // 0..11
  monthLabel: string;
  totalWorkouts: number;
  totalVolumeKg: number;
  totalSets: number;
  totalDurationMin: number;
  avgVolumePerWorkout: number;
  avgDurationMin: number;
  volumeDeltaPct: number | null;
  workoutsDeltaPct: number | null;
  firstDayOffsetMon: number; // 0 (Mon) .. 6 (Sun)
  days: HeatmapDayCell[];
  weeklyBreakdown: VolumeBucket[];
  muscleDistribution: MuscleDistributionItem[];
  topExercises: ExerciseAnalyticsItem[];
  personalRecords: MonthlyPersonalRecord[];
}

export interface QuarterSummary {
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  volumeKg: number;
  workoutsCount: number;
  setsCount: number;
}

export interface AnnualReportData {
  year: number;
  totalWorkouts: number;
  totalVolumeKg: number;
  totalSets: number;
  totalDurationMin: number;
  avgWorkoutsPerWeek: number;
  avgVolumePerWorkout: number;
  longestWeeklyStreak: number;
  activeMonths: number;
  bestMonth: VolumeBucket | null;
  monthlyTrend: VolumeBucket[];
  quarters: QuarterSummary[];
  muscleDistribution: MuscleDistributionItem[];
  topExercises: ExerciseAnalyticsItem[];
}

function getWorkoutTimestamp(workout: WorkoutSession): number {
  return workout.finishedAt ?? workout.startedAt;
}

function getWorkoutDurationMin(workout: WorkoutSession): number {
  const end = workout.finishedAt ?? workout.startedAt;
  return Math.max(1, Math.round((end - workout.startedAt) / 60000));
}

function estimateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return Math.round(weightKg * (1 + Math.min(reps, 15) / 30) * 10) / 10;
}

function computeMuscleDistribution(
  workouts: WorkoutSession[],
): MuscleDistributionItem[] {
  const map = new Map<MuscleGroup, { volumeKg: number; setsCount: number }>();

  for (const workout of workouts) {
    for (const ex of workout.exercises) {
      const vol = calculateExerciseVolume(ex);
      const sets = ex.sets.filter((s) => s.completed).length;
      const existing = map.get(ex.primaryMuscle) ?? { volumeKg: 0, setsCount: 0 };
      existing.volumeKg += vol;
      existing.setsCount += sets;
      map.set(ex.primaryMuscle, existing);
    }
  }

  const totalVolume = Array.from(map.values()).reduce(
    (sum, item) => sum + item.volumeKg,
    0,
  );
  const totalSets = Array.from(map.values()).reduce(
    (sum, item) => sum + item.setsCount,
    0,
  );

  return Array.from(map.entries())
    .map(([muscle, stats]) => ({
      muscle,
      volumeKg: Math.round(stats.volumeKg),
      setsCount: stats.setsCount,
      sharePct:
        totalVolume > 0
          ? Math.round((stats.volumeKg / totalVolume) * 1000) / 10
          : totalSets > 0
            ? Math.round((stats.setsCount / totalSets) * 1000) / 10
            : 0,
    }))
    .sort((a, b) => b.volumeKg - a.volumeKg || b.setsCount - a.setsCount);
}

function computeTopExercises(
  workouts: WorkoutSession[],
): ExerciseAnalyticsItem[] {
  const chronological = [...workouts].sort(
    (a, b) => getWorkoutTimestamp(a) - getWorkoutTimestamp(b),
  );

  const map = new Map<string, ExerciseAnalyticsItem>();

  for (const workout of chronological) {
    for (const ex of workout.exercises) {
      const completedSets = ex.sets.filter((s) => s.completed);
      if (completedSets.length === 0) continue;

      const vol = calculateExerciseVolume(ex);
      let sessionMaxWeight = 0;
      let sessionMaxReps = 0;
      let sessionMax1RM = 0;

      for (const s of completedSets) {
        const w = s.weightKg ?? 0;
        const r = s.reps ?? 0;
        const e1rm = estimateOneRepMax(w, r);
        if (w > sessionMaxWeight || (w === sessionMaxWeight && r > sessionMaxReps)) {
          sessionMaxWeight = w;
          sessionMaxReps = r;
        }
        if (e1rm > sessionMax1RM) {
          sessionMax1RM = e1rm;
        }
      }

      const existing = map.get(ex.exerciseId);
      if (!existing) {
        map.set(ex.exerciseId, {
          exerciseId: ex.exerciseId,
          name: ex.exerciseName,
          primaryMuscle: ex.primaryMuscle,
          sessionsCount: 1,
          totalSets: completedSets.length,
          totalVolumeKg: Math.round(vol),
          bestWeightKg: sessionMaxWeight,
          bestRepsAtMax: sessionMaxReps,
          bestEstimated1RM: sessionMax1RM,
          startWeightKg: sessionMaxWeight,
          gainKg: 0,
        });
      } else {
        existing.sessionsCount += 1;
        existing.totalSets += completedSets.length;
        existing.totalVolumeKg += Math.round(vol);
        if (
          sessionMaxWeight > existing.bestWeightKg ||
          (sessionMaxWeight === existing.bestWeightKg &&
            sessionMaxReps > existing.bestRepsAtMax)
        ) {
          existing.bestWeightKg = sessionMaxWeight;
          existing.bestRepsAtMax = sessionMaxReps;
        }
        if (sessionMax1RM > existing.bestEstimated1RM) {
          existing.bestEstimated1RM = sessionMax1RM;
        }
        existing.gainKg =
          Math.round((existing.bestWeightKg - existing.startWeightKg) * 10) / 10;
      }
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.totalVolumeKg - a.totalVolumeKg)
    .slice(0, 6);
}

function getIsoWeekKey(timestamp: number): string {
  const date = new Date(timestamp);
  const target = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function computeLongestWeeklyStreak(workouts: WorkoutSession[]): number {
  if (workouts.length === 0) return 0;
  const weekStarts = new Set<number>();

  for (const w of workouts) {
    const d = new Date(getWorkoutTimestamp(w));
    const day = (d.getDay() + 6) % 7; // Mon=0..Sun=6
    const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
    monday.setHours(0, 0, 0, 0);
    weekStarts.add(monday.getTime());
  }

  const sortedWeeks = Array.from(weekStarts).sort((a, b) => a - b);
  let longest = 1;
  let current = 1;
  const oneWeekMs = 7 * 24 * 60 * 60 * 1000;

  for (let i = 1; i < sortedWeeks.length; i += 1) {
    const diff = sortedWeeks[i] - sortedWeeks[i - 1];
    if (diff >= oneWeekMs - 6 * 3600 * 1000 && diff <= oneWeekMs + 6 * 3600 * 1000) {
      current += 1;
      if (current > longest) longest = current;
    } else {
      current = 1;
    }
  }

  return longest;
}

export function getAvailableYears(workouts: WorkoutSession[]): number[] {
  const currentYear = new Date().getFullYear();
  const years = new Set<number>([currentYear]);
  for (const w of workouts) {
    years.add(new Date(getWorkoutTimestamp(w)).getFullYear());
  }
  return Array.from(years).sort((a, b) => b - a);
}

export function computeMonthlyReport(
  allWorkouts: WorkoutSession[],
  year: number,
  monthIndex: number,
): MonthlyReportData {
  const monthStartMs = new Date(year, monthIndex, 1, 0, 0, 0, 0).getTime();
  const nextMonthStartMs = new Date(year, monthIndex + 1, 1, 0, 0, 0, 0).getTime();

  const prevMonthDate = new Date(year, monthIndex - 1, 1);
  const prevYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth();

  const monthWorkouts = allWorkouts.filter((w) => {
    const ts = getWorkoutTimestamp(w);
    return ts >= monthStartMs && ts < nextMonthStartMs;
  });

  const prevMonthWorkouts = allWorkouts.filter((w) => {
    const d = new Date(getWorkoutTimestamp(w));
    return d.getFullYear() === prevYear && d.getMonth() === prevMonth;
  });

  const totalWorkouts = monthWorkouts.length;
  const totalVolumeKg = Math.round(
    monthWorkouts.reduce((sum, w) => sum + calculateWorkoutVolume(w), 0),
  );
  const totalSets = monthWorkouts.reduce(
    (sum, w) => sum + countCompletedSets(w),
    0,
  );
  const totalDurationMin = monthWorkouts.reduce(
    (sum, w) => sum + getWorkoutDurationMin(w),
    0,
  );

  const prevVolume = prevMonthWorkouts.reduce(
    (sum, w) => sum + calculateWorkoutVolume(w),
    0,
  );
  const volumeDeltaPct =
    prevVolume > 0
      ? Math.round(((totalVolumeKg - prevVolume) / prevVolume) * 100)
      : null;
  const workoutsDeltaPct =
    prevMonthWorkouts.length > 0
      ? Math.round(
          ((totalWorkouts - prevMonthWorkouts.length) /
            prevMonthWorkouts.length) *
            100,
        )
      : null;

  // Calendar Heatmap
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const firstDayDow = new Date(year, monthIndex, 1).getDay(); // 0=Sun..6=Sat
  const firstDayOffsetMon = (firstDayDow + 6) % 7;

  const byDay = new Map<number, WorkoutSession[]>();
  for (const w of monthWorkouts) {
    const day = new Date(getWorkoutTimestamp(w)).getDate();
    const list = byDay.get(day) ?? [];
    list.push(w);
    byDay.set(day, list);
  }

  let maxDayVol = 0;
  for (const list of byDay.values()) {
    const dayVol = list.reduce((s, w) => s + calculateWorkoutVolume(w), 0);
    if (dayVol > maxDayVol) maxDayVol = dayVol;
  }

  const days: HeatmapDayCell[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const list = byDay.get(day) ?? [];
    const vol = Math.round(
      list.reduce((s, w) => s + calculateWorkoutVolume(w), 0),
    );
    let intensity: 0 | 1 | 2 | 3 | 4 = 0;
    if (list.length > 0) {
      const ratio = maxDayVol > 0 ? vol / maxDayVol : 1;
      if (ratio >= 0.8) intensity = 4;
      else if (ratio >= 0.55) intensity = 3;
      else if (ratio >= 0.3) intensity = 2;
      else intensity = 1;
    }

    days.push({
      day,
      dateKey: `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      workoutsCount: list.length,
      volumeKg: vol,
      intensity,
      workouts: list,
    });
  }

  // Weekly Breakdown (W1: 1-7, W2: 8-14, W3: 15-21, W4: 22-28, W5: 29-31)
  const weekRanges: Array<[number, number, string]> = [
    [1, 7, 'W1'],
    [8, 14, 'W2'],
    [15, 21, 'W3'],
    [22, 28, 'W4'],
  ];
  if (daysInMonth > 28) {
    weekRanges.push([29, daysInMonth, 'W5']);
  }

  const weeklyBreakdown: VolumeBucket[] = weekRanges.map(([startD, endD, label]) => {
    const slice = monthWorkouts.filter((w) => {
      const d = new Date(getWorkoutTimestamp(w)).getDate();
      return d >= startD && d <= endD;
    });
    return {
      key: `${year}-${monthIndex}-${label}`,
      label,
      sublabel: `${SHORT_MONTHS[monthIndex]} ${startD}–${endD}`,
      volumeKg: Math.round(
        slice.reduce((s, w) => s + calculateWorkoutVolume(w), 0),
      ),
      workoutsCount: slice.length,
      setsCount: slice.reduce((s, w) => s + countCompletedSets(w), 0),
      durationMin: slice.reduce((s, w) => s + getWorkoutDurationMin(w), 0),
    };
  });

  // Personal Records achieved during this month vs all prior history
  const priorBestByExercise = new Map<string, number>();
  for (const w of allWorkouts) {
    if (getWorkoutTimestamp(w) >= monthStartMs) continue;
    for (const ex of w.exercises) {
      for (const s of ex.sets) {
        if (!s.completed) continue;
        const weight = s.weightKg ?? 0;
        const prev = priorBestByExercise.get(ex.exerciseId) ?? 0;
        if (weight > prev) priorBestByExercise.set(ex.exerciseId, weight);
      }
    }
  }

  const prMap = new Map<string, MonthlyPersonalRecord>();
  const chronologicalMonth = [...monthWorkouts].sort(
    (a, b) => getWorkoutTimestamp(a) - getWorkoutTimestamp(b),
  );

  for (const w of chronologicalMonth) {
    const ts = getWorkoutTimestamp(w);
    for (const ex of w.exercises) {
      const baseline = priorBestByExercise.get(ex.exerciseId) ?? 0;
      for (const s of ex.sets) {
        if (!s.completed) continue;
        const weight = s.weightKg ?? 0;
        const reps = s.reps ?? 0;
        if (weight <= 0 || baseline <= 0) continue;

        const currentBest = prMap.get(ex.exerciseId)?.newBestWeightKg ?? baseline;
        if (weight > currentBest) {
          prMap.set(ex.exerciseId, {
            exerciseId: ex.exerciseId,
            exerciseName: ex.exerciseName,
            newBestWeightKg: weight,
            previousBestWeightKg: baseline,
            reps,
            achievedAt: ts,
          });
        }
      }
    }
  }

  const personalRecords = Array.from(prMap.values())
    .sort(
      (a, b) =>
        b.newBestWeightKg -
        b.previousBestWeightKg -
        (a.newBestWeightKg - a.previousBestWeightKg),
    )
    .slice(0, 5);

  return {
    year,
    monthIndex,
    monthLabel: `${FULL_MONTHS[monthIndex]} ${year}`,
    totalWorkouts,
    totalVolumeKg,
    totalSets,
    totalDurationMin,
    avgVolumePerWorkout:
      totalWorkouts > 0 ? Math.round(totalVolumeKg / totalWorkouts) : 0,
    avgDurationMin:
      totalWorkouts > 0 ? Math.round(totalDurationMin / totalWorkouts) : 0,
    volumeDeltaPct,
    workoutsDeltaPct,
    firstDayOffsetMon,
    days,
    weeklyBreakdown,
    muscleDistribution: computeMuscleDistribution(monthWorkouts),
    topExercises: computeTopExercises(monthWorkouts),
    personalRecords,
  };
}

export function computeAnnualReport(
  allWorkouts: WorkoutSession[],
  year: number,
): AnnualReportData {
  const yearWorkouts = allWorkouts.filter(
    (w) => new Date(getWorkoutTimestamp(w)).getFullYear() === year,
  );

  const totalWorkouts = yearWorkouts.length;
  const totalVolumeKg = Math.round(
    yearWorkouts.reduce((sum, w) => sum + calculateWorkoutVolume(w), 0),
  );
  const totalSets = yearWorkouts.reduce(
    (sum, w) => sum + countCompletedSets(w),
    0,
  );
  const totalDurationMin = yearWorkouts.reduce(
    (sum, w) => sum + getWorkoutDurationMin(w),
    0,
  );

  const monthlyTrend: VolumeBucket[] = SHORT_MONTHS.map((label, monthIndex) => {
    const slice = yearWorkouts.filter(
      (w) => new Date(getWorkoutTimestamp(w)).getMonth() === monthIndex,
    );
    return {
      key: `${year}-${monthIndex}`,
      label,
      sublabel: `${FULL_MONTHS[monthIndex]} ${year}`,
      volumeKg: Math.round(
        slice.reduce((s, w) => s + calculateWorkoutVolume(w), 0),
      ),
      workoutsCount: slice.length,
      setsCount: slice.reduce((s, w) => s + countCompletedSets(w), 0),
      durationMin: slice.reduce((s, w) => s + getWorkoutDurationMin(w), 0),
      monthIndex,
    };
  });

  const activeMonths = monthlyTrend.filter((m) => m.workoutsCount > 0).length;
  const bestMonth =
    monthlyTrend
      .filter((m) => m.workoutsCount > 0)
      .sort((a, b) => b.volumeKg - a.volumeKg)[0] ?? null;

  const uniqueWeeks = new Set(
    yearWorkouts.map((w) => getIsoWeekKey(getWorkoutTimestamp(w))),
  );
  const activeWeekSpan = Math.max(1, uniqueWeeks.size);
  const avgWorkoutsPerWeek =
    totalWorkouts > 0
      ? Math.round((totalWorkouts / activeWeekSpan) * 10) / 10
      : 0;

  const quarters: QuarterSummary[] = (['Q1', 'Q2', 'Q3', 'Q4'] as const).map(
    (quarter, qIdx) => {
      const startM = qIdx * 3;
      const slice = monthlyTrend.slice(startM, startM + 3);
      return {
        quarter,
        volumeKg: slice.reduce((s, m) => s + m.volumeKg, 0),
        workoutsCount: slice.reduce((s, m) => s + m.workoutsCount, 0),
        setsCount: slice.reduce((s, m) => s + m.setsCount, 0),
      };
    },
  );

  return {
    year,
    totalWorkouts,
    totalVolumeKg,
    totalSets,
    totalDurationMin,
    avgWorkoutsPerWeek,
    avgVolumePerWorkout:
      totalWorkouts > 0 ? Math.round(totalVolumeKg / totalWorkouts) : 0,
    longestWeeklyStreak: computeLongestWeeklyStreak(yearWorkouts),
    activeMonths,
    bestMonth,
    monthlyTrend,
    quarters,
    muscleDistribution: computeMuscleDistribution(yearWorkouts),
    topExercises: computeTopExercises(yearWorkouts),
  };
}

export function formatCompactVolume(volumeKg: number): string {
  if (!Number.isFinite(volumeKg) || volumeKg <= 0) return '0 kg';
  if (volumeKg >= 1_000_000) {
    return `${(volumeKg / 1000).toFixed(0)}t`;
  }
  if (volumeKg >= 10_000) {
    return `${(volumeKg / 1000).toFixed(1)}t`;
  }
  return `${Math.round(volumeKg).toLocaleString('en-US')} kg`;
}

export function formatHoursMinutes(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0m';
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins}m`;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export interface MythicRank {
  title: string;
  tier: string;
}

export function getHeraclesRank(totalLabours: number): MythicRank {
  if (totalLabours >= 150) {
    return { title: 'Immortal of Olympus', tier: 'XII' };
  }
  if (totalLabours >= 100) {
    return { title: 'Bearer of Atlas', tier: 'XI' };
  }
  if (totalLabours >= 60) {
    return { title: 'Tamer of Cerberus', tier: 'IX' };
  }
  if (totalLabours >= 30) {
    return { title: 'Breaker of the Hydra', tier: 'VI' };
  }
  if (totalLabours >= 12) {
    return { title: 'Slayer of Nemea', tier: 'III' };
  }
  return { title: 'Initiate of Thebes', tier: 'I' };
}

export function formatMonthlySummaryText(report: MonthlyReportData): string {
  const lines = [
    `HERACLES // Monthly Scroll — ${report.monthLabel}`,
    `• Labours Sealed: ${report.totalWorkouts}`,
    `• Iron Tonnage: ${formatVolume(report.totalVolumeKg)}`,
    `• Completed Sets: ${report.totalSets}`,
    `• Time at the Forge: ${formatHoursMinutes(report.totalDurationMin)}`,
  ];
  if (report.muscleDistribution.length > 0) {
    lines.push(
      `• Dominant Armor: ${report.muscleDistribution[0].muscle} (${report.muscleDistribution[0].sharePct}%)`,
    );
  }
  if (report.personalRecords.length > 0) {
    lines.push(
      `• New Myths (PRs): ${report.personalRecords.map((p) => `${p.exerciseName} (${p.newBestWeightKg} kg)`).join(', ')}`,
    );
  }
  return lines.join('\n');
}

export function formatAnnualSummaryText(report: AnnualReportData): string {
  const rank = getHeraclesRank(report.totalWorkouts);
  const lines = [
    `HERACLES // Annual Monolith — ${report.year}`,
    `• Rank: ${rank.title} (${rank.tier})`,
    `• Labours Completed: ${report.totalWorkouts}`,
    `• Weight of the Heavens: ${formatVolume(report.totalVolumeKg)}`,
    `• Total Sets: ${report.totalSets}`,
    `• Time at the Forge: ${formatHoursMinutes(report.totalDurationMin)}`,
    `• Longest Streak: ${report.longestWeeklyStreak} consecutive weeks`,
  ];
  if (report.bestMonth) {
    lines.push(
      `• Peak Month: ${report.bestMonth.sublabel} (${formatVolume(report.bestMonth.volumeKg)})`,
    );
  }
  return lines.join('\n');
}
