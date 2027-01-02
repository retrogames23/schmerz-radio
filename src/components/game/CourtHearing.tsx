import { useEffect } from "react";
import { useGame } from "@/game/GameContext";
import { COURT_ROOMS, tickCourt, useCourt } from "@/game/court/clock";
import { lineAt } from "@/game/court/hearings";
import { hearingIn } from "@/game/scenes/gericht";
import { useT } from "@/i18n";

/**
 * Treibt die Gerichtsuhr an und zeigt in einem fremden Saal, was dort gerade
 * gesagt wird. Es gibt kein „Weiter“: Das Verfahren wartet auf niemanden.
 */
export function CourtHearing({ paused }: { paused: boolean }) {
  const t = useT();
  const { scene, dialogId, textOverlay, cutscene, mapOpen, bookOpen, handbookOpen, api } =
    useGame();
  const running = COURT_ROOMS.includes(scene) && !cutscene && !paused && !bookOpen && !handbookOpen;

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      if (document.visibilityState === "visible") tickCourt(now - last);
      last = now;
    }, 250);
    return () => window.clearInterval(t);
  }, [running]);

  const hearing = hearingIn(scene);
  const index = useCourt((ms) => (hearing ? lineAt(hearing, ms) : -1));
  if (!hearing || index < 0 || dialogId || textOverlay || mapOpen || cutscene) return null;
  const shown = hearing.lines.slice(Math.max(0, index - 1), index + 1);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center px-3">
      <div className="w-full max-w-2xl rounded-sm border border-amber-glow/40 bg-background/90 px-4 py-3">
        <div aria-live="polite" className="space-y-2">
          {shown.map((line, i) => {
            const now = i === shown.length - 1;
            return (
              <div key={line.at} className={now ? "slow-fade-in" : "hidden opacity-50 sm:block"}>
                {line.speaker && (
                  <div className="font-mono-crt text-[11px] uppercase tracking-[0.2em] text-amber-glow">
                    {line.speaker}
                  </div>
                )}
                <p
                  className={`font-display text-base leading-snug sm:text-lg ${
                    line.speaker ? "text-foreground" : "italic text-muted-foreground"
                  }`}
                >
                  {line.text}
                </p>
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
          <span>{t("Die Sitzung läuft von selbst weiter.")}</span>
          <button
            type="button"
            onClick={() => api.goTo("courtCorridor")}
            className="pointer-events-auto rounded-sm border border-amber-glow/40 px-3 py-1.5 text-amber-glow hover:bg-amber-glow/10"
          >
            {t("Leise hinausgehen")}
          </button>
        </div>
      </div>
    </div>
  );
}
