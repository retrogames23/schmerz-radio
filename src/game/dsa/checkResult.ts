/**
 * Ergebnis einer Probe als fester Wert. Der Satz in der [PROBE]-Zeile entsteht
 * daraus, und hier wird er auch wieder gelesen, in jeder Sprache.
 */
import type { DsaLang } from "./names";

export type CheckResult =
  | "gelungen" | "knapp" | "misslungen"
  /** Nur bei einer Schwäche. */
  | "widerstanden" | "nachgegeben";

interface CheckWords {
  result: Record<CheckResult, string>;
  /** Ohne Wurf nachgegeben. */
  voluntary: string;
  /** Kürzel für den Würfel: 1W20. */
  die: string;
  against: string;
  rating: string;
  left: string;
  double1: string;
  double20: string;
}

export const CHECK_WORDS: Record<DsaLang, CheckWords> = {
  de: {
    result: { gelungen: "gelungen", knapp: "knapp misslungen", misslungen: "misslungen", widerstanden: "widerstanden", nachgegeben: "nachgegeben" },
    voluntary: "freiwillig", die: "W", against: "gegen", rating: "TaW", left: "TaP*", double1: "Doppel-1", double20: "Doppel-20",
  },
  en: {
    result: { gelungen: "success", knapp: "near miss", misslungen: "failure", widerstanden: "resisted", nachgegeben: "gave in" },
    voluntary: "by choice", die: "D", against: "against", rating: "SR", left: "SP*", double1: "double 1", double20: "double 20",
  },
};

const LANGS = Object.keys(CHECK_WORDS) as DsaLang[];
const any = (pick: (w: CheckWords) => string) => LANGS.map((l) => pick(CHECK_WORDS[l]).replace(/[*]/g, "\\$&")).join("|");

const RESULT = `—\\s*(${LANGS.flatMap((l) => Object.values(CHECK_WORDS[l].result)).join("|")})(?:\\s*\\((?:${any((w) => w.left)})\\s*(\\d+)\\))?`;
const AT_END = new RegExp(`${RESULT}\\s*$`);
const ANYWHERE = new RegExp(RESULT);
export const SINGLE_RE = new RegExp(`^1[WD]20=(\\d+) (?:${any((w) => w.against)}) (-?\\d+)`);
export const RATING_RE = new RegExp(`(?:${any((w) => w.rating)}) (-?\\d+)`);

const valueOf = (word: string): CheckResult | null => {
  for (const l of LANGS)
    for (const [value, w] of Object.entries(CHECK_WORDS[l].result)) if (w === word) return value as CheckResult;
  return null;
};

export interface ReadResult {
  result: CheckResult;
  /** Übrige Punkte einer gelungenen Talentprobe. */
  left?: number;
  voluntary: boolean;
  double: 1 | 20 | null;
}

/** Liest das Ergebnis einer [PROBE]-Zeile; null, wenn keins dasteht. `strict`: nur ganz am Ende. */
export function readResult(line: string, strict = false): ReadResult | null {
  const m = (strict ? AT_END : ANYWHERE).exec(line);
  const result = m && valueOf(m[1]);
  if (!m || !result) return null;
  return {
    result,
    left: m[2] ? Number(m[2]) : undefined,
    voluntary: LANGS.some((l) => line.includes(`${CHECK_WORDS[l].voluntary} —`)),
    double: LANGS.some((l) => line.includes(`${CHECK_WORDS[l].double20} —`)) ? 20 : LANGS.some((l) => line.includes(`${CHECK_WORDS[l].double1} —`)) ? 1 : null,
  };
}
