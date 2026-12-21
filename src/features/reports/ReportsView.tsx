import { Check, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ForgeMosaicGrid } from '../../components/ForgeMosaicGrid';
import { ArchonDiademIcon, OlympianTorchIcon } from '../../components/HeraclesIcons';
import { HeraclesLogo } from '../../components/HeraclesLogo';
import { MarbleIntegrityMap } from '../../components/MarbleIntegrityMap';
import { MeanderRule } from '../../components/MeanderRule';
import { OracleRoastModal } from '../../components/OracleRoastModal';
import { TwelveLaboursSection } from '../../components/TwelveLaboursSection';
import type { ChampionGender } from '../../types/auth';
import type { MuscleGroup, WarScroll, WorkoutSession } from '../../types/fitness';
import { buildDeloadScroll } from '../../utils/exerciseProgression';
import { playForgeSound } from '../../utils/forgeAudio';
import { generateChampionTitle } from '../../utils/mythicTitles';
import { evaluateOracleRoast, type OracleRoast } from '../../utils/oracleRoast';
import type { ThemeMode } from '../../utils/theme';
import { AnnualReportSection } from './AnnualReportSection';
import { MonthlyReportSection } from './MonthlyReportSection';
import {
  computeAnnualReport,
  computeMonthlyReport,
  formatAnnualSummaryText,
  formatMonthlySummaryText,
  getAvailableYears,
} from './reportAnalytics';

type ReportMode = 'monthly' | 'annual';

interface ReportsViewProps {
  workouts: WorkoutSession[];
  themeMode: ThemeMode;
  gender?: ChampionGender;
  onStartMuscleLabour?: (muscle: MuscleGroup) => void;
  onStartFromScroll?: (scroll: WarScroll) => void;
  onProveOracleWrong?: (roast: OracleRoast) => void;
}

export function ReportsView({
  workouts,
  themeMode,
  gender = 'neutral',
  onStartMuscleLabour,
  onStartFromScroll,
  onProveOracleWrong,
}: ReportsViewProps) {
  const [today] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [mode, setMode] = useState<ReportMode>('annual');
  const [selectedYear, setSelectedYear] = useState<number>(() => today.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(() => today.month);
  const [copied, setCopied] = useState(false);
  const [roastOpen, setRoastOpen] = useState(false);
  const [roastBurst, setRoastBurst] = useState(false);

  const championTitle = useMemo(
    () => generateChampionTitle(workouts, 0, gender),
    [workouts, gender],
  );

  const oracleRoast = useMemo(
    () => evaluateOracleRoast(workouts, gender),
    [workouts, gender],
  );

  const availableYears = useMemo(() => getAvailableYears(workouts), [workouts]);

  const monthlyReport = useMemo(
    () => computeMonthlyReport(workouts, selectedYear, selectedMonth),
    [workouts, selectedYear, selectedMonth],
  );

  const annualReport = useMemo(
    () => computeAnnualReport(workouts, selectedYear),
    [workouts, selectedYear],
  );

  const canGoNextMonth =
    selectedYear < today.year ||
    (selectedYear === today.year && selectedMonth < today.month);

  const handlePrevMonth = () => {
    playForgeSound('click');
    if (selectedMonth === 0) {
      setSelectedYear((y) => y - 1);
      setSelectedMonth(11);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNextMonth) return;
    playForgeSound('click');
    if (selectedMonth === 11) {
      setSelectedYear((y) => y + 1);
      setSelectedMonth(0);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const handleDrillDownMonth = (year: number, monthIndex: number) => {
    playForgeSound('nav');
    setSelectedYear(year);
    setSelectedMonth(monthIndex);
    setMode('monthly');
  };

  const handleCopySummary = async () => {
    playForgeSound('seal');
    const summary =
      mode === 'monthly'
        ? formatMonthlySummaryText(monthlyReport)
        : formatAnnualSummaryText(annualReport);
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className="pb-6">
      {/* Clean Atlas Header */}
      <header className="safe-x pt-4 pb-3 bg-[var(--h-surface)] border-b border-[var(--h-rule-soft)]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span className="rounded-[22%] overflow-hidden border border-[var(--h-rule-strong)] shadow-sm shrink-0">
              <HeraclesLogo
                size={42}
                framed
                mood={oracleRoast?.tone === 'crimson' ? 'clockIt' : 'scholar'}
              />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="font-sans text-xl font-bold tracking-[-0.015em] text-[var(--h-ink)] leading-tight">
                Atlas Chronicles
              </h1>
              <p className="font-sans text-xs text-[var(--h-muted)] mt-0.5">
                Consistency, tonnage &amp; muscle balance
              </p>
            </div>
          </div>

          <button
            id="copy-report-summary-btn"
            type="button"
            onClick={handleCopySummary}
            disabled={
              (mode === 'monthly' && monthlyReport.totalWorkouts === 0) ||
              (mode === 'annual' && annualReport.totalWorkouts === 0)
            }
            className="h-9 px-3 shrink-0 rounded-xl border border-[var(--h-rule-strong)] bg-[var(--h-canvas)] hover:border-[var(--h-ink)]/40 active:scale-95 text-[var(--h-ink)] font-sans text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-35 transition-all cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--h-done-accent)]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[var(--h-muted)]" />
                Copy
              </>
            )}
          </button>
        </div>
      </header>
      <MeanderRule />

      {/* Champion Epithet Card */}
      <section
        id="atlas-champion-title-card"
        className="safe-x pt-4 pb-3 bg-[var(--h-canvas)]"
      >
        <div className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center flex-wrap gap-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-[var(--h-gold)]">
                <ArchonDiademIcon className="w-3.5 h-3.5 shrink-0" />
                Champion Epithet
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--h-gold-bg)] font-sans text-[10px] font-semibold text-[var(--h-gold)]">
                {championTitle.badge}
              </span>
            </div>
            {oracleRoast && (
              <button
                id="atlas-summon-roast-btn"
                type="button"
                onClick={() => {
                  playForgeSound('ironTap');
                  setRoastBurst(true);
                  window.setTimeout(() => setRoastBurst(false), 450);
                  setRoastOpen(true);
                }}
                className="relative h-8 px-2.5 h-btn-seal bg-[var(--h-accent-soft)] hover:bg-[var(--h-accent)] text-[var(--h-accent)] hover:text-[var(--h-accent-ink)] active:scale-95 transition-all font-sans text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <OlympianTorchIcon className="w-3.5 h-3.5 shrink-0" />
                Roast Me
                {roastBurst && (
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 -right-2 w-5 h-5 text-[var(--h-gold)] animate-chisel-spark"
                  >
                    <path d="M12 2v4M18 6l-3 3M22 12h-4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                )}
              </button>
            )}
          </div>
          <p
            id="atlas-champion-title-text"
            className="font-display text-base sm:text-lg font-extrabold text-[var(--h-ink)] leading-snug break-words"
          >
            &ldquo;{championTitle.title}&rdquo;
          </p>
          <p className="font-sans text-xs text-[var(--h-muted)] leading-snug break-words">
            {championTitle.subtitle}
          </p>
        </div>
      </section>

      {/* Clean Segmented Period Switcher */}
      <div className="safe-x pb-3 bg-[var(--h-canvas)]">
        <div
          role="tablist"
          aria-label="Report period mode"
          className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-[var(--h-rule)] bg-[var(--h-band)]"
        >
          <button
            id="report-mode-monthly"
            role="tab"
            type="button"
            aria-selected={mode === 'monthly'}
            onClick={() => {
              if (mode !== 'monthly') {
                playForgeSound('nav');
                setMode('monthly');
              }
            }}
            className={[
              'h-9 rounded-lg font-sans text-xs font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--h-accent)]',
              mode === 'monthly'
                ? 'bg-[var(--h-surface)] text-[var(--h-ink)] shadow-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            Monthly
          </button>
          <button
            id="report-mode-annual"
            role="tab"
            type="button"
            aria-selected={mode === 'annual'}
            onClick={() => {
              if (mode !== 'annual') {
                playForgeSound('nav');
                setMode('annual');
              }
            }}
            className={[
              'h-9 rounded-lg font-sans text-xs font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--h-accent)]',
              mode === 'annual'
                ? 'bg-[var(--h-surface)] text-[var(--h-ink)] shadow-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            Annual
          </button>
        </div>
      </div>

      {/* Active Report */}
      {mode === 'monthly' ? (
        <MonthlyReportSection
          report={monthlyReport}
          themeMode={themeMode}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          canGoNext={canGoNextMonth}
        />
      ) : (
        <AnnualReportSection
          report={annualReport}
          themeMode={themeMode}
          availableYears={availableYears}
          onSelectYear={setSelectedYear}
          onDrillDownMonth={handleDrillDownMonth}
        />
      )}

      {/* 12-Week Forge Mosaic Consistency Grid */}
      <div className="safe-x pt-4 pb-3 border-t border-[var(--h-rule)] bg-[var(--h-canvas)] space-y-4">
        <ForgeMosaicGrid workouts={workouts} />

        {/* Auto-Generated Deload Scroll (65%) */}
        {(() => {
          const deloadRec = buildDeloadScroll(workouts);
          if (!deloadRec || !onStartFromScroll) return null;
          return (
            <div
              id="atlas-deload-scroll-card"
              className={[
                'rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3',
                deloadRec.recommended
                  ? 'border-[var(--h-gold-border)] bg-[var(--h-gold-bg)]'
                  : 'border-[var(--h-rule)] bg-[var(--h-surface)]',
              ].join(' ')}
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-sans text-xs font-bold text-[var(--h-ink)]">
                  {deloadRec.recommended
                    ? 'Deload Recommended · 65% Recovery Scroll'
                    : 'Recovery Option · Deload Scroll (65%)'}
                </p>
                <p className="font-sans text-[11.5px] text-[var(--h-muted)] leading-snug">
                  {deloadRec.reason}
                </p>
              </div>
              <button
                id="atlas-start-deload-btn"
                type="button"
                onClick={() => {
                  playForgeSound('seal');
                  onStartFromScroll(deloadRec.scroll);
                }}
                className="shrink-0 px-3.5 py-2 rounded-xl bg-[var(--h-ink)] text-[var(--h-canvas)] font-sans text-xs font-bold cursor-pointer hover:opacity-90 active:scale-95 transition"
              >
                Forge Deload
              </button>
            </div>
          );
        })()}

        {/* The XII Labours Season Challenges */}
        <TwelveLaboursSection workouts={workouts} />
      </div>

      {/* Anatomical Heat Map & 72h Marble Integrity Statue */}
      <div className="border-t border-[var(--h-rule)]">
        <MarbleIntegrityMap
          completedWorkouts={workouts}
          onStartMuscleLabour={onStartMuscleLabour}
          compact
          defaultMode="heat7"
        />
      </div>

      <OracleRoastModal
        open={roastOpen}
        roast={oracleRoast}
        onClose={() => setRoastOpen(false)}
        onProveItWrong={onProveOracleWrong}
      />
    </div>
  );
}
