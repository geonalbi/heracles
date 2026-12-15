import { ArrowRight, Share2, Sparkles, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../../components/Button';
import { FoilCard } from '../../components/FoilCard';
import {
  CarvedSteleIcon,
  LaurelMedalIcon,
} from '../../components/HeraclesIcons';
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
    }, 240);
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

  return (
    <Modal
      id="labour-victory-modal"
      open={Boolean(victory)}
      onClose={onClose}
      title="Labour Sealed in Stone"
      subtitle="Victory Stele"
      maxHeightClass="max-h-[92dvh]"
      footer={
        <div className="flex items-center gap-2">
          <Button
            id="victory-view-stele-btn"
            variant="secondary"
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
            className="flex-1"
            onClick={() => {
              playForgeSound('seal');
              onCarveStory(workout);
            }}
          >
            <Share2 className="w-4 h-4" />
            Carve IG Story
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Hero Kinetic Victory Banner */}
        <FoilCard
          maxTilt={5}
          className="animate-victory-pop rounded-2xl border border-[var(--h-gold-border)] bg-gradient-to-br from-[var(--h-surface)] via-[var(--h-surface)] to-[var(--h-gold-bg)] p-5 text-center space-y-3"
        >
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] flex items-center justify-center animate-pr-spark">
            {prSummary.totalMedals > 0 ? (
              <LaurelMedalIcon className="w-8 h-8 text-[var(--h-gold)]" />
            ) : (
              <Trophy className="w-7 h-7 text-[var(--h-gold)]" />
            )}
          </div>

          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--h-accent-soft)] font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--h-accent)]">
              <Sparkles className="w-3 h-3" />
              Inscribed Forever
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-[-0.02em] text-[var(--h-ink)] leading-tight break-words">
              {workout.title}
            </h2>
          </div>

          {/* 3-Column Animated Telemetry */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="px-2.5 py-2 rounded-xl bg-[var(--h-canvas)]/90 border border-[var(--h-rule-soft)]">
              <span className="block font-sans text-[10px] font-medium text-[var(--h-muted)]">
                Tonnage
              </span>
              <RollingNumber
                value={sessionVolume}
                formatter={formatVolume}
                durationMs={620}
                className="font-condensed text-lg font-extrabold text-[var(--h-accent)] tabular-nums block mt-0.5"
              />
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-[var(--h-canvas)]/90 border border-[var(--h-rule-soft)]">
              <span className="block font-sans text-[10px] font-medium text-[var(--h-muted)]">
                Forge Time
              </span>
              <span className="font-condensed text-lg font-extrabold text-[var(--h-ink)] tabular-nums block mt-0.5">
                {formatWorkoutDuration(workout.startedAt, workout.finishedAt)}
              </span>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-[var(--h-canvas)]/90 border border-[var(--h-rule-soft)]">
              <span className="block font-sans text-[10px] font-medium text-[var(--h-muted)]">
                Sets
              </span>
              <RollingNumber
                value={completedSets}
                durationMs={500}
                className="font-condensed text-lg font-extrabold text-[var(--h-ink)] tabular-nums block mt-0.5"
              />
            </div>
          </div>

          <p className="font-mono text-[11px] font-semibold text-[var(--h-gold-ink)] bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] rounded-xl px-3 py-1.5 inline-block">
            {tonnageComp.headline}
          </p>
        </FoilCard>

        {/* PR Medals Stamped in Sequence */}
        {prSummary.totalMedals > 0 && (
          <div className="rounded-2xl border border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-sans text-xs font-bold text-[var(--h-gold-ink)]">
                <LaurelMedalIcon className="w-4 h-4 text-[var(--h-gold)] shrink-0" />
                {prSummary.brokenCount > 0
                  ? 'Personal Records Shattered'
                  : 'New Personal Bests'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--h-gold)] text-[#1a1308] font-mono text-[10px] font-bold tabular-nums animate-pr-spark">
                {prSummary.totalMedals}{' '}
                {prSummary.totalMedals === 1 ? 'Medal' : 'Medals'}
              </span>
            </div>

            <ul className="space-y-1.5">
              {prSummary.records.slice(0, 5).map((rec, idx) => (
                <li
                  key={rec.setId}
                  style={{ animationDelay: `${idx * 75}ms` }}
                  className="animate-pr-stamp px-3 py-2 rounded-xl bg-[var(--h-surface)] border border-[var(--h-gold-border)] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <span className={getExerciseNameClass(rec.exerciseName, 'compact')}>
                      {rec.exerciseName}
                    </span>
                    <span className="block font-mono text-[11px] text-[var(--h-muted)] tabular-nums">
                      {rec.detailText}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--h-gold)] text-[#1a1308] font-sans text-[10px] font-bold shrink-0">
                    {rec.shortLabel}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Olympian Rank Progression & Ascension Callout */}
        <div className="space-y-2">
          {ascended && (
            <div className="animate-pr-spark px-3.5 py-2.5 rounded-xl bg-[var(--h-accent)] text-[var(--h-accent-ink)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <OlympianRankCrest tier={nextRank.tier} size={28} />
                <div className="min-w-0">
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider opacity-85 block">
                    Rank Ascended!
                  </span>
                  <span className="font-display text-sm font-extrabold truncate block">
                    {prevRank?.tier.name} <ArrowRight className="w-3.5 h-3.5 inline mx-0.5" /> {nextRank.tier.name}
                  </span>
                </div>
              </div>
              <Sparkles className="w-4 h-4 shrink-0" />
            </div>
          )}

          <div className="flex items-center justify-between px-1">
            <span className="font-sans text-[11px] font-semibold text-[var(--h-muted)]">
              Lifetime Forge Progress
            </span>
            <span className="font-mono text-[11px] font-bold text-[var(--h-done-accent)] tabular-nums">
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
