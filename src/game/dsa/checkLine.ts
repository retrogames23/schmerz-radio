import type { MasterCheck } from "./llmAdventure";
import { rollThreeD20Probe } from "./rules/probe";
import { TALENTS } from "./rules/talents";

/** Ein Würfel einer Probe: Wurf und der Wert, der nicht überschritten werden darf. */
export interface CheckDie {
  label: string;
  roll: number;
  target: number;
}

export interface CheckLine {
  label: string;
  modifier: string;
  dice: CheckDie[];
  success: boolean;
  /** z. B. "TaW 3 · Doppel-1" oder "2 Punkte übrig". */
  notes: string[];
}

/** Zerlegt die [PROBE]-Zeile, die an den Meister geht, für die Anzeige. */
export function parseCheckLine(line: string): CheckLine | null {
  const head = /^\[PROBE\]\s+(.+?)\s+([+−-]\d+|±0):\s+(.*)$/.exec(line.trim());
  if (!head) return null;
  const [, label, modifier, rest] = head;
  const result = /—\s*(gelungen|misslungen)(?:\s*\(TaP\*\s*(\d+)\))?\s*$/.exec(rest);
  if (!result) return null;
  const success = result[1] === "gelungen";
  const single = /^1W20=(\d+) gegen (-?\d+)/.exec(rest);
  if (single) {
    return {
      label,
      modifier,
      success,
      dice: [{ label, roll: Number(single[1]), target: Number(single[2]) }],
      notes: [],
    };
  }
  const dice = [...rest.matchAll(/([A-Z]{2}) (\d+)\/(-?\d+)/g)].map((m) => ({
    label: m[1],
    roll: Number(m[2]),
    target: Number(m[3]),
  }));
  if (dice.length !== 3) return null;
  const notes: string[] = [];
  const taw = /TaW (-?\d+)/.exec(rest);
  if (taw) notes.push(`Talentwert ${taw[1]}`);
  if (/Doppel-1 /.test(rest)) notes.push("Doppel-1: gelingt immer");
  if (/Doppel-20 /.test(rest)) notes.push("Doppel-20: misslingt immer");
  if (success && result[2]) notes.push(`${result[2]} Punkte übrig`);
  return { label, modifier, dice, success, notes };
}

/** Erfolgschance in Prozent, nach denselben Regeln wie der Wurf selbst. */
export function checkChance(
  check: MasterCheck,
  attrs: Record<string, number>,
  taw: number,
): number {
  if (!check.talentId) {
    const target = (attrs[check.attr ?? ""] ?? 10) - check.modifier;
    // 1 gelingt immer, 20 misslingt immer.
    return Math.max(1, Math.min(19, target)) * 5;
  }
  const def = TALENTS.find((t) => t.id === check.talentId);
  if (!def) return 0;
  const values = def.probe.map((a) => attrs[a] ?? 10) as [number, number, number];
  let hits = 0;
  for (let a = 1; a <= 20; a++)
    for (let b = 1; b <= 20; b++)
      for (let c = 1; c <= 20; c++)
        if (rollThreeD20Probe(values, taw, check.modifier, [a, b, c]).success) hits++;
  return (hits / 8000) * 100;
}
