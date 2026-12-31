import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMusic } from "@/audio/MusicPlayer";
import { useSettings } from "@/audio/SettingsContext";
import songAsset from "@/assets/music/rain-against-the-pane.mp3.asset.json";
import passage from "@/assets/scene-passage.jpg";
import leitstelle from "@/assets/scene-leitstelle-e67.jpg";
import okwu from "@/assets/scene-room-1532.jpg";
import philippe from "@/assets/scene-apt-2613.jpg";
import korridor26 from "@/assets/scene-hallway.jpg";
import bodo from "@/assets/scene-apt-2612-bodo.jpg";
import mira from "@/assets/scene-apt-mira-4601.jpg";
import runde from "@/assets/scene-common-room-noposter.jpg";
import bibliothek from "@/assets/scene-library-1101.jpg";
import mikael from "@/assets/scene-room-1534.jpg";
import hanne from "@/assets/scene-apt-1104.jpg";
import walter from "@/assets/scene-apt-1103.jpg";
import korridor11 from "@/assets/scene-corridor-11.jpg";
import setsuko from "@/assets/scene-apt-1102.jpg";
import korridor46 from "@/assets/scene-corridor-46-noposter.jpg";
import studio from "@/assets/scene-studio-4603-leer.jpg";
import ralf from "@/assets/scene-window-niche.jpg";
import wohnung from "@/assets/scene-apartment.jpg";
import {
  ABSPANN_UI_TEXT,
  abspannHolds,
  abspannPanels,
  type AbspannImage,
  type EndingNo,
} from "@/game/abspann";
import type { StoryFlag } from "@/game/types";

const IMAGES: Record<AbspannImage, string> = {
  passage,
  leitstelle,
  okwu,
  philippe,
  korridor26,
  bodo,
  mira,
  runde,
  bibliothek,
  mikael,
  hanne,
  walter,
  korridor11,
  setsuko,
  korridor46,
  studio,
  ralf,
  wohnung,
};

const TITLE_HOLD_MS = 9000;
const FADE_MS = 2500;

/**
 * Spielt das Abspannlied einmal, solange die Komponente steht, und hält die
 * Spielmusik so lange an. Beim Verlassen klingt das Lied aus.
 */
export function useAbspannSong(active: boolean) {
  const { musicEnabled, musicVolume } = useSettings();
  const { pause, resume } = useMusic();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!active) return;
    pause();
    const a = new Audio(songAsset.url);
    audioRef.current = a;
    return () => {
      audioRef.current = null;
      const from = a.volume;
      const start = Date.now();
      const t = window.setInterval(() => {
        const p = Math.min(1, (Date.now() - start) / FADE_MS);
        a.volume = from * (1 - p);
        if (p < 1 && !a.paused) return;
        window.clearInterval(t);
        a.pause();
        resume();
      }, 50);
    };
    // Nur Beginn und Ende des Abspanns zählen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.volume = Math.max(0, Math.min(1, musicVolume));
    if (!musicEnabled) a.pause();
    else if (!a.ended) void a.play().catch(() => {});
  }, [active, musicEnabled, musicVolume]);
}

export function Abspann({
  end,
  has,
  onDone,
}: {
  end: EndingNo;
  has: (f: StoryFlag) => boolean;
  onDone: () => void;
}) {
  // Der Spielstand ändert sich während des Abspanns nicht.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const panels = useMemo(() => abspannPanels(end, has), [end]);
  const holds = useMemo(() => abspannHolds(panels), [panels]);
  const [idx, setIdx] = useState(0);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const next = useCallback(() => {
    if (idx >= panels.length) onDoneRef.current();
    else setIdx(idx + 1);
  }, [idx, panels.length]);

  useEffect(() => {
    const t = window.setTimeout(next, holds[idx] ?? TITLE_HOLD_MS);
    return () => window.clearTimeout(t);
  }, [holds, idx, next]);

  // Das nächste Bild schon laden, damit es nicht nachklappt.
  useEffect(() => {
    const image = panels[idx + 1]?.image;
    if (image) new Image().src = IMAGES[image];
  }, [idx, panels]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || (e.key !== "Enter" && e.key !== " " && e.key !== "Escape")) return;
      e.preventDefault();
      if (e.key === "Escape") onDoneRef.current();
      else next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const panel = panels[idx];
  // Hochkant dreht das Spiel die Bühne. Deshalb misst das Bild an ihr (cqh), nicht am Fenster.
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden bg-black px-4 text-center [container-type:size]"
      onClick={next}
      role="presentation"
      data-abspann={panel?.id ?? "titel"}
    >
      {panel ? (
        <div key={panel.id} className="abspann-fade flex w-full flex-col items-center">
          {panel.image && (
            <div className="abspann-frame mb-5 max-w-full overflow-hidden sm:mb-7">
              <img
                src={IMAGES[panel.image]}
                alt=""
                className="abspann-drift block max-h-[52cqh] w-auto max-w-full"
                style={{ animationDuration: `${holds[idx] + 2000}ms` }}
              />
            </div>
          )}
          <div className="max-w-2xl space-y-2 text-balance sm:space-y-3">
            {panel.lines.map((line) => (
              <p key={line} className="font-display text-base text-foreground sm:text-xl">
                {line}
              </p>
            ))}
          </div>
        </div>
      ) : (
        <div key="titel" className="abspann-fade space-y-6">
          <div className="font-display text-2xl tracking-[0.3em] text-amber-glow amber-glow sm:text-4xl">
            {ABSPANN_UI_TEXT.title}
          </div>
          <p className="text-sm text-muted-foreground">{ABSPANN_UI_TEXT.song}</p>
          <p className="font-display text-base text-foreground">{ABSPANN_UI_TEXT.thanks}</p>
        </div>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDoneRef.current();
        }}
        className="absolute right-4 top-4 rounded border border-amber-glow/30 bg-black/50 px-3 py-1.5 font-mono-crt text-xs text-amber-glow/60 hover:text-amber-glow"
      >
        {ABSPANN_UI_TEXT.skip}
      </button>
    </div>
  );
}
