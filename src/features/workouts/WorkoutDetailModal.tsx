import { Check, Pencil, Share2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import {
  LaurelMedalIcon,
  WaxScrollIcon,
} from '../../components/HeraclesIcons';
import { Modal } from '../../components/Modal';
import {
  buildWarScrollFromWorkout,
  saveCustomWarScroll,
} from '../../data/warScrollPresets';
import type { ChampionGender } from '../../types/auth';
import type { WorkoutSession } from '../../types/fitness';
import { getExerciseNameClass } from '../../utils/exerciseTypography';
import { playForgeSound } from '../../utils/forgeAudio';
import type { SessionPRSummary } from '../../utils/personalRecords';
import { getTonnageComparison } from '../../utils/stelePoster';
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
  onClose: () => void;
  onEdit?: () => void;
  onDelete: (workoutId: string) => Promise<void>;
}

export function WorkoutDetailModal({
  workout,
  prSummary,
  scopeId = 'guest',
  championName,
  championEpithet,
  gender = 'neutral',
  onClose,
  onEdit,
  onDelete,
}: WorkoutDetailModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [savedAsScroll, setSavedAsScroll] = useState(false);

  if (!workout) return null;

  const totalVolume = calculateWorkoutVolume(workout);
  const totalSets = countCompletedSets(workout);
  const timestamp = workout.finishedAt ?? workout.startedAt;
  const tonnageComp = getTonnageComparison(totalVolume);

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
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase text-[var(--h-danger-ink)] text-center">
                SHATTER THIS STELE INSCRIPTION PERMANENTLY?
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
                    <Pencil className="w-4 h-4 text-[var(--h-accent)] shrink-0" />
                    Edit Labour
                  </Button>
                )}
                <Button
                  id="open-stele-poster-btn"
                  variant="primary"
                  size="md"
                  className="flex-1"
                  onClick={() => setPosterOpen(true)}
                >
                  <Share2 className="w-4 h-4 shrink-0" />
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
                  aria-label="Shatter workout record"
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
          <div className="grid grid-cols-3 border border-[var(--h-rule)] divide-x divide-[var(--h-rule)] bg-[var(--h-surface)]">
            <div className="p-3">
              <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--h-muted)] block">
                FORGE TIME
              </span>
              <p className="font-condensed text-2xl font-extrabold text-[var(--h-ink)] tabular-nums leading-tight mt-0.5">
                {formatWorkoutDuration(workout.startedAt, workout.finishedAt)}
              </p>
            </div>
            <div className="p-3">
              <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--h-muted)] block">
                TONNAGE
              </span>
              <p className="font-condensed text-2xl font-extrabold text-[var(--h-accent)] tabular-nums leading-tight mt-0.5">
                {formatVolume(totalVolume)}
              </p>
            </div>
            <div className="p-3">
              <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--h-muted)] block">
                SETS
              </span>
              <p className="font-condensed text-2xl font-extrabold text-[var(--h-gold)] tabular-nums leading-tight mt-0.5">
                {totalSets}
              </p>
            </div>
          </div>

          {/* Absurd Tonnage Equivalent Stamp */}
          <div className="px-3 py-2.5 border-l-2 border-l-[var(--h-accent)] bg-[var(--h-band)] border-y border-r border-[var(--h-rule)]">
            <span className="font-mono text-[9px] font-extrabold uppercase tracking-[0.16em] text-[var(--h-accent)] block">
              TONNAGE EQUIVALENT · {tonnageComp.headline}
            </span>
            <p className="font-sans text-xs text-[var(--h-muted)] mt-0.5">
              {tonnageComp.detail}
            </p>
          </div>

        {/* Personal Records Achieved in This Session */}
        {prSummary && prSummary.totalMedals > 0 && (
          <div className="border border-[var(--h-gold-border)] bg-[var(--h-gold-bg)] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-[var(--h-gold)]">
                <LaurelMedalIcon className="w-4 h-4 shrink-0" />
                {prSummary.brokenCount > 0
                  ? 'PERSONAL RECORDS SHATTERED'
                  : 'PERSONAL BEST BENCHMARKS'}
              </span>
              <span className="px-1.5 py-0.5 bg-[var(--h-gold)] text-[#1a1308] font-mono text-[8.5px] font-extrabold uppercase tabular-nums shrink-0">
                {prSummary.totalMedals}{' '}
                {prSummary.totalMedals === 1 ? 'MEDAL' : 'MEDALS'}
              </span>
            </div>
            <ul className="space-y-1.5">
              {prSummary.records.map((rec) => (
                <li
                  key={rec.setId}
                  className="px-2.5 py-1.5 bg-[var(--h-surface)] border border-[var(--h-gold-border)] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[var(--h-gold)] text-[#1a1308] font-mono text-[8px] font-extrabold uppercase tracking-wider mr-1.5">
                      {rec.shortLabel}
                    </span>
                    <span className="font-condensed text-xs font-extrabold uppercase text-[var(--h-ink)] break-words">
                      {rec.exerciseName}
                    </span>
                    <span className="block font-mono text-[10px] font-bold text-[var(--h-muted)] tabular-nums mt-0.5">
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
          <div className="border-l-2 border-l-[var(--h-gold)] bg-[var(--h-band)] px-3 py-2.5">
            <span className="block font-mono text-[9px] font-bold uppercase tracking-widest text-[var(--h-gold)] mb-1">
              CHAMPION&apos;S NOTES
            </span>
            <p className="font-sans text-xs text-[var(--h-ink-body)] leading-relaxed whitespace-pre-wrap">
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
                className="border border-[var(--h-rule)] bg-[var(--h-surface)]"
              >
                <div className="px-3 py-2.5 border-b border-[var(--h-rule-soft)] bg-[var(--h-band)] flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <span className="font-mono text-[11px] font-extrabold text-[var(--h-accent)] tabular-nums shrink-0 mt-0.5">
                      {String(exIdx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className={getExerciseNameClass(exercise.exerciseName, 'compact')}>
                        {exercise.exerciseName}
                      </h3>
                      <p className="font-mono text-[10px] uppercase text-[var(--h-muted)] mt-0.5">
                        {exercise.primaryMuscle} / {exercise.equipment}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-[var(--h-gold)] tabular-nums shrink-0 mt-0.5">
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
                          ? 'text-[var(--h-accent)] bg-[var(--h-danger-bg)] border-[var(--h-accent)]'
                          : 'text-[var(--h-ink)] bg-[var(--h-surface)] border-[var(--h-rule-strong)]';
                    const setPR = prSummary?.bySetId.get(set.id);

                    return (
                      <div
                        key={set.id}
                        className={[
                          'flex items-center justify-between gap-2 px-3 py-2 font-mono text-xs tabular-nums',
                          setPR ? 'bg-[var(--h-gold-bg)]' : '',
                        ].join(' ')}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <span
                            className={`h-6 w-6 border flex items-center justify-center text-[10px] font-extrabold shrink-0 ${badgeColor}`}
                          >
                            {label}
                          </span>
                          <span className="text-[var(--h-ink)] font-bold">
                            {formatWeight(set.weightKg)} KG × {set.reps ?? 0}
                          </span>
                          {setPR && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[var(--h-gold)] text-[#1a1308] text-[8.5px] font-extrabold uppercase tracking-wider shrink-0">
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
      />
    </>
  );
}
