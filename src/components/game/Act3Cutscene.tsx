import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useGame } from "@/game/GameContext";
import emptyStudio from "@/assets/scene-studio-4603-leer.jpg";
import {
  act3Ending2Frames,
  act3Ending3Frames,
  act3Ending4Frames,
  act3MorningFrames,
  act3SummonsFrames,
  ACT3_UI_TEXT,
} from "@/game/cutscenes";
import { evidenceGiven } from "@/game/dialogs/bericht";
import { backToFriday } from "@/game/dialogs/samstag";
import type { CutsceneId } from "@/game/types";

const FRAMES = {
  act3Morning: act3MorningFrames,
  act3Ending4: act3Ending4Frames,
  act3Summons: act3SummonsFrames,
  act3Ending2: act3Ending2Frames,
  act3Ending3: act3Ending3Frames,
} satisfies Partial<Record<CutsceneId, unknown>>;

const isAct3 = (id: CutsceneId | null): id is keyof typeof FRAMES => id !== null && id in FRAMES;

/** Enden, nach denen nichts mehr kommt. Die anderen führen zur Vorladung. */
const FINAL: Partial<Record<CutsceneId, string>> = {
  act3Ending2: ACT3_UI_TEXT.ending2Title,
  act3Ending4: ACT3_UI_TEXT.ending4Title,
};

/** Lesezeit je Tafel. Wer schneller liest, klickt weiter. */
const holdFor = (lines: string[]) => 3000 + lines.join(" ").length * 70;

/**
 * Texttafeln von Akt III: Samstagmorgen, Ende 2 und 4, Ende 1 und 3 bis zur
 * Vorladung. Die Enden schließen mit einer Tafel, die zum Freitagabend zurückführt.
 */
export function Act3Cutscene() {
  const { cutscene } = useGame();
  return isAct3(cutscene) ? <Panels key={cutscene} id={cutscene} /> : null;
}

function Panels({ id }: { id: keyof typeof FRAMES }) {
  const { api, endCutscene } = useGame();
  const frames = useMemo(
    () =>
      FRAMES[id]({
        evidence: evidenceGiven(api),
        pursued: api.hasFlag("searchPursued"),
        dropped: api.hasFlag("searchDropped"),
        called: api.hasFlag("act3Called"),
      }),
    // Der Spielstand ändert sich während der Tafeln nicht.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id],
  );
  const [idx, setIdx] = useState(0);
  const isEnding = id !== "act3Morning";
  const done = idx >= frames.length;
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
    else if (!(id in FINAL)) api.setFlag("act3SummonsReceived");
  }, [api, done, endCutscene, id]);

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

  if (done && !isEnding) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black px-8 text-center"
      onClick={done ? undefined : next}
      role="presentation"
    >
      {done ? (
        <div className="slow-fade-in max-w-xl space-y-4">
          <div className="font-mono-crt text-sm uppercase tracking-[0.4em] text-amber-glow amber-glow">
            {FINAL[id] ?? ACT3_UI_TEXT.summonsTitle}
          </div>
          <p className="text-sm text-muted-foreground">
            {id in FINAL ? ACT3_UI_TEXT.ending4Note : ACT3_UI_TEXT.summonsNote}
          </p>
          <div className="pt-4">
            <button
              type="button"
              onClick={() => {
                endCutscene();
                backToFriday(api);
              }}
              className="rounded-sm border border-amber-glow px-5 py-2 text-xs uppercase tracking-widest text-amber-glow hover:bg-amber-glow/15"
            >
              {ACT3_UI_TEXT.backToFriday}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            {ACT3_UI_TEXT.backHint(evidenceGiven(api), api.hasFlag("gotWarnbrief"))}
          </p>
          <button
            type="button"
            onClick={endCutscene}
            className="px-3 py-2 text-xs uppercase tracking-widest text-amber-glow/70 hover:text-amber-glow"
          >
            {ACT3_UI_TEXT.stay}
          </button>
        </div>
      ) : (
        <>
          {id === "act3Ending2" && idx === 0 && (
            <img
              src={emptyStudio}
              alt="Zimmer 4603, ausgeräumt und frisch gestrichen"
              className="slow-fade-in mb-6 max-h-[55vh] w-auto max-w-full"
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
            {ACT3_UI_TEXT.skip}
          </button>
          <div className="absolute bottom-3 font-mono-crt text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            {ACT3_UI_TEXT.skipHint}
          </div>
        </>
      )}
    </div>
  );
}
