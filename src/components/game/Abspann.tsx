import { translateTexts, useT } from "@/i18n";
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
import walter from "@/assets/abspann/14-walter.jpg";
import hanne from "@/assets/abspann/15-hanne.jpg";
import herbert from "@/assets/abspann/16-herbert.jpg";
import mikael from "@/assets/abspann/17-mikael.jpg";
import elsner from "@/assets/abspann/18-elsner.jpg";
import ralf from "@/assets/abspann/19-ralf.jpg";
import layardSchreibmaschine from "@/assets/abspann/20a-layard-schreibmaschine.jpg";
import layardRadio from "@/assets/abspann/20b-layard-radio.jpg";
import brot from "@/assets/abspann/21-brot.jpg";
import studio from "@/assets/abspann/22-studio.jpg";
import ennis from "@/assets/abspann/23-ennis.jpg";
import garten from "@/assets/abspann/24-garten.jpg";
import {
  ABSPANN_UI_TEXT,
  abspannHolds,
  abspannPanels,
  type AbspannImage,
  type EndingNo,
} from "@/game/abspann";
import type { StoryFlag } from "@/game/types";

const IMAGES: Record<AbspannImage, string> = {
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
  walter,
  hanne,
  herbert,
  mikael,
  elsner,
  ralf,
  layardSchreibmaschine,
  layardRadio,
  brot,
  studio,
  ennis,
  garten,
};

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
  const t = useT();
  const ui = useMemo(() => translateTexts(t, ABSPANN_UI_TEXT), [t]);
  // Der Spielstand ändert sich während des Abspanns nicht.
  const panels = useMemo(
    () => abspannPanels(end, has).map((p) => ({ ...p, lines: p.lines.map((line) => t(line)) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [end, t],
  );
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
            <div className="abspann-photo mb-5 max-w-full overflow-hidden sm:mb-7">
              <div
                className="abspann-drift relative"
                style={{ animationDuration: `${holds[idx] + 2000}ms` }}
              >
                <img
                  src={IMAGES[panel.image]}
                  alt=""
                  className="block max-h-[56cqh] w-auto max-w-full"
                />
                <span aria-hidden className="abspann-stamp">
                  {ui.stamp}
                </span>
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
            {ui.title}
          </div>
          <p className="text-sm text-muted-foreground">{ui.song}</p>
          <p className="font-display text-base text-foreground">{ui.thanks}</p>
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
        {ui.skip}
      </button>
    </div>
  );
}
