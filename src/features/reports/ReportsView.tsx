import { Check, Copy, Database, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { WorkoutSession } from '../../types/fitness';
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
  onLoadSimulation: () => Promise<void>;
  onClearDemoData: () => Promise<void>;
}

export function ReportsView({
  workouts,
  themeMode,
  onLoadSimulation,
  onClearDemoData,
}: ReportsViewProps) {
  const [today] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [mode, setMode] = useState<ReportMode>('annual');
  const [selectedYear, setSelectedYear] = useState<number>(() => today.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(() => today.month);
  const [simulating, setSimulating] = useState(false);
  const [copied, setCopied] = useState(false);

  const demoCount = useMemo(
    () => workouts.filter((w) => w.isDemo).length,
    [workouts],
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
    if (selectedMonth === 0) {
      setSelectedYear((y) => y - 1);
      setSelectedMonth(11);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNextMonth) return;
    if (selectedMonth === 11) {
      setSelectedYear((y) => y + 1);
      setSelectedMonth(0);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const handleDrillDownMonth = (year: number, monthIndex: number) => {
    setSelectedYear(year);
    setSelectedMonth(monthIndex);
    setMode('monthly');
  };

  const handleRunSimulation = async () => {
    setSimulating(true);
    await onLoadSimulation();
    setSelectedYear(today.year);
    setSelectedMonth(today.month);
    setSimulating(false);
  };

  const handleClearDemo = async () => {
    setSimulating(true);
    await onClearDemoData();
    setSimulating(false);
  };

  const handleCopySummary = async () => {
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
      {/* Editorial Header Band */}
      <header className="px-4 pt-4 pb-3 flex items-end justify-between gap-2 bg-[var(--h-canvas)]">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--h-accent)] block">
            ATLAS // BURDEN OF THE HEAVENS
          </span>
          <h1 className="font-display text-2xl font-extrabold uppercase tracking-[0.03em] text-[var(--h-ink)] leading-none mt-1">
            Feats &amp; Telemetry
          </h1>
        </div>

        <button
          id="copy-report-summary-btn"
          type="button"
          onClick={handleCopySummary}
          disabled={
            (mode === 'monthly' && monthlyReport.totalWorkouts === 0) ||
            (mode === 'annual' && annualReport.totalWorkouts === 0)
          }
          className="h-9 px-3 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] hover:border-[var(--h-ink)] text-[var(--h-ink)] font-mono text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-35 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[var(--h-done-accent)]" />
              COPIED
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-[var(--h-accent)]" />
              SCROLL
            </>
          )}
        </button>
      </header>

      {/* Brutalist Full-Width Mode Switcher */}
      <div
        role="tablist"
        aria-label="Report period mode"
        className="grid grid-cols-2 border-t border-[var(--h-rule)] bg-[var(--h-canvas)]"
      >
        <button
          id="report-mode-monthly"
          role="tab"
          type="button"
          aria-selected={mode === 'monthly'}
          onClick={() => setMode('monthly')}
          className={[
            'h-11 font-condensed text-sm font-extrabold uppercase tracking-[0.16em] border-r border-[var(--h-rule)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--h-ink)]',
            mode === 'monthly'
              ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]'
              : 'bg-[var(--h-surface)] text-[var(--h-muted)] hover:text-[var(--h-ink)]',
          ].join(' ')}
        >
          Monthly Scroll
        </button>
        <button
          id="report-mode-annual"
          role="tab"
          type="button"
          aria-selected={mode === 'annual'}
          onClick={() => setMode('annual')}
          className={[
            'h-11 font-condensed text-sm font-extrabold uppercase tracking-[0.16em] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--h-ink)]',
            mode === 'annual'
              ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]'
              : 'bg-[var(--h-surface)] text-[var(--h-muted)] hover:text-[var(--h-ink)]',
          ].join(' ')}
        >
          Annual Monolith
        </button>
      </div>

      {/* Simulation Telemetry Control Strip */}
      <div className="border-t border-[var(--h-rule)] bg-[var(--h-band)] px-4 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 font-mono text-[10px] uppercase tracking-wider text-[var(--h-muted)]">
          <Database className="w-3.5 h-3.5 text-[var(--h-accent)] shrink-0" />
          <span className="truncate">
            {demoCount > 0 ? (
              <>
                CHRONICLE SIM:{' '}
                <strong className="text-[var(--h-ink)] tabular-nums">
                  {demoCount}
                </strong>{' '}
                {demoCount === 1 ? 'LABOUR' : 'LABOURS'}
              </>
            ) : (
              'CHRONICLE SIMULATOR READY'
            )}
          </span>
        </div>

        {demoCount > 0 ? (
          <button
            id="clear-demo-data-btn"
            type="button"
            disabled={simulating}
            onClick={handleClearDemo}
            className="inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-muted)] hover:text-[var(--h-ink)] hover:bg-[var(--h-hover)] border border-[var(--h-rule-strong)] hover:border-[var(--h-ink)] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <X className="w-3 h-3" />
            CLEAR
          </button>
        ) : (
          <button
            id="load-simulation-btn"
            type="button"
            disabled={simulating}
            onClick={handleRunSimulation}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--h-badge-bg)] text-[var(--h-badge-ink)] font-mono text-[10px] font-extrabold uppercase tracking-wider hover:bg-[var(--h-accent)] hover:text-[var(--h-accent-ink)] cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Sparkles className="w-3 h-3" />
            {simulating ? 'FORGING...' : 'FORGE 1Y SIM'}
          </button>
        )}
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
    </div>
  );
}
