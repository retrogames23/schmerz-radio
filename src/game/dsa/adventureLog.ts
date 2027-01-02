import { storedLang, type DsaLang } from "./names";
import type { StoredTurn } from "./llmAdventure";

/**
 * Buchführung über den Verlauf eines Solo-Abenteuers.
 *
 * Gespeichert wird immer der ganze Verlauf. `summarized` merkt sich, wie
 * viele Nachrichten davon schon in der Zusammenfassung stecken; nur der
 * Rest geht wörtlich an den Meister. So bleibt die Zahl der Meisterwenden
 * echt — an ihr hängen Ruhephase, frühestes Ende und Gast-Limit.
 */
export interface AdventureLog {
  summarized: number;
  /** Meisterwenden, die nicht mehr im gespeicherten Verlauf stehen. */
  turnOffset: number;
}

/** Obergrenze für offene Runden (Sandbox), damit die Zeile nicht endlos wächst. */
export const MAX_STORED_MESSAGES = 600;

/**
 * Frühere Fassungen haben zusammengefasste Nachrichten gelöscht. Für diese
 * Abenteuer nehmen wir an, dass mindestens so viele Wenden schon fehlen.
 */
const LEGACY_LOST_TURNS = 20;

function count(n: unknown): number {
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export function readAdventureLog(
  snapshot: unknown,
  messages: StoredTurn[],
  summary: string,
): AdventureLog {
  const raw = (snapshot as { log?: Partial<AdventureLog> } | null)?.log;
  if (raw && typeof raw === "object") {
    return {
      summarized: Math.min(count(raw.summarized), messages.length),
      turnOffset: count(raw.turnOffset),
    };
  }
  return { summarized: 0, turnOffset: summary.trim() ? LEGACY_LOST_TURNS : 0 };
}

export function countMasterTurns(log: AdventureLog, messages: StoredTurn[]): number {
  return log.turnOffset + messages.filter((m) => m?.role === "assistant").length;
}

/** Kappt sehr lange Verläufe vorn — nur was bereits zusammengefasst ist. */
export function capStoredMessages(
  log: AdventureLog,
  messages: StoredTurn[],
  max = MAX_STORED_MESSAGES,
): { log: AdventureLog; messages: StoredTurn[] } {
  const drop = Math.min(messages.length - max, log.summarized);
  if (drop <= 0) return { log, messages };
  const lost = messages.slice(0, drop).filter((m) => m.role === "assistant").length;
  return {
    log: { summarized: log.summarized - drop, turnOffset: log.turnOffset + lost },
    messages: messages.slice(drop),
  };
}

/**
 * Gruppenrunden haben keine eigene Spalte für „zusammengefasst bis“. Der
 * Index steht deshalb als Kopfzeile in der Zusammenfassung und wandert so
 * immer gemeinsam mit ihr.
 */
export function readGroupSummary(stored: string | null | undefined): { text: string; upTo: number; lang: DsaLang } {
  const m = /^\[bis:(-?\d+)(?: lang:([a-z]{2}))?\]\n?/.exec(stored ?? "");
  return m
    ? { text: (stored ?? "").slice(m[0].length), upTo: Number(m[1]), lang: storedLang({ lang: m[2] }) }
    : { text: stored ?? "", upTo: -1, lang: "de" };
}

export function writeGroupSummary(text: string, upTo: number, lang: DsaLang = "de"): string {
  return `[bis:${upTo}${lang === "de" ? "" : ` lang:${lang}`}]\n${text}`;
}

/** Verwirft ein zu frühes Ende — auch wenn der Marker mitten in der Zeile steht. */
export function stripEndMarker(reply: string): string {
  return reply
    .replace(/[ \t]*\[END:[^\]]*\]/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
