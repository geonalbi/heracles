import { Check, ChevronDown, ExternalLink, Link2, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { SocialLinks, SocialPlatform } from '../types/auth';
import {
  FEATURED_SOCIAL_PLATFORMS,
  getPopulatedSocials,
} from '../utils/championProfile';
import { playForgeSound } from '../utils/forgeAudio';
import { SocialBrandIcon } from './SocialBrandIcon';

export interface SocialCommitResult {
  error: string | null;
  socialLinks?: SocialLinks;
}

export interface PendingSocialDraft {
  platform: SocialPlatform;
  value: string;
}

interface SocialLinksPickerProps {
  socialLinks: SocialLinks;
  saving?: boolean;
  onCommit: (next: SocialLinks) => Promise<SocialCommitResult>;
  onPendingDraftChange?: (draft: PendingSocialDraft | null) => void;
}

export function SocialLinksPicker({
  socialLinks,
  saving = false,
  onCommit,
  onPendingDraftChange,
}: SocialLinksPickerProps) {
  const [open, setOpen] = useState(false);
  const [activePlatform, setActivePlatform] = useState<SocialPlatform | null>(
    null,
  );
  const [draftValue, setDraftValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const populated = getPopulatedSocials(socialLinks);
  const activeMeta = activePlatform
    ? FEATURED_SOCIAL_PLATFORMS.find((p) => p.id === activePlatform) ?? null
    : null;

  useEffect(() => {
    if (open && activePlatform) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [open, activePlatform]);

  const updateDraft = (
    platform: SocialPlatform | null,
    value: string,
  ) => {
    setActivePlatform(platform);
    setDraftValue(value);
    onPendingDraftChange?.(
      platform ? { platform, value } : null,
    );
  };

  const handleToggleDropdown = () => {
    setError(null);
    setFeedback(null);
    playForgeSound(open ? 'dismiss' : 'rollout');
    setOpen((prev) => {
      if (prev) {
        updateDraft(null, '');
      }
      return !prev;
    });
  };

  const handleSelectPlatform = (platform: SocialPlatform) => {
    setError(null);
    setFeedback(null);
    playForgeSound('click');
    if (!open) setOpen(true);
    if (activePlatform === platform) {
      updateDraft(null, '');
      return;
    }
    updateDraft(platform, socialLinks[platform] ?? '');
  };

  const handleSavePlatform = async () => {
    if (!activePlatform || busy || saving) return;
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const next: SocialLinks = { ...socialLinks };
      const trimmed = draftValue.trim();
      if (trimmed) {
        next[activePlatform] = trimmed;
      } else {
        delete next[activePlatform];
      }
      const result = await onCommit(next);
      if (result.error) {
        playForgeSound('error');
        setError(result.error);
        return;
      }
      const label = activeMeta?.label ?? activePlatform;
      if (trimmed && !result.socialLinks?.[activePlatform]) {
        playForgeSound('error');
        setError(`Could not save ${label} link. Please check the URL or handle and try again.`);
        return;
      }
      playForgeSound(trimmed ? 'seal' : 'remove');
      setFeedback(trimmed ? `${label} linked.` : `${label} removed.`);
      updateDraft(null, '');
    } finally {
      setBusy(false);
    }
  };

  const handleUnlinkPlatform = async (platform: SocialPlatform) => {
    if (busy || saving) return;
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const next: SocialLinks = { ...socialLinks };
      delete next[platform];
      const result = await onCommit(next);
      if (result.error) {
        playForgeSound('error');
        setError(result.error);
        return;
      }
      playForgeSound('remove');
      const meta = FEATURED_SOCIAL_PLATFORMS.find((p) => p.id === platform);
      setFeedback(`${meta?.label ?? platform} removed.`);
      if (activePlatform === platform) {
        updateDraft(null, '');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pt-2.5 border-t border-[var(--h-rule-soft)] space-y-2.5">
      {/* Compact Linked Social Pills (only visible when user has linked socials) */}
      {populated.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {populated.map(({ meta, url, display }) => (
            <div
              key={meta.id}
              className="inline-flex items-center bg-[var(--h-band)] border border-[var(--h-rule-strong)] max-w-full"
            >
              <button
                type="button"
                onClick={() => handleSelectPlatform(meta.id)}
                title={`Edit ${meta.label}`}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1.5 hover:bg-[var(--h-hover)] transition-colors cursor-pointer min-w-0"
              >
                <SocialBrandIcon
                  platform={meta.id}
                  className="w-3.5 h-3.5 text-[var(--h-accent)] shrink-0"
                />
                <span className="font-mono text-[10px] font-bold text-[var(--h-ink)] truncate max-w-[140px]">
                  {display}
                </span>
              </button>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${meta.label}`}
                className="px-1.5 py-1.5 border-l border-[var(--h-rule)] text-[var(--h-muted)] hover:text-[var(--h-accent)] transition-colors shrink-0"
              >
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
      )}

      {/* Tactile "Link Socials" Dropdown Trigger Button */}
      <button
        id="link-socials-toggle-btn"
        type="button"
        aria-expanded={open}
        aria-controls="link-socials-dropdown"
        onClick={handleToggleDropdown}
        className={[
          'w-full min-h-11 px-3.5 py-2.5 border flex items-center justify-between gap-2 transition-all duration-200 cursor-pointer active:scale-[0.99]',
          open
            ? 'bg-[var(--h-accent-soft)] border-[var(--h-accent)] text-[var(--h-ink)]'
            : 'bg-[var(--h-band)] border-[var(--h-rule-strong)] hover:border-[var(--h-accent)] text-[var(--h-ink)]',
        ].join(' ')}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Link2 className="w-4 h-4 text-[var(--h-accent)] shrink-0" />
          <span className="font-condensed text-sm font-extrabold uppercase tracking-[0.1em]">
            Link Socials
          </span>
          {populated.length > 0 && (
            <span className="px-1.5 py-0.5 bg-[var(--h-surface)] border border-[var(--h-rule-strong)] font-mono text-[9px] font-extrabold uppercase text-[var(--h-accent)] tabular-nums">
              {populated.length} LINKED
            </span>
          )}
        </span>
        <ChevronDown
          className={[
            'w-4 h-4 text-[var(--h-muted)] shrink-0 transition-transform duration-200 ease-out',
            open ? 'rotate-180 text-[var(--h-accent)]' : '',
          ].join(' ')}
        />
      </button>

      {feedback && !open && (
        <p className="font-mono text-[10px] font-bold text-[var(--h-done-accent)] flex items-center gap-1">
          <Check className="w-3 h-3 shrink-0" />
          {feedback}
        </p>
      )}

      {/* Smooth Animated Grid-Row Dropdown */}
      <div
        id="link-socials-dropdown"
        className={[
          'grid transition-[grid-template-rows,opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]',
          open
            ? 'grid-rows-[1fr] opacity-100 translate-y-0'
            : 'grid-rows-[0fr] opacity-0 -translate-y-1 pointer-events-none',
        ].join(' ')}
      >
        <div className="overflow-hidden">
          <div className="p-3 bg-[var(--h-band)] border border-[var(--h-rule-strong)] border-t-2 border-t-[var(--h-accent)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--h-muted)]">
                TAP A PLATFORM TO LINK
              </span>
              {feedback && (
                <span className="font-mono text-[9.5px] font-bold text-[var(--h-done-accent)] inline-flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  {feedback}
                </span>
              )}
            </div>

            {/* 5 Social Media Brand Logo Tiles (IG, X, FB, TikTok, Website) */}
            <div className="grid grid-cols-5 gap-1.5">
              {FEATURED_SOCIAL_PLATFORMS.map((platform, idx) => {
                const isLinked = Boolean(socialLinks[platform.id]);
                const isSelected = activePlatform === platform.id;
                return (
                  <button
                    key={platform.id}
                    id={`social-logo-btn-${platform.id}`}
                    type="button"
                    onClick={() => handleSelectPlatform(platform.id)}
                    style={{
                      animationDelay: open ? `${idx * 28}ms` : '0ms',
                    }}
                    className={[
                      open ? 'animate-option-item' : '',
                      'relative min-h-[60px] px-1 py-2 border flex flex-col items-center justify-center gap-1.5 transition-all duration-150 cursor-pointer active:scale-95',
                      isSelected
                        ? 'bg-[var(--h-accent)] border-[var(--h-accent)] text-[var(--h-accent-ink)] shadow-sm'
                        : isLinked
                          ? 'bg-[var(--h-surface)] border-[var(--h-accent)] text-[var(--h-ink)] hover:bg-[var(--h-hover)]'
                          : 'bg-[var(--h-surface)] border-[var(--h-rule-strong)] text-[var(--h-ink-body)] hover:border-[var(--h-accent)] hover:text-[var(--h-ink)]',
                    ].join(' ')}
                  >
                    {isLinked && (
                      <span
                        className={[
                          'absolute top-1 right-1 h-3.5 w-3.5 rounded-full flex items-center justify-center',
                          isSelected
                            ? 'bg-black/25 text-[var(--h-accent-ink)]'
                            : 'bg-[var(--h-accent)] text-[var(--h-accent-ink)]',
                        ].join(' ')}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                    <SocialBrandIcon
                      platform={platform.id}
                      className="w-5 h-5 shrink-0"
                    />
                    <span className="font-mono text-[8.5px] font-extrabold uppercase tracking-wider leading-none">
                      {platform.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Smooth Contextual Input Bar (only appears after tapping a logo!) */}
            <div
              className={[
                'grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
                activeMeta
                  ? 'grid-rows-[1fr] opacity-100'
                  : 'grid-rows-[0fr] opacity-0 pointer-events-none',
              ].join(' ')}
            >
              <div className="overflow-hidden">
                {activeMeta && (
                  <div className="pt-2.5 border-t border-[var(--h-rule)] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="social-link-editor-input"
                        className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-[var(--h-ink)] flex items-center gap-1.5"
                      >
                        <SocialBrandIcon
                          platform={activeMeta.id}
                          className="w-3.5 h-3.5 text-[var(--h-accent)]"
                        />
                        {socialLinks[activeMeta.id] ? 'EDIT' : 'LINK'}{' '}
                        {activeMeta.label.toUpperCase()}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          updateDraft(null, '');
                          setError(null);
                        }}
                        aria-label="Close platform input"
                        className="h-6 w-6 flex items-center justify-center text-[var(--h-muted)] hover:text-[var(--h-ink)] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        ref={inputRef}
                        id="social-link-editor-input"
                        type="text"
                        maxLength={400}
                        value={draftValue}
                        onChange={(e) =>
                          updateDraft(activeMeta.id, e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleSavePlatform();
                          }
                        }}
                        placeholder={activeMeta.placeholder}
                        className="flex-1 min-w-0 h-10 px-2.5 bg-[var(--h-input)] border border-[var(--h-rule-strong)] font-mono text-base sm:text-xs text-[var(--h-ink)] placeholder:text-[var(--h-faint)] focus:outline-none focus:border-[var(--h-accent)]"
                      />
                      <button
                        id="social-link-save-btn"
                        type="button"
                        disabled={busy || saving}
                        onClick={() => void handleSavePlatform()}
                        className="h-10 px-3.5 bg-[var(--h-accent)] hover:bg-[var(--h-accent-hover)] text-[var(--h-accent-ink)] font-condensed text-xs font-extrabold uppercase tracking-[0.12em] active:scale-95 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        {busy ? '...' : 'Save'}
                      </button>
                      {socialLinks[activeMeta.id] && (
                        <button
                          id="social-link-remove-btn"
                          type="button"
                          disabled={busy || saving}
                          onClick={() =>
                            void handleUnlinkPlatform(activeMeta.id)
                          }
                          aria-label={`Remove ${activeMeta.label}`}
                          title={`Unlink ${activeMeta.label}`}
                          className="h-10 w-10 border border-[var(--h-rule-strong)] bg-[var(--h-surface)] hover:border-[var(--h-accent)] text-[var(--h-muted)] hover:text-[var(--h-accent)] flex items-center justify-center active:scale-95 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {error && (
                      <p className="font-mono text-[10px] text-[var(--h-accent)] font-bold">
                        {error}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
