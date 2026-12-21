import { Check, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import {
  BronzeChiselIcon,
  HeraldWingIcon,
  LaurelMedalIcon,
  WaxScrollIcon,
} from '../../components/HeraclesIcons';
import { HeraclesLogo } from '../../components/HeraclesLogo';
import { Modal } from '../../components/Modal';
import {
  buildWarScrollFromWorkout,
  saveCustomWarScroll,
} from '../../data/warScrollPresets';
import type { ChampionGender, PatronPolis } from '../../types/auth';
import type { WorkoutSession } from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { playForgeSound } from '../../utils/forgeAudio';
import type { SessionPRSummary } from '../../utils/personalRecords';
import { getTonnageComparison } from '../../utils/stelePoster';
import {
  analyzeWorkoutDuration,
  formatDurationMinutes,
} from '../../utils/workoutDuration';
import {
  calculateExerciseVolume,
  calculateWorkoutVolume,
  countCompletedSets,
  formatVolume,
  formatWeight,
  formatWorkoutDate,
  formatWorkoutDuration,
  formatWorkoutTime,
} from '../../utils/workoutMath';
import { StelePosterModal } from './StelePosterModal';

interface WorkoutDetailModalProps {
  workout: WorkoutSession | null;
  prSummary?: SessionPRSummary;
  scopeId?: string;
  championName?: string;
  championEpithet?: string;
  gender?: ChampionGender;
  patronPolis?: PatronPolis;
  unlockedLaboursCount?: number;
  isAuthenticated?: boolean;
  mythicAiConfigured?: boolean;
  onClose: () => void;
  onEdit?: () => void;
  onQuickFixDuration?: (workout: WorkoutSession, targetMinutes: number) => Promise<boolean>;
  onDelete: (workoutId: string) => Promise<void>;
}

export function WorkoutDetailModal({
  workout,
  prSummary,
  scopeId = 'guest',
  championName,
  championEpithet,
  gender = 'neutral',
  patronPolis = 'sparta',
  unlockedLaboursCount,
  isAuthenticated = false,
  mythicAiConfigured = false,
  onClose,
  onEdit,
  onQuickFixDuration,
  onDelete,
}: WorkoutDetailModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [fixingDuration, setFixingDuration] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [savedAsScroll, setSavedAsScroll] = useState(false);

  if (!workout) return null;

  const totalVolume = calculateWorkoutVolume(workout);
  const totalSets = countCompletedSets(workout);
  const timestamp = workout.finishedAt ?? workout.startedAt;
  const tonnageComp = getTonnageComparison(totalVolume);
  const durationAnalysis = analyzeWorkoutDuration(workout);

  const handleQuickFixDuration = async () => {
    if (!onQuickFixDuration || fixingDuration) return;
    setFixingDuration(true);
    const ok = await onQuickFixDuration(workout, durationAnalysis.suggestedMinutes);
    setFixingDuration(false);
    playForgeSound(ok ? 'seal' : 'error');
  };

  const handleClose = () => {
    setConfirmingDelete(false);
    setSavedAsScroll(false);
    onClose();
  };

  const handleSaveAsScroll = () => {
    const scroll = buildWarScrollFromWorkout(workout);
    saveCustomWarScroll(scopeId, scroll);
    playForgeSound('seal');
    setSavedAsScroll(true);
    window.setTimeout(() => setSavedAsScroll(false), 2600);
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    await onDelete(workout.id);
    setDeleting(false);
    setConfirmingDelete(false);
    onClose();
  };

  return (
    <>
      <Modal
        id="workout-detail-modal"
        open={Boolean(workout)}
        onClose={handleClose}
        title={workout.title}
        subtitle={`${formatWorkoutDate(timestamp)} · ${formatWorkoutTime(timestamp)}`}
        footer={
          confirmingDelete ? (
            <div className="space-y-2.5">
              <p className="font-sans text-[13px] font-semibold text-[var(--h-danger-ink)] text-center">
                Shatter this Stele inscription permanently?
              </p>
              <div className="flex items-center gap-2.5">
                <Button
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setConfirmingDelete(false)}
                >
                  Preserve
                </Button>
                <Button
                  id="confirm-delete-history-btn"
                  variant="primary"
                  className="flex-1"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                >
                  {deleting ? 'Shattering...' : 'Shatter Record'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                {onEdit && (
                  <Button
                    id="edit-history-workout-btn"
                    variant="secondary"
                    size="md"
                    className="flex-1"
                    onClick={onEdit}
                  >
                    <BronzeChiselIcon className="w-4 h-4 text-[var(--h-accent)] shrink-0" />
                    Edit Labour
                  </Button>
                )}
                <Button
                  id="open-stele-poster-btn"
                  variant="primary"
                  shape="plinth"
                  size="md"
                  className="flex-1"
                  onClick={() => setPosterOpen(true)}
                >
                  <HeraldWingIcon className="w-4 h-4 shrink-0" />
                  Carve Poster
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  id="save-workout-as-scroll-btn"
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  sound="none"
                  onClick={handleSaveAsScroll}
                >
                  {savedAsScroll ? (
                    <>
                      <HeraclesLogo size={20} framed mood="smirk" />
                      <Check className="w-3.5 h-3.5 text-[var(--h-done-accent)]" />
                      Saved as War Scroll
                    </>
                  ) : (
                    <>
                      <WaxScrollIcon className="w-4 h-4 text-[var(--h-gold)]" />
                      Save as War Scroll
                    </>
                  )}
                </Button>
                <Button
                  id="delete-history-workout-btn"
                  variant="danger"
                  size="sm"
                  onClick={() => setConfirmingDelete(true)}
                  aria-label="Shatter labour record"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Shatter
                </Button>
              </div>
            </div>
          )
        }
      >
        <div className="space-y-4">
          {/* Summary Telemetry Strip */}
          <div className="grid grid-cols-3 rounded-2xl border border-[var(--h-rule)] divide-x divide-[var(--h-rule-soft)] bg-[var(--h-band)] overflow-hidden">
            <div className="p-3.5">
              <span className="font-sans text-[11px] font-medium text-[var(--h-muted)] block">
                Forge Time
              </span>
              <p
                className={[
                  'font-mono text-lg font-bold tabular-nums leading-tight mt-0.5',
                  durationAnalysis.isLikelyForgotten
                    ? 'text-[var(--h-gold)]'
                    : 'text-[var(--h-ink)]',
                ].join(' ')}
              >
                {formatWorkoutDuration(workout.startedAt, workout.finishedAt)}
              </p>
            </div>
            <div className="p-3.5">
              <span className="font-sans text-[11px] font-medium text-[var(--h-muted)] block">
                Tonnage
              </span>
              <p className="font-mono text-lg font-bold text-[var(--h-accent)] tabular-nums leading-tight mt-0.5">
                {formatVolume(totalVolume)}
              </p>
            </div>
            <div className="p-3.5">
              <span className="font-sans text-[11px] font-medium text-[var(--h-muted)] block">
                Sets
              </span>
              <p className="font-mono text-lg font-bold text-[var(--h-ink)] tabular-nums leading-tight mt-0.5">
                {totalSets}
              </p>
            </div>
          </div>

          {durationAnalysis.isLikelyForgotten && (
            <div
              id="detail-duration-anomaly-banner"
              className="px-3.5 py-2.5 rounded-xl bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] space-y-2"
            >
              <p className="font-sans text-xs text-[var(--h-ink)] flex items-start gap-2 leading-snug">
                <Sparkles className="w-4 h-4 text-[var(--h-gold)] shrink-0 mt-0.5" />
                <span>{durationAnalysis.summary}</span>
              </p>
              <div className="flex items-center gap-2">
                {onQuickFixDuration && (
                  <button
                    id="detail-quick-fix-duration-btn"
                    type="button"
                    disabled={fixingDuration}
                    onClick={() => void handleQuickFixDuration()}
                    className="px-3 py-1.5 rounded-lg bg-[var(--h-gold)] text-[#1a1308] font-mono text-[11px] font-extrabold uppercase tracking-wider cursor-pointer disabled:opacity-60 hover:opacity-90 active:scale-95 transition"
                  >
                    {fixingDuration
                      ? 'Fixing...'
                      : `Fix to ~${formatDurationMinutes(durationAnalysis.suggestedMinutes)}`}
                  </button>
                )}
                {onEdit && (
                  <button
                    type="button"
                    onClick={onEdit}
                    className="px-3 py-1.5 rounded-lg border border-[var(--h-rule-strong)] bg-[var(--h-surface)] text-[var(--h-ink)] font-mono text-[11px] font-semibold cursor-pointer hover:border-[var(--h-ink)]/40 transition"
                  >
                    Custom Time
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Tonnage Equivalent */}
          <div className="px-3.5 py-2.5 rounded-xl bg-[var(--h-band)] border border-[var(--h-rule)]">
            <span className="font-sans text-[12px] font-semibold text-[var(--h-accent)] block">
              Tonnage equivalent · {tonnageComp.headline}
            </span>
            <p className="font-sans text-[12px] text-[var(--h-muted)] mt-0.5">
              {tonnageComp.detail}
            </p>
          </div>

          {/* Personal Records Achieved in This Session */}
          {prSummary && prSummary.totalMedals > 0 && (
            <div className="rounded-2xl border border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-sans text-[12px] font-bold text-[var(--h-gold)]">
                  <LaurelMedalIcon className="w-4 h-4 shrink-0" />
                  {prSummary.brokenCount > 0
                    ? 'Personal Records Shattered'
                    : 'Personal Best Benchmarks'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--h-gold)] text-[#1a1308] font-mono text-[10px] font-bold tabular-nums shrink-0">
                  {prSummary.totalMedals}{' '}
                  {prSummary.totalMedals === 1 ? 'Medal' : 'Medals'}
                </span>
              </div>
              <ul className="space-y-1.5">
                {prSummary.records.map((rec) => (
                  <li
                    key={rec.setId}
                    className="px-3 py-2 rounded-xl bg-[var(--h-surface)] border border-[var(--h-gold-border)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--h-gold)] text-[#1a1308] font-mono text-[9px] font-bold mr-1.5">
                        {rec.shortLabel}
                      </span>
                      <span className="font-sans text-[13px] font-semibold text-[var(--h-ink)] break-words">
                        {rec.exerciseName}
                      </span>
                      <span className="block font-mono text-[11px] font-medium text-[var(--h-muted)] tabular-nums mt-0.5">
                        {rec.detailText}
                        {rec.previousText ? ` · ${rec.previousText}` : ''}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Notes */}
          {workout.notes && (
            <div className="rounded-xl bg-[var(--h-band)] border border-[var(--h-rule)] px-3.5 py-3">
              <span className="block font-sans text-[11px] font-semibold text-[var(--h-gold)] mb-1">
                Champion&apos;s Notes
              </span>
              <p className="font-sans text-[13px] text-[var(--h-ink-body)] leading-relaxed whitespace-pre-wrap">
                {workout.notes}
              </p>
            </div>
          )}

          {/* Exercises Breakdown */}
          <div className="space-y-3">
            {workout.exercises.map((exercise, exIdx) => {
              const exVol = calculateExerciseVolume(exercise);
              const normalNumbers = exercise.sets.reduce<number[]>((acc, s) => {
                const prev = acc.length > 0 ? acc[acc.length - 1] : 0;
                acc.push(s.setType === 'normal' ? prev + 1 : prev);
                return acc;
              }, []);

              return (
                <div
                  key={exercise.id}
                  className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] overflow-hidden"
                >
                  <div className="px-3.5 py-3 border-b border-[var(--h-rule-soft)] bg-[var(--h-band)] flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span className="h-6 min-w-6 px-1.5 rounded-lg bg-[var(--h-surface)] border border-[var(--h-rule)] font-mono text-[11px] font-bold text-[var(--h-muted)] tabular-nums shrink-0 mt-0.5 flex items-center justify-center">
                        {exIdx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className={getExerciseNameClass(exercise.exerciseName, 'compact')}>
                          {exercise.exerciseName}
                        </h3>
                        <p className="font-sans text-[11px] text-[var(--h-muted)] mt-0.5">
                          {exercise.primaryMuscle} · {exercise.equipment}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[12px] font-semibold text-[var(--h-muted)] tabular-nums shrink-0 mt-0.5">
                      {formatVolume(exVol)}
                    </span>
                  </div>

                  <div className="divide-y divide-[var(--h-rule-soft)]">
                    {exercise.sets.map((set, idx) => {
                      const label =
                        set.setType === 'warmup'
                          ? 'W'
                          : set.setType === 'drop'
                            ? 'D'
                            : String(normalNumbers[idx] ?? idx + 1);
                      const badgeColor =
                        set.setType === 'warmup'
                          ? 'text-[var(--h-gold)] bg-[var(--h-gold-bg)] border-[var(--h-gold-border)]'
                          : set.setType === 'drop'
                            ? 'text-[var(--h-accent)] bg-[var(--h-danger-bg)] border-[var(--h-accent)]/40'
                            : 'text-[var(--h-ink)] bg-[var(--h-band)] border-[var(--h-rule)]';
                      const setPR = prSummary?.bySetId.get(set.id);

                      return (
                        <div
                          key={set.id}
                          className={[
                            'flex items-center justify-between gap-2 px-3.5 py-2.5 font-mono text-[12px] tabular-nums',
                            setPR ? 'bg-[var(--h-gold-bg)]' : '',
                          ].join(' ')}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                            <span
                              className={`h-6 w-6 rounded-lg border flex items-center justify-center text-[10px] font-bold shrink-0 ${badgeColor}`}
                            >
                              {label}
                            </span>
                            <span className="text-[var(--h-ink)] font-semibold">
                              {formatWeight(set.weightKg)} kg × {set.reps ?? 0}
                            </span>
                            {setPR && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[var(--h-gold)] text-[#1a1308] text-[9px] font-bold shrink-0">
                                <LaurelMedalIcon className="w-3 h-3 shrink-0" />
                                {setPR.shortLabel}
                              </span>
                            )}
                          </div>
                          <span className="text-[var(--h-muted)] shrink-0">
                            {formatVolume((set.weightKg ?? 0) * (set.reps ?? 0))}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      <StelePosterModal
        key={workout.id}
        open={posterOpen}
        onClose={() => setPosterOpen(false)}
        workout={workout}
        prSummary={prSummary}
        championName={championName}
        championEpithet={championEpithet}
        gender={gender}
        patronPolis={patronPolis}
        unlockedLaboursCount={unlockedLaboursCount}
        isAuthenticated={isAuthenticated}
        mythicAiConfigured={mythicAiConfigured}
      />
    </>
  );
}
