import { Check, Download, Share2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import type { WorkoutSession } from '../../types/fitness';
import { playForgeSound } from '../../utils/forgeAudio';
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
}: StelePosterModalProps) {
  const [finish, setFinish] = useState<PosterFinish>('bone');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  const posterDataUrl = useMemo(() => {
    if (!open || !workout) return null;
    return renderStelePosterDataUrl({
      workout,
      prSummary,
      championName,
      championEpithet,
      finish,
    });
  }, [open, workout, prSummary, championName, championEpithet, finish]);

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
