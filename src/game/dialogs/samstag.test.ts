import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { ACT3_FLAGS, backToFriday, samstagDialogs, saturdayBed } from "./samstag";
import { evening } from "./bericht";
import { gardenReachable } from "./garten";
import { warnbriefDialogs, warnbriefWaiting } from "./warnbrief";
import { getActiveHints } from "../hints";
import { scenes } from "../scenes";
import type { DialogTree, GameApi, StoryFlag } from "../types";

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
    startCutscene: (id: string) => void log.push(`cutscene:${id}`),
    goTo: (id: string) => void log.push(`goto:${id}`),
    getMiraFloors: () => [],
    getPhilippeFloor: () => 3,
  } as unknown as GameApi;
  return { api, items, log, last: () => log[log.length - 1] };
}
const klick = (g: ReturnType<typeof game>, scene: string, spot: string) =>
  scenes[scene].hotspots.find((h) => h.id === spot)!.onUse(g.api);

const friday: StoryFlag[] = [
  "act2Started",
  "act2LetterPickedUp",
  "zvsIntakeDone",
  "reportFiled",
  "metPhilippe",
];
const evidence: StoryFlag[] = ["sheetBearing", "sheetOrder"];

/** Spielt den Samstag über die echten Klickflächen bis vor das Bett. */
function playSaturday(g: ReturnType<typeof game>) {
  evening(g.api);
  assert.equal(g.last(), "dialog:act3Sleep");
  samstagDialogs.act3Sleep.lines.s1.choices![0].action!(g.api);
  assert.equal(g.last(), "cutscene:act3Morning");
  klick(g, "apartment", "bed");
  assert.match(g.last()!, /Brotfach/);
  klick(g, "apartment", "door");
  assert.equal(g.last(), "dialog:act3Leave");
  samstagDialogs.act3Leave.lines.l3.choices![0].action!(g.api);
  assert.equal(g.last(), "goto:hallway");
  klick(g, "konbiniE67", "konbiniKroll");
  assert.equal(g.last(), "dialog:krollSamstag");
  samstagDialogs.krollSamstag.onEnd!(g.api);
  klick(g, "corridor46", "door4601Enter");
  assert.equal(g.last(), "dialog:miraSamstag");
  samstagDialogs.miraSamstag.onEnd!(g.api);
  assert.ok(!g.items.has("miraEinkauf"));
}

describe("Akt III: der Samstag", () => {
  it("führt aus jeder Lage von Akt II zum richtigen Ausgang", () => {
    for (const given of [[], ["sheetBearing"], ["sheetOrder"], evidence] as StoryFlag[][])
      for (const b of [
        [],
        ["gotWarnbrief"],
        ["gotWarnbrief", "searchDropped"],
        ["gotWarnbrief", "searchPursued"],
      ] as StoryFlag[][])
        // Alte Spielstände bringen `sawContentEnd` schon mit.
        for (const old of [[], ["sawContentEnd"]] as unknown as StoryFlag[][]) {
          const g = game([...friday, ...given, ...b, ...old]);
          playSaturday(g);
          saturdayBed(g.api);
          if (b.includes("searchPursued")) assert.match(g.last()!, /Im Liegen/);
          else
            assert.equal(
              g.last(),
              `cutscene:${given.length === 2 ? "act3Summons" : "act3Ending4"}`,
            );
        }
  });

  it("lässt die Entscheidung bis zum Hinausgehen offen", () => {
    const choices = (g: ReturnType<typeof game>) =>
      warnbriefDialogs.warnbriefAgain.lines.a2.choicesFn!(g.api).length;
    const g = game([...friday, "gotWarnbrief", "act3Started"]);
    assert.equal(choices(g), 3);
    g.api.setFlag("act3LeftHome");
    assert.equal(choices(g), 1);
    g.api.setFlag("searchPursued");
    assert.equal(choices(g), 1);
  });

  it("schließt am Samstag die Ämter und bringt keinen Brief mehr", () => {
    const g = game([...friday, "act3Started", "elsnerOrderTold", "zvsSentTo5011", "enteredZvs"]);
    assert.ok(!warnbriefWaiting(g.api));
    klick(g, "zvsExterior", "zvsPortal");
    klick(g, "corridor36", "verwaltungDoor");
    assert.ok(!g.log.some((l) => l.startsWith("goto:")));
  });

  it("hat an jedem Punkt des Tages genau einen Tipp zur Hauptsache", () => {
    const g = game([...friday]);
    const main = () =>
      getActiveHints(g.api)
        .filter((q) => /^act[23]\./.test(q.id))
        .map((q) => q.id);
    assert.ok(main().includes("act2.evening"));
    for (const [flag, id] of [
      ["act3Started", "act3.shopping"],
      ["act3Shopped", "act3.bag"],
      ["act3BagDelivered", "act3.evening"],
    ] as [StoryFlag, string][]) {
      g.api.setFlag(flag);
      assert.deepEqual(main(), [id]);
    }
  });

  it("stellt den Freitagabend vollständig wieder her", () => {
    const g = game([...friday, "gotWarnbrief", ...ACT3_FLAGS]);
    backToFriday(g.api);
    assert.ok(!ACT3_FLAGS.some((f) => g.api.hasFlag(f)));
    playSaturday(g);
  });

  it("nimmt den gemerkten Stand, wenn es einen gibt", () => {
    const g = game(friday);
    let marked: boolean | undefined;
    g.api.markFriday = () => void (marked = g.api.hasFlag("act3Started"));
    g.api.restoreFriday = () => true;
    playSaturday(g);
    assert.equal(marked, false, "gemerkt wird vor dem ersten Samstagsmerker");
    backToFriday(g.api);
    assert.ok(!g.log.includes("goto:apartment"), "kein zusätzliches Aufräumen");
  });

  it("begrüßt auch in älteren Spielständen wieder wie beim ersten Mal", () => {
    const g = game([...friday, "act3Started", "ralfAct3Greeted", "detlefAct3Greeted"]);
    backToFriday(g.api);
    assert.ok(!g.api.hasFlag("ralfAct3Greeted") && !g.api.hasFlag("detlefAct3Greeted"));
  });

  it("gibt nach Ende 4 den Weg in die Gärten wieder frei", () => {
    const g = game(friday);
    playSaturday(g);
    g.api.setFlag("act3Ending4Seen");
    g.api.setFlag("gardenMet");
    assert.ok(!gardenReachable(g.api));
    backToFriday(g.api);
    playSaturday(g);
    g.api.setFlag("gardenMet");
    assert.ok(gardenReachable(g.api));
  });

  it("gibt ihn auch in Spielständen frei, die vor der Korrektur zurückgekehrt sind", () => {
    const g = game([...friday, "act3Ending4Seen"]);
    playSaturday(g);
    g.api.setFlag("gardenMet");
    assert.ok(gardenReachable(g.api));
  });

  it("verweist nur auf vorhandene Zeilen", () => {
    for (const t of Object.values(samstagDialogs) as DialogTree[])
      for (const l of Object.values(t.lines))
        for (const n of [l.next, ...(l.choices ?? []).map((c) => c.next)])
          if (n) assert.ok(t.lines[n], `${t.id}: ${n}`);
  });
});
