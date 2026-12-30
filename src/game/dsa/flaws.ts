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
/** Bis zu diesem Wurf auf dem W20 siegt die Schwäche. */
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

const UNDEAD = /skelett|untot|zombie|ghul|mumie|wiederg|revenant|leiche/;
const EERIE = /geist|gespenst|spuk|d(ae|ä)mon|hexe|magier|druide|schaman|beschw(oe|ö)r|spiegel/;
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
