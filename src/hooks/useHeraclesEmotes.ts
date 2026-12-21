import { useCallback, useEffect, useRef, useState } from 'react';
import type { EmoteToastTone, HeraclesEmoteNotice } from '../components/HeraclesEmoteToast';
import type { HeraclesMood } from '../components/HeraclesLogo';

export function useHeraclesEmotes() {
  const [emoteNotice, setEmoteNotice] = useState<HeraclesEmoteNotice | null>(null);
  const emoteTimerRef = useRef<number | null>(null);
  const emoteSeqRef = useRef(0);

  const dismissEmote = useCallback(() => {
    if (emoteTimerRef.current !== null) {
      window.clearTimeout(emoteTimerRef.current);
      emoteTimerRef.current = null;
    }
    setEmoteNotice(null);
  }, []);

  const triggerEmote = useCallback(
    (
      mood: HeraclesMood,
      kicker: string,
      title: string,
      subtitle?: string,
      tone: EmoteToastTone = 'neutral',
      durationMs = 2400,
    ) => {
      if (emoteTimerRef.current !== null) {
        window.clearTimeout(emoteTimerRef.current);
      }
      emoteSeqRef.current += 1;
      setEmoteNotice({
        id: emoteSeqRef.current,
        mood,
        kicker,
        title,
        subtitle,
        tone,
      });
      emoteTimerRef.current = window.setTimeout(() => {
        setEmoteNotice(null);
        emoteTimerRef.current = null;
      }, durationMs);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (emoteTimerRef.current !== null) {
        window.clearTimeout(emoteTimerRef.current);
      }
    };
  }, []);

  return { emoteNotice, triggerEmote, dismissEmote };
}
