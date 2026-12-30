import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { searchDecided, warnbriefDialogs, warnbriefWaiting } from "./warnbrief";
import { apartmentAct1Scenes } from "../scenes/apartmentAct1";
import type { GameApi, StoryFlag } from "../types";

function api(...flags: StoryFlag[]) {
  const set = new Set<StoryFlag>(flags);
  return {
    set,
    hasFlag: (f: StoryFlag) => set.has(f),
    setFlag: (f: StoryFlag) => void set.add(f),
    clearFlag: (f: StoryFlag) => void set.delete(f),
  } as unknown as GameApi & { set: Set<StoryFlag> };
}
const late: StoryFlag[] = ["zvsIntakeDone", "walterBearing", "heardZeroIsInfinity"];

describe("Warnbrief", () => {
  it("kommt nach dem Anruf, ersatzweise nach Sasse", () => {
    assert.ok(!warnbriefWaiting(api("elsnerOrderTold")));
    assert.ok(!warnbriefWaiting(api("act2Started", "walterBearing", "heardZeroIsInfinity")));
    assert.ok(warnbriefWaiting(api("act2Started", "elsnerOrderTold")));
    assert.ok(warnbriefWaiting(api("act2Started", ...late)));
    assert.ok(!warnbriefWaiting(api("act2Started", "elsnerOrderTold", "gotWarnbrief")));
  });

  it("zeigt genau dann einen Umschlag, wenn er anklickbar ist", () => {
    const all: StoryFlag[] = ["act2Started", "elsnerOrderTold", "gotWarnbrief", ...late];
    for (let m = 0; m < 1 << all.length; m++) {
      const a = api(...all.filter((_, i) => m & (1 << i)));
      const shown = apartmentAct1Scenes.apartment.decals!.filter(
        (d) =>
          d.id.startsWith("letterFloor") &&
          (d.requires ?? []).every((f) => a.hasFlag(f)) &&
          !(d.hiddenWhen ?? []).some((f) => a.hasFlag(f)),
      ).length;
      assert.equal(shown, warnbriefWaiting(a) ? 1 : 0);
    }
  });

  it("hält immer nur eine Entscheidung", () => {
    const a = api();
    const [go, stop] = warnbriefDialogs.warnbriefAgain.lines.a2.choicesFn!(a);
    go.action!(a);
    stop.action!(a);
    assert.ok(searchDecided(a) && a.hasFlag("searchDropped") && !a.hasFlag("searchPursued"));
    go.action!(a);
    assert.ok(a.hasFlag("searchPursued") && !a.hasFlag("searchDropped"));
  });
});
