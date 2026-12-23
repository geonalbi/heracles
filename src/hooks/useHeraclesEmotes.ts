import { useCallback, useEffect, useRef, useState } from 'react';
import type { EmoteToastTone, HeraclesEmoteNotice } from '../components/HeraclesEmoteToast';
import type { HeraclesMood } from '../components/HeraclesLogo';

const DEFAULT_EMOTE_HOLD_MS = 820;
const EMOTE_EXIT_MS = 140;

export function useHeraclesEmotes() {
  const [emoteNotice, setEmoteNotice] = useState<HeraclesEmoteNotice | null>(null);
  const emoteTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const emoteSeqRef = useRef(0);

  const clearTimers = useCallback(() => {
    if (emoteTimerRef.current !== null) {
      window.clearTimeout(emoteTimerRef.current);
      emoteTimerRef.current = null;
    }
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  const dismissEmote = useCallback(() => {
    clearTimers();
    setEmoteNotice((prev) => (prev ? { ...prev, exiting: true } : null));
    exitTimerRef.current = window.setTimeout(() => {
      setEmoteNotice(null);
      exitTimerRef.current = null;
    }, EMOTE_EXIT_MS);
  }, [clearTimers]);

  const triggerEmote = useCallback(
    (
      mood: HeraclesMood,
      kicker: string,
      title: string,
      subtitle?: string,
      tone: EmoteToastTone = 'neutral',
      durationMs = DEFAULT_EMOTE_HOLD_MS,
    ) => {
      clearTimers();
      emoteSeqRef.current += 1;
      const holdMs = Math.min(durationMs, DEFAULT_EMOTE_HOLD_MS);
      setEmoteNotice({
        id: emoteSeqRef.current,
        mood,
        kicker,
        title,
        subtitle,
        tone,
        exiting: false,
      });
      emoteTimerRef.current = window.setTimeout(() => {
        emoteTimerRef.current = null;
        setEmoteNotice((prev) => (prev ? { ...prev, exiting: true } : null));
        exitTimerRef.current = window.setTimeout(() => {
          setEmoteNotice(null);
          exitTimerRef.current = null;
        }, EMOTE_EXIT_MS);
      }, holdMs);
    },
    [clearTimers],
  );

  useEffect(() => clearTimers, [clearTimers]);

  return { emoteNotice, triggerEmote, dismissEmote };
}
