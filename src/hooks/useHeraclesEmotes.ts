import { useCallback, useEffect, useRef, useState } from 'react';
import type { EmoteToastTone, HeraclesEmoteNotice } from '../components/HeraclesEmoteToast';
import type { HeraclesMood } from '../components/HeraclesLogo';

const DEFAULT_EMOTE_HOLD_MS = 820;
const EMOTE_EXIT_MS = 140;
const FORGE_EMOTE_TOGGLE_KEY = 'heracles_forge_emote_toggle_v1';

let memoryForgeBit: 0 | 1 = 0;

export interface ForgeEmoteChoice {
  bit: 0 | 1;
  mood: 'lockedIn' | 'letsCook';
  kicker: 'Lock In' | "Let's Cook";
  tone: EmoteToastTone;
}

/**
 * Alternates strictly between Lock In (0) and Let's Cook (1) each time a
 * labour is forged, persisted in localStorage so it flips like a binary bit
 * across sessions and reloads.
 */
export function nextForgeEmote(): ForgeEmoteChoice {
  let current: 0 | 1 = memoryForgeBit;
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(FORGE_EMOTE_TOGGLE_KEY);
      if (stored === '0' || stored === '1') {
        current = stored === '1' ? 1 : 0;
      }
      const next: 0 | 1 = current === 0 ? 1 : 0;
      window.localStorage.setItem(FORGE_EMOTE_TOGGLE_KEY, String(next));
      memoryForgeBit = next;
    } catch {
      memoryForgeBit = current === 0 ? 1 : 0;
    }
  } else {
    memoryForgeBit = current === 0 ? 1 : 0;
  }

  return current === 0
    ? { bit: 0, mood: 'lockedIn', kicker: 'Lock In', tone: 'crimson' }
    : { bit: 1, mood: 'letsCook', kicker: "Let's Cook", tone: 'gold' };
}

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

  const triggerForgeEmote = useCallback(() => {
    const choice = nextForgeEmote();
    triggerEmote(choice.mood, choice.kicker, choice.kicker, undefined, choice.tone);
    return choice;
  }, [triggerEmote]);

  useEffect(() => clearTimers, [clearTimers]);

  return { emoteNotice, triggerEmote, triggerForgeEmote, dismissEmote };
}
