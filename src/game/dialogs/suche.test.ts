import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { backToFriday } from "./samstag";
import { canConfrontSetsuko, doorKnown, SEARCH_CLUES, SEARCH_FLAGS, sucheDialogs } from "./suche";
import { hanneDialogs } from "./hanne";
import { getActiveHints } from "../hints";
import { scenes } from "../scenes";
import type { DialogChoice, GameApi, StoryFlag } from "../types";

function game(flags: StoryFlag[]) {
  const f = new Set<string>(flags);
  const items = new Set<string>();
  const log: string[] = [];
  const api = {
    hasFlag: (x: string) => f.has(x),
    setFlag: (x: string) => void f.add(x),
    clearFlag: (x: string) => void f.delete(x),
    markFriday: () => {},
    restoreFriday: () => false,
    hasItem: (x: string) => items.has(x),
    addItem: (x: { id: string }) => void items.add(x.id),
    removeItem: (x: string) => void items.delete(x),
    showText: (t: string[]) => void log.push(`text:${t.join(" ")}`),
    startDialog: (id: string) => void log.push(`dialog:${id}`),
    goTo: (id: string) => void log.push(`goto:${id}`),
    getMiraFloors: () => [],
    getPhilippeFloor: () => 3,
  } as unknown as GameApi;
  return { api, items, log, last: () => log[log.length - 1] };
}
type Game = ReturnType<typeof game>;
const klick = (g: Game, scene: string, spot: string) =>
  scenes[scene].hotspots.find((h) => h.id === spot)!.onUse(g.api);

/** Spielt einen Dialog wie das Spiel: überspringt Unsichtbares, wählt nach Text. */
function play(g: Game, id: string, pick: RegExp = /./): string[] {
  const t = sucheDialogs[id];
  const seen: string[] = [];
  t.onStart?.(g.api);
  let next: string | undefined = t.start;
  while (next) {
    const line = t.lines[next];
    const shown =
      (line.requires ?? []).every((x) => g.api.hasFlag(x)) &&
      !(line.hiddenWhen ?? []).some((x) => g.api.hasFlag(x));
    if (shown) {
      seen.push(line.id);
      assert.ok(seen.length < 60, `${id} dreht sich im Kreis`);
      if (line.choices) {
        const c: DialogChoice = line.choices.find((x) => pick.test(x.text)) ?? line.choices[0];
        c.action?.(g.api);
        next = c.endsDialog ? undefined : c.next;
        continue;
      }
      if (line.end) break;
    }
    next = line.next;
  }
  t.onEnd?.(g.api);
  return seen;
}

const base: StoryFlag[] = [
  "act2Started",
  "gotWarnbrief",
  "searchPursued",
  "act3Started",
  "act3LeftHome",
  "act3Shopped",
  "act3BagDelivered",
  "metBodo",
];

describe("Akt III: die Suche", () => {
  it("führt auf beiden Wegen zum Brief bis zu Setsukos Zusage, ohne Extras aus Akt I", () => {
    for (const way of [
      ["elsnerOrderTold", "metHanne"],
      ["heardZeroIsInfinity", "metSetsuko"],
    ]) {
      const g = game([...base, ...(way as StoryFlag[])]);
      klick(g, "corridor46", "door4603Look");
      assert.match(g.last()!, /Vorgangsnummer ist leer.*Eine Spur/);
      klick(g, "apt2612", "bodoNpc");
      assert.equal(g.last(), "dialog:bodoHeise");
      play(g, "bodoHeise");
      assert.match(g.last()!, /Zwei Spuren/);
      if (way.includes("elsnerOrderTold")) {
        assert.ok(!canConfrontSetsuko(g.api));
        const c = hanneDialogs.hanneHub.lines.hb.choicesFn!(g.api).find(
          (x) => /hundertzwanzig/.test(x.text),
        )!;
        c.action!(g.api);
        assert.ok(hanneDialogs.hanneHub.lines[c.next!]);
      }
      klick(g, "apt1102", "setsuko");
      assert.equal(g.last(), "dialog:setsukoSamstag");
      const seen = play(g, "setsukoSamstag", /4603|sehen/);
      // Genau eine der beiden Fassungen ihres Geständnisses.
      assert.equal(seen.filter((x) => x === "s4" || x === "s5").length, 1);
      assert.ok(g.api.hasFlag("act3SetsukoAdmitted"));
      klick(g, "corridor46", "door4603Look");
      assert.equal(g.last(), "dialog:studioTuer");
    }
  });

  it("braucht zwei Spuren, egal welche", () => {
    for (const a of SEARCH_CLUES)
      for (const b of SEARCH_CLUES) assert.equal(doorKnown(game([a, b]).api), a !== b, `${a} ${b}`);
  });

  it("gibt nichts zu, wenn Layard wieder geht", () => {
    const g = game([...base, "metSetsuko", "heardZeroIsInfinity", "act3ClueSeal", "act3ClueHeise"]);
    play(g, "setsukoSamstag", /nichts sagen/);
    assert.ok(!g.api.hasFlag("act3SetsukoAdmitted"));
    assert.ok(canConfrontSetsuko(g.api));
  });

  it("öffnet Zimmer 1536 erst nach dem Gespräch mit Dr. Okwu", () => {
    const g = game(base);
    klick(g, "corridor15", "door1536");
    assert.match(g.last()!, /Rücksprache/);
    klick(g, "room1532", "okwuTalk");
    assert.equal(g.last(), "dialog:okwuSamstag");
    // Ohne Elsner-Anruf weiß Layard nichts von hundertzwanzig Geräten.
    assert.ok(!play(g, "okwuSamstag").includes("o7"));
    assert.ok(g.items.has("okwuListe"));
    klick(g, "corridor15", "door1536");
    assert.equal(g.last(), "goto:room1536");
    klick(g, "room1536", "nachbar2615");
    play(g, "nachbar2615");
    klick(g, "room1536", "nachbar2615");
    assert.match(g.last()!, /Fahrgast/);
  });

  it("findet Bodo und den Keller am Samstag in jedem Zustand von Akt I", () => {
    const g = game([...base, "bodoLeftForB3", "heatingStrang46Raised"]);
    const bodo = scenes.apt2612.hotspots.find((h) => h.id === "bodoNpc")!;
    assert.ok(bodo.visible!(g.api));
    klick(g, "kellerE67", "heatingControl");
    assert.ok(g.api.hasFlag("act3ClueHeat"));
  });

  it("lässt alle in Ruhe, die nicht suchen", () => {
    const g = game(base.filter((x) => x !== "searchPursued"));
    for (const [s, h] of [
      ["corridor46", "door4603Look"],
      ["apt2612", "bodoNpc"],
      ["room1532", "okwuTalk"],
      ["apt1102", "setsuko"],
      ["kellerE67", "heatingControl"],
    ])
      klick(g, s, h);
    assert.ok(!SEARCH_FLAGS.some((f) => g.api.hasFlag(f)));
    assert.ok(!g.log.some((x) => Object.keys(sucheDialogs).includes(x.slice(7))));
  });

  it("gibt an jedem Punkt einen Tipp und räumt beim Zurückgehen auf", () => {
    const g = game([...base, "elsnerOrderTold"]);
    const ids = () => getActiveHints(g.api).map((q) => q.id);
    assert.ok(ids().includes("act3.door"));
    for (const f of SEARCH_FLAGS) {
      g.api.setFlag(f);
      assert.ok(
        ids().some((x) => x.startsWith("act3.")),
        f,
      );
    }
    assert.ok(ids().includes("act3.tonight"));
    g.items.add("okwuListe");
    backToFriday(g.api);
    assert.ok(!SEARCH_FLAGS.some((f) => g.api.hasFlag(f)) && !g.items.has("okwuListe"));
  });

  it("nennt den nächsten Schritt, auch wenn noch niemand verdächtig ist", () => {
    const at = (...more: StoryFlag[]) =>
      getActiveHints(game([...base, "act3ClueSeal", "act3ClueHeise", ...more]).api).map((q) => q.id);
    assert.ok(at().includes("act3.whoOpens"));
    assert.ok(at("elsnerOrderTold").includes("act3.money"));
    assert.ok(!at("elsnerOrderTold").includes("act3.whoOpens"));
    assert.ok(at("heardZeroIsInfinity").includes("act3.setsuko"));
    assert.ok(!at("heardZeroIsInfinity").includes("act3.whoOpens"));
  });

  it("verweist nur auf vorhandene Zeilen", () => {
    for (const t of Object.values(sucheDialogs))
      for (const line of Object.values(t.lines))
        for (const n of [line.next, ...(line.choices ?? []).map((c) => c.next)])
          if (n) assert.ok(t.lines[n], `${t.id}: ${n}`);
  });
});
