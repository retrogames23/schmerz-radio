/**
 * Schwächen des Helden (die „negativen Eigenschaften“ aus DSA3). Jeder Held
 * hat genau zwei. Reizt eine Lage die Schwäche, entscheidet ein W20: bis zum
 * Wert der Schwäche gibt der Held ihr nach, darüber widersteht er.
 */
export const FLAWS = [
  { id: "aberglaube", name: "Aberglaube", hint: "Magie, Geister und böse Zeichen schrecken dich.", fight: true },
  { id: "hoehenangst", name: "Höhenangst", hint: "Mauern, Türme und Hängebrücken sind dir ein Graus.", fight: false },
  { id: "goldgier", name: "Goldgier", hint: "Du kannst schwer an Gold vorbeigehen.", fight: false },
  { id: "jaehzorn", name: "Jähzorn", hint: "Beleidigungen und schwere Treffer machen dich rasend.", fight: true },
  { id: "neugier", name: "Neugier", hint: "Verschlossene Türen und Geheimnisse ziehen dich an.", fight: false },
  { id: "raumangst", name: "Raumangst", hint: "Enge Gänge und Keller schnüren dir die Luft ab.", fight: true },
  { id: "totenangst", name: "Totenangst", hint: "Gräber, Leichen und Untote sind dir unheimlich.", fight: true },
] as const;

export type FlawId = (typeof FLAWS)[number]["id"];
/** Bis zu diesem Wurf auf dem W20 siegt die Schwäche; gilt für Helden ohne eigene Werte. */
export const FLAW_VALUE = 7;
export const FLAW_COUNT = 2;

const BY_CLASS: Record<string, [FlawId, FlawId]> = {
  krieger: ["jaehzorn", "aberglaube"],
  thorwaler: ["jaehzorn", "raumangst"],
  zwerg: ["goldgier", "hoehenangst"],
  streuner: ["goldgier", "neugier"],
  gaukler: ["neugier", "totenangst"],
  magier: ["neugier", "hoehenangst"],
  druide: ["raumangst", "jaehzorn"],
  elf: ["raumangst", "neugier"],
};

/** Wert je Schwäche, nach DSA3 mit 1W6+1 gewürfelt (2 bis 7). */
export type FlawValues = Partial<Record<FlawId, number>>;

/** Grenzen der Heldentypen aus den DSA3-Grundregeln: [mindestens, höchstens]. */
const BOUNDS: Record<string, Partial<Record<FlawId, [number, number]>>> = {
  krieger: { jaehzorn: [2, 5] },
  streuner: { goldgier: [7, 7] },
  magier: { neugier: [6, 7], aberglaube: [2, 4] },
  elf: { neugier: [5, 7], goldgier: [2, 2] },
  zwerg: { goldgier: [7, 7], jaehzorn: [4, 7] },
  thorwaler: { aberglaube: [6, 7], raumangst: [4, 7] },
};

/** Würfelt die Werte der gewählten Schwächen. */
export function rollFlawValues(classId: string, ids: FlawId[], rng: () => number = Math.random): FlawValues {
  const out: FlawValues = {};
  for (const id of ids) {
    const [min, max] = BOUNDS[classId]?.[id] ?? [2, 7];
    out[id] = Math.max(min, Math.min(max, 2 + Math.floor(rng() * 6)));
  }
  return out;
}

/** Gültige Werte aus einem Spielstand. */
export function readFlawValues(input: unknown): FlawValues | undefined {
  if (!input || typeof input !== "object") return undefined;
  const out: FlawValues = {};
  for (const f of FLAWS) {
    const v = (input as Record<string, unknown>)[f.id];
    if (typeof v === "number" && Number.isFinite(v)) out[f.id] = Math.max(2, Math.min(8, Math.round(v)));
  }
  return Object.keys(out).length ? out : undefined;
}

export const flawValue = (values: FlawValues | undefined, id: string | undefined): number =>
  values?.[id as FlawId] ?? FLAW_VALUE;

export const flawById = (id: string | undefined) => FLAWS.find((f) => f.id === id) ?? null;

/** Gültige Auswahl aus Spielstand oder Anfrage; undefined = nie gewählt. */
export function readFlaws(input: unknown): FlawId[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const ids = [...new Set(input)].filter((x): x is FlawId => typeof x === "string" && !!flawById(x));
  return ids.length >= FLAW_COUNT ? ids.slice(0, FLAW_COUNT) : undefined;
}

export function defaultFlaws(classId: string | undefined): FlawId[] {
  return [...(BY_CLASS[classId ?? ""] ?? ["aberglaube", "neugier"])] as FlawId[];
}

/** Schwächen eines Helden; ältere Helden bekommen die ihrer Klasse. */
export const flawsOf = (h: { classId?: string; flaws?: unknown }): FlawId[] =>
  readFlaws(h.flaws) ?? defaultFlaws(h.classId);

/** Zwei bleiben gewählt: Eine dritte verdrängt die ältere. */
export function pickFlaw(chosen: FlawId[], id: FlawId): FlawId[] {
  return chosen.includes(id) ? chosen : [...chosen.slice(-(FLAW_COUNT - 1)), id];
}

const UNDEAD = /skelett|untot|zombie|ghul|mumie|wiederg|revenant|leiche|skeleton|undead|ghoul|mummy|wight|corpse/;
const EERIE = /geist|gespenst|spuk|d(ae|ä)mon|hexe|magier|druide|schaman|beschw(oe|ö)r|spiegel|ghost|spectre|demon|witch|druid|shaman|wizard|sorcer/;
const NARROW = /dungeon|cave|catacomb|mine|underground|sewers|crypt|prison|lair/;

/** Welche Schwäche der Kampf von Anfang an reizt. */
export function fightFear(flaws: FlawId[], foeIds: string[], sceneTag: string | null | undefined): FlawId | null {
  const any = (re: RegExp) => foeIds.some((id) => re.test(id));
  return flaws.find((f) =>
    f === "totenangst" ? any(UNDEAD)
    : f === "aberglaube" ? any(UNDEAD) || any(EERIE)
    : f === "raumangst" ? NARROW.test(sceneTag ?? "")
    : false) ?? null;
}
