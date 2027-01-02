import { NEAR_MISS } from "./difficulty";
import { TALENTS } from "./rules/talents";
import { rollThreeD20Probe } from "./rules/probe";
import { CHECK_WORDS } from "./checkResult";
import { nameOf, type DsaLang } from "./names";

/**
 * Sammelt Heldenbogen-Änderungen (Umrüsten, Wegwerfen, Porträt) lokal und
 * hängt sie der nächsten regulären Spielereingabe an. So kostet ein
 * Waffenwechsel keine eigene Meisterwende.
 */
const queue: string[] = [];

export function queueMasterNote(note: string): void {
  const n = note.trim();
  if (!n) return;
  queue.push(n.slice(0, 160));
  if (queue.length > 4) queue.shift();
}

/** Leert die Warteschlange und liefert die Notizen als Präfix-Zeile. */
export function drainMasterNotes(): string {
  if (queue.length === 0) return "";
  const s = `[INVENTAR] ${queue.join(" ")}`;
  queue.length = 0;
  return s;
}

/** Legt eine nicht zugestellte Präfix-Zeile zurück an den Anfang. */
export function requeueMasterNotes(line: string): void {
  const notes = line.replace(/^\[INVENTAR\]\s*/, "").trim();
  if (notes) queue.unshift(notes);
}

/** Würfelt eine DSA3-Eigenschaftsprobe: 1W20 ≤ Wert − Erschwernis. 1 gelingt immer, 20 misslingt immer. */
export function rollAttributeCheck(
  value: number,
  modifier: number,
  roll: number = 1 + Math.floor(Math.random() * 20),
): { roll: number; target: number; success: boolean } {
  const target = value - modifier;
  const success = roll === 1 ? true : roll === 20 ? false : roll <= target;
  return { roll, target, success };
}

/**
 * Würfelt eine DSA3-Talentprobe (3W20, TaW als Puffer) und baut die
 * [PROBE]-Zeile, die an den Meister zurückgeht.
 */
export function rollTalentCheck(
  talentId: string,
  attrs: Record<string, number>,
  taw: number,
  modifier: number,
  rolls?: [number, number, number],
  lang: DsaLang = "de",
): { line: string; success: boolean; pointsLeft: number } {
  const def = TALENTS.find((t) => t.id === talentId);
  if (!def) throw new Error(`unknown talent ${talentId}`);
  const r = rollThreeD20Probe(
    def.probe.map((a) => attrs[a] ?? 10) as [number, number, number],
    taw,
    modifier,
    rolls,
  );
  const mod = modifier === 0 ? "±0" : modifier > 0 ? `+${modifier}` : `${modifier}`;
  const w = CHECK_WORDS[lang];
  const detail = r.rolls.map((v, i) => `${nameOf(lang, "attrs", def.probe[i], def.probe[i])} ${v}/${r.targets[i]}`).join(", ");
  const special = r.special === "double1" ? ` · ${w.double1}` : r.special === "double20" ? ` · ${w.double20}` : "";
  const near = r.special !== "double20" && r.pointsLeft >= -NEAR_MISS;
  const result = r.success
    ? `${w.result.gelungen} (${w.left} ${Math.max(0, r.pointsLeft)})`
    : w.result[near ? "knapp" : "misslungen"];
  return {
    line: `[PROBE] ${nameOf(lang, "talents", def.id, def.name)} ${mod}: 3${w.die}20=${r.rolls.join("/")} (${detail}), ${w.rating} ${taw}${special} — ${result}`,
    success: r.success,
    pointsLeft: r.pointsLeft,
  };
}
