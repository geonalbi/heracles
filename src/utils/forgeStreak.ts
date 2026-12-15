import type { WorkoutSession } from '../types/fitness';
import type { SessionPRSummary } from './personalRecords';
import { calculateWorkoutVolume } from './workoutMath';

export interface ForgeMosaicCell {
  dateKey: string;
  dateLabel: string;
  isFuture: boolean;
  isToday: boolean;
  workoutsCount: number;
  totalVolumeKg: number;
  prCount: number;
  titles: string[];
  /** 0 = idle, 1 = bronze, 2 = crimson, 3 = molten crimson, 4 = PR gold */
  level: 0 | 1 | 2 | 3 | 4;
}

export interface ForgeStreakSummary {
  currentWeeks: number;
  longestWeeks: number;
  trainedThisWeek: boolean;
  activeDaysLast84: number;
  prDaysLast84: number;
}

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Monday-start week key (YYYY-MM-DD of that week's Monday). */
function toMondayWeekKey(ts: number): string {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const dayOfWeek = d.getDay(); // 0=Sun..6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  d.setDate(d.getDate() + diffToMonday);
  return toLocalDateKey(d);
}

function addDays(base: Date, delta: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + delta);
  return next;
}

export function computeWeeklyStreak(
  workouts: WorkoutSession[],
  nowMs = Date.now(),
): ForgeStreakSummary {
  const today = new Date(nowMs);
  today.setHours(0, 0, 0, 0);
  const currentWeekKey = toMondayWeekKey(today.getTime());
  const prevWeekKey = toMondayWeekKey(addDays(today, -7).getTime());

  const activeWeeks = new Set<string>();
  const activeDayKeys84 = new Set<string>();
  const cutoff84Ms = addDays(today, -83).getTime();

  for (const w of workouts) {
    const ts = w.finishedAt ?? w.startedAt;
    activeWeeks.add(toMondayWeekKey(ts));
    if (ts >= cutoff84Ms) {
      activeDayKeys84.add(toLocalDateKey(new Date(ts)));
    }
  }

  const trainedThisWeek = activeWeeks.has(currentWeekKey);

  // Walk backwards week-by-week for current streak
  let currentWeeks = 0;
  let cursor = trainedThisWeek
    ? new Date(today)
    : activeWeeks.has(prevWeekKey)
      ? addDays(today, -7)
      : null;

  if (cursor) {
    while (activeWeeks.has(toMondayWeekKey(cursor.getTime()))) {
      currentWeeks += 1;
      cursor = addDays(cursor, -7);
    }
  }

  // Compute longest streak across all recorded weeks
  const sortedWeekTimestamps = Array.from(activeWeeks)
    .map((key) => {
      const [y, m, d] = key.split('-').map(Number);
      return new Date(y, m - 1, d).getTime();
    })
    .sort((a, b) => a - b);

  let longestWeeks = 0;
  let run = 0;
  const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  for (let i = 0; i < sortedWeekTimestamps.length; i += 1) {
    if (
      i > 0 &&
      Math.round((sortedWeekTimestamps[i] - sortedWeekTimestamps[i - 1]) / ONE_WEEK_MS) === 1
    ) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestWeeks) longestWeeks = run;
  }

  return {
    currentWeeks,
    longestWeeks,
    trainedThisWeek,
    activeDaysLast84: activeDayKeys84.size,
    prDaysLast84: 0,
  };
}

export function buildForgeMosaic(
  workouts: WorkoutSession[],
  prSummaryMap: Map<string, SessionPRSummary>,
  weeks = 12,
  nowMs = Date.now(),
): {
  columns: ForgeMosaicCell[][];
  monthMarkers: Array<{ colIndex: number; label: string }>;
  streak: ForgeStreakSummary;
} {
  const today = new Date(nowMs);
  today.setHours(0, 0, 0, 0);
  const todayKey = toLocalDateKey(today);

  // End on Sunday of the current week so columns stay aligned Mon..Sun
  const dow = today.getDay(); // 0=Sun..6=Sat
  const daysToSunday = dow === 0 ? 0 : 7 - dow;
  const gridEnd = addDays(today, daysToSunday);
  const totalDays = weeks * 7;
  const gridStart = addDays(gridEnd, -(totalDays - 1));

  // Aggregate workouts per local dateKey
  const byDate = new Map<
    string,
    { count: number; volumeKg: number; prCount: number; titles: string[] }
  >();

  let maxDayVol = 0;
  for (const w of workouts) {
    const ts = w.finishedAt ?? w.startedAt;
    const key = toLocalDateKey(new Date(ts));
    const vol = calculateWorkoutVolume(w);
    const prCount = prSummaryMap.get(w.id)?.totalMedals ?? 0;
    const existing = byDate.get(key) ?? {
      count: 0,
      volumeKg: 0,
      prCount: 0,
      titles: [],
    };
    existing.count += 1;
    existing.volumeKg += vol;
    existing.prCount += prCount;
    existing.titles.push(w.title);
    byDate.set(key, existing);
    if (existing.volumeKg > maxDayVol) {
      maxDayVol = existing.volumeKg;
    }
  }

  const columns: ForgeMosaicCell[][] = [];
  const monthMarkers: Array<{ colIndex: number; label: string }> = [];
  let lastMonthSeen = -1;
  let prDaysCount = 0;

  for (let col = 0; col < weeks; col += 1) {
    const weekCells: ForgeMosaicCell[] = [];
    for (let row = 0; row < 7; row += 1) {
      const cellDate = addDays(gridStart, col * 7 + row);
      const dateKey = toLocalDateKey(cellDate);
      const isFuture = cellDate.getTime() > today.getTime();
      const isToday = dateKey === todayKey;
      const entry = byDate.get(dateKey);

      if (row === 0) {
        const m = cellDate.getMonth();
        if (m !== lastMonthSeen) {
          lastMonthSeen = m;
          monthMarkers.push({
            colIndex: col,
            label: cellDate.toLocaleDateString('en-US', { month: 'short' }),
          });
        }
      }

      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (entry && entry.count > 0 && !isFuture) {
        if (entry.prCount > 0) {
          level = 4;
          prDaysCount += 1;
        } else if (maxDayVol > 0) {
          const ratio = entry.volumeKg / maxDayVol;
          level = ratio >= 0.68 ? 3 : ratio >= 0.34 ? 2 : 1;
        } else {
          level = 2;
        }
      }

      weekCells.push({
        dateKey,
        dateLabel: cellDate.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
        isFuture,
        isToday,
        workoutsCount: entry?.count ?? 0,
        totalVolumeKg: entry?.volumeKg ?? 0,
        prCount: entry?.prCount ?? 0,
        titles: entry?.titles ?? [],
        level,
      });
    }
    columns.push(weekCells);
  }

  const streak = computeWeeklyStreak(workouts, nowMs);
  streak.prDaysLast84 = prDaysCount;

  return { columns, monthMarkers, streak };
}
