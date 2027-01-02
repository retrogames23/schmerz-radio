/**
 * Sprachen des Rollenspiels. Jede Sache hat eine Kennung; ihr deutscher Name
 * steht bei den Regeln, die übrigen Sprachen in `<sprache>.json`. Gelesen wird
 * erst das deutsche Wort, dann das der anderen Sprachen.
 */
import type { ReplyLang } from "@/game/replyLanguage";
import en from "./en.json";

export type DsaLang = ReplyLang;
type Names = typeof en;
export type Kind = {
  [K in keyof Names]: Names[K] extends Record<string, string> ? K : never;
}[keyof Names];
type Table = Record<string, string>;

const OTHERS: Partial<Record<DsaLang, Names>> = { en };

/**
 * Sprachen, für die es ein Weltpaket gibt. Ein Abenteuer läuft nur in einer
 * davon, sonst auf Deutsch (docs/I18N_PLAN.md, Abschnitt 6).
 */
const READY: readonly DsaLang[] = ["de", "en"];

/** Sprache eines neuen Abenteuers. */
export const startLang = (asked: unknown): DsaLang => READY.find((l) => l === asked) ?? "de";

/** Gespeicherte Sprache eines laufenden Abenteuers; ältere sind deutsch. */
export const storedLang = (saved: unknown): DsaLang => {
  const lang = (saved as { lang?: unknown } | null | undefined)?.lang;
  return lang === "en" ? "en" : "de";
};

/** Name in der gewünschten Sprache; `german` ist der Name aus den Regeln. */
export const nameOf = (lang: DsaLang, kind: Kind, id: string, german: string): string =>
  (OTHERS[lang]?.[kind] as Table | undefined)?.[id] ?? german;

/** Alle Namen einer Sache, zum Wiedererkennen. */
export const allNames = (kind: Kind, id: string, german: string): string[] => [
  german,
  ...Object.values(OTHERS).flatMap((n) => (n[kind] as Table)[id] ?? []),
];

/** „Pick Locks“ → „picklocks“ */
const key = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "");

/** Kennung zu einem nicht deutschen Namen. */
export function idOf(kind: Kind, name: string): string | null {
  const k = key(name);
  if (!k) return null;
  for (const names of Object.values(OTHERS))
    for (const [id, n] of Object.entries(names[kind] as Table)) if (key(n) === k) return id;
  return null;
}

/** Kennung, deren Name am Anfang steht: „Climbing the wall“ → „klettern“. */
export function idAtStart(kind: Kind, text: string): string | null {
  const k = key(text);
  for (const names of Object.values(OTHERS))
    for (const [id, n] of Object.entries(names[kind] as Table)) if (k.startsWith(key(n))) return id;
  return null;
}

/** Kennung zu einem umschreibenden Wort: „Lockpicking“ → „schloesser“. */
export function idOfWord(kind: "checkWords" | "weaponWords", word: string): string | null {
  const k = key(word);
  for (const names of Object.values(OTHERS))
    for (const [w, id] of Object.entries(names[kind] as Table)) if (key(w) === k) return id;
  return null;
}

const plainWords = (s: string) =>
  ` ${s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;

const WEAPON_WORDS = Object.values(OTHERS)
  .flatMap((n) => [
    ...Object.entries(n.weapons).map(([id, name]) => [plainWords(name), id] as const),
    ...Object.entries(n.weaponWords).map(([name, id]) => [plainWords(name), id] as const),
  ])
  .sort((a, b) => b[0].length - a[0].length);

/** Waffe in einem nicht deutschen Gegenstandsnamen: „old hunting knife“ → „jagdmesser“. */
export function foreignWeaponId(name: string): string | null {
  const n = plainWords(name);
  if (Object.values(OTHERS).some((o) => o.noWeapon.some((w) => n.includes(` ${w}`)))) return null;
  // Aufsätze wie „(thrown)“ nennt niemand; der volle Name geht trotzdem vor.
  return WEAPON_WORDS.find(([w]) => n.includes(w))?.[1] ?? null;
}
