import { useMemo } from "react";
import { useGame } from "@/game/GameContext";
import { COUNTERS, OPPONENT_NOTES, PHRASES, STARTER_COUNTERS } from "@/game/bureaucracyDuel";
import { CloseButton } from "./CloseButton";
import { useT } from "@/i18n";

/**
 * Phrasenbuch (Akt I, Bürokratie-Duell).
 *
 * Layards handgeschriebene Sammlung: was er von Anfang an kann und was er
 * von Brust, Bodo und Helka hat. Dazu je eine Notiz am Rand und die Phrasen,
 * gegen die der Satz hilft. Am Ende, womit Brust und Vossbeck stocken. Der Datei-/Hook-Name bleibt aus
 * Kompatibilitätsgründen „Paragraphen-…“; der Inhalt ist jetzt das
 * Phrasenbuch.
 */
export function ParagraphenNotizbuchOverlay() {
  const t = useT();
  const { notizbuchOpen, closeNotizbuch, learnedParagraphs } = useGame();

  const entries = useMemo(
    () => [
      ...Object.values(COUNTERS)
        .filter((c) => STARTER_COUNTERS.has(c.id) || learnedParagraphs.has(c.id))
        .map((c) => ({
          ...c,
          use: t("Schlägt: {phrasen}", {
            vars: { phrasen: c.beats.map((id) => t(PHRASES[id]?.shortLabel ?? "")).join(" · ") },
          }),
        })),
      ...Object.values(OPPONENT_NOTES)
        .filter((n) => learnedParagraphs.has(n.id))
        .map((n) => ({
          id: n.id,
          shortLabel: n.shortLabel,
          text: null,
          learnHint: n.text,
          use: t("Zum Eröffnen"),
        })),
    ],
    [learnedParagraphs, t],
  );

  if (!notizbuchOpen) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-4"
      role="dialog"
      aria-label={t("Phrasenbuch")}
    >
      <div className="relative flex max-h-full w-full max-w-2xl flex-col rounded-sm border-2 border-amber-glow/60 bg-[#1f1505] p-5 text-amber-glow shadow-[0_20px_80px_rgba(0,0,0,0.7)]">
        <CloseButton
          onClick={closeNotizbuch}
          tone="amber"
          label="Phrasenbuch schließen"
          className="absolute right-2 top-2"
        />
        <div className="font-display text-xs uppercase tracking-[0.3em] text-amber-glow/70">
          {t("Phrasenbuch")}
        </div>
        <p className="mt-2 pr-12 font-mono-crt text-xs leading-relaxed text-amber-glow/80">
          {t("Layards handgeschriebene Sammlung. Was hier nicht steht, fällt ihm am Tresen erst auf dem Heimweg ein.")}
        </p>

        <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
          {entries.map((c) => (
            <div
              key={c.id}
              className="rounded-sm border border-amber-glow/30 bg-black/30 px-3 py-2 font-mono-crt text-[12px] leading-relaxed"
            >
              <div className="font-display text-sm uppercase tracking-wider text-amber-glow">
                {t(c.shortLabel)}
              </div>
              {c.text && <div className="mt-1 text-amber-glow/85">»{t(c.text)}«</div>}
              <div className="mt-1 italic text-amber-glow/60">
                {c.text && t("Notiz am Rand:")} {t(c.learnHint)}
              </div>
              <div className="mt-1 text-[11px] uppercase tracking-wider text-amber-glow/55">
                {c.use}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
