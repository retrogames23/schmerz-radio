import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { evidenceGiven, evidenceResult, folderWaiting, openSheets, reportChoices, reportLines, SHEETS } from "./bericht";
import { zentralverwaltungDialogs } from "./zentralverwaltung";
import { apartmentAct1Scenes } from "../scenes/apartmentAct1";
import type { GameApi, StoryFlag } from "../types";

function api(flags: StoryFlag[] = [], items: string[] = []) {
  const f = new Set<string>(flags);
  const i = new Set<string>(items);
  return {
    hasFlag: (x: string) => f.has(x),
    setFlag: (x: string) => void f.add(x),
    hasItem: (x: string) => i.has(x),
    removeItem: (x: string) => void i.delete(x),
  } as unknown as GameApi;
}
const known: StoryFlag[] = ["walterBearing", "elsnerOrderTold", "gotWarnbrief", "heardZeroIsInfinity"];

describe("Entscheidung A: Bericht 28/1194", () => {
  it("braucht Ort und Person, sonst nichts", () => {
    for (let m = 0; m < 1 << SHEETS.length; m++) {
      const given = SHEETS.filter((_, n) => m & (1 << n)).map((s) => s.flag);
      const place = given.includes("sheetBearing");
      const person = given.includes("sheetOrder") || given.includes("sheetLetter");
      const want = place && person ? "solved" : place ? "place" : person ? "person" : "none";
      assert.equal(evidenceResult(api(given)), want);
      assert.ok(!evidenceGiven(api(given)));
      assert.equal(evidenceGiven(api([...given, "reportFiled"])), want === "solved");
    }
  });

  it("bietet nur Blätter an, die Layard hat und noch nicht abgegeben hat", () => {
    assert.equal(openSheets(api()).length, 0);
    const a = api(known, ["vorgangsstreifen5610"]);
    assert.equal(openSheets(a).length, 5);
    reportLines.t_strip.choices![0].action!(a);
    assert.ok(!a.hasItem("vorgangsstreifen5610"));
    assert.equal(openSheets(a).length, 4);
  });

  it("nimmt den Bericht auch ohne ein einziges Blatt an", () => {
    const a = api([], ["erhebungsmappe"]);
    a.setFlag("reportReceived");
    assert.equal(reportChoices(a)[0].next, "mStamped");
    const yes = reportLines.mAsk.choicesFn!(a)[0];
    assert.equal(yes.next, "end_none");
    yes.action!(a);
    assert.ok(a.hasFlag("reportFiled"));
    assert.equal(reportChoices(a).length, 0);
  });

  it("lässt nachreichen, bis der Fall gelöst ist", () => {
    const a = api([...known, "sheetBearing"], ["erhebungsmappe"]);
    reportLines.mAsk.choicesFn!(a)[0].action!(a);
    assert.equal(reportChoices(a)[0].next, "mMore");
    a.setFlag("sheetOrder");
    assert.ok(!reportLines.mHub.choicesFn!(a).some((c) => c.next === "mLater"));
    const yes = reportLines.mAsk.choicesFn!(a)[0];
    assert.equal(yes.next, "rest_solved");
    yes.action!(a);
    assert.equal(reportChoices(a).length, 0);
  });

  it("verweist nur auf vorhandene Zeilen", () => {
    const lines = zentralverwaltungDialogs.sasse5011.lines;
    const states = [
      [], ["sheetBearing"], ["sheetOrder"], ["sheetBearing", "sheetLetter"],
    ].flatMap((g) => [api(g as StoryFlag[]), api([...known, ...g] as StoryFlag[], ["vorgangsstreifen5610"])]);
    for (const l of Object.values(reportLines)) {
      const next = [l.next, ...(l.choices ?? []).map((c) => c.next), ...states.flatMap((s) => (l.choicesFn?.(s) ?? []).map((c) => c.next))];
      for (const n of next) if (n) assert.ok(lines[n], `${l.id} → ${n}`);
    }
  });

  it("zeigt die Mappe genau dann, wenn sie anklickbar ist", () => {
    const all: StoryFlag[] = ["act2Started", "zvsIntakeDone", "tookReportFolder"];
    const d = apartmentAct1Scenes.apartment.decals!.find((x) => x.id === "reportFolder")!;
    for (let m = 0; m < 8; m++) {
      const a = api(all.filter((_, n) => m & (1 << n)));
      const shown = d.requires!.every((f) => a.hasFlag(f)) && !d.hiddenWhen!.some((f) => a.hasFlag(f));
      assert.equal(shown, folderWaiting(a));
    }
  });
});
