import { Check, Download, Share2 } from 'lucide-react';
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
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  const sessionEpithet = useMemo(() => {
    if (!workout) return null;
    return generateSessionStoryEpithet(workout, 0, gender);
  }, [workout, gender]);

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
        {/* Finish Switcher: Bone Marble / Obsidian / Transparent IG Sticker */}
        <div className="grid grid-cols-3 gap-1 p-1 border border-[var(--h-rule-strong)] bg-[var(--h-band)]">
          <button
            id="poster-finish-bone"
            type="button"
            onClick={() => {
              playForgeSound('click');
              setFinish('bone');
            }}
            className={[
              'py-2 px-1.5 font-condensed text-xs font-extrabold uppercase tracking-[0.1em] transition-colors cursor-pointer',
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
              'py-2 px-1.5 font-condensed text-xs font-extrabold uppercase tracking-[0.1em] transition-colors cursor-pointer',
              finish === 'obsidian'
                ? 'bg-[var(--h-ink)] text-[var(--h-canvas)] chamfer-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            Obsidian
          </button>
          <button
            id="poster-finish-sticker"
            type="button"
            onClick={() => {
              playForgeSound('click');
              setFinish('sticker');
            }}
            className={[
              'py-2 px-1.5 font-condensed text-xs font-extrabold uppercase tracking-[0.1em] transition-colors cursor-pointer',
              finish === 'sticker'
                ? 'bg-[var(--h-gold)] text-[#1a1308] chamfer-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            IG Sticker
          </button>
        </div>

        {/* Session-Matched Story Epithet Strip */}
        {sessionEpithet && (
          <div className="px-3 py-2 bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)] border-l-4 border-l-[var(--h-gold)] flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <span className="font-mono text-[8.5px] font-extrabold uppercase tracking-[0.16em] text-[var(--h-gold)] block">
                STORY EPITHET · {sessionEpithet.badge}
              </span>
              <p
                id="stele-poster-epithet-text"
                className="font-display text-xs sm:text-sm font-extrabold uppercase text-[var(--h-ink)] leading-snug break-words mt-0.5"
              >
                &ldquo;{sessionEpithet.title}&rdquo;
              </p>
              <span className="font-sans text-[11px] text-[var(--h-muted)] block mt-0.5">
                {sessionEpithet.subtitle}
              </span>
            </div>
          </div>
        )}

        {/* High-Res 9:16 Poster Preview */}
        <div
          className={[
            'flex flex-col items-center justify-center border border-[var(--h-rule)] p-3 gap-2',
            finish === 'sticker' ? 'sticker-preview-backdrop' : 'bg-[var(--h-band)]',
          ].join(' ')}
        >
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
          {finish === 'sticker' && (
            <p className="font-sans text-[11px] text-[#e8dfd5] text-center max-w-[260px] leading-snug">
              Transparent PNG — drop directly on top of a gym selfie in Instagram
              or TikTok Stories.
            </p>
          )}
        </div>

        {/* Absurd Tonnage Callout */}
        <div className="px-3 py-2 border-l-2 border-l-[var(--h-accent)] bg-[var(--h-surface)] border-y border-r border-[var(--h-rule)]">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-accent)] block">
            TONNAGE EQUIVALENT · {tonnageComp.headline}
          </span>
          <p className="font-sans text-xs text-[var(--h-muted)] mt-0.5">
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
