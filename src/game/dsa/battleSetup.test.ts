import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { active, advance, dist, FIELD_H, FIELD_W, heroFlee, reachable } from "./battle";
import { createAdventureBattle, heroFigure, drinkFrom, LAYOUTS, outcomeOf, placeFor, potionsIn, START_CELLS, tuneFoes, type AdventureFight } from "./battleSetup";
import { companionCombatants, ENEMY_STATS, foeCombatantFromStat, heroCombatantFromCharacter } from "./combat";
import { parseCombatIntent } from "./combatIntent";
import { defaultGearFor } from "./gear";
import { fallbackEnemyStat } from "./llmAdventure";
import { upgradeToHero } from "./advancement";
import { DSA_SCENE_TAGS } from "./sceneImages";
import { DSA_CLASSES } from "./classes";
import type { DsaCharacterSummary } from "@/game/types";

function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function fight(classId: string, ids: string[], more: Partial<AdventureFight> = {}): AdventureFight {
  const ch: DsaCharacterSummary = { name: "Probe", className: classId, classId, attrs: { MU: 12, KL: 12, IN: 12, CH: 12, FF: 12, GE: 12, KK: 12 }, le: 30, leMax: 30, ae: classId === "magier" ? 30 : null, rerolled: false };
  const h = upgradeToHero(ch)!;
  return {
    heroes: [heroCombatantFromCharacter(ch, h), ...companionCombatants()],
    foes: ids.map((id, i) => foeCombatantFromStat(ENEMY_STATS[id] ?? fallbackEnemyStat(id), i)),
    gear: h.gear, geschlecht: "w", ...more,
  };
}

test("Aufstellung: jeder steht frei, auch bei sechs Gegnern, und jeder ist erreichbar", () => {
  for (const l of LAYOUTS) for (const c of START_CELLS) assert.ok(!l.some((r) => r.x === c.x && r.y === c.y));
  for (let seed = 1; seed <= 60; seed++) {
    const s = createAdventureBattle(fight("krieger", ["goblin", "goblin_schuetze", "ork", "wolf", "wolf", "raeuber_hauptmann"]), seeded(seed));
    const spots = [...s.units, ...s.rocks].map((c) => `${c.x},${c.y}`);
    assert.equal(new Set(spots).size, spots.length);
    for (const u of s.units) {
      assert.ok(u.x >= 0 && u.y >= 0 && u.x < FIELD_W && u.y < FIELD_H);
      assert.ok(reachable(s, u).length > 0, `${u.name} steckt fest`);
    }
    assert.ok(s.units.filter((u) => u.side === "foe").every((f) => s.units.filter((u) => u.side === "hero").every((h) => dist(f, h) > 1)));
  }
});

test("Jede Heldenklasse und jeder bekannte Gegner hat Figur und Porträt", () => {
  const s = (ids: string[]) => createAdventureBattle(fight("krieger", ids), seeded(1)).units.map((u) => u.figure);
  const figures = [
    ...DSA_CLASSES.flatMap((c) => [heroFigure(c.id, "m"), heroFigure(c.id, "w")]),
    ...s(["goblin", "ork", "wolf", "untoter", "soeldner", "stadtwache"]), ...s(["sumpfwurm"]), ...s(["spiegelhueter"]),
    ...s(["wegelagerer_anfuehrer", "wegelagerer_armbrust", "wegelagerer_stab", "wegelagerer_stab"]),
  ];
  for (const f of new Set(figures)) for (const file of [f, `kopf-${f}`])
    assert.ok(existsSync(new URL(`../../assets/dsa/kampf/${file}.webp`, import.meta.url)), file);
});

test("Jeder Kampf geht zu Ende, für jede Klasse", () => {
  let seed = 1;
  for (const c of DSA_CLASSES)
    for (const ids of [["sumpfwurm"], ["brem_npc"], ["maraskanischer_assassine", "wolf"], ["ork", "ork", "goblin", "goblin", "goblin"]]) {
      const s = createAdventureBattle(fight(c.id, ids), seeded(seed++));
      advance(s, true);
      assert.notEqual(s.phase, "ongoing", `${c.id} gegen ${ids}`);
    }
});

test("Gegner bekommen lesbare, unterscheidbare Namen und passendes Verhalten", () => {
  const s = createAdventureBattle(fight("krieger", ["wegelagerer_stab", "wegelagerer_stab", "wegelagerer_stab", "goblin_haeuptling", "goblin", "goblin"]), seeded(4));
  assert.deepEqual(s.units.filter((u) => u.side === "foe").map((u) => u.name), ["der Schläger", "der Halsabschneider", "Schläger 3", "Goblin Häuptling", "Goblin 1", "Goblin 2"]);
  assert.equal(s.units.filter((u) => u.leader).length, 1);
  const archer = createAdventureBattle(fight("elf", ["soeldner_bogenschuetze"]), seeded(4));
  assert.ok(archer.units.find((u) => u.id === "hero")!.ranged, "Elf mit Langbogen schießt");
  assert.ok(archer.units.find((u) => u.side === "foe")!.ranged);
});

test("Wer Brem angreift, hat ihn nicht zugleich auf seiner Seite", () => {
  const s = createAdventureBattle(fight("streuner", ["brem_npc"]), seeded(2));
  assert.deepEqual(s.units.map((u) => u.name), ["Probe", "Brem"]);
});

test("Ein Gegner allein handelt zweimal je Runde, sonst jeder einmal", () => {
  const one = createAdventureBattle(fight("krieger", ["sumpfwurm"]), seeded(5));
  advance(one);
  assert.equal(one.order.filter((id) => id.startsWith("sumpfwurm")).length, 2);
  const two = createAdventureBattle(fight("krieger", ["wolf", "wolf"]), seeded(5));
  advance(two);
  assert.equal(new Set(two.order).size, two.order.length);
});

test("Gegner richten sich nach der Gruppe, schwere bleiben aber schwerer", () => {
  const f = (c: string, ids: string[]) => { const x = fight(c, ids); return tuneFoes(x.heroes, x.foes); };
  const strong = f("krieger", ["ork", "ork", "ork"]), weak = f("magier", ["ork", "ork", "ork"]);
  assert.ok(strong.le > weak.le || strong.at > weak.at);
  const few = f("krieger", ["ork", "ork", "ork"]), many = f("krieger", ["ork", "ork", "ork", "ork"]);
  assert.ok(many.le * 4 > few.le * 3 * 0.75);
  // Verletzte Helden bekommen keine leichteren Gegner.
  const x = fight("krieger", ["ork"]);
  const hurt = x.heroes.map((h) => (h.id === "hero" ? { ...h, le: 5 } : h));
  assert.deepEqual(tuneFoes(hurt, x.foes), tuneFoes(x.heroes, x.foes));
});

test("Der gewählte Schwierigkeitsgrad macht jeden Kampf leichter oder schwerer und bleibt am Helden", () => {
  for (const ids of [["ork"], ["wolf", "wolf"], ["ork", "ork", "goblin"]]) {
    const x = fight("krieger", ids);
    const [a, b, c] = (["leicht", "normal", "schwer"] as const).map((l) => tuneFoes(x.heroes, x.foes, l)).map((t) => t.le * (12 + t.at));
    assert.ok(a < b && b < c, ids.join());
  }
  const h = upgradeToHero({ name: "P", className: "Krieger", classId: "krieger", attrs: {}, le: 30, leMax: 30, ae: null, rerolled: false })!;
  assert.equal(h.fightLevel, "normal");
  assert.equal(upgradeToHero(JSON.parse(JSON.stringify({ ...h, fightLevel: "schwer" })))!.fightLevel, "schwer");
});

test("Wünsche aus dem letzten Satz wirken im Kampf", () => {
  const intent = parseCombatIntent("Yelva, blende den Anführer! Brem, beschütze mich!", null);
  const s = createAdventureBattle(fight("krieger", ["wegelagerer_anfuehrer", "wegelagerer_stab"], { intent }), seeded(3));
  assert.equal(s.groupOrder, "schutz");
  const ev = advance(s, true);
  const own = ev.filter((e) => e.actorId === "yelva" && !["move", "effect"].includes(e.kind));
  assert.match(own[0].kind, /^spell/);
});

test("Flucht beendet den Kampf ohne Niederlage oder kostet den Zug", () => {
  let away = 0, stuck = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const s = createAdventureBattle(fight("streuner", ["wolf", "wolf"]), seeded(seed));
    advance(s);
    if (s.phase !== "ongoing") continue;
    assert.ok(heroFlee(s).length > 0);
    if (String(s.phase) === "aborted") { away++; assert.equal(outcomeOf(s, 0).outcome, "aborted"); }
    else if (String(s.phase) !== "defeat") { stuck++; assert.ok(active(s)!.acted && active(s)!.moved); assert.equal(heroFlee(s).length, 0); }
  }
  assert.ok(away > stuck && stuck > 0);
});

test("Ergebnis: Tiere nehmen niemanden gefangen; getrunkene Tränke fehlen danach", () => {
  const gear = { ...defaultGearFor("krieger"), items: [{ id: "heiltrank", name: "Heiltrank", count: 3 }, { id: "seil", name: "Seil" }] };
  assert.equal(potionsIn(gear), 3);
  const less = drinkFrom(gear, 2);
  assert.equal(potionsIn(less), 1);
  assert.equal(potionsIn(drinkFrom(gear, 3)), 0);
  assert.equal(less.items.length, 2);
  const s = createAdventureBattle(fight("krieger", ["wolf", "wolf"], { gear }), seeded(1));
  const hero = s.units[0];
  assert.equal(hero.potions, 3);
  hero.potions = 1; hero.le = 0; s.phase = "defeat";
  for (let i = 0; i < 30; i++) {
    const o = outcomeOf(s, 3, seeded(i));
    assert.ok(o.consequenceKind === "wound" || o.consequenceKind === "timeloss");
    assert.equal(o.consequenceKind === "wound", o.attrLowered !== null);
    assert.equal(o.potionsUsed, 2);
  }
});

test("Schauplätze: jede Szene hat einen Boden, Höhlen sind dunkel, Schenken aus Holz", () => {
  for (const t of DSA_SCENE_TAGS) assert.ok(placeFor(t).props.length > 0);
  assert.equal(placeFor("combat_tavern").ground, "holz");
  assert.equal(placeFor("snow_pass").ground, "schnee");
  assert.equal(placeFor("mountain_pass").ground, "sand");
  assert.equal(placeFor("mountain_cave").ground, "stein");
  assert.equal(placeFor("combat_dungeon").dark, true);
  assert.equal(placeFor(null).ground, "wald");
  assert.equal(placeFor("combat_forest").ground, "wald");
  assert.equal(placeFor("graveyard").ground, "wald");
});
