import { CHECK_WORDS, RATING_RE, readResult, SINGLE_RE } from "./checkResult";
import { NEAR_MISS } from "./difficulty";
import { checkIn, type MasterCheck } from "./llmAdventure";
import { rollAttributeCheck, rollTalentCheck } from "./pendingMasterNotes";
import { rollThreeD20Probe } from "./rules/probe";
import { TALENTS } from "./rules/talents";
import { FLAW_VALUE } from "./flaws";
import type { DsaLang } from "./names";

/** Ein Würfel einer Probe: Wurf und der Wert, der nicht überschritten werden darf. */
export interface CheckDie {
  label: string;
  roll: number;
  target: number;
  /** Schwäche: Der Wurf muss ÜBER dem Wert liegen. */
  above?: boolean;
}

export type CheckOutcome = "success" | "near" | "fail";

export interface CheckLine {
  label: string;
  modifier: string;
  dice: CheckDie[];
  /** „near“: knapp daneben, gelingt mit einem Preis. */
  outcome: CheckOutcome;
  /** z. B. "TaW 3 · Doppel-1" oder "2 Punkte übrig". */
  notes: string[];
  /** Es ging darum, einer Schwäche zu widerstehen. */
  flaw?: boolean;
}

/** Zerlegt die [PROBE]-Zeile, die an den Meister geht, für die Anzeige. */
export function parseCheckLine(line: string): CheckLine | null {
  const head = /^\[PROBE\]\s+(.+?)\s+([+−-]\d+|±0):\s+(.*)$/.exec(line.trim());
  if (!head) return null;
  const [, label, modifier, rest] = head;
  const r = readResult(rest, true);
  if (!r) return null;
  const single = SINGLE_RE.exec(rest);
  const one = single ? [{ label, roll: Number(single[1]), target: Number(single[2]) }] : [];
  if (r.result === "widerstanden" || r.result === "nachgegeben") {
    return {
      label, modifier, flaw: true,
      outcome: r.result === "widerstanden" ? "success" : "fail",
      dice: one.map((d) => ({ ...d, above: true })),
      notes: single ? [] : ["freiwillig, ohne Wurf"],
    };
  }
  const outcome: CheckOutcome = r.result === "gelungen" ? "success" : r.result === "knapp" ? "near" : "fail";
  if (single) return { label, modifier, outcome, dice: one, notes: [] };
  const dice = [...rest.matchAll(/([A-Z]{2,3}) (\d+)\/(-?\d+)/g)].map((m) => ({
    label: m[1],
    roll: Number(m[2]),
    target: Number(m[3]),
  }));
  if (dice.length !== 3) return null;
  const notes: string[] = [];
  const taw = RATING_RE.exec(rest);
  if (taw) notes.push(`Talentwert ${taw[1]}`);
  if (r.double === 1) notes.push("Doppel-1: gelingt immer");
  if (r.double === 20) notes.push("Doppel-20: misslingt immer");
  if (outcome === "success" && r.left !== undefined) notes.push(`${r.left} Punkte übrig`);
  return { label, modifier, dice, outcome, notes };
}

/** Der Held gibt seiner Schwäche ohne Wurf nach. */
export const giveIn = (check: MasterCheck, lang: DsaLang = "de") =>
  `[PROBE] ${checkIn(check, lang).label} ±0: ${CHECK_WORDS[lang].voluntary} — ${CHECK_WORDS[lang].result.nachgegeben}`;

/** Würfelt eine Probe und baut die Zeile, die an den Meister geht. */
export function rollCheck(
  check: MasterCheck,
  attrs: Record<string, number>,
  taw: number,
  rolls?: [number, number, number],
  lang: DsaLang = "de",
): string {
  const w = CHECK_WORDS[lang];
  const { label } = checkIn(check, lang);
  if (check.flawId) {
    const roll = rolls?.[0] ?? 1 + Math.floor(Math.random() * 20);
    const value = check.flawValue ?? FLAW_VALUE;
    return `[PROBE] ${label} ±0: 1${w.die}20=${roll} ${w.against} ${value} — ${w.result[roll > value ? "widerstanden" : "nachgegeben"]}`;
  }
  if (check.talentId) {
    return rollTalentCheck(check.talentId, attrs, taw, check.modifier, rolls, lang).line;
  }
  const r = rollAttributeCheck(attrs[check.attr ?? ""] ?? 10, check.modifier, rolls?.[0]);
  const near = r.roll !== 20 && r.roll - r.target <= NEAR_MISS;
  const m = check.modifier;
  const mod = m === 0 ? "±0" : m > 0 ? `+${m}` : `${m}`;
  const result = w.result[r.success ? "gelungen" : near ? "knapp" : "misslungen"];
  return `[PROBE] ${label} ${mod}: 1${w.die}20=${r.roll} ${w.against} ${r.target} — ${result}`;
}

/** Chancen in Prozent, nach denselben Regeln wie der Wurf selbst. */
export function checkChance(
  check: MasterCheck,
  attrs: Record<string, number>,
  taw: number,
): { success: number; near: number } {
  if (check.flawId) return { success: (20 - (check.flawValue ?? FLAW_VALUE)) * 5, near: 0 };
  if (!check.talentId) {
    const target = (attrs[check.attr ?? ""] ?? 10) - check.modifier;
    // 1 gelingt immer, 20 misslingt immer.
    const win = Math.max(1, Math.min(19, target));
    const orNear = Math.max(win, Math.min(19, target + NEAR_MISS));
    return { success: win * 5, near: (orNear - win) * 5 };
  }
  const def = TALENTS.find((t) => t.id === check.talentId);
  if (!def) return { success: 0, near: 0 };
  const values = def.probe.map((a) => attrs[a] ?? 10) as [number, number, number];
  let hits = 0;
  let near = 0;
  for (let a = 1; a <= 20; a++)
    for (let b = 1; b <= 20; b++)
      for (let c = 1; c <= 20; c++) {
        const r = rollThreeD20Probe(values, taw, check.modifier, [a, b, c]);
        if (r.success) hits++;
        else if (r.special !== "double20" && r.pointsLeft >= -NEAR_MISS) near++;
      }
  return { success: hits / 80, near: near / 80 };
}
