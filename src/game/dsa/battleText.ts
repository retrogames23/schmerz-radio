/**
 * Alle Sätze des Kampfs, je Sprache mit eigener Grammatik. Die Regeln in
 * battle.ts und combat.ts reichen nur Namen und Zahlen herein.
 */
import type { IdeaEffect } from "./ideas";
import type { DsaLang } from "./names";

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Ohne Zusatz in Klammern: „Yelva (Elfe)“ → „Yelva“. */
const short = (name: string) => name.replace(/\s*\(.*\)$/, "");
/** Name ohne Artikel, für Schilder und Listen. */
export const plainName = (name: string) => name.replace(/^(der|the) /, "");

export type StrikeWord = "zielen" | "schiessen" | "wucht" | "finte" | "angriff";
export type OddsNote = "fels" | "nah" | "hinten" | "deckung" | "offen" | "bedraengt";
export type EffectWord =
  | "geblendet" | "am Boden" | "abgelenkt" | "eingeschüchtert" | "gedeckt" | "umschlungen" | "Jähzorn" | "Angst";

/** Ergebnis eines geglückten Zaubers, in Zahlen. */
export interface SpellFacts {
  who: string;
  /** Anzeigename des Zaubers. */
  spell: string;
  own: boolean;
  foe: string;
  foeLe: number;
  foeLeMax: number;
  /** Verbrauchte und übrige Astralenergie. */
  spent: number;
  left: number;
  dice: number;
  /** Trefferpunkte vor und Schaden nach der Rüstung. */
  tp: number;
  damage: number;
  armor: number;
  armorLoss: number;
  rounds: number;
}
export type CombatSpellId =
  | "ignifaxius" | "fulminictus" | "blitz_dich_find" | "wurzelgriff" | "horriphobus" | "bannbaladin" | "armatrutz" | "axxeleratus";

interface BattleText {
  die: string;
  effects: Record<EffectWord, string>;
  /** Grund, aus dem eine Figur nicht mehr mitkämpft. */
  left: { geflohen: string; panik: string; bezaubert: string };
  notes: Record<OddsNote, string>;
  round(n: number): string;
  lost: string;
  won: string;
  hit(a: string, t: string, dmg: number, crit: boolean): string;
  falls(u: string): string;
  out(u: string): string;
  wound(u: string, n: number): string;
  flawDice(flaw: string, roll: number, value: number, u: string): string;
  calm(u: string, flaw: string, rage: boolean): string;
  mood(u: string, flaw: string, rage: boolean): string;
  swing(u: string, how: StrikeWord): string;
  freeHit(a: string, t: string): string;
  miss(a: string, t: string): string;
  parry(t: string, shot: boolean): string;
  attackDice(roll: number, goal: number): string;
  parryDice(roll: number, goal: number): string;
  damageDice(tp: number, rs: number): string;
  attrDice(attr: string, roll: number, goal: number): string;
  walk(u: string): string;
  guard(u: string): string;
  potion(u: string, heal: number, closed: boolean): string;
  healed(u: string, heal: number, closed: boolean): string;
  fled: string;
  blocked: string;
  runs(u: string): string;
  givesUp(u: string): string;
  ideaNo: { acted: string; noFriend: string; noFoe: string; far(t: string): string };
  exposed: string;
  crash: string;
  ideas: Record<IdeaEffect, { win: string; lose: string }>;
  refused: string;
  spellNotHere(who: string, spell: string, healing: boolean): string;
  spellOnAlready(who: string, spell: string): string;
  spellTooWeak(who: string, spell: string, cost: number): string;
  spellFails(f: Pick<SpellFacts, "who" | "spell" | "spent" | "left"> & { foe?: string; resist: number }): string;
  spells: Record<CombatSpellId, (f: SpellFacts) => string>;
}

// ── Deutsch ──────────────────────────────────────────────────────

/** „der Schütze“ → „der Schützen“ */
const bend = (n: string) => short(n).replace(/^der (\S*e)$/, "der $1n");
/** „der Schütze“ → „den Schützen“ */
const acc = (n: string) => bend(n).replace(/^der /, "den ");
const von = (n: string) => `von ${bend(n)}`.replace(/^von der /, "vom ");
const energy = (f: { spent: number; left: number }) => `AsP −${f.spent} → ${f.left}`;
const school = (f: SpellFacts) => (f.own ? " (Hauszauber)" : "");
const closes = (closed: boolean) => (closed ? ", eine Wunde schließt sich" : "");

const de: BattleText = {
  die: "W",
  effects: {
    geblendet: "geblendet", "am Boden": "am Boden", abgelenkt: "abgelenkt", eingeschüchtert: "eingeschüchtert",
    gedeckt: "gedeckt", umschlungen: "umschlungen", Jähzorn: "Jähzorn", Angst: "Angst",
  },
  left: { geflohen: "geflohen", panik: "flieht in Panik", bezaubert: "bezaubert" },
  notes: {
    fels: "Fels gibt Deckung", nah: "zu nah zum Schießen", hinten: "von hinten",
    deckung: "in Deckung gegangen", offen: "steht offen da", bedraengt: "schon bedrängt",
  },
  round: (n) => `Runde ${n}`,
  lost: "Dir wird schwarz vor Augen. Der Kampf ist verloren.",
  won: "Dann ist es still. Der Kampf ist gewonnen.",
  hit: (a, t, dmg, crit) => `${crit ? "Ein Meisterhieb! " : ""}${cap(short(a))} trifft ${acc(t)} für ${dmg}.`,
  falls: (u) => `${cap(short(u))} geht zu Boden.`,
  out: (u) => `${cap(short(u))} ist aus dem Kampf.`,
  wound: (u, n) => `Der Treffer reißt eine Wunde: ${cap(short(u))} kämpft schlechter (Angriff und Abwehr −${n}).`,
  flawDice: (flaw, roll, value, u) => `${flaw}: W20 ${roll}, bis ${value} gibt ${short(u)} nach`,
  calm: (u, flaw, rage) => rage ? `${cap(short(u))} beißt die Zähne zusammen und bleibt ruhig.` : `${flaw} regt sich, aber ${short(u)} reißt sich zusammen.`,
  mood: (u, flaw, rage) => rage
    ? `Der Jähzorn packt ${short(u)}: Angriff +3, Abwehr −4 bis zum Ende der nächsten Runde.`
    : `${flaw} packt ${short(u)}: Angriff und Abwehr −2 bis zum Ende der nächsten Runde.`,
  swing: (u, how) => `${cap(short(u))} ${{ zielen: "zielt genau und schießt", schiessen: "schießt", wucht: "holt weit aus", finte: "täuscht an", angriff: "greift an" }[how]}.`,
  freeHit: (a, t) => `${cap(short(a))} schlägt nach, als ${short(t)} sich löst!`,
  miss: (a, t) => `${cap(short(a))} verfehlt ${acc(t)}.`,
  parry: (t, shot) => `${cap(short(t))} ${shot ? "weicht aus" : "wehrt ab"}.`,
  attackDice: (roll, goal) => `Angriff ${roll} gegen ${goal}`,
  parryDice: (roll, goal) => `Abwehr ${roll} gegen ${goal}`,
  damageDice: (tp, rs) => `${tp} Schaden − ${rs} Rüstung`,
  attrDice: (attr, roll, goal) => `${attr} ${roll} gegen ${goal}`,
  walk: (u) => `${cap(short(u))} rückt vor.`,
  guard: (u) => `${cap(short(u))} geht in Deckung.`,
  potion: (u, heal, closed) => `${cap(short(u))} trinkt einen Heiltrank: ${heal} Leben zurück${closes(closed)}.`,
  healed: (u, heal, closed) => `${cap(short(u))} bekommt ${heal} Leben zurück${closes(closed)}.`,
  fled: "Ihr löst euch und rennt, bis euch niemand mehr folgt.",
  blocked: "Der Weg ist versperrt. Ihr kommt nicht weg.",
  runs: (u) => `${cap(short(u))} wirft einen Blick auf die anderen und rennt davon.`,
  givesUp: (u) => `${cap(short(u))} hat genug und rennt davon.`,
  ideaNo: {
    acted: "Du hast in diesem Zug schon gehandelt.",
    noFriend: "Niemand in deiner Nähe braucht Hilfe.",
    noFoe: "Wähle zuerst einen Gegner.",
    far: (t) => `Du kommst nicht nah genug an ${acc(t)} heran.`,
  },
  exposed: "Dabei stehst du kurz offen da.",
  crash: "Der Aufprall ist hart!",
  ideas: {
    blenden: { win: "Volltreffer, mitten in die Augen!", lose: "Es geht daneben." },
    umwerfen: { win: "Dein Gegner verliert den Halt und stürzt.", lose: "Dein Gegner bleibt auf den Beinen." },
    stossen: { win: "Dein Gegner taumelt zurück.", lose: "Dein Gegner stemmt sich dagegen." },
    schaden: { win: "Es kracht, und dein Gegner steckt mittendrin.", lose: "Es kracht, aber dein Gegner war schneller." },
    einschuechtern: { win: "Dein Gegner wird bleich.", lose: "Dein Gegner lässt sich nichts anmerken." },
    ablenken: { win: "Dein Gegner sieht für einen Moment weg.", lose: "Dein Gegner fällt nicht darauf herein." },
    verteidigen: { win: "Ihr rückt zusammen und seid gut gedeckt.", lose: "Es bleibt eine Lücke." },
    versorgen: { win: "Der Verband sitzt.", lose: "Der Verband rutscht wieder ab." },
  },
  refused: "Das geht hier nicht.",
  spellNotHere: (who, spell, healing) => healing
    ? `${who} kann ${spell} nicht im Kampfgetümmel wirken — der Spruch braucht eine volle Spielrunde Ruhe. Nach dem Kampf ist Zeit dafür.`
    : `${spell} hat im Kampfgetümmel keine unmittelbare Wirkung — ${who} lässt es bleiben.`,
  spellOnAlready: (who, spell) => `${spell} liegt bereits auf ${who}.`,
  spellTooWeak: (who, spell, cost) => `${who} hat zu wenig Astralenergie für ${spell} (mind. ${cost} AsP).`,
  spellFails: (f) => `${f.who} wirkt ${f.spell}${f.foe ? ` auf ${acc(f.foe)}` : ""} — die Probe misslingt${f.resist ? ` (MR +${f.resist})` : ""}. ${energy(f)}.`,
  spells: {
    ignifaxius: (f) => `${f.who} wirkt ${f.spell}${school(f)} — ${f.dice}W6 = ${f.tp} TP auf ${acc(f.foe)}, ${f.damage} SP nach RS ${f.armor}${f.armorLoss ? `, Rüstung schmilzt (RS −${f.armorLoss})` : ""}. ${energy(f)}. ${cap(f.foe)}: ${f.foeLe}/${f.foeLeMax} LE.`,
    fulminictus: (f) => `${f.who} wirkt ${f.spell}${school(f)} — ${f.damage} SP durchdringen jede Rüstung ${von(f.foe)}. ${energy(f)}. ${cap(f.foe)}: ${f.foeLe}/${f.foeLeMax} LE.`,
    blitz_dich_find: (f) => `${f.who} wirkt ${f.spell}${school(f)} — ${f.foe} ist ${f.rounds} KR geblendet (AT/PA −5). ${energy(f)}.`,
    wurzelgriff: (f) => `${f.who} wirkt ${f.spell}${school(f)} — Wurzeln halten ${acc(f.foe)} ${f.rounds} KR fest (kein Angriff, PA −4). ${energy(f)}.`,
    horriphobus: (f) => `${f.who} wirkt ${f.spell}${school(f)} — ${f.foe} flieht schreiend und ist aus dem Kampf. ${energy(f)}.`,
    bannbaladin: (f) => `${f.who} wirkt ${f.spell}${school(f)} — ${f.foe} hält ${f.who} für den besten Freund und senkt die Waffe. Kampf für ihn vorbei. ${energy(f)}.`,
    armatrutz: (f) => `${f.who} wirkt ${f.spell}${school(f)} — unsichtbare Rüstung, RS +${f.armorLoss} (jetzt ${f.armor}) für diesen Kampf. ${energy(f)}.`,
    axxeleratus: (f) => `${f.who} wirkt ${f.spell}${school(f)} — doppelt so schnell, AT und PA +2 für den Rest des Kampfes. ${energy(f)}.`,
  },
};

// ── Englisch ─────────────────────────────────────────────────────

/** Der Name mitten im Satz. */
const mid = short;
const top = (n: string) => cap(short(n));
/** „the Thug“ → „the Thug's“, „Brem“ → „Brem's“ */
const ownedBy = (n: string) => `${mid(n)}${/s$/i.test(mid(n)) ? "’" : "’s"}`;
const life = (n: number) => `${n} life`;
const roundsOf = (n: number) => (n === 1 ? "1 round" : `${n} rounds`);
const arcane = (f: { spent: number; left: number }) => `AE −${f.spent} → ${f.left}`;
const home = (f: SpellFacts) => (f.own ? " (own tradition)" : "");
const mends = (closed: boolean) => (closed ? ", and a wound closes" : "");

const en: BattleText = {
  die: "D",
  effects: {
    geblendet: "blinded", "am Boden": "on the ground", abgelenkt: "distracted", eingeschüchtert: "intimidated",
    gedeckt: "covered", umschlungen: "entangled", Jähzorn: "short temper", Angst: "fear",
  },
  left: { geflohen: "fled", panik: "fleeing in panic", bezaubert: "enchanted" },
  notes: {
    fels: "a rock gives cover", nah: "too close to shoot", hinten: "from behind",
    deckung: "has taken cover", offen: "is exposed", bedraengt: "already hard pressed",
  },
  round: (n) => `Round ${n}`,
  lost: "Everything goes black. The fight is lost.",
  won: "Then it is quiet. The fight is won.",
  hit: (a, t, dmg, crit) => `${crit ? "A masterstroke! " : ""}${top(a)} hits ${mid(t)} for ${dmg}.`,
  falls: (u) => `${top(u)} goes down.`,
  out: (u) => `${top(u)} is out of the fight.`,
  wound: (u, n) => `The blow opens a wound: ${mid(u)} fights worse now (attack and defence −${n}).`,
  flawDice: (flaw, roll, value, u) => `${flaw}: D20 ${roll}, ${mid(u)} gives in on ${value} or less`,
  calm: (u, flaw, rage) => rage ? `${top(u)} grits their teeth and stays calm.` : `${flaw} stirs, but ${mid(u)} keeps control.`,
  mood: (u, flaw, rage) => rage
    ? `Rage takes hold of ${mid(u)}: attack +3, defence −4 until the end of the next round.`
    : `${flaw} takes hold of ${mid(u)}: attack and defence −2 until the end of the next round.`,
  swing: (u, how) => `${top(u)} ${{ zielen: "takes careful aim and shoots", schiessen: "shoots", wucht: "winds up for a heavy blow", finte: "feints", angriff: "attacks" }[how]}.`,
  freeHit: (a, t) => `${top(a)} strikes as ${mid(t)} breaks away!`,
  miss: (a, t) => `${top(a)} misses ${mid(t)}.`,
  parry: (t, shot) => `${top(t)} ${shot ? "dodges" : "parries"}.`,
  attackDice: (roll, goal) => `Attack ${roll} against ${goal}`,
  parryDice: (roll, goal) => `Defence ${roll} against ${goal}`,
  damageDice: (tp, rs) => `${tp} damage − ${rs} armour`,
  attrDice: (attr, roll, goal) => `${attr} ${roll} against ${goal}`,
  walk: (u) => `${top(u)} moves up.`,
  guard: (u) => `${top(u)} takes cover.`,
  potion: (u, heal, closed) => `${top(u)} drinks a healing potion: ${life(heal)} restored${mends(closed)}.`,
  healed: (u, heal, closed) => `${top(u)} gets ${life(heal)} back${mends(closed)}.`,
  fled: "You break away and run until nobody follows any more.",
  blocked: "The way is blocked. You cannot get away.",
  runs: (u) => `${top(u)} takes one look at the others and runs.`,
  givesUp: (u) => `${top(u)} has had enough and runs.`,
  ideaNo: {
    acted: "You have already acted this turn.",
    noFriend: "Nobody near you needs help.",
    noFoe: "Choose an opponent first.",
    far: (t) => `You cannot get close enough to ${mid(t)}.`,
  },
  exposed: "For a moment you stand exposed.",
  crash: "The impact is hard!",
  ideas: {
    blenden: { win: "A direct hit, right in the eyes!", lose: "It goes wide." },
    umwerfen: { win: "Your opponent loses their footing and falls.", lose: "Your opponent stays on their feet." },
    stossen: { win: "Your opponent staggers back.", lose: "Your opponent holds their ground." },
    schaden: { win: "There is a crash, and your opponent is right in the middle of it.", lose: "There is a crash, but your opponent was quicker." },
    einschuechtern: { win: "Your opponent turns pale.", lose: "Your opponent shows no sign of fear." },
    ablenken: { win: "Your opponent looks away for a moment.", lose: "Your opponent does not fall for it." },
    verteidigen: { win: "You close ranks and are well covered.", lose: "A gap remains." },
    versorgen: { win: "The bandage holds.", lose: "The bandage slips off again." },
  },
  refused: "That will not work here.",
  spellNotHere: (who, spell, healing) => healing
    ? `${who} cannot cast ${spell} in the thick of a fight: the spell needs quiet. There will be time afterwards.`
    : `${spell} has no direct effect in the thick of a fight, so ${who} leaves it.`,
  spellOnAlready: (who, spell) => `${spell} is already active on ${who}.`,
  spellTooWeak: (who, spell, cost) => `${who} has too little arcane energy for ${spell} (at least ${cost} AE).`,
  spellFails: (f) => `${f.who} casts ${f.spell}${f.foe ? ` at ${mid(f.foe)}` : ""}, and the check fails${f.resist ? ` (magic resistance +${f.resist})` : ""}. ${arcane(f)}.`,
  spells: {
    ignifaxius: (f) => `${f.who} casts ${f.spell}${home(f)}: ${f.dice}D6 = ${f.tp} at ${mid(f.foe)}, ${f.damage} damage after ${f.armor} armour${f.armorLoss ? `, and the armour melts (−${f.armorLoss})` : ""}. ${arcane(f)}. ${top(f.foe)}: ${f.foeLe}/${f.foeLeMax} life.`,
    fulminictus: (f) => `${f.who} casts ${f.spell}${home(f)}: ${f.damage} damage goes straight through ${ownedBy(f.foe)} armour. ${arcane(f)}. ${top(f.foe)}: ${f.foeLe}/${f.foeLeMax} life.`,
    blitz_dich_find: (f) => `${f.who} casts ${f.spell}${home(f)}: ${mid(f.foe)} is blinded for ${roundsOf(f.rounds)} (attack and defence −5). ${arcane(f)}.`,
    wurzelgriff: (f) => `${f.who} casts ${f.spell}${home(f)}: roots hold ${mid(f.foe)} for ${roundsOf(f.rounds)} (no attack, defence −4). ${arcane(f)}.`,
    horriphobus: (f) => `${f.who} casts ${f.spell}${home(f)}: ${mid(f.foe)} runs off screaming and is out of the fight. ${arcane(f)}.`,
    bannbaladin: (f) => `${f.who} casts ${f.spell}${home(f)}: ${mid(f.foe)} takes ${f.who} for a dear friend, lowers the weapon and is out of the fight. ${arcane(f)}.`,
    armatrutz: (f) => `${f.who} casts ${f.spell}${home(f)}: invisible armour, +${f.armorLoss} (now ${f.armor}) for this fight. ${arcane(f)}.`,
    axxeleratus: (f) => `${f.who} casts ${f.spell}${home(f)}: twice as fast, attack and defence +2 for the rest of the fight. ${arcane(f)}.`,
  },
};

const TEXTS: Record<DsaLang, BattleText> = { de, en };
export const battleText = (lang: DsaLang): BattleText => TEXTS[lang];
