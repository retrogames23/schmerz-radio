import test from "node:test";
import assert from "node:assert/strict";
import {
  active, advance, approach, createBattle, dist, FIELD_H, FIELD_W, heroCast, heroGuard, heroMove, heroPotion, heroStrike,
  inPlay, lineOfFire, odds, placeUnit, reachable, unitAt, type BattleUnit, type Cell,
} from "./battle";
import { createTrial, TRIAL_HEROES, type TrialHeroId } from "./battleTrial";
import type { Combatant } from "./combat";

function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const man = (id: string, side: "hero" | "foe", at: Cell, extra: Partial<BattleUnit> = {}) => ({
  ...placeUnit({ id, name: id, side, le: 30, leMax: 30, at: 10, pa: 10, tpDice: 1, tpBonus: 2, rs: 1, iniBase: 10, weapon: "Schwert" } as Combatant, at),
  ...extra,
});
/** Held am Zug, ohne dass vorher jemand gehandelt hat. */
function field(units: BattleUnit[], rocks: Cell[] = [], seed = 1) {
  const s = createBattle(units, rocks, seeded(seed));
  s.round = 1; s.order = units.map((u) => u.id); s.turn = 0;
  return s;
}

test("Bewegung: höchstens drei Schritte, nie auf Felsen oder besetzte Felder", () => {
  const s = createTrial("krieger", "schwer", seeded(3));
  s.order = ["hero"]; s.turn = 0;
  const h = active(s)!;
  const r = reachable(s, h);
  assert.ok(r.length > 5);
  for (const { cell, path } of r) {
    assert.ok(path.length >= 1 && path.length <= 3);
    assert.ok(cell.x >= 0 && cell.y >= 0 && cell.x < FIELD_W && cell.y < FIELD_H);
    assert.ok(!s.rocks.some((k) => k.x === cell.x && k.y === cell.y));
    assert.equal(unitAt(s, cell), null);
    let at: Cell = h;
    for (const c of path) { assert.equal(dist(at, c), 1); at = c; }
  }
});

test("Wer sich vom Gegner löst, bekommt genau einen Nachhieb; daneben bleiben ist frei", () => {
  const s = field([man("hero", "hero", { x: 2, y: 2 }), man("foe", "foe", { x: 3, y: 2 })]);
  const r = reachable(s, s.units[0]);
  assert.equal(r.find((x) => x.cell.x === 0 && x.cell.y === 2)!.risk, 1);
  assert.equal(r.find((x) => x.cell.x === 3 && x.cell.y === 3)!.risk, 0);
  const ev = heroMove(s, { x: 0, y: 2 });
  assert.equal(ev.filter((e) => e.kind === "strike" && e.actorId === "foe").length, 1);
  assert.equal(heroMove(s, { x: 0, y: 1 }).length, 0, "nur einmal gehen je Zug");
});

test("Schusslinie: Fels vor dem Ziel deckt, Fels dazwischen verdeckt", () => {
  const s = field([man("hero", "hero", { x: 0, y: 0 }, { ranged: true }), man("foe", "foe", { x: 5, y: 0 })], [{ x: 4, y: 0 }]);
  const [h, f] = s.units;
  assert.equal(lineOfFire(s, h, f), "deckung");
  const covered = odds(s, h, f, "angriff")!;
  s.rocks = [];
  assert.equal(covered.at, odds(s, h, f, "angriff")!.at - 4);
  s.rocks = [{ x: 2, y: 0 }];
  assert.equal(odds(s, h, f, "angriff"), null);
  s.rocks = [];
  assert.equal(odds(s, h, f, "finte"), null, "Finten nur im Nahkampf");
});

test("Von hinten, Deckung, offene Stellung und Bedrängnis ändern die Aussichten", () => {
  const s = field([man("hero", "hero", { x: 2, y: 2 }), man("foe", "foe", { x: 3, y: 2 })]);
  const [h, f] = s.units;
  const base = odds(s, h, f, "angriff")!;
  f.fx = 1; const back = odds(s, h, f, "angriff")!; f.fx = -1;
  assert.ok(back.at > base.at && back.pa < base.pa);
  f.guard = true; assert.ok(odds(s, h, f, "angriff")!.chance < base.chance); f.guard = false;
  f.open = true; assert.ok(odds(s, h, f, "angriff")!.chance > base.chance); f.open = false;
  f.parries = 1; assert.ok(odds(s, h, f, "angriff")!.chance > base.chance); f.parries = 0;
  // Jeder Angriff hat seinen Platz: Finte lohnt gegen gute Abwehr, sonst nicht.
  f.pa = 14; assert.ok(odds(s, h, f, "finte")!.chance > odds(s, h, f, "angriff")!.chance);
  f.pa = 4; assert.ok(odds(s, h, f, "finte")!.chance < odds(s, h, f, "angriff")!.chance);
});

test("Die angezeigte Chance stimmt mit den Würfeln überein", () => {
  for (const strike of ["angriff", "wucht", "finte"] as const) {
    let hits = 0;
    const N = 4000;
    const rng = seeded(11);
    let shown = 0;
    for (let i = 0; i < N; i++) {
      const s = field([man("hero", "hero", { x: 2, y: 2 }), man("foe", "foe", { x: 3, y: 2 })]);
      s.rng = rng;
      shown = odds(s, s.units[0], s.units[1], strike)!.chance;
      if (heroStrike(s, "foe", strike).some((e) => e.kind === "hit")) hits++;
    }
    assert.ok(Math.abs(hits / N - shown) < 0.035, `${strike}: ${hits / N} statt ${shown}`);
  }
});

test("Angriff aus der Ferne geht erst hin; nach dem Wuchtschlag steht man offen", () => {
  const s = field([man("hero", "hero", { x: 0, y: 2 }), man("foe", "foe", { x: 3, y: 2 })]);
  assert.ok(approach(s, s.units[0], s.units[1], "wucht"));
  const ev = heroStrike(s, "foe", "wucht");
  assert.equal(ev[0].kind, "move");
  assert.equal(dist(s.units[0], s.units[1]), 1);
  assert.equal(s.units[0].open, true);
  assert.equal(heroStrike(s, "foe", "angriff").length, 0, "nur eine Handlung je Zug");
});

test("Deckung, Heiltrank und Zauber verbrauchen die Handlung", () => {
  const a = field([man("hero", "hero", { x: 0, y: 0 }), man("foe", "foe", { x: 6, y: 5 })]);
  assert.equal(heroPotion(a).length, 0, "ohne Trank und unverletzt nichts");
  a.units[0].le = 10; a.units[0].potions = 1;
  heroPotion(a);
  assert.ok(a.units[0].le >= 14 && a.units[0].potions === 0);
  assert.equal(heroGuard(a).length, 0);
  const b = createTrial("magier", "normal", seeded(5));
  b.order = ["hero"]; b.turn = 0;
  const before = b.units[0].ae!;
  const foe = b.units.find((u) => u.side === "foe" && lineOfFire(b, b.units[0], u) !== "verdeckt")!;
  const ev = heroCast(b, "ignifaxius", foe.id);
  assert.ok(["spell", "spell-fail"].includes(ev[0].kind));
  assert.ok(b.units[0].ae! < before && b.units[0].acted);
  assert.doesNotMatch(ev[0].text, /auf der /);
});

test("Der Ablauf hält beim Helden an, und jeder Kampf endet", () => {
  for (const id of Object.keys(TRIAL_HEROES) as TrialHeroId[]) {
    const s = createTrial(id, "normal", seeded(7));
    advance(s);
    if (s.phase === "ongoing") assert.equal(active(s)?.id, "hero");
    for (let i = 0; i < 12; i++) {
      const k = createTrial(id, i % 2 ? "schwer" : "leicht", seeded(i + 20));
      const ev = advance(k, true);
      assert.notEqual(k.phase, "ongoing");
      assert.equal(ev.filter((e) => e.kind === "end").length, 1);
      const spots = k.units.filter(inPlay).map((u) => `${u.x},${u.y}`);
      assert.equal(new Set(spots).size, spots.length, "nie zwei Figuren auf einem Feld");
    }
  }
});

test("Texte: Artikel im richtigen Fall", () => {
  const s = createTrial("krieger", "schwer", seeded(9));
  for (const e of advance(s, true)) assert.doesNotMatch(e.text, /(trifft|verfehlt|auf) der /);
});
