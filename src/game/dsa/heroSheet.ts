import { readFlaws, type FlawId } from "./flaws";
import { MAX_GEAR_ITEMS, type GearItem, type HeroGear } from "./gear";

/** Teil des Heldenbogens, den der Meister neben den Grundwerten braucht. */
export interface HeroSheet {
  talents: Record<string, number> | null;
  spells: Record<string, number> | null;
  gear: HeroGear | null;
  /** Fehlt bei Helden, die nie gewählt haben. */
  flaws?: FlawId[];
}

const ID = /^[a-z0-9_]{1,60}$/i;

function values(input: unknown, min: number): Record<string, number> | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const out: Record<string, number> = {};
  for (const [id, v] of Object.entries(input).slice(0, 200)) {
    if (/^[a-z0-9_]{1,60}$/.test(id) && typeof v === "number" && Number.isFinite(v)) {
      out[id] = Math.max(min, Math.min(20, Math.round(v)));
    }
  }
  return out;
}

/**
 * Prüft Talente, Zauber und Ausrüstung aus einer Anfrage oder der Datenbank.
 * `clean` entschärft Freitext, bevor er in den Prompt des Meisters gelangt.
 */
export function readHeroSheet(
  input: unknown,
  clean: (text: unknown, max: number) => string,
): HeroSheet {
  const src = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const g = src.gear as Partial<HeroGear> | null | undefined;
  const id = (v: unknown) => (typeof v === "string" && ID.test(v) ? v : null);
  let gear: HeroGear | null = null;
  if (g && typeof g === "object" && Array.isArray(g.items)) {
    const items: GearItem[] = [];
    for (const raw of g.items.slice(0, MAX_GEAR_ITEMS * 2)) {
      const name = clean(raw?.name, 80);
      if (!name) continue;
      const item: GearItem = { id: clean(raw.id, 80) || name.toLowerCase(), name };
      for (const key of ["weaponId", "armorId", "shieldId"] as const) {
        const ref = id(raw[key]);
        if (ref) item[key] = ref;
      }
      if (raw.description !== undefined) item.description = clean(raw.description, 200);
      if (raw.count !== undefined) {
        item.count = Number.isFinite(raw.count) ? Math.max(1, Math.min(9999, Math.round(raw.count!))) : 1;
      }
      items.push(item);
    }
    gear = { weaponId: id(g.weaponId), armorId: id(g.armorId), shieldId: id(g.shieldId), items };
  }
  return { talents: values(src.talents, -5), spells: values(src.spells, 0), gear, flaws: readFlaws(src.flaws) };
}
