import { OlympianTorchIcon } from './HeraclesIcons';
import { useMemo, useState } from 'react';
import type { WorkoutSession } from '../types/fitness';
import { playForgeSound } from '../utils/forgeAudio';
import {
  buildForgeMosaic,
  type ForgeMosaicCell,
} from '../utils/forgeStreak';
import { buildHistoricalPRSummaryMap } from '../utils/personalRecords';
import { formatVolume } from '../utils/workoutMath';
import { LaurelMedalIcon } from './HeraclesIcons';

interface ForgeMosaicGridProps {
  workouts: WorkoutSession[];
  weeks?: number;
  title?: string;
}

const DAY_LABELS = ['M', '', 'W', '', 'F', '', 'S'];

function tileToneClass(cell: ForgeMosaicCell): string {
  if (cell.isFuture) {
    return 'bg-transparent border border-dashed border-[var(--h-rule-soft)]/60 opacity-45';
  }
  switch (cell.level) {
    case 4:
      return 'bg-[var(--h-gold)] border border-[#B8860B] shadow-[0_0_6px_rgba(212,175,55,0.45)]';
    case 3:
      return 'bg-[var(--h-accent)] border border-[var(--h-accent)]';
    case 2:
      return 'bg-[var(--h-accent)]/65 border border-[var(--h-accent)]/70';
    case 1:
      return 'bg-[#B87333]/65 border border-[#B87333]/75';
    default:
      return 'bg-[var(--h-band)] border border-[var(--h-rule-soft)]';
  }
}

export function ForgeMosaicGrid({
  workouts,
  weeks = 12,
  title = '12-Week Forge Mosaic',
}: ForgeMosaicGridProps) {
  const prSummaryMap = useMemo(
    () => buildHistoricalPRSummaryMap(workouts),
    [workouts],
  );

  const { columns, monthMarkers, streak } = useMemo(
    () => buildForgeMosaic(workouts, prSummaryMap, weeks),
    [workouts, prSummaryMap, weeks],
  );

  const [selectedCell, setSelectedCell] = useState<ForgeMosaicCell | null>(null);

  return (
    <section
      aria-label={title}
      className="bento-card rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] p-4 space-y-3"
    >
      {/* Header Row + Streak Torch */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-sans text-sm font-bold text-[var(--h-ink)] leading-tight">
            {title}
          </h2>
          <p className="font-mono text-[11px] text-[var(--h-muted)] tabular-nums mt-0.5">
            {streak.activeDaysLast84} active{' '}
            {streak.activeDaysLast84 === 1 ? 'day' : 'days'}
            {streak.prDaysLast84 > 0
              ? ` · ${streak.prDaysLast84} gold PR ${streak.prDaysLast84 === 1 ? 'day' : 'days'}`
              : ''}
          </p>
        </div>

        <span
          className={[
            'inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-mono text-[11px] font-bold tabular-nums shrink-0',
            streak.currentWeeks > 0
              ? 'bg-[var(--h-gold-bg)] border-[var(--h-gold-border)] text-[var(--h-gold-ink)]'
              : 'bg-[var(--h-band)] border-[var(--h-rule)] text-[var(--h-muted)]',
          ].join(' ')}
        >
          <OlympianTorchIcon
            className={[
              'w-3.5 h-3.5 shrink-0',
              streak.currentWeeks > 0
                ? 'text-[var(--h-accent)]'
                : 'text-[var(--h-faint)]',
            ].join(' ')}
          />
          {streak.currentWeeks > 0
            ? `${streak.currentWeeks}w Streak`
            : '0w Streak'}
        </span>
      </div>

      {/* Month Labels aligned over 12 columns */}
      <div className="flex gap-1.5">
        <div className="w-3 shrink-0" aria-hidden="true" />
        <div
          className="flex-1 grid gap-[4px]"
          style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: weeks }).map((_, colIdx) => {
            const marker = monthMarkers.find((m) => m.colIndex === colIdx);
            return (
              <span
                key={colIdx}
                className="font-mono text-[9px] font-semibold text-[var(--h-faint)] truncate"
              >
                {marker?.label ?? ''}
              </span>
            );
          })}
        </div>
      </div>

      {/* 7x12 Chiseled Stone Grid */}
      <div className="flex gap-1.5 items-stretch">
        <div className="w-3 shrink-0 grid grid-rows-7 gap-[4px] items-center">
          {DAY_LABELS.map((lbl, idx) => (
            <span
              key={idx}
              className="font-mono text-[8.5px] font-semibold text-[var(--h-faint)] leading-none text-center"
            >
              {lbl}
            </span>
          ))}
        </div>

        <div
          className="flex-1 grid gap-[4px]"
          style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
        >
          {columns.map((col, colIdx) => (
            <div key={colIdx} className="grid grid-rows-7 gap-[4px]">
              {col.map((cell) => {
                const isSelected = selectedCell?.dateKey === cell.dateKey;
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    disabled={cell.isFuture}
                    onClick={() => {
                      playForgeSound('click');
                      setSelectedCell((prev) =>
                        prev?.dateKey === cell.dateKey ? null : cell,
                      );
                    }}
                    aria-label={`${cell.dateLabel}: ${cell.workoutsCount} labours, ${formatVolume(cell.totalVolumeKg)}`}
                    className={[
                      'aspect-square w-full rounded-[4px] transition-transform cursor-pointer disabled:cursor-default focus:outline-none',
                      tileToneClass(cell),
                      cell.isToday
                        ? 'ring-1 ring-[var(--h-ink)] ring-offset-1 ring-offset-[var(--h-surface)]'
                        : '',
                      isSelected ? 'scale-110 ring-2 ring-[var(--h-ink)]' : '',
                    ].join(' ')}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Selected Day Inspector or Legend Footer */}
      {selectedCell ? (
        <div className="px-3 py-2 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule-soft)] flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0 flex-1">
            <span className="font-mono text-[11px] font-bold text-[var(--h-ink)]">
              {selectedCell.dateLabel}
            </span>
            {selectedCell.workoutsCount > 0 ? (
              <p className="font-sans text-[11px] text-[var(--h-muted)] truncate mt-0.5">
                {selectedCell.titles.join(' · ')}
              </p>
            ) : (
              <p className="font-sans text-[11px] text-[var(--h-muted)] mt-0.5">
                Rest day — marble recovering
              </p>
            )}
          </div>
          {selectedCell.workoutsCount > 0 && (
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-mono text-[11px] font-bold text-[var(--h-ink)] tabular-nums">
                {formatVolume(selectedCell.totalVolumeKg)}
              </span>
              {selectedCell.prCount > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[var(--h-gold)] text-[#1a1308] font-mono text-[9.5px] font-bold">
                  <LaurelMedalIcon className="w-2.5 h-2.5" />
                  {selectedCell.prCount}
                </span>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 pt-0.5 font-sans text-[10px] text-[var(--h-muted)]">
          <span>Tap any tile to inspect</span>
          <div className="flex items-center gap-1">
            <span>Rest</span>
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[var(--h-band)] border border-[var(--h-rule-soft)]" />
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#B87333]/65" />
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[var(--h-accent)]" />
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[var(--h-gold)] border border-[#B8860B]" />
            <span>PR</span>
          </div>
        </div>
      )}
    </section>
  );
}
