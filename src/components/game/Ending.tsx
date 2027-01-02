import { useT } from "@/i18n";
import { useEffect, useRef, useState } from "react";
import { useGame } from "@/game/GameContext";
import { useSettings } from "@/audio/SettingsContext";
import { useMusic } from "@/audio/MusicPlayer";
import endingTrackAsset from "@/assets/music/rain-against-the-pane.mp3.asset.json";
import { SECTOR_CHATTER, chatterTimestamp } from "@/game/sectorChatter";
import {
  buildEndingBaseFrames,
  ENDING_FLYER_FRAMES,
  ENDING_UI_TEXT,
} from "@/game/cutscenes";
import { getHintsUsedCount, HINTS_UI_TEXT } from "@/game/hints";
import {
  computeMiraEndState,
  persistMiraEndState,
} from "@/game/miraState";
import { DonationModal } from "@/components/donation/DonationModal";
import { useDevMode } from "@/dev/devMode";
import { useEditActive } from "@/dev/dialogPatchState";
import {
  applyTextPatch,
  setTextLine,
  useTextPatchTick,
  clearTextPatch,
  getTextPatch,
} from "@/dev/textPatchState";
import { usePaused, useDevStep } from "@/dev/devPlaybackState";

const endingTrack = endingTrackAsset.url;

export function Ending() {
  const { ending, api } = useGame();
  const { musicVolume } = useSettings();
  const t = useT();
  const { pause: pauseMusic, resume: resumeMusic } = useMusic();
  const [idx, setIdx] = useState(0);
  const [donationOpen, setDonationOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const dev = useDevMode();
  const editActiveRaw = useEditActive();
  const editing = dev && editActiveRaw;
  const playbackPaused = usePaused();
  const paused = dev && playbackPaused;
  useTextPatchTick();

  // Zähle, mit wie vielen verschiedenen Personen Layard tatsächlich
  // gesprochen hat. Reine Sicht-/Schild-Begegnungen zählen nicht — es
  // muss ein echtes Gespräch zustande gekommen sein. Insa und der
  // Sanitäter sind im Pflichtpfad enthalten.
  const npcFlags = [
    "metPhilippe", // Philippe (Tür / Wohnung)
    "calledLeitstelle", // Insa (1. Anruf, Pflicht)
    "paramedicsArrived", // Sanitäter
    "metReceptionist", // Empfang E71
    "metMikael", // Mikael
    "metBodo", // Bodo Marschke
    "metHelka", // Helka Vint
    "metEnnis", // Ennis Korr
    "metMira", // Mira
    "calledStegmann", // Stegmann (Zentrales Netz)
  ] as const;
  const npcCount = npcFlags.reduce(
    (acc, f) => acc + (api.hasFlag(f) ? 1 : 0),
    0,
  );

  const FRAMES_BASE = buildEndingBaseFrames(npcCount);

  const frames: string[][] = api.hasItem("flyer")
    ? [...FRAMES_BASE, ...ENDING_FLYER_FRAMES]
    : FRAMES_BASE;

  // Abspann-Musik: läuft NUR während des Endings. Die normale Spielmusik
  // wird komplett pausiert (nicht nur stumm geschaltet), damit auf keinen
  // Fall zwei Tracks gleichzeitig laufen. Beim Verlassen des Endings
  // wird die reguläre Wiedergabe wieder fortgesetzt.
  useEffect(() => {
    if (!ending) return;
    pauseMusic();
    const a = new Audio(endingTrack);
    a.loop = true;
    a.volume = 0;
    audioRef.current = a;
    void a.play().catch(() => {
      /* autoplay may be blocked — silent fallback */
    });
    // Sanftes Einblenden über ~3 Sekunden.
    const target = Math.max(0, Math.min(1, musicVolume));
    const steps = 60;
    let step = 0;
    const t = window.setInterval(() => {
      step += 1;
      const p = Math.min(1, step / steps);
      a.volume = Math.max(0, Math.min(1, target * p));
      if (p >= 1) window.clearInterval(t);
    }, 50);
    return () => {
      window.clearInterval(t);
      a.pause();
      a.src = "";
      audioRef.current = null;
      resumeMusic();
    };
    // musicVolume bewusst nicht in deps: wir setzen das Ziel beim Start,
    // spätere Lautstärke-Änderungen sollen den Fade nicht resetten.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ending]);

  // Lautstärke-Änderungen während das Ending läuft live übernehmen.
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.volume = Math.max(0, Math.min(1, musicVolume));
  }, [musicVolume]);

  useEffect(() => {
    if (!ending) return;
    if (idx >= frames.length) return;
    if (editing) return;
    if (paused) return;
    // Längere Tafeln länger halten, damit der Leser nachkommt.
    const lines = frames[idx]?.length ?? 0;
    const hold = 3800 + lines * 1700;
    const timer = setTimeout(() => setIdx((i) => i + 1), hold);
    return () => clearTimeout(timer);
  }, [ending, frames, idx, editing, paused]);

  useDevStep((dir) => {
    if (!ending) return;
    if (dir === -1) setIdx((i) => Math.max(0, i - 1));
    else setIdx((i) => Math.min(frames.length, i + 1));
  });

  if (!ending) return null;

  const done = idx >= frames.length;
  const current = !done ? frames[idx] : null;
  const displayedLines = current ? applyTextPatch(current) : null;
  const patched = !!(current && getTextPatch(current));
  // Snapshot beim Erreichen des End-Screens — danach soll die Zahl nicht
  // mehr wandern, falls der Spieler im Hintergrund noch das Hilfe-Overlay
  // öffnet (kann er hier ohnehin nicht).
  const hintsUsed = done ? getHintsUsedCount() : 0;

  return (
    <div className="absolute inset-0 z-[60] flex flex-col items-center justify-center bg-black px-6 text-center">
      {current && (
        <div key={idx} className="slow-fade-in mx-auto max-w-2xl space-y-4">
          {editing ? (
            <div className="space-y-2 text-left">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-amber-glow">
                <span>
                  Outro · Tafel {idx + 1} / {frames.length}
                  {patched ? " · ✎" : ""}
                </span>
                {patched && current && (
                  <button
                    type="button"
                    onClick={() => clearTextPatch(current)}
                    className="rounded-sm border border-red-500/40 px-2 py-1 text-red-300 hover:bg-red-500/10"
                  >
                    Reset
                  </button>
                )}
              </div>
              {(displayedLines ?? []).map((line, i) => (
                <textarea
                  key={i}
                  value={line}
                  onChange={(e) =>
                    current && setTextLine(current, i, e.target.value)
                  }
                  rows={Math.max(2, Math.ceil(line.length / 60))}
                  className="w-full resize-y rounded-sm border border-amber-glow/40 bg-black/60 p-2 font-display text-base text-foreground"
                />
              ))}
            </div>
          ) : (
            (displayedLines ?? []).map((line, i) => (
              <p
                key={i}
                className="font-display text-lg text-foreground sm:text-xl"
              >
                {t(line)}
              </p>
            ))
          )}
        </div>
      )}

      {done && (
        <>
          <ChatterAtmosphere burned={api.hasFlag("burnedNode5610")} />
          <div className="slow-fade-in relative z-10 mt-12 space-y-3 text-center">
            <div className="font-mono-crt text-sm uppercase tracking-[0.4em] text-amber-glow amber-glow">
              {t(ENDING_UI_TEXT.actLabel)}
            </div>
            <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
              {t(ENDING_UI_TEXT.subtitle)}
            </div>
            <div className="pt-2 font-mono-crt text-[11px] uppercase tracking-[0.3em] text-amber-glow/70">
              {HINTS_UI_TEXT.hintsUsedSummary(hintsUsed)}
            </div>
            <div>
              <button
                type="button"
                onClick={() => {
                  // Akt II startet direkt: Mira-State aus Akt I übernehmen,
                  // Akt-II-Flags setzen und Layard zurück in die Wohnung
                  // teleportieren. Die Bridge-Cutscene entfällt.
                  const miraState = computeMiraEndState(api);
                  persistMiraEndState(api, miraState);
                  if (!api.hasFlag("act2Started")) api.setFlag("act2Started");
                  api.clearEnding();
                  api.goTo("apartment");
                  // Auftakt Akt II: die Dienstmail mit dem Rechercheauftrag.
                  api.startCutscene("act2Assignment");
                }}
                className="mt-6 rounded-sm border border-amber-glow px-5 py-2 text-xs uppercase tracking-widest text-amber-glow hover:bg-amber-glow/15 amber-glow"
              >
                {t(ENDING_UI_TEXT.continueButton)}
              </button>
            </div>
            <div>
              <button
                type="button"
                onClick={() => setDonationOpen(true)}
                className="mt-4 inline-block font-mono-crt text-xs uppercase tracking-[0.3em] text-amber-glow/80 underline-offset-4 hover:underline amber-glow"
              >
                {t(ENDING_UI_TEXT.coffee)}
              </button>
            </div>
          </div>
        </>
      )}
      <DonationModal
        open={donationOpen}
        onClose={() => setDonationOpen(false)}
        variant="manual"
      />
    </div>
  );
}

/**
 * Atmosphärische "listen"-Schleife für den Abspann.
 *
 * Zeigt zufällige Sektor-Chatter-Nachrichten in zufälligen Bildschirm-
 * positionen (oben / seitlich / unten), die langsam ein- und ausgefadet
 * werden. Ohne Ton — rein visuell. Es können bis zu drei Nachrichten
 * gleichzeitig stehen, damit der Bildschirm nicht leer wirkt.
 */
interface FloatingMsg {
  id: number;
  slot: string;
  header: string;
  body: string;
}

/** Vier feste Plätze rund um den Block in der Mitte: nichts überlagert sich. */
const CHATTER_SLOTS = [
  "left-[4%] top-[6%] text-left",
  "right-[4%] top-[6%] text-right",
  "bottom-[6%] left-[4%] text-left",
  "bottom-[6%] right-[4%] text-right",
];
/** Längere Nachrichten passen nicht in einen Platz. */
const SHORT_CHATTER = SECTOR_CHATTER.filter((m) => m.text.length <= 160);

function ChatterAtmosphere({ burned }: { burned: boolean }) {
  const t = useT();
  const [msgs, setMsgs] = useState<FloatingMsg[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    const order = [...SHORT_CHATTER].sort(() => Math.random() - 0.5);
    let i = 0;
    // Dauer der Animation .chatter-fade in styles.css.
    const FADE_LIFE = 9000;
    // Nach burn ist 104,6 in E67 still: Der Strom dünnt aus,
    // ~30 % der Nachrichten erscheinen zerhackt.
    const SPAWN_EVERY = burned ? 4400 : 2400;

    const spawn = () => {
      const m = order[i % order.length];
      // Reihum: Bis ein Platz wieder dran ist, ist seine Nachricht verblasst.
      const slot = CHATTER_SLOTS[(i * 3) % CHATTER_SLOTS.length];
      i += 1;
      const garbled = burned && Math.random() < 0.3;
      const msg: FloatingMsg = {
        id: nextId.current++,
        slot,
        header: `[${chatterTimestamp(21)}]  ${m.from}  →  ${m.to}`,
        body: garbled ? ENDING_UI_TEXT.garbledChatter : `»${t(m.text)}«`,
      };
      setMsgs((prev) => [...prev.filter((x) => x.slot !== slot), msg]);
      timers.push(
        window.setTimeout(() => setMsgs((prev) => prev.filter((x) => x.id !== msg.id)), FADE_LIFE),
      );
    };

    const timers: number[] = [];
    spawn();
    const interval = window.setInterval(spawn, SPAWN_EVERY);
    return () => {
      window.clearInterval(interval);
      timers.forEach((x) => window.clearTimeout(x));
      setMsgs([]);
    };
  }, [burned, t]);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {msgs.map((m) => (
        <div
          key={m.id}
          className={`chatter-fade absolute max-w-[42%] font-mono-crt text-[10px] leading-relaxed text-amber-glow/60 sm:max-w-xs sm:text-xs ${m.slot}`}
        >
          <div className="opacity-70">{m.header}</div>
          <div>{m.body}</div>
        </div>
      ))}
    </div>
  );
}
