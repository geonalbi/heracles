import { Check, Download, Share2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { FoilCard } from '../../components/FoilCard';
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
      subtitle="9:16 Story Card · IG, TikTok & Pantheon"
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
        {/* Finish Switcher: Bone Marble / Obsidian / Blood & Gold / IG Sticker */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl border border-[var(--h-rule)] bg-[var(--h-band)]">
          <button
            id="poster-finish-bone"
            type="button"
            onClick={() => {
              playForgeSound('click');
              setFinish('bone');
            }}
            className={[
              'py-2 px-1.5 rounded-lg font-sans text-[11.5px] font-semibold transition-all cursor-pointer',
              finish === 'bone'
                ? 'bg-[var(--h-surface)] text-[var(--h-ink)] shadow-sm border border-[var(--h-rule)]'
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
              'py-2 px-1.5 rounded-lg font-sans text-[11.5px] font-semibold transition-all cursor-pointer',
              finish === 'obsidian'
                ? 'bg-[var(--h-ink)] text-[var(--h-canvas)] shadow-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            Obsidian
          </button>
          <button
            id="poster-finish-crimson"
            type="button"
            onClick={() => {
              playForgeSound('click');
              setFinish('crimson');
            }}
            className={[
              'py-2 px-1.5 rounded-lg font-sans text-[11.5px] font-semibold transition-all cursor-pointer',
              finish === 'crimson'
                ? 'bg-[#6B121B] text-[#F4C259] shadow-sm border border-[#B78930]'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            Blood &amp; Gold
          </button>
          <button
            id="poster-finish-sticker"
            type="button"
            onClick={() => {
              playForgeSound('click');
              setFinish('sticker');
            }}
            className={[
              'py-2 px-1.5 rounded-lg font-sans text-[11.5px] font-semibold transition-all cursor-pointer',
              finish === 'sticker'
                ? 'bg-[var(--h-gold)] text-[#1a1308] shadow-sm'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            IG Sticker
          </button>
        </div>

        {/* Session-Matched Story Epithet Strip */}
        {sessionEpithet && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[var(--h-gold-bg)] border border-[var(--h-gold-border)]">
            <span className="font-sans text-[11px] font-semibold text-[var(--h-gold)] block">
              Story Epithet · {sessionEpithet.badge}
            </span>
            <p
              id="stele-poster-epithet-text"
              className="font-display text-sm font-extrabold tracking-[-0.01em] text-[var(--h-ink)] leading-snug break-words mt-0.5"
            >
              &ldquo;{sessionEpithet.title}&rdquo;
            </p>
            <span className="font-sans text-[11px] text-[var(--h-muted)] block mt-0.5">
              {sessionEpithet.subtitle}
            </span>
          </div>
        )}

        {/* High-Res 9:16 Interactive Foil Poster Preview */}
        <div
          className={[
            'flex flex-col items-center justify-center rounded-2xl border border-[var(--h-rule)] p-3.5 gap-2.5',
            finish === 'sticker'
              ? 'sticker-preview-backdrop'
              : 'bg-[var(--h-band)]',
          ].join(' ')}
        >
          {posterDataUrl ? (
            <FoilCard
              maxTilt={6}
              className="w-full max-w-[260px] rounded-xl shadow-xl shadow-black/30 border border-[var(--h-rule-strong)]"
            >
              <img
                id="stele-poster-preview-img"
                src={posterDataUrl}
                alt={`HERACLES Stele Story Poster for ${workout.title}`}
                className="w-full aspect-[9/16] object-contain block"
              />
            </FoilCard>
          ) : (
            <div className="w-full max-w-[260px] aspect-[9/16] flex items-center justify-center font-sans text-[12px] text-[var(--h-muted)]">
              Rendering preview...
            </div>
          )}
          {finish === 'sticker' && (
            <p className="font-sans text-[11px] text-[#e8dfd5] text-center max-w-[260px] leading-snug">
              Transparent PNG — drop directly on top of a gym selfie in
              Instagram or TikTok Stories.
            </p>
          )}
        </div>

        {/* Absurd Tonnage Callout */}
        <div className="px-3.5 py-2.5 rounded-xl bg-[var(--h-surface)] border border-[var(--h-rule)]">
          <span className="font-sans text-[12px] font-semibold text-[var(--h-accent)] block">
            Tonnage equivalent · {tonnageComp.headline}
          </span>
          <p className="font-sans text-[12px] text-[var(--h-muted)] mt-0.5">
            {tonnageComp.detail}
          </p>
        </div>

        {statusMessage && (
          <p className="font-sans text-[12px] font-medium text-[var(--h-done-text)] flex items-center gap-1.5">
            <Check className="w-4 h-4 shrink-0" />
            {statusMessage}
          </p>
        )}
      </div>
    </Modal>
  );
}
