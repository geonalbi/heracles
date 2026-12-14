import { Check, Dices, Download, Share2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import type { ChampionGender } from '../../types/auth';
import type { WorkoutSession } from '../../types/fitness';
import { playForgeSound } from '../../utils/forgeAudio';
import { generateSessionStoryEpithet } from '../../utils/mythicTitles';
import type { SessionPRSummary } from '../../utils/personalRecords';
import {
  getTonnageComparison,
  renderStelePosterDataUrl,
  type PosterFinish,
} from '../../utils/stelePoster';
import { calculateWorkoutVolume } from '../../utils/workoutMath';

interface StelePosterModalProps {
  open: boolean;
  onClose: () => void;
  workout: WorkoutSession | null;
  prSummary?: SessionPRSummary;
  championName?: string;
  championEpithet?: string;
  gender?: ChampionGender;
}

function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'labour'
  );
}

export function StelePosterModal({
  open,
  onClose,
  workout,
  prSummary,
  championName,
  championEpithet,
  gender = 'neutral',
}: StelePosterModalProps) {
  const [finish, setFinish] = useState<PosterFinish>('bone');
  const [epithetOffset, setEpithetOffset] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  const sessionEpithet = useMemo(() => {
    if (!workout) return null;
    return generateSessionStoryEpithet(workout, epithetOffset, gender);
  }, [workout, epithetOffset, gender]);

  const resolvedEpithet = sessionEpithet?.title ?? championEpithet;

  const posterDataUrl = useMemo(() => {
    if (!open || !workout) return null;
    return renderStelePosterDataUrl({
      workout,
      prSummary,
      championName,
      championEpithet: resolvedEpithet,
      finish,
    });
  }, [open, workout, prSummary, championName, resolvedEpithet, finish]);

  if (!workout) return null;

  const tonnageComp = getTonnageComparison(calculateWorkoutVolume(workout));
  const filename = `heracles-stele-${slugifyFilename(workout.title)}.png`;

  const handleDownload = () => {
    if (!posterDataUrl) return;
    playForgeSound('seal');
    const a = document.createElement('a');
    a.href = posterDataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setStatusMessage('Stele poster saved to your device.');
    window.setTimeout(() => setStatusMessage(null), 2400);
  };

  const handleNativeShare = async () => {
    if (!posterDataUrl) return;
    setSharing(true);
    setStatusMessage(null);
    try {
      const res = await fetch(posterDataUrl);
      const blob = await res.blob();
      const file = new File([blob], filename, { type: 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        playForgeSound('seal');
        await navigator.share({
          title: `HERACLES — ${workout.title}`,
          text: `${workout.title} · ${tonnageComp.headline}`,
          files: [file],
        });
        setStatusMessage('Stele poster shared.');
      } else {
        handleDownload();
      }
    } catch (err) {
      // User canceled share sheet -> ignore silently; otherwise fallback to download
      if (err instanceof Error && err.name !== 'AbortError') {
        handleDownload();
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <Modal
      id="stele-poster-modal"
      open={open}
      onClose={onClose}
      title="Carve Stele Poster"
      subtitle="9:16 STORY CARD // IG, TIKTOK & PANTHEON"
      maxHeightClass="max-h-[92dvh]"
      footer={
        <div className="flex items-center gap-2">
          <Button
            id="stele-poster-download-btn"
            variant="secondary"
            sound="none"
            className="flex-1"
            disabled={!posterDataUrl}
            onClick={handleDownload}
          >
            <Download className="w-4 h-4" />
            Save PNG
          </Button>
          <Button
            id="stele-poster-share-btn"
            variant="primary"
            sound="none"
            className="flex-1"
            disabled={!posterDataUrl || sharing}
            onClick={() => void handleNativeShare()}
          >
            <Share2 className="w-4 h-4" />
            {sharing ? 'Carving...' : 'Share Story'}
          </Button>
        </div>
      }
    >
      <div className="space-y-3.5">
        {/* Finish Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 border border-[var(--h-rule-strong)] bg-[var(--h-band)]">
          <button
            id="poster-finish-bone"
            type="button"
            onClick={() => {
              playForgeSound('click');
              setFinish('bone');
            }}
            className={[
              'py-2 px-2 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] transition-colors cursor-pointer',
              finish === 'bone'
                ? 'bg-[var(--h-accent)] text-[var(--h-accent-ink)] chamfer-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            Bone Marble
          </button>
          <button
            id="poster-finish-obsidian"
            type="button"
            onClick={() => {
              playForgeSound('click');
              setFinish('obsidian');
            }}
            className={[
              'py-2 px-2 font-condensed text-xs font-extrabold uppercase tracking-[0.12em] transition-colors cursor-pointer',
              finish === 'obsidian'
                ? 'bg-[var(--h-ink)] text-[var(--h-canvas)] chamfer-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            Obsidian Forge
          </button>
        </div>

        {/* Session-Matched Story Epithet Strip + Reroll */}
        {sessionEpithet && (
          <div className="px-3 py-2 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] border-l-4 border-l-[var(--h-gold)] flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <span className="font-mono text-[8.5px] font-extrabold uppercase tracking-[0.16em] text-[var(--h-gold)] block">
                STORY EPITHET // {sessionEpithet.badge}
              </span>
              <p
                id="stele-poster-epithet-text"
                className="font-display text-xs sm:text-sm font-extrabold uppercase text-[var(--h-ink)] leading-snug break-words mt-0.5"
              >
                &ldquo;{sessionEpithet.title}&rdquo;
              </p>
              <span className="font-mono text-[9px] text-[var(--h-muted)] block mt-0.5">
                {sessionEpithet.subtitle}
              </span>
            </div>
            <button
              id="stele-poster-reroll-epithet-btn"
              type="button"
              onClick={() => {
                playForgeSound('ironTap');
                setEpithetOffset((n) => n + 1);
              }}
              className="min-h-9 px-2.5 border border-[var(--h-gold-border)] bg-[var(--h-surface)] hover:border-[var(--h-ink)] font-mono text-[9.5px] font-bold uppercase tracking-wider text-[var(--h-ink)] inline-flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              <Dices className="w-3.5 h-3.5 text-[var(--h-gold)] shrink-0" />
              Reroll
            </button>
          </div>
        )}

        {/* High-Res 9:16 Poster Preview */}
        <div className="flex justify-center bg-[var(--h-band)] border border-[var(--h-rule)] p-3">
          {posterDataUrl ? (
            <img
              id="stele-poster-preview-img"
              src={posterDataUrl}
              alt={`HERACLES Stele Story Poster for ${workout.title}`}
              className="w-full max-w-[260px] aspect-[9/16] object-contain shadow-xl shadow-black/35 border border-[var(--h-rule-strong)]"
            />
          ) : (
            <div className="w-full max-w-[260px] aspect-[9/16] flex items-center justify-center font-mono text-[10px] uppercase text-[var(--h-muted)]">
              CARVING MARBLE...
            </div>
          )}
        </div>

        {/* Absurd Tonnage Callout */}
        <div className="px-3 py-2 border-l-2 border-l-[var(--h-accent)] bg-[var(--h-surface)] border-y border-r border-[var(--h-rule)]">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-accent)] block">
            TONNAGE EQUIVALENT // {tonnageComp.headline}
          </span>
          <p className="font-mono text-[10px] text-[var(--h-muted)] mt-0.5">
            {tonnageComp.detail}
          </p>
        </div>

        {statusMessage && (
          <p className="font-mono text-[10px] font-bold text-[var(--h-done-accent)] flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" />
            {statusMessage}
          </p>
        )}
      </div>
    </Modal>
  );
}
