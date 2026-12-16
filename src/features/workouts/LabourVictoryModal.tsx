import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../../components/Button';
import {
  AmphoraIcon,
  CarvedSteleIcon,
  HeraldWingIcon,
  LaurelMedalIcon,
} from '../../components/HeraclesIcons';
import { HeraclesLogo } from '../../components/HeraclesLogo';
import { MeanderRule } from '../../components/MeanderRule';
import { Modal } from '../../components/Modal';
import {
  OlympianRankBadge,
  OlympianRankCrest,
} from '../../components/OlympianRankBadge';
import { RollingNumber } from '../../components/RollingNumber';
import type { WorkoutSession } from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { playForgeSound } from '../../utils/forgeAudio';
import { computeOlympianRank } from '../../utils/olympianRank';
import type { SessionPRSummary } from '../../utils/personalRecords';
import { getTonnageComparison } from '../../utils/stelePoster';
import {
  calculateWorkoutVolume,
  countCompletedSets,
  formatVolume,
  formatWorkoutDuration,
} from '../../utils/workoutMath';

export interface LabourVictoryData {
  workout: WorkoutSession;
  previousLifetimeVolumeKg: number;
  newLifetimeVolumeKg: number;
  prSummary: SessionPRSummary;
}

interface LabourVictoryModalProps {
  victory: LabourVictoryData | null;
  onClose: () => void;
  onCarveStory: (workout: WorkoutSession) => void;
  onViewStele: () => void;
}

export function LabourVictoryModal({
  victory,
  onClose,
  onCarveStory,
  onViewStele,
}: LabourVictoryModalProps) {
  const [animatedPct, setAnimatedPct] = useState<number>(0);

  const prevRank = victory
    ? computeOlympianRank(victory.previousLifetimeVolumeKg)
    : null;
  const nextRank = victory
    ? computeOlympianRank(victory.newLifetimeVolumeKg)
    : null;
  const ascended = Boolean(
    prevRank && nextRank && nextRank.tierIndex > prevRank.tierIndex,
  );

  useEffect(() => {
    if (!victory || !prevRank || !nextRank) return;
    const startPct = ascended ? 0 : prevRank.progressPct;
    const initTimer = window.setTimeout(() => {
      setAnimatedPct(startPct);
    }, 0);
    const fillTimer = window.setTimeout(() => {
      setAnimatedPct(nextRank.progressPct);
    }, 220);
    return () => {
      window.clearTimeout(initTimer);
      window.clearTimeout(fillTimer);
    };
  }, [victory, prevRank, nextRank, ascended]);

  if (!victory || !nextRank) return null;

  const { workout, prSummary } = victory;
  const sessionVolume = calculateWorkoutVolume(workout);
  const completedSets = countCompletedSets(workout);
  const tonnageComp = getTonnageComparison(sessionVolume);

  const victoryMood =
    sessionVolume >= 8000 || prSummary.totalMedals >= 2 || ascended
      ? 'beastMode'
      : sessionVolume >= 2500 || prSummary.totalMedals >= 1
        ? 'aura'
        : 'clockIt';

  const victoryKicker =
    victoryMood === 'beastMode'
      ? 'Olympian Load Carved'
      : victoryMood === 'aura'
        ? 'Aura +1000 · Iron Sealed'
        : 'Light Work · Clocked It';

  return (
    <Modal
      id="labour-victory-modal"
      open={Boolean(victory)}
      onClose={onClose}
      title="Labour Sealed"
      subtitle="Inscribed in Stele"
      maxHeightClass="max-h-[92dvh]"
      footer={
        <div className="flex items-center gap-2">
          <Button
            id="victory-view-stele-btn"
            variant="secondary"
            shape="plinth"
            className="flex-1"
            onClick={() => {
              playForgeSound('nav');
              onViewStele();
            }}
          >
            <CarvedSteleIcon className="w-4 h-4" />
            View Stele
          </Button>
          <Button
            id="victory-carve-story-btn"
            variant="primary"
            shape="tabula"
            className="flex-1"
            onClick={() => {
              playForgeSound('seal');
              onCarveStory(workout);
            }}
          >
            <HeraldWingIcon className="w-4 h-4" />
            Share Story
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Clean Minimalist Architectural Stele Plaque */}
        <div className="animate-victory-pop rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] p-5 text-center space-y-3.5">
          <div className="mx-auto flex items-center justify-center gap-3">
            <span
              className={[
                'rounded-[22%] overflow-hidden border-2 shadow-md',
                victoryMood === 'beastMode' || prSummary.totalMedals > 0
                  ? 'border-[var(--h-gold-border)]'
                  : 'border-[var(--h-rule-strong)]',
              ].join(' ')}
            >
              <HeraclesLogo size={58} framed mood={victoryMood} />
            </span>
            <div className="w-12 h-12 rounded-full border border-[var(--h-rule-strong)] bg-[var(--h-canvas)] flex items-center justify-center">
              {prSummary.totalMedals > 0 ? (
                <LaurelMedalIcon className="w-6 h-6 text-[var(--h-gold)]" />
              ) : (
                <AmphoraIcon className="w-5 h-5 text-[var(--h-ink)]" />
              )}
            </div>
          </div>

          <div className="space-y-1">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--h-gold)] block">
              {victoryKicker}
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-[-0.02em] text-[var(--h-ink)] leading-tight break-words">
              {workout.title}
            </h2>
          </div>

          <MeanderRule pattern="palmette" className="max-w-[180px] mx-auto" />

          {/* Clean 3-Column Hairline Telemetry */}
          <div className="grid grid-cols-3 rounded-xl border border-[var(--h-rule)] bg-[var(--h-canvas)] divide-x divide-[var(--h-rule)]">
            <div className="px-2 py-2.5">
              <span className="block font-sans text-[10px] font-medium text-[var(--h-muted)]">
                Tonnage
              </span>
              <RollingNumber
                value={sessionVolume}
                formatter={formatVolume}
                durationMs={520}
                className="font-mono text-sm font-bold text-[var(--h-ink)] tabular-nums block mt-0.5"
              />
            </div>
            <div className="px-2 py-2.5">
              <span className="block font-sans text-[10px] font-medium text-[var(--h-muted)]">
                Forge Time
              </span>
              <span className="font-mono text-sm font-bold text-[var(--h-ink)] tabular-nums block mt-0.5">
                {formatWorkoutDuration(workout.startedAt, workout.finishedAt)}
              </span>
            </div>
            <div className="px-2 py-2.5">
              <span className="block font-sans text-[10px] font-medium text-[var(--h-muted)]">
                Sets
              </span>
              <RollingNumber
                value={completedSets}
                durationMs={420}
                className="font-mono text-sm font-bold text-[var(--h-ink)] tabular-nums block mt-0.5"
              />
            </div>
          </div>

          <p className="font-mono text-[11px] text-[var(--h-muted)]">
            {tonnageComp.headline}
          </p>
        </div>

        {/* PR Medals Summary */}
        {prSummary.totalMedals > 0 && (
          <div className="rounded-2xl border border-[var(--h-gold-border)] bg-[var(--h-surface)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[var(--h-ink)]">
                <LaurelMedalIcon className="w-4 h-4 text-[var(--h-gold)] shrink-0" />
                {prSummary.brokenCount > 0
                  ? 'Personal Records Broken'
                  : 'New Personal Bests'}
              </span>
              <span className="font-mono text-[11px] font-semibold text-[var(--h-gold-ink)] tabular-nums">
                {prSummary.totalMedals}{' '}
                {prSummary.totalMedals === 1 ? 'Medal' : 'Medals'}
              </span>
            </div>

            <ul className="divide-y divide-[var(--h-rule-soft)] border-t border-[var(--h-rule-soft)]">
              {prSummary.records.slice(0, 5).map((rec) => (
                <li
                  key={rec.setId}
                  className="py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <span className={getExerciseNameClass(rec.exerciseName, 'compact')}>
                      {rec.exerciseName}
                    </span>
                    <span className="block font-mono text-[11px] text-[var(--h-muted)] tabular-nums">
                      {rec.detailText}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full border border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] text-[var(--h-gold-ink)] font-sans text-[10px] font-semibold shrink-0">
                    {rec.shortLabel}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Quiet Olympian Rank Progression */}
        <div className="space-y-2">
          {ascended && (
            <div className="px-3.5 py-2.5 rounded-xl border border-[var(--h-ink)] bg-[var(--h-band)] flex items-center gap-2.5">
              <OlympianRankCrest tier={nextRank.tier} size={26} />
              <div className="min-w-0">
                <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[var(--h-muted)] block">
                  Rank Ascended
                </span>
                <span className="font-sans text-xs font-bold text-[var(--h-ink)] truncate block">
                  {prevRank?.tier.name} <ArrowRight className="w-3 h-3 inline mx-0.5" /> {nextRank.tier.name}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between px-1">
            <span className="font-sans text-[11px] font-medium text-[var(--h-muted)]">
              Lifetime Progress
            </span>
            <span className="font-mono text-[11px] font-semibold text-[var(--h-ink)] tabular-nums">
              +{formatVolume(sessionVolume)}
            </span>
          </div>

          <OlympianRankBadge
            totalVolumeKg={victory.newLifetimeVolumeKg}
            variant="progress"
            animatedProgressPct={animatedPct}
          />
        </div>
      </div>
    </Modal>
  );
}
