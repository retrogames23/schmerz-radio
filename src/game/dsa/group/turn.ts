import { parseCheckLine } from "../checkLine";
import { parseMasterTurn, type MasterCheck } from "../llmAdventure";

/** Ablauf einer Gruppenrunde, von Server und Spielansicht gemeinsam genutzt. */

/** So lange sammelt Tjark nach der ersten Aktion die übrigen ein. */
export const COLLECT_WINDOW_MS = 30_000;
/** Eine Bitte um Bedenkzeit verlängert das Fenster um so viel. */
export const EXTEND_MS = 20_000;
export const MAX_EXTENSIONS = 5;
export const EXTEND_PREFIX = "⏳";
/** Länger erzählt Tjark nie; danach gilt sein Zug als abgebrochen. */
const NARRATE_MAX_MS = 120_000;

/**
 * Während Tjark erzählt, steht in `collect_started_at` der Beginn seiner
 * Erzählung, um zehn Jahre in die Zukunft verschoben. So braucht die Sperre
 * keine eigene Spalte und lässt sich in einem Zug mit dem Fenster setzen.
 */
const NARRATING_SHIFT_MS = 10 * 365 * 24 * 3600 * 1000;

export const narratingSince = (now: number): string =>
  new Date(now + NARRATING_SHIFT_MS).toISOString();

export type RoundState =
  | { kind: "idle" }
  /** `left`: verbleibende Zeit in ms, nie negativ. */
  | { kind: "collecting"; left: number }
  | { kind: "narrating" };

/** Ein abgebrochener Zug zählt als abgelaufenes Sammelfenster und wird wiederholt. */
export function roundState(collectStartedAt: string | null | undefined, now: number): RoundState {
  if (!collectStartedAt) return { kind: "idle" };
  const at = new Date(collectStartedAt).getTime();
  const narrating = at - NARRATING_SHIFT_MS;
  if (narrating > now - NARRATING_SHIFT_MS / 2) {
    return now - narrating < NARRATE_MAX_MS ? { kind: "narrating" } : { kind: "collecting", left: 0 };
  }
  return { kind: "collecting", left: Math.max(0, COLLECT_WINDOW_MS - (now - at)) };
}

const CHECK_RE_G = /\[CHECK:\s*([^\]]+?)\s*\]/gi;

/** Trifft auch den bloßen Vornamen: „Alrik“ für „Alrik vom Blautann“. */
export function isHeroNamed(heroName: string | undefined, said: string): boolean {
  const hero = (heroName ?? "").trim().toLowerCase();
  const name = said.trim().toLowerCase();
  return !!hero && !!name && (hero === name || hero.split(/\s+/)[0] === name);
}

/** Die Probe, die dieser Held würfeln soll. Ohne Namen gilt sie für alle. */
export function checkForHero(reply: string, heroName: string | undefined): MasterCheck | null {
  let open: string | null = null;
  let named = false;
  for (const [, body] of reply.matchAll(CHECK_RE_G)) {
    const split = /^([^:|]{1,60}):\s*(.+)$/.exec(body);
    if (!split) open ??= body;
    else if (isHeroNamed(heroName, split[1])) return readCheck(split[2]);
    else named = true;
  }
  return open && !named ? readCheck(open) : null;
}

const readCheck = (body: string) => parseMasterTurn(`[TJARK] . [CHECK: ${body}]`).check;

export const withoutChecks = (reply: string): string => reply.replace(CHECK_RE_G, "");

/** Eine gewürfelte Probe behält ihre Kennung, alles andere wird gesäubert. */
export function playerLine(text: unknown, clean: (s: unknown) => string): string {
  const raw = typeof text === "string" ? text.trim() : "";
  if (!parseCheckLine(raw)) return clean(raw);
  const line = `[PROBE] ${clean(raw.replace(/^\[PROBE\]\s*/, ""))}`;
  return parseCheckLine(line) ? line : clean(raw);
}

/** Aktionen der Runde, zu denen noch kein Wurf vorliegt. */
export const openActions = (round: string): string[] =>
  round.split("\n").filter((l) => /^\s*·/.test(l) && !/\[PROBE\]|: (Outtime|OT|OOC):/i.test(l));

/** Nennt sie dem Meister. */
export function openActionsNote(round: string): string {
  const open = openActions(round);
  if (open.length === 0) return "";
  return `NOCH OHNE WURF:\n${open.join("\n")}\nKann eine davon misslingen und hätte das Folgen (Angriff, Wurf, Schuss, Diebstahl, Schleichen, Klettern, Überreden), dann verrate ihren Ausgang nicht, sondern setze für diesen Helden [CHECK: Heldname: … | Stufe | was droht]. Für Angriffe nimm KK, für Würfe und Schüsse FF.`;
}
