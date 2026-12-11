import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Flame,
  Trophy,
} from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import type { ThemeMode } from '../../utils/theme';
import { formatVolume, formatWeight } from '../../utils/workoutMath';
import { MuscleDonutChart } from './MuscleDonutChart';
import { VolumeBarChart } from './VolumeBarChart';
import {
  formatCompactVolume,
  formatHoursMinutes,
  getHeraclesRank,
  type AnnualReportData,
} from './reportAnalytics';

interface AnnualReportSectionProps {
  report: AnnualReportData;
  themeMode: ThemeMode;
  availableYears: number[];
  onSelectYear: (year: number) => void;
  onDrillDownMonth: (year: number, monthIndex: number) => void;
}

export function AnnualReportSection({
  report,
  themeMode,
  availableYears,
  onSelectYear,
  onDrillDownMonth,
}: AnnualReportSectionProps) {
  const sortedYears = [...availableYears].sort((a, b) => a - b);
  const currentIdx = sortedYears.indexOf(report.year);
  const canPrev = currentIdx > 0;
  const canNext = currentIdx >= 0 && currentIdx < sortedYears.length - 1;

  const maxQuarterVol = Math.max(1, ...report.quarters.map((q) => q.volumeKg));
  const mythicRank = getHeraclesRank(report.totalWorkouts);

  return (
    <div>
      {/* Architectural Year Selector (inset away from curved display edges) */}
      <div className="safe-x py-2 flex items-center justify-between gap-2 border-y border-[var(--h-rule)] bg-[var(--h-band)]">
        <button
          id="annual-prev-year-btn"
          type="button"
          disabled={!canPrev}
          onClick={() => canPrev && onSelectYear(sortedYears[currentIdx - 1])}
          aria-label="Previous year"
          className="h-11 w-12 shrink-0 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] flex items-center justify-center text-[var(--h-ink)] hover:bg-[var(--h-accent)] hover:border-[var(--h-accent)] hover:text-[var(--h-accent-ink)] active:scale-95 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center px-1 min-w-0 flex-1">
          <h2 className="font-condensed text-xl sm:text-2xl font-extrabold uppercase tracking-[0.06em] text-[var(--h-ink)] leading-none truncate">
            {report.year} MONOLITH
          </h2>
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] sm:tracking-[0.18em] text-[var(--h-muted)] mt-1 truncate">
            YEAR-IN-REVIEW FEATS OF STRENGTH
          </p>
        </div>

        <button
          id="annual-next-year-btn"
          type="button"
          disabled={!canNext}
          onClick={() => canNext && onSelectYear(sortedYears[currentIdx + 1])}
          aria-label="Next year"
          className="h-11 w-12 shrink-0 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] flex items-center justify-center text-[var(--h-ink)] hover:bg-[var(--h-accent)] hover:border-[var(--h-accent)] hover:text-[var(--h-accent-ink)] active:scale-95 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {report.totalWorkouts === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<BarChart3 className="w-6 h-6" />}
            title={`No Labours Carved in ${report.year}`}
            description="Forge your first workout or run the 1-year chronicle to erect your annual monolith."
          />
        </div>
      ) : (
        <>
          {/* Monumental Year-in-Review Slab with Mythic Rank */}
          <section className="relative bg-[var(--h-surface)] border-b border-[var(--h-rule)] overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[var(--h-accent)]" />

            <div className="pl-5 pr-4 pt-5 pb-4 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-gold)]">
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    {report.year} WEIGHT OF THE HEAVENS
                  </span>

                  {report.bestMonth && (
                    <div className="inline-flex items-center gap-1.5 border border-[var(--h-accent-border)] bg-[var(--h-accent-soft)] px-2 py-1 shrink-0">
                      <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--h-muted)]">
                        ZENITH
                      </span>
                      <span className="font-mono text-[10px] font-extrabold uppercase text-[var(--h-accent)]">
                        {report.bestMonth.label}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-baseline flex-wrap gap-x-2.5 gap-y-1">
                    <span
                      id="annual-total-volume"
                      className="font-condensed text-6xl font-extrabold text-[var(--h-ink)] tracking-tight tabular-nums leading-[0.9]"
                    >
                      {(report.totalVolumeKg / 1000).toFixed(1)}
                    </span>
                    <span className="font-display text-base font-extrabold uppercase text-[var(--h-accent)]">
                      TONNES
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-[var(--h-muted)] tabular-nums mt-1.5">
                    {formatVolume(report.totalVolumeKg).toUpperCase()} //{' '}
                    {report.totalSets.toLocaleString('en-US')} SETS
                  </p>
                </div>

                {/* Dynamic Heracles Mythic Rank Stamp */}
                <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-gold)]">
                  <span>RANK {mythicRank.tier}</span>
                  <span className="opacity-50">//</span>
                  <span className="text-[var(--h-ink)]">{mythicRank.title}</span>
                </div>
              </div>

              {/* Ruled 3-Column Annual Telemetry Strip */}
              <div className="grid grid-cols-3 border-t border-[var(--h-rule-soft)] pt-3 gap-2">
                <div>
                  <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--h-muted)] block">
                    LABOURS
                  </span>
                  <span className="font-condensed text-2xl font-extrabold text-[var(--h-ink)] tabular-nums leading-tight">
                    {report.totalWorkouts}
                  </span>
                  <span className="font-mono text-[9px] text-[var(--h-muted)] block tabular-nums">
                    {report.avgWorkoutsPerWeek}/WK AVG
                  </span>
                </div>

                <div className="border-l border-[var(--h-rule-soft)] pl-2.5">
                  <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--h-muted)] block">
                    FORGE TIME
                  </span>
                  <span className="font-condensed text-2xl font-extrabold text-[var(--h-ink)] tabular-nums leading-tight">
                    {formatHoursMinutes(report.totalDurationMin)}
                  </span>
                  <span className="font-mono text-[9px] text-[var(--h-muted)] block tabular-nums">
                    {report.activeMonths}/12 MOS
                  </span>
                </div>

                <div className="border-l border-[var(--h-rule-soft)] pl-2.5">
                  <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--h-muted)] block">
                    UNBROKEN
                  </span>
                  <span className="font-condensed text-2xl font-extrabold text-[var(--h-gold)] tabular-nums leading-tight inline-flex items-center gap-1">
                    <Flame className="w-4 h-4 text-[var(--h-accent)]" />
                    {report.longestWeeklyStreak}W
                  </span>
                  <span className="font-mono text-[9px] text-[var(--h-muted)] block">
                    STREAK
                  </span>
                </div>
              </div>
            </div>
          </section>

          <VolumeBarChart
            key={`annual-trend-${report.year}`}
            sectionIndex="01"
            title="Pillars of Heracles"
            subtitle="12-month tonnage progression — tap a pillar to open its scroll"
            buckets={report.monthlyTrend}
            actionLabel="OPEN SCROLL →"
            onSelectBucket={(bucket) => {
              if (bucket.monthIndex !== undefined) {
                onDrillDownMonth(report.year, bucket.monthIndex);
              }
            }}
          />

          {/* Quarterly Architectural Matrix */}
          <section className="border-t border-[var(--h-rule)] bg-[var(--h-band)] px-4 py-5 space-y-3">
            <div className="flex items-end justify-between">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-accent)] block">
                  02 // FOUR SEASONS
                </span>
                <h3 className="font-display text-base font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] mt-0.5">
                  Quarterly Burden
                </h3>
              </div>
              <span className="font-mono text-[10px] text-[var(--h-muted)] uppercase">
                ZENITH IN RED
              </span>
            </div>

            <div className="grid grid-cols-4 border border-[var(--h-rule)] divide-x divide-[var(--h-rule)] bg-[var(--h-surface)]">
              {report.quarters.map((q) => {
                const isPeakQuarter =
                  q.volumeKg > 0 && q.volumeKg === maxQuarterVol;
                const fillPct =
                  q.volumeKg > 0
                    ? Math.max(12, Math.round((q.volumeKg / maxQuarterVol) * 100))
                    : 0;
                return (
                  <div
                    key={q.quarter}
                    className={[
                      'p-2.5 space-y-1.5',
                      isPeakQuarter ? 'bg-[var(--h-accent-soft)]' : '',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={[
                          'font-display text-xs font-extrabold',
                          isPeakQuarter
                            ? 'text-[var(--h-accent)]'
                            : 'text-[var(--h-ink)]',
                        ].join(' ')}
                      >
                        {q.quarter}
                      </span>
                      <span className="font-mono text-[9px] text-[var(--h-muted)] tabular-nums">
                        {q.workoutsCount}×
                      </span>
                    </div>
                    <p
                      className={[
                        'font-mono text-xs font-extrabold tabular-nums',
                        isPeakQuarter
                          ? 'text-[var(--h-accent)]'
                          : 'text-[var(--h-ink)]',
                      ].join(' ')}
                    >
                      {formatCompactVolume(q.volumeKg)}
                    </p>
                    <div className="h-1.5 w-full hatch-rest">
                      <div
                        className={
                          isPeakQuarter
                            ? 'h-full bg-[var(--h-accent)]'
                            : 'h-full bg-[var(--h-ink)]'
                        }
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <MuscleDonutChart
            sectionIndex="03"
            title={`${report.year} Anatomical Armor`}
            items={report.muscleDistribution}
            themeMode={themeMode}
          />

          {/* Annual Strength Progression Ledger */}
          <section className="border-t border-[var(--h-rule)] bg-[var(--h-band)] px-4 py-5 space-y-3">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--h-gold)] block">
                04 // TITAN PROGRESSION
              </span>
              <h3 className="font-display text-base font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] mt-0.5">
                Annual Strength Gains
              </h3>
            </div>

            <div className="divide-y divide-[var(--h-rule-soft)] border border-[var(--h-rule)] bg-[var(--h-surface)]">
              {report.topExercises.map((ex, idx) => (
                <div key={ex.exerciseId} className="p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span className="font-mono text-[10px] font-bold text-[var(--h-accent)] shrink-0 mt-0.5 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={getExerciseNameClass(ex.name, 'list')}>
                          {ex.name}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--h-muted)] tabular-nums mt-0.5">
                          {ex.sessionsCount}{' '}
                          {ex.sessionsCount === 1 ? 'LABOUR' : 'LABOURS'} ·{' '}
                          {ex.totalSets} {ex.totalSets === 1 ? 'SET' : 'SETS'} ·{' '}
                          {formatCompactVolume(ex.totalVolumeKg)}
                        </p>
                      </div>
                    </div>
                    {ex.gainKg > 0 && (
                      <span className="px-2 py-0.5 bg-[var(--h-badge-bg)] text-[var(--h-badge-ink)] font-mono text-[10px] font-extrabold tabular-nums shrink-0">
                        +{formatWeight(ex.gainKg)} KG
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between font-mono text-[10px] tabular-nums pt-1.5 border-t border-[var(--h-rule-soft)]">
                    <span className="text-[var(--h-muted)]">
                      START {formatWeight(ex.startWeightKg)} KG → PEAK{' '}
                      <strong className="text-[var(--h-ink)]">
                        {formatWeight(ex.bestWeightKg)} KG
                      </strong>
                    </span>
                    <span className="text-[var(--h-accent)] font-bold">
                      e1RM {formatWeight(ex.bestEstimated1RM)} KG
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
