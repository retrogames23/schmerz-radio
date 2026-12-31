import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMusic } from "@/audio/MusicPlayer";
import { useSettings } from "@/audio/SettingsContext";
import songUrl from "@/assets/music/almost-freedom.mp3";
import haeuser from "@/assets/abspann/01-haeuser.jpg";
import insa from "@/assets/abspann/02-insa.jpg";
import okwu from "@/assets/abspann/03-okwu.jpg";
import philippe from "@/assets/abspann/04a-philippe-kaffee.jpg";
import philippeTuer from "@/assets/abspann/04b-philippe-tuer.jpg";
import helka from "@/assets/abspann/05-helka.jpg";
import bodo from "@/assets/abspann/06-bodo.jpg";
import runde from "@/assets/abspann/07-runde.jpg";
import mira from "@/assets/abspann/08-mira.jpg";
import gero from "@/assets/abspann/09-gero.jpg";
import vera from "@/assets/abspann/10-vera.jpg";
import torben from "@/assets/abspann/11-torben.jpg";
import kora from "@/assets/abspann/12-kora.jpg";
import setsuko from "@/assets/abspann/13-setsuko.jpg";
import walter from "@/assets/scene-apt-1103.jpg";
import werkbank from "@/assets/scene-corridor-11.jpg";
import hanne from "@/assets/scene-apt-1104.jpg";
import herbert from "@/assets/scene-library-1101.jpg";
import mikael from "@/assets/scene-room-1534.jpg";
import ralf from "@/assets/scene-window-niche.jpg";
import layard from "@/assets/scene-apartment.jpg";
import brot from "@/assets/scene-corridor-46-noposter.jpg";
import studio from "@/assets/scene-studio-4603-leer.jpg";
import {
  ABSPANN_UI_TEXT,
  abspannHolds,
  abspannPanels,
  type AbspannImage,
  type EndingNo,
} from "@/game/abspann";
import type { StoryFlag } from "@/game/types";

/** Echte Fotos: mit weißem Rand und Datumsstempel. */
const PHOTOS = {
  haeuser,
  insa,
  okwu,
  philippe,
  philippeTuer,
  helka,
  bodo,
  runde,
  mira,
  gero,
  vera,
  torben,
  kora,
  setsuko,
};

/** Gemalte Räume, solange es das Foto noch nicht gibt. */
const PAINTINGS = {
  walter,
  werkbank,
  hanne,
  herbert,
  mikael,
  ralf,
  layard,
  brot,
  studio,
};

const IMAGES: Record<AbspannImage, string> = { ...PHOTOS, ...PAINTINGS };

const TITLE_HOLD_MS = 9000;
const FADE_MS = 2500;

/**
 * Spielt „Almost Freedom“ einmal, solange die Komponente steht, und hält die
 * Spielmusik so lange an. Beim Verlassen klingt das Lied aus.
 */
export function useAbspannSong(active: boolean) {
  const { musicEnabled, musicVolume } = useSettings();
  const { pause, resume } = useMusic();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!active) return;
    pause();
    const a = new Audio(songUrl);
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
            <div
              className={`${panel.image in PHOTOS ? "abspann-photo" : "abspann-frame"} mb-5 max-w-full overflow-hidden sm:mb-7`}
            >
              <div
                className="abspann-drift relative"
                style={{ animationDuration: `${holds[idx] + 2000}ms` }}
              >
                <img
                  src={IMAGES[panel.image]}
                  alt=""
                  className="block max-h-[56cqh] w-auto max-w-full"
                />
                {panel.image in PHOTOS && (
                  <span aria-hidden className="abspann-stamp">
                    {ABSPANN_UI_TEXT.stamp}
                  </span>
                )}
              </div>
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
