import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import type { ThemeMode } from '../../utils/theme';
import { formatVolume, formatWeight } from '../../utils/workoutMath';
import { MonthlyHeatmap } from './MonthlyHeatmap';
import { MuscleDonutChart } from './MuscleDonutChart';
import { VolumeBarChart } from './VolumeBarChart';
import {
  formatCompactVolume,
  formatHoursMinutes,
  type MonthlyReportData,
} from './reportAnalytics';

interface MonthlyReportSectionProps {
  report: MonthlyReportData;
  themeMode: ThemeMode;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  canGoNext: boolean;
}

function DeltaStamp({ value }: { value: number | null }) {
  if (value === null) return null;
  const positive = value >= 0;
  return (
    <span
      className={[
        'inline-flex items-center gap-0.5 font-mono text-[10px] font-bold px-1.5 py-0.5 tabular-nums border',
        positive
          ? 'bg-[var(--h-done-bg)] border-[var(--h-done-border)] text-[var(--h-done-accent)]'
          : 'bg-[var(--h-danger-bg)] border-[var(--h-danger-border)] text-[var(--h-danger-ink)]',
      ].join(' ')}
    >
      {positive ? (
        <ArrowUpRight className="w-3 h-3" />
      ) : (
        <ArrowDownRight className="w-3 h-3" />
      )}
      {positive ? `+${value}%` : `${value}%`}
    </span>
  );
}

export function MonthlyReportSection({
  report,
  themeMode,
  onPrevMonth,
  onNextMonth,
  canGoNext,
}: MonthlyReportSectionProps) {
  return (
    <div>
      {/* Architectural Period Selector Bar (inset away from curved display edges) */}
      <div className="safe-x py-2 flex items-center justify-between gap-2 border-y border-[var(--h-rule)] bg-[var(--h-band)]">
        <button
          id="monthly-prev-btn"
          type="button"
          onClick={onPrevMonth}
          aria-label="Previous month"
          className="h-11 w-12 shrink-0 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] flex items-center justify-center text-[var(--h-ink)] hover:bg-[var(--h-accent)] hover:border-[var(--h-accent)] hover:text-[var(--h-accent-ink)] active:scale-95 transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center px-1 min-w-0 flex-1">
          <h2 className="font-condensed text-xl sm:text-2xl font-extrabold uppercase tracking-[0.06em] text-[var(--h-ink)] leading-none truncate">
            {report.monthLabel}
          </h2>
          <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--h-muted)] mt-1">
            MONTHLY SCROLL
          </p>
        </div>

        <button
          id="monthly-next-btn"
          type="button"
          disabled={!canGoNext}
          onClick={onNextMonth}
          aria-label="Next month"
          className="h-11 w-12 shrink-0 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] flex items-center justify-center text-[var(--h-ink)] hover:bg-[var(--h-accent)] hover:border-[var(--h-accent)] hover:text-[var(--h-accent-ink)] active:scale-95 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {report.totalWorkouts === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<BarChart3 className="w-6 h-6" />}
            title={`No Labours in ${report.monthLabel}`}
            description="Turn the scroll to another month, forge a new labour, or run the 1-year chronicle."
          />
        </div>
      ) : (
        <>
          {/* Ruled 2x2 Architectural Telemetry Grid */}
          <div className="grid grid-cols-2 border-b border-[var(--h-rule)] bg-[var(--h-surface)]">
            <div className="p-4 border-r border-b border-[var(--h-rule)] space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--h-muted)]">
                  TONNAGE
                </span>
                <DeltaStamp value={report.volumeDeltaPct} />
              </div>
              <p className="font-condensed text-4xl font-extrabold text-[var(--h-ink)] tabular-nums leading-none pt-1">
                {formatCompactVolume(report.totalVolumeKg)}
              </p>
              <p className="font-mono text-[10px] text-[var(--h-muted)] tabular-nums">
                AVG {formatCompactVolume(report.avgVolumePerWorkout)}/LABOUR
              </p>
            </div>

            <div className="p-4 border-b border-[var(--h-rule)] space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--h-muted)]">
                  LABOURS
                </span>
                <DeltaStamp value={report.workoutsDeltaPct} />
              </div>
              <p className="font-condensed text-4xl font-extrabold text-[var(--h-accent)] tabular-nums leading-none pt-1">
                {report.totalWorkouts}
              </p>
              <p className="font-mono text-[10px] text-[var(--h-muted)] tabular-nums">
                {report.totalSets} SETS CARVED
              </p>
            </div>

            <div className="p-4 border-r border-[var(--h-rule)] space-y-1">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--h-muted)] block">
                TIME AT THE FORGE
              </span>
              <p className="font-condensed text-3xl font-extrabold text-[var(--h-ink)] tabular-nums leading-none pt-1">
                {formatHoursMinutes(report.totalDurationMin)}
              </p>
              <p className="font-mono text-[10px] text-[var(--h-muted)] tabular-nums">
                AVG {report.avgDurationMin}M / LABOUR
              </p>
            </div>

            <div className="p-4 space-y-1">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--h-muted)] block">
                DOMINANT ARMOR
              </span>
              <p className="font-condensed text-2xl sm:text-3xl font-extrabold uppercase text-[var(--h-gold)] leading-[1.08] break-words pt-1">
                {report.muscleDistribution[0]?.muscle ?? '—'}
              </p>
              <p className="font-mono text-[10px] text-[var(--h-muted)] tabular-nums">
                {report.muscleDistribution[0]
                  ? `${report.muscleDistribution[0].sharePct}% BURDEN`
                  : 'NO DATA'}
              </p>
            </div>
          </div>

          <VolumeBarChart
            key={`monthly-bars-${report.year}-${report.monthIndex}`}
            sectionIndex="01"
            title="Weekly Burden"
            subtitle="Select any week pillar for raw tonnage & sets"
            buckets={report.weeklyBreakdown}
          />

          <MonthlyHeatmap
            key={`heatmap-${report.year}-${report.monthIndex}`}
            sectionIndex="02"
            monthLabel={report.monthLabel}
            firstDayOffsetMon={report.firstDayOffsetMon}
            days={report.days}
          />

          <MuscleDonutChart
            sectionIndex="03"
            title="Anatomical Armor"
            items={report.muscleDistribution}
            themeMode={themeMode}
          />

          {/* Monthly Personal Records */}
          {report.personalRecords.length > 0 && (
            <section className="border-t border-[var(--h-rule)] bg-[var(--h-band)] px-4 py-5 space-y-3">
              <div className="flex items-end justify-between">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-gold)] block">
                    04 // NEW MYTHS FORGED
                  </span>
                  <h3 className="font-display text-base font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] mt-0.5 inline-flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[var(--h-gold)]" />
                    Personal Records
                  </h3>
                </div>
                <span className="px-2 py-0.5 bg-[var(--h-badge-bg)] text-[var(--h-badge-ink)] font-mono text-[10px] font-extrabold">
                  {report.personalRecords.length}{' '}
                  {report.personalRecords.length === 1 ? 'PR' : 'PRs'}
                </span>
              </div>

              <div className="divide-y divide-[var(--h-rule-soft)] border border-[var(--h-rule)] bg-[var(--h-surface)]">
                {report.personalRecords.map((pr) => {
                  const delta =
                    Math.round(
                      (pr.newBestWeightKg - pr.previousBestWeightKg) * 10,
                    ) / 10;
                  return (
                    <div
                      key={pr.exerciseId}
                      className="px-3 py-2.5 flex items-start justify-between gap-2.5 border-l-2 border-l-[var(--h-accent)]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className={getExerciseNameClass(pr.exerciseName, 'compact')}>
                          {pr.exerciseName}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--h-muted)] tabular-nums mt-0.5">
                          PRIOR {formatWeight(pr.previousBestWeightKg)} KG
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-xs font-extrabold text-[var(--h-ink)] tabular-nums">
                          {formatWeight(pr.newBestWeightKg)} KG × {pr.reps}
                        </p>
                        <span className="font-mono text-[10px] font-bold text-[var(--h-accent)] tabular-nums">
                          +{formatWeight(delta)} KG FEAT
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Top Exercises Ledger */}
          <section className="border-t border-[var(--h-rule)] bg-[var(--h-canvas)] px-4 py-5 space-y-3">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
                05 // SIGNATURE TRIALS
              </span>
              <h3 className="font-display text-base font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] mt-0.5">
                Heaviest Trials
              </h3>
            </div>

            <div className="divide-y divide-[var(--h-rule-soft)] border border-[var(--h-rule)] bg-[var(--h-surface)]">
              {report.topExercises.map((ex, idx) => (
                <div
                  key={ex.exerciseId}
                  className="px-3 py-2.5 flex items-start justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <span className="font-mono text-xs font-extrabold text-[var(--h-accent)] w-5 shrink-0 tabular-nums mt-0.5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={getExerciseNameClass(ex.name, 'compact')}>
                        {ex.name}
                      </p>
                      <p className="font-mono text-[10px] text-[var(--h-muted)] tabular-nums mt-0.5">
                        {ex.sessionsCount}× · PEAK{' '}
                        {formatWeight(ex.bestWeightKg)}KG×{ex.bestRepsAtMax} ·
                        e1RM {formatWeight(ex.bestEstimated1RM)}KG
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-extrabold text-[var(--h-ink)] tabular-nums shrink-0 mt-0.5">
                    {formatVolume(ex.totalVolumeKg)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
