import { ARMORS } from "../rules/armor";
import { WEAPONS } from "../rules/weapons";
import type { HeroGear } from "../gear";
import { coinFor, formatKreuzer, parseMoney, purseKreuzer } from "../money";
import { isHeroNamed } from "./turn";

/** Was ein Held bei sich hat, mit Mengen, in den Namen des Heldenbogens. */
function holdings(gear: HeroGear): Array<{ name: string; count: number }> {
  const worn = [
    gear.weaponId && WEAPONS[gear.weaponId]?.name,
    gear.armorId && gear.armorId !== "keine" && ARMORS[gear.armorId]?.name,
    gear.shieldId && ARMORS[gear.shieldId]?.name,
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

export function holdingsText(heroes: LedgerHero[]): string {
  return heroes
    .map(
      (h) =>
        `${h.name}: ${[
          ...holdings(h.gear).map((t) => `${t.count}× ${t.name}`),
          `Geld: ${formatKreuzer(purseKreuzer(h.gear))}`,
        ].join(", ")}`,
    )
    .join("\n");
}

/**
 * Übersetzt die Buchungen der Nachfrage in die Marker der Gruppenrunde.
 * null, wenn die Antwort unbrauchbar ist; Unbekanntes wird ausgelassen.
 */
export function ledgerMarkers(raw: string, heroes: LedgerHero[]): string[] | null {
  let rows: unknown;
  try {
    rows = (JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as { buchungen?: unknown })
      .buchungen;
  } catch {
    return null;
  }
  if (!Array.isArray(rows)) return null;
  const out: string[] = [];
  for (const row of rows.slice(0, 20)) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const text = (v: unknown) =>
      (typeof v === "string" ? v : "").replace(/[[\]|:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
    const hero = heroes.find((h) => isHeroNamed(h.name, text(r.held)));
    if (!hero) continue;
    const money = text(r.geld);
    if (money) {
      if (parseMoney(money)) out.push(`[GELD: ${hero.name}: ${money}]`);
      continue;
    }
    const thing = text(r.sache);
    const n = Math.round(Number(r.anzahl));
    if (!thing || !n || Math.abs(n) > 99) continue;
    if (n > 0) {
      out.push(`[ITEM+: ${hero.name}: ${n} ${thing}]`);
      continue;
    }
    // Abziehen lässt sich nur, was der Held wirklich hat.
    const low = thing.toLowerCase();
    const own = holdings(hero.gear).map((t) => t.name);
    const match =
      own.find((o) => o.toLowerCase() === low) ??
      own.find((o) => o.toLowerCase().includes(low) || low.includes(o.toLowerCase()));
    if (match || coinFor(thing)) out.push(`[ITEM-: ${hero.name}: ${-n} ${match ?? thing}]`);
  }
  return out;
}
