import test from "node:test";
import assert from "node:assert/strict";
import { advance, createBattle, heroIdea, heroMove, heroPotion, heroStrike, ideaPlan, odds, placeUnit, woundAt, type BattleUnit, type Cell } from "./battle";
import { createAdventureBattle, outcomeOf } from "./battleSetup";
import { checkChance, giveIn, parseCheckLine, rollCheck } from "./checkLine";
import type { Combatant } from "./combat";
import { defaultFlaws, fightFear, FLAWS, pickFlaw, readFlaws } from "./flaws";
import { cleanIdea, guessIdea, IDEA_EFFECTS, ideaHints, readIdea, type Idea, type IdeaEffect } from "./ideas";
import { parseMasterTurn, resolveCheckTarget } from "./llmAdventure";
import { checkOutcomeNote } from "./difficulty";
import { upgradeToHero } from "./advancement";
import { buildDynamicMasterState } from "./llmMasterPrompt";
import { DSA_CLASSES } from "./classes";

/** Würfel in fester Folge; danach immer 11 auf dem W20. */
const dice = (...rolls: [number, number][]) => { let i = 0; return () => { const r = rolls[i++]; return r ? (r[0] - 0.5) / r[1] : 0.52; }; };
const ATTRS = { MU: 12, KL: 12, IN: 12, CH: 12, FF: 12, GE: 12, KK: 12 };
const man = (id: string, side: "hero" | "foe", at: Cell, extra: Partial<BattleUnit> = {}): BattleUnit => ({
  ...placeUnit({ id, name: id, side, le: 30, leMax: 30, at: 10, pa: 10, tpDice: 1, tpBonus: 2, rs: 1, iniBase: 10, weapon: "Schwert", attrs: ATTRS } as Combatant, at), ...extra,
});
const field = (units: BattleUnit[], rng: () => number, rocks: Cell[] = []) => {
  const s = createBattle(units, rocks, rng);
  s.round = 1; s.order = units.map((u) => u.id); s.turn = 0;
  return s;
};
const idea = (effect: IdeaEffect, attr = "KK"): Idea => ({ effect, check: { attr, label: attr, modifier: 0 }, text: "Versuch.", win: "Ja.", lose: "Nein." });
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

test("Schwerer Treffer reißt eine Wunde, die Angriff und Abwehr senkt; der Heiltrank schließt sie", () => {
  assert.equal(woundAt(30), 6);
  const hero = man("hero", "hero", { x: 2, y: 2 }, { tpBonus: 9, potions: 1 }), foe = man("foe", "foe", { x: 3, y: 2 });
  const s = field([hero, foe], dice([5, 20], [19, 20], [3, 6]));
  const before = odds(s, foe, hero, "angriff")!;
  heroStrike(s, "foe", "angriff");
  assert.equal(foe.le, 19);
  assert.equal(foe.wounds, 1);
  assert.equal(odds(s, foe, hero, "angriff")!.at, before.at - 1);
  const h = man("hero", "hero", { x: 2, y: 2 }, { potions: 1, wounds: 2 });
  heroPotion(field([h, man("foe", "foe", { x: 6, y: 5 })], dice()));
  assert.equal(h.wounds, 1, "auch bei vollem Leben trinkbar, wenn eine Wunde offen ist");
});

test("Leichte Treffer reißen keine Wunde, mehr als drei gibt es nicht", () => {
  const foe = man("foe", "foe", { x: 3, y: 2 });
  heroStrike(field([man("hero", "hero", { x: 2, y: 2 }), foe], dice([5, 20], [19, 20], [3, 6])), "foe", "angriff");
  assert.equal(foe.wounds, 0);
  const f3 = man("foe", "foe", { x: 3, y: 2 }, { wounds: 3 });
  heroStrike(field([man("hero", "hero", { x: 2, y: 2 }, { tpBonus: 9 }), f3], dice([5, 20], [19, 20], [3, 6])), "foe", "angriff");
  assert.equal(f3.wounds, 3);
});

test("Wunden kommen mit in den Kampf und gehen mit hinaus", () => {
  const h = { ...man("hero", "hero", { x: 0, y: 0 }) } as Combatant;
  const s = createAdventureBattle({ heroes: [h], foes: [{ ...h, id: "wolf#0", side: "foe" }], wounds: 2 });
  assert.equal(s.units[0].wounds, 2);
  s.phase = "victory";
  assert.equal(outcomeOf(s, 0).wounds, 2);
  s.units[0].wounds = 0; s.units[0].le = 0; s.phase = "defeat";
  for (let i = 0; i < 20; i++) { const o = outcomeOf(s, 0); assert.equal(o.wounds, o.consequenceKind === "timeloss" ? 0 : 1); }
});

test("Jede Wirkung einer eigenen Idee tut, was die Anzeige verspricht", () => {
  const go = (effect: IdeaEffect, foeX: Partial<BattleUnit> = {}, rng = dice([5, 20])) => {
    const hero = man("hero", "hero", { x: 2, y: 2 }, { le: 15, wounds: 1 }), mate = man("brem", "hero", { x: 2, y: 3 }), foe = man("foe", "foe", { x: 3, y: 2 }, foeX);
    const s = field([hero, mate, foe], rng);
    const ev = heroIdea(s, idea(effect), "foe");
    assert.ok(ev.some((e) => e.kind === "idea-win"), effect);
    assert.equal(hero.acted, true);
    assert.deepEqual(s.deeds, ["Versuch."]);
    return { s, hero, mate, foe };
  };
  for (const e of ["blenden", "umwerfen"] as const) {
    const { s, foe, hero } = go(e);
    assert.equal(foe.noAttack, true);
    const ev = advance(s);
    assert.ok(!ev.some((x) => x.actorId === "foe" && (x.kind === "strike" || x.kind === "shot") && x.view.every((v) => v.id !== "foe" || v.effect)), "greift nicht an, solange es wirkt");
    assert.ok(hero.le > 0);
  }
  assert.equal(go("ablenken").foe.paMod, -5);
  assert.equal(go("ablenken").foe.noAttack, false);
  assert.equal(go("einschuechtern").foe.atMod, -4);
  assert.equal(go("einschuechtern", { coward: true, le: 15 }).foe.outOfFight, "geflohen");
  const shoved = go("stossen").foe;
  assert.equal(shoved.x, 5); assert.ok(shoved.le < 30 && shoved.le >= 24);
  assert.ok(go("schaden").foe.le < 30);
  const d = go("verteidigen"); assert.equal(d.hero.guard, true); assert.equal(d.mate.paMod, 4);
  const v = go("versorgen"); assert.ok(v.hero.le > 15); assert.equal(v.hero.wounds, 0);
});

test("Misslungene Idee kostet nur die Handlung; knapp gelingt mit Nachteil", () => {
  const run = (roll: number) => { const hero = man("hero", "hero", { x: 2, y: 2 }), foe = man("foe", "foe", { x: 3, y: 2 }); const s = field([hero, foe], dice([roll, 20])); return { ev: heroIdea(s, idea("blenden"), "foe"), hero, foe, s }; };
  const bad = run(18);
  assert.ok(bad.ev.some((e) => e.kind === "idea-fail")); assert.ok(!bad.foe.noAttack); assert.equal(bad.hero.acted, true); assert.equal(bad.s.deeds.length, 0);
  const near = run(14);
  assert.ok(near.foe.noAttack); assert.equal(near.hero.open, true);
});

test("Derselbe Trick wird schwerer; Untote lassen sich kaum einschüchtern; Ferne und Verdecktes nennt der Grund", () => {
  const hero = man("hero", "hero", { x: 0, y: 2 }), foe = man("foe", "foe", { x: 6, y: 2 });
  const s = field([hero, foe], dice());
  const plan = (e: IdeaEffect) => ideaPlan(s, idea(e), "foe");
  const first = plan("einschuechtern");
  assert.ok(typeof first !== "string" && first.check.modifier === 0);
  s.tricks.einschuechtern = 1;
  const again = plan("einschuechtern");
  assert.ok(typeof again !== "string" && again.check.modifier === 3 && again.chance.success < 60);
  assert.match(String(plan("umwerfen")), /nicht nah genug/);
  foe.figure = "untoter"; s.tricks = {};
  const dead = plan("einschuechtern");
  assert.ok(typeof dead !== "string" && dead.check.modifier === 6);
  foe.x = 4;
  const walk = plan("umwerfen");
  assert.ok(typeof walk !== "string" && walk.go);
});

test("Wortliste: Die Vorschläge und übliche Sätze treffen die richtige Wirkung", () => {
  const is = (t: string, e: IdeaEffect) => assert.equal(guessIdea(t).effect, e, t);
  is("Ich werfe dem Gegner Erde in die Augen", "blenden");
  is("Ich rolle dem Gegner ein Fass vor die Füße", "umwerfen");
  is("Ich stelle dem Gegner ein Bein", "umwerfen");
  is("Ich kippe einen Tisch um und nehme dahinter Deckung", "verteidigen");
  is("Ich brülle den Gegner an, damit er den Mut verliert", "einschuechtern");
  is("Ich verbinde Brem", "versorgen");
  is("Ich kappe das Seil des Kronleuchters", "schaden");
  is("Ich schubse ihn gegen den Felsen", "stossen");
  is("Schau mal, hinter dir!", "ablenken");
  for (const g of ["wald", "stein", "holz", "schnee", "sumpf", "sand"] as const) {
    const h = ideaHints({ ground: g, props: g === "holz" ? ["kiste", "fass"] : ["fels"] }, null);
    assert.equal(guessIdea(h[0]).effect, "blenden"); assert.equal(new Set(h.map((x) => guessIdea(x).effect)).size, 3, g);
  }
});

test("Antwort des Meisters: nur feste Wirkungen, Stufen und bekannte Proben", () => {
  const ok = readIdea(cleanIdea({ moeglich: true, wirkung: "schaden", probe: "Klettern", stufe: "schwer", versuch: "A.", gelingt: "B.", misslingt: "C." }, clean), "Leuchter", clean);
  assert.ok(!("refused" in ok));
  assert.deepEqual([ok.effect, ok.check.talentId, ok.check.modifier, ok.win], ["schaden", "klettern", 3, "B."]);
  const odd = readIdea({ wirkung: "sofort_tot", probe: "Zaubern +99" }, "Ich werfe Sand in die Augen", clean);
  assert.ok(!("refused" in odd) && odd.effect === "blenden");
  const flaw = readIdea({ wirkung: "schaden", probe: "Goldgier", stufe: "-40" }, "x", clean);
  assert.ok(!("refused" in flaw) && !flaw.check.flawId && flaw.check.modifier >= -4);
  assert.deepEqual(readIdea({ moeglich: false, grund: "Drachen kommen nicht auf Zuruf." }, "Drache", clean), { refused: "Drachen kommen nicht auf Zuruf." });
  for (const junk of [null, 3, "x", []]) assert.ok(!("refused" in readIdea(junk, "Ich drohe", clean)));
  assert.ok(Object.hasOwn(IDEA_EFFECTS, guessIdea("").effect));
});

test("Schwächen: zwei je Held, ältere Helden bekommen die ihrer Klasse, die Wahl übersteht das Speichern", () => {
  for (const c of DSA_CLASSES) { const d = defaultFlaws(c.id); assert.equal(new Set(d).size, 2); assert.deepEqual(readFlaws(d), d); }
  assert.deepEqual(pickFlaw(["goldgier", "neugier"], "jaehzorn"), ["neugier", "jaehzorn"]);
  assert.equal(readFlaws(["goldgier", "goldgier"]), undefined);
  assert.equal(readFlaws("goldgier"), undefined);
  const base = { name: "A", className: "K", classId: "krieger", attrs: ATTRS, le: 20, leMax: 30, ae: 12, aeMax: 30, rerolled: false };
  const h = upgradeToHero({ ...base, flaws: ["goldgier", "neugier"], wounds: 2 })!;
  assert.deepEqual([h.flaws, h.wounds, h.aeMax], [["goldgier", "neugier"], 2, 30]);
  assert.equal(upgradeToHero(base)!.flaws, undefined);
});

test("Schwäche als Probe: Marker, Wurf, Anzeige und Regie passen zusammen", () => {
  for (const f of FLAWS) assert.equal(resolveCheckTarget(f.name, 3)?.flawId, f.id);
  const turn = parseMasterTurn("[TJARK] Der Beutel liegt offen da.\n[CHECK: Goldgier | normal | Der Wirt sieht es]\n[WUNDE: -1]");
  assert.deepEqual([turn.check?.flawId, turn.check?.stake, turn.woundDelta], ["goldgier", "Der Wirt sieht es", -1]);
  assert.equal(turn.lines.length, 1); assert.ok(!/\[/.test(turn.lines[0].text));
  const c = turn.check!;
  assert.deepEqual(checkChance(c, ATTRS, 0), { success: 65, near: 0 });
  const yes = rollCheck(c, ATTRS, 0, [8, 1, 1]), no = rollCheck(c, ATTRS, 0, [7, 1, 1]);
  assert.equal(parseCheckLine(yes)?.outcome, "success"); assert.equal(parseCheckLine(no)?.outcome, "fail");
  assert.match(checkOutcomeNote(yes), /WIDERSTANDEN/);
  assert.ok(!/FREIWILLIG/.test(checkOutcomeNote(no)));
  assert.match(checkOutcomeNote(giveIn(c)), /FREIWILLIG/);
  assert.equal(parseCheckLine(giveIn(c))?.dice.length, 0);
});

test("Schwächen im Kampf: Angst zu Beginn, Jähzorn nach einer Wunde", () => {
  assert.equal(fightFear(["totenangst", "neugier"], ["skelett#0"], ""), "totenangst");
  assert.equal(fightFear(["raumangst", "neugier"], ["ork#0"], "dungeon_door"), "raumangst");
  assert.equal(fightFear(["totenangst", "aberglaube"], ["wolf#0"], "forest_path"), null);
  const hero = man("hero", "hero", { x: 0, y: 2 }, { fear: "totenangst" });
  const s = createBattle([hero, man("foe", "foe", { x: 6, y: 2 })], [], () => 0.1);
  const ev = advance(s);
  assert.ok(ev.some((e) => e.kind === "mood" && /Totenangst/.test(e.dice ?? "")));
  assert.equal(hero.atMod, -2);
  const rage = (roll: number) => {
    const hot = man("hero", "hero", { x: 3, y: 2 }, { hotHead: true });
    // Streuwerte der Zugwahl, Angriff 5, Abwehr 19, Schaden 3+10, dann der W20 der Schwäche.
    const t = field([man("foe", "foe", { x: 4, y: 2 }, { tpBonus: 10, moved: true }), hot], () => 0.5);
    let n = 0;
    const plan = [0.2, 0.95, 0.4, (roll - 0.5) / 20];
    t.turn = -1;
    t.rng = () => (t.units[0].fx === -1 && hitting ? plan[n++] ?? 0.5 : 0.5);
    let hitting = false;
    // Den Angriff direkt auslösen: Der Held löst sich, der Gegner schlägt nach.
    t.turn = 1; hitting = true;
    const seen = heroMove(t, { x: 0, y: 2 });
    return { hot, seen };
  };
  const wild = rage(7), calm = rage(8);
  assert.deepEqual([wild.hot.wounds, wild.hot.atMod, wild.hot.paMod], [1, 3, -4]);
  assert.equal(calm.hot.wounds, 1); assert.ok(!calm.hot.atMod);
  assert.ok(calm.seen.some((e) => e.kind === "mood"));
});

test("Der Meister kennt Rast, Wunden und Schwächen auch bei Helden ohne Magie", () => {
  const p = buildDynamicMasterState({ setting: "city", summary: "", offtopicStreak: 0, cooldown: false, flaws: ["goldgier", "neugier"],
    character: { name: "Alrik", className: "Krieger", classId: "krieger", attrs: ATTRS, le: 12, leMax: 30, ae: null, wounds: 2, rerolled: false } });
  assert.ok(!/JETZT FÄLLIG/.test(p));
  assert.match(p, /offene Wunden: 2/); assert.match(p, /ÜBERNACHTUNG/); assert.match(p, /\[WUNDE: -1\]/); assert.match(p, /Goldgier/);
});
