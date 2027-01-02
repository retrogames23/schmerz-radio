/**
 * Stellt einen Kampf aus dem Abenteuer auf das Kampffeld: Aufstellung,
 * Gegnerverhalten, Schauplatz und das Ergebnis für den Meister.
 */
import { createBattle, FIELD_H, inPlay, placeUnit, type BattleState, type BattleUnit, type Cell } from "./battle";
import { pickConsequence, type Combatant, type ConsequenceKind } from "./combat";
import type { CombatIntent } from "./combatIntent";
import { fightFear, type FlawId, type FlawValues } from "./flaws";
import type { HeroGear } from "./gear";
import { removeItem } from "./gear";
import { WEAPONS } from "./rules/weapons";
import { plainName } from "./battleText";
import { nameOf, type DsaLang } from "./names";

// ── Schauplatz ───────────────────────────────────────────────────

export type GroundId = "wald" | "stein" | "holz" | "schnee" | "sumpf" | "sand";
export type PropId = "fels" | "kiste" | "fass";
export interface BattlePlace { ground: GroundId; props: PropId[]; dark: boolean }

const GROUNDS: [GroundId, RegExp][] = [
  ["holz", /tavern_(?!ext)|(combat|aftermath)_tavern|hut_interior|ship|longship|library|scriptorium|council|noble_hall|guard_house|infirmary|npc_(noble|merchant|mage|witch)/],
  ["schnee", /snow|frozen/],
  ["sumpf", /swamp|moor/],
  ["sand", /desert|coast|mountain_(pass|top)|harbor/],
  ["stein", /dungeon|cave|catacomb|mine|underground|sewers|crypt|prison|dwarf|temple|throne|city|alley|town|gate|lair|blacksmith|alchemist|bridge|monastery|market|npc_priest/],
];

/** Boden und Hindernisse passend zum Szenenbild. Ohne Treffer: Waldboden. */
export function placeFor(tag: string | null | undefined): BattlePlace {
  const t = tag ?? "";
  const ground = GROUNDS.find(([, re]) => re.test(t))?.[0] ?? "wald";
  const built = ground === "holz" || /city|alley|town_|market|harbor|blacksmith|village|farmstead|stable|courtyard|bandit|siege/.test(t);
  return { ground, props: built ? ["kiste", "fass"] : ["fels"], dark: /night|dungeon|cave|catacomb|mine|underground|sewers|crypt|prison|lair|camp_fire|burning/.test(t) };
}

/** Hindernisse. Die Startfelder beider Seiten bleiben frei (siehe Test). */
export const LAYOUTS: Cell[][] = [
  [{ x: 3, y: 1 }, { x: 2, y: 4 }, { x: 4, y: 3 }, { x: 5, y: 0 }],
  [{ x: 3, y: 0 }, { x: 3, y: 3 }, { x: 2, y: 5 }, { x: 4, y: 5 }],
  [{ x: 2, y: 1 }, { x: 4, y: 1 }, { x: 3, y: 4 }],
  [{ x: 3, y: 2 }, { x: 3, y: 5 }, { x: 5, y: 3 }, { x: 2, y: 0 }],
];
const FRONT: Cell[] = [{ x: 5, y: 2 }, { x: 4, y: 4 }, { x: 5, y: 1 }, { x: 5, y: 4 }, { x: 6, y: 5 }, { x: 6, y: 0 }];
const REAR: Cell[] = [{ x: 6, y: 1 }, { x: 6, y: 4 }, { x: 6, y: 3 }, { x: 6, y: 2 }, { x: 6, y: 0 }, { x: 6, y: 5 }];

// ── Gegner ───────────────────────────────────────────────────────

interface FoeKind { figure: string; name?: string; ranged?: boolean; leader?: boolean; coward?: boolean }

const KNOWN: Record<string, FoeKind> = {
  wegelagerer_anfuehrer: { figure: "anfuehrer", name: "der Anführer", leader: true },
  wegelagerer_armbrust: { figure: "schuetze", name: "der Schütze", ranged: true, coward: true },
  wegelagerer_stab: { figure: "schlaeger", name: "der Schläger", coward: true },
  glatzkopf: { figure: "schlaeger", name: "der Glatzkopf" },
  bandit_revenant: { figure: "anfuehrer", name: "der Anführer", leader: true },
  sumpfwurm: { figure: "sumpfwurm", name: "der Sumpfwurm" },
  spiegelhueter: { figure: "spiegelhueter", name: "der Hüter" },
  spiegelhueter_zornig: { figure: "spiegelhueter", name: "der Hüter" },
  spiegelhueter_milde: { figure: "spiegelhueter", name: "der Hüter" },
  brem_npc: { figure: "brem", name: "Brem" },
  yelva_npc: { figure: "yelva", name: "Yelva", ranged: true },
};
/** Der Meister darf eigene Gegner erfinden; das Wort in der ID entscheidet. */
const BY_WORD: [RegExp, FoeKind][] = [
  [/wolf|w(oe|ö)lfe|hund/, { figure: "wolf" }],
  [/goblin/, { figure: "goblin", coward: true }],
  [/(^|_)or[ck]/, { figure: "ork" }],
  [/skelett|untot|zombie|ghul|mumie|wieder/, { figure: "untoter" }],
  [/wurm|schlange|egel/, { figure: "sumpfwurm" }],
  [/spinne|b(ae|ä)r(_|$)|ratte|eber|keiler|echse|drache|d(ae|ä)mon|geist|golem|troll|oger|vogel|harpyie|kr(ae|ä)he|katze|l(oe|ö)we/, { figure: "" }],
  [/wache|gardist|b(ue|ü)ttel|garde/, { figure: "stadtwache" }],
  [/s(oe|ö)ldner|krieger|ritter|veteran/, { figure: "soeldner" }],
];
/** Selbst erfundene Gegner einer englischen Runde. Nur ganze Wörter, damit deutsche Kennungen bleiben, was sie sind. */
const BY_ENGLISH_WORD: [Set<string>, FoeKind][] = ([
  ["wolf wolves dog dogs hound hounds", { figure: "wolf" }],
  ["orc orcs", { figure: "ork" }],
  ["skeleton skeletons undead ghoul ghouls mummy wight revenant corpse", { figure: "untoter" }],
  ["worm worms snake snakes serpent leech leeches", { figure: "sumpfwurm" }],
  ["spider spiders bear bears rat rats boar lizard dragon demon ghost spectre ogre bird harpy crow crows cat lion", { figure: "" }],
  ["guard guards guardsman watchman bailiff", { figure: "stadtwache" }],
  ["mercenary mercenaries soldier soldiers warrior warriors knight knights", { figure: "soeldner" }],
] as [string, FoeKind][]).map(([w, k]) => [new Set(w.split(" ")), k]);
const ENGLISH_TRAITS = {
  ranged: new Set("crossbow crossbowman bowman bow archer archers marksman slinger shooter".split(" ")),
  leader: new Set("leader captain boss chief chieftain".split(" ")),
  coward: new Set("robber robbers thief thieves thug thugs highwayman brigand brigands footpad".split(" ")),
};
const HUMAN = ["schlaeger2", "schlaeger"];

function kindOf(id: string, i: number): FoeKind {
  const known = KNOWN[id];
  if (known) return known;
  const words = id.split(/[_-]+/);
  const has = (trait: keyof typeof ENGLISH_TRAITS) => words.some((w) => ENGLISH_TRAITS[trait].has(w));
  const hit = BY_WORD.find(([re]) => re.test(id))?.[1] ?? BY_ENGLISH_WORD.find(([set]) => words.some((w) => set.has(w)))?.[1];
  const ranged = /armbrust|bogen|sch(ue|ü)tz|schleuder/.test(id) || has("ranged");
  const leader = /anf(ue|ü)hr|haupt|boss|h(ae|ä)uptling/.test(id) || has("leader");
  if (hit) return { ...hit, ranged, leader, coward: hit.coward && !leader };
  return { figure: ranged ? "schuetze" : leader ? "anfuehrer" : HUMAN[i % 2], ranged, leader, coward: (/r(ae|ä)uber|dieb|bandit|wegelager|schl(ae|ä)ger/.test(id) || has("coward")) && !leader };
}

const UMLAUTS: [RegExp, string][] = [
  [/fuehr/g, "führ"], [/schuetz/g, "schütz"], [/soeldn/g, "söldn"], [/raeub/g, "räub"], [/schlaeg/g, "schläg"], [/waecht/g, "wächt"],
  [/hueter/g, "hüter"], [/haeupt/g, "häupt"], [/woelf/g, "wölf"], [/baer\b/g, "bär"], [/daemon/g, "dämon"], [/moerder/g, "mörder"], [/kaempf/g, "kämpf"],
];
/** „goblin_haeuptling“ → „Goblin Häuptling“ */
const readable = (id: string, name: string, lang: DsaLang) => {
  let t = name === "Unbekannter Gegner" ? (lang === "en" ? "unknown opponent" : name) : id.replace(/#\d+$/, "").replace(/[_-]+/g, " ");
  for (const [re, to] of UMLAUTS) t = t.replace(re, to);
  t = t.replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  return lang === "en" ? `the ${t}` : t;
};

/** Schaden, den ein Hieb von `a` im Schnitt bei `t` anrichtet. */
function blow(a: Combatant, t: Combatant): number {
  const at = Math.min(19, Math.max(2, a.at + 3)) / 20;
  const pa = Math.min(17, Math.max(0, t.pa - 1)) / 20;
  return at * (1 - pa) * hurt(a.tpDice, a.tpBonus - t.rs);
}

/** Mittlerer Schaden nach Rüstung. Auch gegen dicke Rüstung kommt mindestens 1 durch. */
function hurt(dice: number, plus: number): number {
  if (dice < 1) return Math.max(1, plus);
  let sum = 0;
  for (let w = 1; w <= 6; w++) sum += dice === 1 ? Math.max(1, w + plus) : hurt(dice - 1, plus + w);
  return sum / 6;
}

export type FightLevel = "leicht" | "normal" | "schwer";
/** So viel seines Lebens soll der Held im Schnitt verlieren, wenn alles gewöhnlich läuft. */
const EVEN: Record<FightLevel, number> = { leicht: 0.3, normal: 0.5, schwer: 0.7 };
/** Höchstens so viel zäher werden einzelne schwache Gegner. */
const TOUGHEST: Record<FightLevel, number> = { leicht: 2, normal: 3, schwer: 4 };
/** 0 = jeder Kampf gleich schwer, 1 = gar nicht angepasst. */
const KEEP = 0.3;

/**
 * Passt die Gegner an die Gruppe an: Der Held soll weder durch jeden Kampf
 * spazieren noch chancenlos sein. Ein schwerer Kampf bleibt schwerer als ein
 * leichter. Gerechnet wird mit vollem Leben – Wunden sollen spürbar bleiben.
 */
export function tuneFoes(heroes: Combatant[], foes: Combatant[], level: FightLevel = "normal"): { le: number; at: number } {
  const hero = heroes.find((h) => h.id === "hero") ?? heroes[0];
  if (!hero || !foes.length) return { le: 1, at: 0 };
  let time = 0, loss = 0;
  const share = heroes.length > 1 ? 0.55 : 1;
  for (const f of [...foes].sort((a, b) => a.le - b.le)) {
    time += f.le / heroes.reduce((n, h) => n + blow(h, f), 0);
    loss += time * blow(f, hero) * share;
  }
  const danger = loss / hero.leMax;
  // Einer allein wird leicht umringt, viele zugleich drängen den Helden in die Ecke.
  const crowd = foes.length === 1 && heroes.length > 1 ? 1.5 : foes.length >= 5 ? 0.8 : foes.length === 2 ? 1.5 : 1;
  const change = crowd * (EVEN[level] / danger) ** (1 - KEEP);
  const at = Math.max(-4, Math.min(3, Math.round(12 * (Math.sqrt(change) - 1))));
  return { le: Math.max(0.45, Math.min(TOUGHEST[level], change / (1 + at / 12))), at };
}

// ── Held ─────────────────────────────────────────────────────────

/** Figuren gibt es je Klasse und Geschlecht. */
export function heroFigure(classId: string | undefined, geschlecht: string | null | undefined): string {
  return `${classId || "krieger"}-${String(geschlecht ?? "").toLowerCase().startsWith("w") ? "w" : "m"}`;
}

const POTION = /heil(trank|tr(ä|ae)nke|elixier)|healing (potion|draught|elixir)|potions? of healing/i;
export const potionsIn = (gear: HeroGear | null | undefined) =>
  (gear?.items ?? []).filter((i) => POTION.test(i.name)).reduce((n, i) => n + (i.count ?? 1), 0);
/** Getrunkene Heiltränke aus dem Gepäck nehmen. */
export function drinkFrom(gear: HeroGear, used: number): HeroGear {
  let g = gear;
  for (let i = 0; i < used; i++) {
    const it = g.items.find((x) => POTION.test(x.name));
    if (it) g = removeItem(g, `1 ${it.name}`);
  }
  return g;
}

const shoots = (weaponId: string | null | undefined, weapon: string) =>
  (weaponId ? WEAPONS[weaponId]?.kind === "schuss" : false) || /bogen|armbrust|schleuder|\b(long)?bow\b|crossbow|\bsling\b/i.test(weapon);

export interface AdventureFight {
  /** Beim Start des Abenteuers gewählt. */
  level?: FightLevel;
  heroes: Combatant[];
  foes: Combatant[];
  intent?: CombatIntent | null;
  geschlecht?: string | null;
  gear?: HeroGear | null;
  /** Offene Wunden aus früheren Kämpfen. */
  wounds?: number;
  talents?: Record<string, number>;
  flaws?: FlawId[];
  flawValues?: FlawValues;
  sceneTag?: string | null;
  /** Sprache des Abenteuers. */
  lang?: DsaLang;
}

export function createAdventureBattle(f: AdventureFight, rng: () => number = Math.random): BattleState {
  const lang = f.lang ?? "de";
  const rocks = LAYOUTS[Math.floor(rng() * LAYOUTS.length)];
  const units: BattleUnit[] = [];
  const base = f.heroes.find((h) => h.id === "hero");
  // Wer am Tisch angegriffen wird, kämpft nicht auf der eigenen Seite mit –
  // und der andere Gefährte schlägt sich dann nicht gegen den Freund.
  const betrayal = f.foes.some((x) => /^(brem|yelva)_npc/.test(x.id));
  if (base) {
    const ranged = shoots(f.gear?.weaponId, base.weapon);
    const behind = ranged || base.classId === "magier" || base.classId === "druide";
    units.push(placeUnit(base, { x: behind ? 0 : 1, y: 2 }, { figure: heroFigure(base.classId, f.geschlecht), ranged, potions: potionsIn(f.gear),
      wounds: f.wounds ?? 0, talents: f.talents,
      fear: fightFear(f.flaws ?? [], f.foes.map((x) => x.id), f.sceneTag) ?? undefined, hotHead: f.flaws?.includes("jaehzorn"), flawValues: f.flawValues,
    }));
  }
  if (!betrayal) {
    const yelva = f.heroes.find((h) => h.id === "yelva");
    const brem = f.heroes.find((h) => h.id === "brem");
    if (yelva) {
      const wish = f.intent?.yelvaSpellId ?? (f.intent?.yelva.blind ? "blitz_dich_find" : null);
      units.push(placeUnit({ ...yelva, name: "Yelva" }, { x: 0, y: 1 }, { figure: "yelva", ranged: true, firstSpell: wish && yelva.spells?.[wish] !== undefined ? wish : undefined }));
    }
    if (brem) units.push(placeUnit({ ...brem, name: "Brem" }, { x: f.intent?.brem.backline ? 0 : 1, y: 4 }, { figure: "brem" }));
  }
  const foes = f.foes.slice(0, 6);
  const tune = tuneFoes(units, foes, f.level);
  const total = new Map<string, number>();
  const kinds = foes.map((c, i) => kindOf(c.id.replace(/#\d+$/, ""), i));
  const ids = foes.map((c) => c.id.replace(/#\d+$/, ""));
  const names = foes.map((c, i) => kinds[i].name ? nameOf(lang, "foes", ids[i], kinds[i].name) : readable(c.id, c.name, lang));
  names.forEach((n) => total.set(n, (total.get(n) ?? 0) + 1));
  const twice = foes.length === 1 && units.length > 1;
  const seen = new Map<string, number>();
  const taken: Cell[] = [];
  let boss = false;
  foes.forEach((c, i) => {
    const k = kinds[i];
    let name = names[i];
    let figure = k.figure;
    const nr = (seen.get(name) ?? 0) + 1;
    seen.set(names[i], nr);
    // Zwei gleiche Schläger sehen verschieden aus; sonst zählen wir durch.
    const thug = ids[i] === "wegelagerer_stab";
    if (nr === 2 && thug) { name = nameOf(lang, "foes", "schlaeger2", "der Halsabschneider"); figure = "schlaeger2"; }
    else if ((total.get(name) ?? 0) > 1 && !(nr === 1 && thug)) name = `${plainName(name)} ${nr}`;
    const at = [...(k.ranged ? REAR : FRONT), ...FRONT, ...REAR].find((p) => !taken.some((t) => t.x === p.x && t.y === p.y) && !rocks.some((r) => r.x === p.x && r.y === p.y))!;
    taken.push(at);
    const leader = !!k.leader && !boss;
    if (leader) boss = true;
    const le = Math.max(6, Math.round(c.le * tune.le));
    units.push(placeUnit({ ...c, name, le, leMax: le, at: c.at + tune.at }, at, { figure, ranged: k.ranged, leader, coward: k.coward, twice }));
  });
  const s = createBattle(units, rocks, rng, lang);
  if (f.intent?.yelva.protect || f.intent?.brem.protect) s.groupOrder = "schutz";
  return s;
}

/** Leute lassen einen Verlierer leben; Tiere und Untote machen keine Beute. */
const TAKES_NONE = /wolf|hund|wurm|untot|skelett|zombie|ghul|spinne|b(ae|ä)r|ratte|spiegel|hound|wolves|worm|snake|skeleton|undead|ghoul|spider|(^|_)(bears?|rats?)(_|#|$)/;

export interface BattleOutcome {
  outcome: "victory" | "aborted" | "defeat_consequence";
  consequenceKind: ConsequenceKind | null;
  attrLowered: "MU" | "KL" | "CH" | "FF" | "GE" | "IN" | "KK" | null;
  heroLe: number;
  heroAe: number | null;
  /** Gefährten, die am Boden liegen. */
  fallen: string[];
  beaten: string[];
  escaped: string[];
  rounds: number;
  potionsUsed: number;
  /** Offene Wunden des Helden nach dem Kampf. */
  wounds: number;
  /** Geglückte eigene Ideen, in Worten. */
  deeds: string[];
}

export function outcomeOf(s: BattleState, potionsBefore: number, rng: () => number = Math.random): BattleOutcome {
  const hero = s.units.find((u) => u.id === "hero");
  const names = (side: string, ok: (u: BattleUnit) => boolean) =>
    s.units.filter((u) => u.id !== "hero" && u.side === side && ok(u)).map((u) => plainName(u.name));
  const outcome = s.phase === "victory" ? "victory" : s.phase === "aborted" ? "aborted" : "defeat_consequence";
  let kind: ConsequenceKind | null = null;
  if (outcome === "defeat_consequence") {
    const beasts = s.units.filter((u) => u.side === "foe").every((u) => TAKES_NONE.test(u.id));
    kind = beasts ? (rng() < 0.5 ? "wound" : "timeloss") : pickConsequence("balanced");
  }
  const attrs = ["KK", "GE", "IN", "MU", "KL", "CH", "FF"] as const;
  return {
    outcome, consequenceKind: kind,
    attrLowered: kind === "wound" ? attrs[Math.floor(rng() * attrs.length)] : null,
    heroLe: hero ? (outcome === "defeat_consequence" ? hero.le : Math.max(1, hero.le)) : 0,
    heroAe: hero && typeof hero.ae === "number" ? Math.max(0, hero.ae) : null,
    fallen: names("hero", (u) => u.le <= 0),
    beaten: names("foe", (u) => u.le <= 0),
    escaped: names("foe", (u) => u.le > 0 && !inPlay(u)),
    rounds: s.round,
    potionsUsed: Math.max(0, potionsBefore - (hero?.potions ?? 0)),
    // Drei Tage bei der Heilerin schließen alles; sonst bleibt nach einer Niederlage etwas zurück.
    wounds: kind === "timeloss" ? 0 : Math.max(outcome === "defeat_consequence" ? 1 : 0, hero?.wounds ?? 0),
    deeds: s.deeds.slice(-3),
  };
}

export const START_CELLS: Cell[] = [{ x: 0, y: 1 }, { x: 0, y: 2 }, { x: 1, y: 2 }, { x: 1, y: 4 }, { x: 0, y: FIELD_H - 2 }];
