import { Check, Download, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ApiRequestError, heraclesApi } from '../../api/heraclesApi';
import { Button } from '../../components/Button';
import { HeraldWingIcon, OracleEyeIcon } from '../../components/HeraclesIcons';
import { Modal } from '../../components/Modal';
import { PolisMark } from '../../components/PolisMark';
import type { ChampionGender, PatronPolis } from '../../types/auth';
import type { WorkoutSession } from '../../types/fitness';
import { playForgeSound } from '../../utils/forgeAudio';
import { generateSessionStoryEpithet } from '../../utils/mythicTitles';
import type { SessionPRSummary } from '../../utils/personalRecords';
import { getPatronPolisMeta } from '../../utils/polis';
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
  patronPolis?: PatronPolis;
  isAuthenticated?: boolean;
  mythicAiConfigured?: boolean;
}

type PosterTab = 'stele' | 'relief';
type ReliefStyle = 'marble' | 'vase';

function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'labour'
  );
}

function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function dataUrlToBlobAndFile(
  dataUrl: string,
  filename: string,
): { blob: Blob; file: File } | null {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/i.exec(dataUrl);
  if (!match) return null;
  const mime = match[1] || 'image/png';
  const isBase64 = Boolean(match[2]);
  const raw = match[3] || '';
  let bytes: Uint8Array<ArrayBuffer>;
  if (isBase64) {
    const binary = atob(raw);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
  } else {
    const encoded = new TextEncoder().encode(decodeURIComponent(raw));
    bytes = new Uint8Array(encoded.length);
    bytes.set(encoded);
  }
  const blob = new Blob([bytes], { type: mime });
  const file = new File([blob], filename, { type: mime });
  return { blob, file };
}

function canShareFile(file: File): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  if (typeof navigator.canShare === 'function') {
    try {
      return navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  }
  return true;
}

export function StelePosterModal({
  open,
  onClose,
  workout,
  prSummary,
  championName,
  championEpithet,
  gender = 'neutral',
  patronPolis = 'sparta',
  isAuthenticated = false,
  mythicAiConfigured = false,
}: StelePosterModalProps) {
  const [tab, setTab] = useState<PosterTab>('stele');
  const [finish, setFinish] = useState<PosterFinish>('bone');
  const [reliefStyle, setReliefStyle] = useState<ReliefStyle>('marble');
  const [reliefArtUrl, setReliefArtUrl] = useState<string | null>(null);
  const [reliefBusy, setReliefBusy] = useState(false);
  const [reliefError, setReliefError] = useState<string | null>(null);
  const [reliefRemaining, setReliefRemaining] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [showIosSaveSheet, setShowIosSaveSheet] = useState(false);

  const isIOS = useMemo(() => isIOSDevice(), []);
  const polisMeta = getPatronPolisMeta(patronPolis);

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
      patronPolis,
      finish,
    });
  }, [open, workout, prSummary, championName, resolvedEpithet, patronPolis, finish]);

  const activeImageUrl = tab === 'relief' ? reliefArtUrl : posterDataUrl;
  const filename = workout
    ? tab === 'relief'
      ? `heracles-relief-${slugifyFilename(workout.title)}.png`
      : `heracles-stele-${slugifyFilename(workout.title)}.png`
    : 'heracles-stele.png';

  // Pre-decode Blob + File synchronously so iOS navigator.share preserves user gesture activation
  const activeAsset = useMemo(() => {
    if (!activeImageUrl) return null;
    return dataUrlToBlobAndFile(activeImageUrl, filename);
  }, [activeImageUrl, filename]);

  if (!workout) return null;

  const volumeKg = calculateWorkoutVolume(workout);
  const tonnageComp = getTonnageComparison(volumeKg);

  const flashStatus = (msg: string, ms = 3200) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, ms);
  };

  const triggerBlobDownload = () => {
    if (!activeImageUrl) return;
    playForgeSound('seal');
    if (activeAsset && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blobUrl = URL.createObjectURL(activeAsset.blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } else {
      const a = document.createElement('a');
      a.href = activeImageUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    flashStatus('Poster saved to your device.');
  };

  const handleGenerateRelief = async () => {
    setReliefError(null);
    setReliefBusy(true);
    try {
      const muscles = Array.from(
        new Set(workout.exercises.map((ex) => ex.primaryMuscle)),
      ).slice(0, 5);
      const res = await heraclesApi.paintMythicSteleArt({
        title: workout.title,
        muscles,
        volumeKg,
        polis: patronPolis,
        style: reliefStyle,
      });
      setReliefArtUrl(res.artDataUrl);
      setReliefRemaining(res.remainingToday);
      playForgeSound('seal');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setReliefError(err.message);
      } else {
        setReliefError('Could not generate relief print right now.');
      }
      playForgeSound('error');
    } finally {
      setReliefBusy(false);
    }
  };

  /**
   * Save PNG:
   * - On iOS Safari & iOS Home-Screen PWA, <a download> either does nothing or saves to Files
   *   instead of Photos. Passing ONLY `{ files: [file] }` synchronously into `navigator.share`
   *   opens the native iOS sheet with "Save Image" (direct to iOS Photos gallery).
   * - If Web Share with files isn't supported (e.g. in-app WebView), open a full-screen
   *   long-press Save-to-Photos sheet so saving always succeeds on iPhone/iPad.
   */
  const handleSaveImage = () => {
    if (!activeImageUrl) return;
    if (isIOS) {
      if (activeAsset && canShareFile(activeAsset.file)) {
        setSharing(true);
        setStatusMessage('Tap "Save Image" in the iOS sheet to add to Photos.');
        playForgeSound('seal');
        navigator
          .share({ files: [activeAsset.file] })
          .then(() => {
            flashStatus('Done — check your iOS Photos gallery.');
          })
          .catch((err: unknown) => {
            if (err instanceof Error && err.name === 'AbortError') {
              setStatusMessage(null);
              return;
            }
            setStatusMessage(null);
            setShowIosSaveSheet(true);
          })
          .finally(() => {
            setSharing(false);
          });
        return;
      }
      playForgeSound('seal');
      setShowIosSaveSheet(true);
      return;
    }

    triggerBlobDownload();
  };

  const handleNativeShare = () => {
    if (!activeImageUrl) return;
    if (activeAsset && canShareFile(activeAsset.file)) {
      setSharing(true);
      setStatusMessage(null);
      playForgeSound('seal');
      // On iOS, passing ONLY `files` keeps "Save Image" & Instagram Stories available in the share sheet.
      const sharePayload: ShareData = isIOS
        ? { files: [activeAsset.file] }
        : {
            title: `HERACLES — ${workout.title}`,
            text: `${workout.title} · ${tonnageComp.headline}`,
            files: [activeAsset.file],
          };
      navigator
        .share(sharePayload)
        .then(() => {
          flashStatus(isIOS ? 'Shared — or saved to Photos.' : 'Story shared.');
        })
        .catch((err: unknown) => {
          if (err instanceof Error && err.name === 'AbortError') return;
          if (isIOS) {
            setShowIosSaveSheet(true);
          } else {
            triggerBlobDownload();
          }
        })
        .finally(() => {
          setSharing(false);
        });
      return;
    }

    if (isIOS) {
      setShowIosSaveSheet(true);
    } else {
      triggerBlobDownload();
    }
  };

  return (
    <Modal
      id="stele-poster-modal"
      open={open}
      onClose={() => {
        setShowIosSaveSheet(false);
        onClose();
      }}
      title="Carve Stele Poster"
      subtitle={`9:16 Story Edition · ${polisMeta.name}`}
      maxHeightClass="max-h-[92dvh]"
      footer={
        <div className="space-y-2">
          {statusMessage && (
            <p className="flex items-center justify-center gap-1.5 font-sans text-xs font-semibold text-[var(--h-done-accent)] text-center">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{statusMessage}</span>
            </p>
          )}
          <div className="flex items-center gap-2">
            <Button
              id="stele-poster-download-btn"
              variant="secondary"
              sound="none"
              className="flex-1"
              disabled={!activeImageUrl || sharing}
              onClick={handleSaveImage}
            >
              <Download className="w-4 h-4" />
              {isIOS ? 'Save to Photos' : 'Save PNG'}
            </Button>
            <Button
              id="stele-poster-share-btn"
              variant="primary"
              sound="none"
              className="flex-1"
              disabled={!activeImageUrl || sharing}
              onClick={handleNativeShare}
            >
              <HeraldWingIcon className="w-4 h-4" />
              {sharing ? 'Opening...' : 'Share Story'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3.5">
        {/* Clean Mode Switcher: Editorial Stele vs Opt-In Relief Print (AI) */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-[var(--h-rule)] bg-[var(--h-band)]">
          <button
            id="poster-tab-stele"
            type="button"
            onClick={() => {
              playForgeSound('click');
              setTab('stele');
            }}
            className={[
              'py-2 px-2 rounded-lg font-sans text-xs font-semibold transition-all cursor-pointer',
              tab === 'stele'
                ? 'bg-[var(--h-surface)] text-[var(--h-ink)] border border-[var(--h-rule)]'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            Editorial Stele
          </button>
          <button
            id="poster-tab-relief"
            type="button"
            onClick={() => {
              playForgeSound('click');
              setTab('relief');
            }}
            className={[
              'py-2 px-2 rounded-lg font-sans text-xs font-semibold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer',
              tab === 'relief'
                ? 'bg-[var(--h-surface)] text-[var(--h-ink)] border border-[var(--h-rule)]'
                : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
            ].join(' ')}
          >
            <OracleEyeIcon className="w-3.5 h-3.5 text-[var(--h-muted)]" />
            Relief Print
          </button>
        </div>

        {tab === 'stele' ? (
          <>
            {/* 4 Restrained Editorial Finishes */}
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl border border-[var(--h-rule)] bg-[var(--h-band)]">
              {(
                [
                  { id: 'bone', label: 'Bone' },
                  { id: 'obsidian', label: 'Obsidian' },
                  { id: 'terracotta', label: 'Terracotta' },
                  { id: 'sticker', label: 'Sticker' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  id={`poster-finish-${opt.id}`}
                  type="button"
                  onClick={() => {
                    playForgeSound('click');
                    setFinish(opt.id);
                  }}
                  className={[
                    'py-2 px-1 rounded-lg font-sans text-[11.5px] font-semibold transition-all cursor-pointer',
                    finish === opt.id
                      ? 'bg-[var(--h-surface)] text-[var(--h-ink)] border border-[var(--h-rule)]'
                      : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Session Epithet + Quiet Polis Seal Strip */}
            {sessionEpithet && (
              <div className="px-3.5 py-2.5 rounded-xl bg-[var(--h-canvas)] border border-[var(--h-rule)] flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--h-muted)] block">
                    {sessionEpithet.badge} · {polisMeta.name}
                  </span>
                  <p
                    id="stele-poster-epithet-text"
                    className="font-display text-sm font-bold text-[var(--h-ink)] leading-snug break-words mt-0.5"
                  >
                    &ldquo;{sessionEpithet.title}&rdquo;
                  </p>
                </div>
                <PolisMark
                  polis={patronPolis}
                  size={22}
                  className="text-[var(--h-ink)] mt-0.5"
                />
              </div>
            )}

            {/* Flat, Clean 9:16 Poster Preview */}
            <div
              className={[
                'flex flex-col items-center justify-center rounded-2xl border border-[var(--h-rule)] p-3.5 gap-2.5',
                finish === 'sticker'
                  ? 'sticker-preview-backdrop'
                  : 'bg-[var(--h-band)]',
              ].join(' ')}
            >
              {posterDataUrl ? (
                <img
                  id="stele-poster-preview-img"
                  src={posterDataUrl}
                  alt={`HERACLES Stele Story Poster for ${workout.title}`}
                  style={{ WebkitTouchCallout: 'default', WebkitUserSelect: 'auto' }}
                  className="w-full max-w-[256px] aspect-[9/16] object-contain rounded-xl border border-[var(--h-rule-strong)]"
                />
              ) : (
                <div className="w-full max-w-[256px] aspect-[9/16] flex items-center justify-center font-sans text-xs text-[var(--h-muted)]">
                  Rendering preview...
                </div>
              )}
              {finish === 'sticker' && (
                <p className="font-sans text-[11px] text-[#e8dfd5] text-center max-w-[256px] leading-snug">
                  Transparent PNG — place directly over a gym photo in Stories.
                </p>
              )}
              {isIOS && posterDataUrl && (
                <p className="font-sans text-[11px] text-[var(--h-muted)] text-center max-w-[256px] leading-snug">
                  Tap <strong className="text-[var(--h-ink)]">Save to Photos</strong> →{' '}
                  <strong className="text-[var(--h-ink)]">Save Image</strong>, or press &amp; hold the poster.
                </p>
              )}
            </div>
          </>
        ) : (
          /* Opt-In Minimalist Relief Print (Nano Banana AI) */
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-[var(--h-rule)] bg-[var(--h-band)]">
              {(
                [
                  { id: 'marble', label: 'Pentelic Marble' },
                  { id: 'vase', label: 'Attic Terracotta' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  id={`relief-style-${opt.id}`}
                  type="button"
                  onClick={() => {
                    playForgeSound('click');
                    setReliefStyle(opt.id);
                  }}
                  className={[
                    'py-2 px-2 rounded-lg font-sans text-xs font-semibold transition-all cursor-pointer',
                    reliefStyle === opt.id
                      ? 'bg-[var(--h-surface)] text-[var(--h-ink)] border border-[var(--h-rule)]'
                      : 'text-[var(--h-muted)] hover:text-[var(--h-ink)]',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-band)] p-4 flex flex-col items-center justify-center gap-3 min-h-[280px] text-center">
              {reliefArtUrl ? (
                <img
                  id="stele-relief-preview-img"
                  src={reliefArtUrl}
                  alt={`Minimalist relief print for ${workout.title}`}
                  style={{ WebkitTouchCallout: 'default', WebkitUserSelect: 'auto' }}
                  className="w-full max-w-[256px] aspect-[9/16] object-cover rounded-xl border border-[var(--h-rule-strong)]"
                />
              ) : (
                <div className="max-w-[260px] space-y-2 py-6">
                  <div className="mx-auto w-11 h-11 rounded-full border border-[var(--h-rule-strong)] bg-[var(--h-surface)] flex items-center justify-center text-[var(--h-ink)]">
                    <PolisMark polis={patronPolis} size={22} />
                  </div>
                  <p className="font-sans text-xs font-semibold text-[var(--h-ink)]">
                    Gallery Relief Print
                  </p>
                  <p className="font-sans text-[11.5px] text-[var(--h-muted)] leading-relaxed">
                    Generate a quiet, text-free{' '}
                    {reliefStyle === 'marble'
                      ? 'Pentelic marble carving'
                      : 'Attic terracotta print'}{' '}
                    inspired by this labour and your {polisMeta.name} mark.
                  </p>
                </div>
              )}

              {!isAuthenticated ? (
                <p className="font-sans text-[11px] text-[var(--h-muted)]">
                  Sign in on Agora to generate optional AI Relief Prints.
                </p>
              ) : !mythicAiConfigured ? (
                <p className="font-sans text-[11px] text-[var(--h-muted)]">
                  Optional AI Relief Prints require GEMINI_API_KEY on the server.
                </p>
              ) : (
                <Button
                  id="generate-relief-print-btn"
                  variant="secondary"
                  shape="seal"
                  size="sm"
                  disabled={reliefBusy}
                  onClick={() => void handleGenerateRelief()}
                >
                  <OracleEyeIcon className="w-3.5 h-3.5" />
                  {reliefBusy
                    ? 'Carving Print...'
                    : reliefArtUrl
                      ? 'Generate New Print'
                      : 'Generate Relief Print'}
                </Button>
              )}

              {reliefRemaining !== null && (
                <p className="font-mono text-[10px] text-[var(--h-muted)]">
                  {reliefRemaining} prints remaining today
                </p>
              )}

              {reliefError && (
                <p className="font-sans text-[11.5px] text-[var(--h-accent)]">
                  {reliefError}
                </p>
              )}
            </div>
          </div>
        )}

      {/* Quiet Tonnage Equivalent */}
        <div className="px-3.5 py-2.5 rounded-xl bg-[var(--h-surface)] border border-[var(--h-rule)]">
          <span className="font-sans text-xs font-semibold text-[var(--h-ink)] block">
            {tonnageComp.headline}
          </span>
          <p className="font-sans text-[11.5px] text-[var(--h-muted)] mt-0.5">
            {tonnageComp.detail}
          </p>
        </div>
      </div>

      {/* Fallback iOS Save-to-Photos Fullscreen Sheet (portaled above Modal) */}
      {showIosSaveSheet &&
        activeImageUrl &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id="ios-save-photo-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Save poster to iOS Photos"
            className="fixed inset-0 z-[100] bg-black/92 backdrop-blur-sm flex flex-col items-center justify-between p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          >
            <div className="w-full max-w-sm flex items-center justify-between gap-3">
              <p className="font-sans text-sm font-semibold text-white">
                Press &amp; hold image → Save to Photos
              </p>
              <button
                type="button"
                onClick={() => setShowIosSaveSheet(false)}
                aria-label="Close save preview"
                className="w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center active:scale-95 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 flex items-center justify-center py-4 w-full">
              <img
                src={activeImageUrl}
                alt="HERACLES Poster — press and hold to save to iOS Photos"
                style={{ WebkitTouchCallout: 'default', WebkitUserSelect: 'auto' }}
                className="max-h-full max-w-full object-contain rounded-2xl shadow-2xl"
              />
            </div>
            <Button
              variant="secondary"
              className="w-full max-w-sm"
              onClick={() => setShowIosSaveSheet(false)}
            >
              Done
            </Button>
          </div>,
          document.body,
        )}
    </Modal>
  );
}
