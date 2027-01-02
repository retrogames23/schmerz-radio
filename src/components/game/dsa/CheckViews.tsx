import { useT } from "@/i18n";
import { useMemo } from "react";
import { Dices } from "lucide-react";
import { FLAW_VALUE, flawById } from "@/game/dsa/flaws";
import { checkChance, parseCheckLine, type CheckLine } from "@/game/dsa/checkLine";
import { difficultyName, fairCheck } from "@/game/dsa/difficulty";
import type { MasterCheck } from "@/game/dsa/llmAdventure";
import { TALENTS } from "@/game/dsa/rules/talents";

/** Aufforderung zur Probe mit Werten, Erfolgschance und Würfelknopf. */
export function CheckPrompt({
  check: asked,
  attrs,
  taw,
  onRoll,
  onGiveIn,
}: {
  check: MasterCheck;
  attrs: Record<string, number>;
  taw: number;
  onRoll: () => void;
  /** Nur bei einer Schwäche: ihr ohne Wurf nachgeben. */
  onGiveIn?: () => void;
}) {
  const t = useT();
  const check = useMemo(() => fairCheck(asked, taw), [asked, taw]);
  const chance = useMemo(() => checkChance(check, attrs, taw), [check, attrs, taw]);
  const def = check.talentId ? TALENTS.find((t) => t.id === check.talentId) : null;
  const values = def ? def.probe : check.attr ? [check.attr] : [];
  const flaw = flawById(check.flawId);
  if (flaw) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 text-[#2a1f10]" data-dsa-check>
        <div className="min-w-0 flex-1 basis-60 font-serif leading-snug">
          <div className="font-bold">{t("Deine Schwäche: {name}", { vars: { name: t(flaw.name) } })}</div>
          <div className="text-sm">
            {t("Widerstehst du? Ab {n} auf dem W20, Chance {success} %.", { vars: { n: (check.flawValue ?? FLAW_VALUE) + 1, success: chance.success } })}
            {onGiveIn && ` ${t("Gibst du freiwillig nach, bringt dir das auch etwas ein.")}`}
          </div>
          {check.stake && <div className="text-sm italic">{t("Sonst droht: {stake}", { vars: { stake: check.stake } })}</div>}
        </div>
        <div className="flex gap-2">
          {onGiveIn && (
            <button type="button" onClick={onGiveIn} className="min-h-11 rounded border-2 border-[#3a2c1a] bg-[#fbf2d8] px-3 py-2 text-xs sm:text-sm font-bold uppercase tracking-wider hover:bg-[#f1d99a]">
              {t("Nachgeben")}
            </button>
          )}
          <button type="button" onClick={onRoll} className="inline-flex min-h-11 items-center gap-2 rounded border-2 border-[#3a2c1a] bg-[#3a2c1a] px-3 py-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#f1e6c8] hover:bg-[#2a1f10]">
            <Dices className="h-4 w-4" strokeWidth={2.5} /> {t("Widerstehen")}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3 text-[#2a1f10]" data-dsa-check>
      <div className="min-w-0 font-serif leading-snug">
        <div className="font-bold">
          {t(def ? "Talentprobe: {name}" : "Probe: {name}", { vars: { name: t(def?.name ?? check.label) } })}
          {check.modifier !== 0 && (
            <span className="font-normal">
              {" "}
              ({t(difficultyName(check.modifier))}, {check.modifier > 0 ? "+" : "−"}
              {Math.abs(check.modifier)})
            </span>
          )}
        </div>
        <div className="text-sm">
          {values.map((a) => `${t(a)} ${attrs[a] ?? "?"}`).join(" · ")}
          {def && ` · ${t(taw === 0 ? "Talentwert {n} (ungelernt)" : "Talentwert {n}", { vars: { n: taw } })}`}
          {" · "}
          <span className="whitespace-nowrap">
            {t("Chance etwa {n} %", { vars: { n: Math.max(1, Math.round(chance.success)) } })}
          </span>
          {chance.near >= 1 && (
            <>
              {", "}
              <span className="whitespace-nowrap">{t("mit Nachteil +{n} %", { vars: { n: Math.round(chance.near) } })}</span>
            </>
          )}
        </div>
        {check.stake && <div className="text-sm italic">{t("Sonst droht: {stake}", { vars: { stake: check.stake } })}</div>}
      </div>
      <button
        type="button"
        onClick={onRoll}
        className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded border-2 border-[#3a2c1a] bg-[#3a2c1a] px-3 py-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#f1e6c8] hover:bg-[#2a1f10]"
      >
        <Dices className="h-4 w-4" strokeWidth={2.5} />
        {def ? t("3W20 würfeln") : t("W20 würfeln")}
      </button>
    </div>
  );
}

const OUTCOME = {
  success: { label: "Gelungen", color: "#2d5a1e" },
  near: { label: "Knapp – gelingt mit Nachteil", color: "#7a4a08" },
  fail: { label: "Misslungen", color: "#6b1a0e" },
} as const;

function CheckResult({ check }: { check: CheckLine }) {
  const t = useT();
  return (
    <div className="my-1 not-italic" data-dsa-roll>
      <div className="mb-1 font-bold">
        {t(check.flaw ? "Schwäche: {name}" : "Probe auf {name}", { vars: { name: t(check.label) } })}
        {check.modifier !== "±0" && <span className="font-normal"> ({check.modifier})</span>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {check.dice.map((d, i) => (
          <span
            key={i}
            className={`dsa-die ${(d.above ? d.roll > d.target : d.roll <= d.target) ? "dsa-die-success" : "dsa-die-fail"}`}
          >
            <span className="font-display text-xl font-extrabold leading-none">{d.roll}</span>
            <span className="text-[11px] leading-none">
              {check.dice.length > 1 ? `${t(d.label)} ` : ""}{d.above ? t("ab {n}", { vars: { n: d.target + 1 } }) : t("bis {target}", { vars: { target: d.target } })}
            </span>
          </span>
        ))}
        <span
          className="font-bold uppercase tracking-wider"
          style={{ color: OUTCOME[check.outcome].color }}
        >
          {check.flaw ? (check.outcome === "success" ? t("Widerstanden") : t("Nachgegeben")) : t(OUTCOME[check.outcome].label)}
        </span>
      </div>
      {check.notes.length > 0 && <div className="mt-1 text-[13px]">{check.notes.map((n) => t(n)).join(" · ")}</div>}
    </div>
  );
}

/** Zug eines Spielers; Würfelergebnisse und Bogen-Notizen lesbar aufbereitet. */
export function PlayerTurn({ text, name }: { text: string; name: string }) {
  const t = useT();
  return (
    <div className="font-serif text-[15px] leading-relaxed italic text-[#2a1f10]/85 pl-3 border-l-2 border-[#3a2c1a]/40">
      <span className="text-[10px] not-italic font-bold uppercase tracking-widest text-[#2a1f10]/60 mr-2">
        {name}
      </span>
      {text.split("\n").map((line, i) => {
        const check = parseCheckLine(line);
        if (check) return <CheckResult key={i} check={check} />;
        const note = /^\[INVENTAR\]\s*(.*)$/.exec(line);
        if (note) {
          return (
            <span key={i} className="block text-[13px] text-[#2a1f10]/70">
              {t(note[1])}
            </span>
          );
        }
        return (
          <span key={i}>
            {i > 0 && <br />}
            {line}
          </span>
        );
      })}
    </div>
  );
}
