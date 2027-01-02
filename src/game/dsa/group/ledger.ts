import { ARMORS } from "../rules/armor";
import { WEAPONS } from "../rules/weapons";
import type { HeroGear } from "../gear";
import { coinFor, formatKreuzer, purseKreuzer } from "../money";
import { nameOf, type DsaLang } from "../names";
import { isHeroNamed } from "./turn";

/** Was ein Held bei sich hat, mit Mengen, in den Namen des Heldenbogens. */
function holdings(gear: HeroGear, lang: DsaLang): Array<{ name: string; count: number }> {
  const armor = (id: string | null) => id && ARMORS[id] && nameOf(lang, "armor", id, ARMORS[id].name);
  const worn = [
    gear.weaponId && WEAPONS[gear.weaponId] && nameOf(lang, "weapons", gear.weaponId, WEAPONS[gear.weaponId].name),
    gear.armorId !== "keine" && armor(gear.armorId),
    armor(gear.shieldId),
  ].filter((n): n is string => !!n);
  return [
    ...worn.map((name) => ({ name, count: 1 })),
    ...gear.items
      .filter((it) => !coinFor(it.id))
      .map((it) => ({ name: it.name, count: it.count ?? 1 })),
  ];
}

export interface LedgerHero {
  name: string;
  gear: HeroGear;
}

export function holdingsText(heroes: LedgerHero[], lang: DsaLang = "de"): string {
  return heroes
    .map(
      (h) =>
        `${h.name}: ${[
          ...holdings(h.gear, lang).map((t) => `${t.count}× ${t.name}`),
          `${lang === "en" ? "Money" : "Geld"}: ${formatKreuzer(purseKreuzer(h.gear), lang)}`,
        ].join(", ")}`,
    )
    .join("\n");
}

/**
 * Übersetzt die Buchungen der Nachfrage in die Marker der Gruppenrunde.
 * Jede Buchung nennt, von wem etwas kommt und an wen es geht; wer kein Held
 * ist, zählt als „niemand“. null, wenn die Antwort unbrauchbar ist.
 */
export function ledgerMarkers(raw: string, heroes: LedgerHero[], lang: DsaLang = "de"): string[] | null {
  let rows: unknown;
  try {
    rows = (JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as { buchungen?: unknown })
      .buchungen;
  } catch {
    return null;
  }
  if (!Array.isArray(rows)) return null;
  const minus: string[] = [];
  const plus: string[] = [];
  for (const row of rows.slice(0, 20)) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const text = (v: unknown) =>
      (typeof v === "string" ? v : "").replace(/[[\]|:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
    const hero = (v: unknown) => heroes.find((h) => isHeroNamed(h.name, text(v)));
    const from = hero(r.von);
    const to = hero(r.an);
    const n = Math.round(Number(r.anzahl));
    let thing = text(r.sache);
    if (from === to || !thing || !(n > 0 && n <= 99)) continue;
    if (!coinFor(thing) && from) {
      // Abgeben lässt sich nur, was der Held wirklich hat.
      const low = thing.toLowerCase();
      const own = holdings(from.gear, lang).map((t) => t.name);
      const match =
        own.find((o) => o.toLowerCase() === low) ??
        own.find((o) => o.toLowerCase().includes(low) || low.includes(o.toLowerCase()));
      if (!match) continue;
      thing = match;
    }
    if (from) minus.push(`[ITEM-: ${from.name}: ${n} ${thing}]`);
    if (to) plus.push(`[ITEM+: ${to.name}: ${n} ${thing}]`);
  }
  return [...minus, ...plus];
}
