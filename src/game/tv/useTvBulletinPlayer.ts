import { useCallback, useEffect, useRef } from "react";
import { say, stopSpeech } from "@/audio/speech";
import { tvVoice } from "@/audio/voices";
import type { Channel } from "./channels";

interface Options {
  open: boolean;
  channel: Channel;
  bulletin: string;
  ttsEnabled: boolean;
  setDuck: (v: number) => void;
  onAdvance: () => void;
}

/**
 * Spricht die Meldung und schaltet danach weiter. Ohne Ton bleibt sie
 * `channel.hold` Sekunden stehen, ebenso wenn das Sprechen nicht klappt.
 */
export function useTvBulletinPlayer({
  open,
  channel,
  bulletin,
  ttsEnabled,
  setDuck,
  onAdvance,
}: Options) {
  const cancelRef = useRef<(() => void) | null>(null);
  const stop = useCallback(() => {
    cancelRef.current?.();
    cancelRef.current = null;
  }, []);

  useEffect(() => {
    if (!open) return;
    stop();
    setDuck(1);

    let live = true;
    let timer = 0;
    let voiced = false;
    const started = performance.now();
    cancelRef.current = () => {
      if (!live) return;
      live = false;
      window.clearTimeout(timer);
      if (voiced) stopSpeech();
      setDuck(1);
    };
    const hold = (ms: number) => {
      timer = window.setTimeout(() => live && onAdvance(), ms);
    };

    if (!ttsEnabled) hold(channel.hold * 1000);
    else {
      voiced = true;
      void say(tvVoice(channel.voiceId), bulletin, 1, {
        onStart: () => live && setDuck(0.18),
      }).then(() => {
        if (!live) return;
        setDuck(1);
        // Kaum etwas zu hören gewesen: Die Meldung bleibt so lange stehen wie ohne Ton.
        const heard = performance.now() - started;
        if (heard > 3000) onAdvance();
        else hold(channel.hold * 1000 - heard);
      });
    }

    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, channel, bulletin, ttsEnabled]);

  return stop;
}
