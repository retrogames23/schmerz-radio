import { memo } from "react";
import { useT } from "@/i18n";
import type { Tone } from "@/game/terminal/machines";
import type { Line } from "@/game/terminal/terminalHelpers";

interface Props {
  lines: Line[];
  tone: Tone;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

const COLORS = {
  phosphor: { system: "phosphor-glow", in: "text-phosphor", out: "text-phosphor-dim" },
  sepia: { system: "sepia-glow", in: "text-sepia", out: "text-sepia-dim" },
  destructive: { system: "text-destructive", in: "text-destructive", out: "text-destructive/80" },
} as const;

/**
 * Reine Render-Komponente für den Terminal-Output.
 * Unter `React.memo`, damit Tastendrücke im Eingabefeld (die nur
 * `input` aktualisieren) NICHT die gesamte Lines-Liste neu diffen.
 * Re-Rendert nur, wenn `lines` (Referenz) oder die Farbe wechseln.
 */
export const TerminalScreen = memo(function TerminalScreen({
  lines,
  tone,
  scrollRef,
}: Props) {
  const t = useT();
  return (
    <div
      ref={scrollRef}
      data-selectable="true"
      className="min-h-0 flex-1 overflow-y-auto bg-black px-4 py-3 font-mono-crt text-[15px] leading-relaxed crt-flicker select-text sm:h-[55vh] sm:flex-none phone:h-auto phone:flex-1 sm:text-base"
    >
      {lines.map((l, i) => (
        <div
          key={i}
          data-kind={l.kind}
          className={
            COLORS[tone][l.kind === "in" ? "in" : l.kind === "system" || l.kind === "busy" ? "system" : "out"]
          }
        >
          {l.text ? (l.kind === "in" ? l.text : t(l.text)) : "\u00A0"}
        </div>
      ))}
    </div>
  );
});
