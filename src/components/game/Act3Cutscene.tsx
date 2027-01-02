import { translateTexts, useT } from "@/i18n";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useGame } from "@/game/GameContext";
import emptyStudio from "@/assets/scene-studio-4603-leer.jpg";
import {
  act3CourtEndFrames,
  act3Ending2Frames,
  act3Ending3Frames,
  act3Ending4Frames,
  act3Ending5Frames,
  act3MorningFrames,
  act3SummonsFrames,
  ACT3_UI_TEXT,
} from "@/game/cutscenes";
import { evidenceGiven } from "@/game/dialogs/bericht";
import { beginCourtDay } from "@/game/dialogs/gericht";
import { backToFriday } from "@/game/dialogs/samstag";
import type { EndingNo } from "@/game/abspann";
import type { CutsceneId } from "@/game/types";
import { Abspann, useAbspannSong } from "./Abspann";

const FRAMES = {
  act3Morning: act3MorningFrames,
  act3Ending4: act3Ending4Frames,
  act3Summons: act3SummonsFrames,
  act3Ending2: act3Ending2Frames,
  act3Ending3: act3Ending3Frames,
  act3Ending5: act3Ending5Frames,
  act3CourtEnd: act3CourtEndFrames,
} satisfies Partial<Record<CutsceneId, unknown>>;

const isAct3 = (id: CutsceneId | null): id is keyof typeof FRAMES => id !== null && id in FRAMES;

/** Was mit einer Schlusstafel endet. Die Vorladungen führen weiter ins Gericht. */
const endingTitle = (id: CutsceneId, arrested: boolean): string | undefined => {
  if (id === "act3Ending2") return ACT3_UI_TEXT.ending2Title;
  if (id === "act3Ending5") return ACT3_UI_TEXT.ending5Title;
  if (id === "act3Ending4") return ACT3_UI_TEXT.ending4Title;
  if (id === "act3CourtEnd")
    return arrested ? ACT3_UI_TEXT.ending3Title : ACT3_UI_TEXT.ending1Title;
  return undefined;
};

/** Welches der fünf Enden läuft. Die übrigen Tafeln führen nur weiter. */
const endingNo = (id: CutsceneId, arrested: boolean): EndingNo | undefined => {
  if (id === "act3Ending2") return 2;
  if (id === "act3Ending5") return 5;
  if (id === "act3Ending4") return 4;
  if (id === "act3CourtEnd") return arrested ? 3 : 1;
  return undefined;
};

/** Lesezeit je Tafel. Wer schneller liest, klickt weiter. */
const holdFor = (lines: string[]) => 3000 + lines.join(" ").length * 70;

/**
 * Texttafeln von Akt III: Samstagmorgen, die Vorladung (Ende 1 und 3) und die
 * fünf Enden. Auf ein Ende folgt der Abspann, danach eine Tafel, die zum
 * Freitagabend zurückführt.
 */
export function Act3Cutscene() {
  const { cutscene } = useGame();
  return isAct3(cutscene) ? <Panels key={cutscene} id={cutscene} /> : null;
}

function Panels({ id }: { id: keyof typeof FRAMES }) {
  const { api, endCutscene } = useGame();
  const t = useT();
  const ui = useMemo(() => translateTexts(t, ACT3_UI_TEXT), [t]);
  const frames = useMemo(
    () =>
      FRAMES[id]({
        evidence: evidenceGiven(api),
        pursued: api.hasFlag("searchPursued"),
        dropped: api.hasFlag("searchDropped"),
        letter: api.hasFlag("gotWarnbrief"),
        called: api.hasFlag("act3Called"),
        arrested: api.hasFlag("act3Arrested"),
        bearing: api.hasFlag("sheetBearing"),
        order: api.hasFlag("sheetOrder"),
        okwuList: api.hasFlag("act3OkwuList"),
        verdict: api.hasFlag("act3TrialOver"),
      }).map((lines) => lines.map((line) => t(line))),
    // Der Spielstand ändert sich während der Tafeln nicht.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, t],
  );
  const [idx, setIdx] = useState(0);
  const title = endingTitle(id, api.hasFlag("act3Arrested"));
  const end = endingNo(id, api.hasFlag("act3Arrested"));
  const done = idx >= frames.length;
  const [credits, setCredits] = useState(end !== undefined);
  // Das Lied läuft unter der Schlusstafel zu Ende.
  useAbspannSong(done && end !== undefined);
  const closedRef = useRef(false);

  const next = useCallback(() => setIdx((i) => Math.min(i + 1, frames.length)), [frames]);

  useEffect(() => {
    if (done) return;
    const t = window.setTimeout(next, holdFor(frames[idx]));
    return () => window.clearTimeout(t);
  }, [done, frames, idx, next]);

  useEffect(() => {
    if (!done || closedRef.current) return;
    closedRef.current = true;
    if (id === "act3Morning") endCutscene();
    else if (id === "act3Ending4") api.setFlag("act3Ending4Seen");
    else if (!title) {
      endCutscene();
      beginCourtDay(api);
    }
  }, [api, done, endCutscene, id, title]);

  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " " && e.key !== "Escape") return;
      e.preventDefault();
      if (e.key === "Escape") setIdx(frames.length);
      else next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, frames, next]);

  if (done && !title) return null;
  if (done && end && credits)
    return (
      <div className="fixed inset-0 z-[200] bg-black">
        <Abspann end={end} has={api.hasFlag} onDone={() => setCredits(false)} />
      </div>
    );

  return (
    <div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black px-8 text-center"
      onClick={done ? undefined : next}
      role="presentation"
    >
      {done ? (
        <div className="slow-fade-in max-w-xl space-y-4">
          <div className="font-mono-crt text-sm uppercase tracking-[0.4em] text-amber-glow amber-glow">
            {title && t(title)}
          </div>
          <p className="text-sm text-muted-foreground">{ui.ending4Note}</p>
          {id === "act3Ending2" && (
            <p className="text-sm text-foreground/80">
              {ui.ending2Hint(api.hasFlag("gardenInvited"))}
            </p>
          )}
          <div className="pt-4">
            <button
              type="button"
              onClick={() => {
                endCutscene();
                backToFriday(api);
              }}
              className="rounded-sm border border-amber-glow px-5 py-2 text-xs uppercase tracking-widest text-amber-glow hover:bg-amber-glow/15"
            >
              {ui.backToFriday}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            {ui.backHint(evidenceGiven(api), api.hasFlag("gotWarnbrief"))}
          </p>
          <button
            type="button"
            onClick={endCutscene}
            className="px-3 py-2 text-xs uppercase tracking-widest text-amber-glow/70 hover:text-amber-glow"
          >
            {id === "act3CourtEnd" ? ui.stayCourt : ui.stay}
          </button>
        </div>
      ) : (
        <>
          {id === "act3Ending2" && idx === 0 && (
            <img
              src={emptyStudio}
              alt={t("Zimmer 4603, ausgeräumt und frisch gestrichen")}
              className="slow-fade-in mb-6 max-h-[55vh] phone:max-h-[calc(var(--stage-h)*0.55)] w-auto max-w-full"
            />
          )}
          <div key={idx} className="slow-fade-in max-w-2xl space-y-4">
            {frames[idx].map((line) => (
              <p key={line} className="font-display text-lg text-foreground sm:text-xl">
                {line}
              </p>
            ))}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIdx(frames.length);
            }}
            className="absolute right-4 top-4 rounded border border-amber-glow/40 bg-black/50 px-3 py-1.5 font-mono-crt text-xs text-amber-glow/80 hover:text-amber-glow"
          >
            {ui.skip}
          </button>
          <div className="absolute bottom-3 font-mono-crt text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            {ui.skipHint}
          </div>
        </>
      )}
    </div>
  );
}
