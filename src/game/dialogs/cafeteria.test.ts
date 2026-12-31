import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { cafeteriaDialogs } from "./cafeteria";
import { kantinenverwaltung3603Scenes as rooms } from "../scenes/kantinenverwaltung3603";
import type { GameApi, StoryFlag } from "../types";

describe("Brust", () => {
  it("trainiert auch, wenn Layard die B3-Ration schon hat", () => {
    const flags = new Set<StoryFlag>(["knowsVossbeckPath", "gotB3Authorization", "gotB3Ration"]);
    const open = cafeteriaDialogs.cafeteriaBrust.lines.b0.choices!.filter(
      (c) =>
        (c.requires ?? []).every((f) => flags.has(f)) &&
        !(c.hiddenWhen ?? []).some((f) => flags.has(f)),
    );
    assert.ok(open.some((c) => c.text.includes("Trainingsfall")));
  });
});

describe("Vossbeck und die Vollmacht 4317", () => {
  it("nennt nach dem Duell den Weg über Aushang 7.1, einmal", () => {
    const flags = new Set<string>(["duelEndgameWon", "gotB3Authorization"]);
    const opened: string[] = [];
    const api = {
      hasFlag: (f: string) => flags.has(f),
      setFlag: (f: string) => void flags.add(f),
      hasItem: (id: string) => id === "formblatt17V",
      startDialog: (id: string) => void opened.push(id),
    } as unknown as GameApi;
    const spot = Object.values(rooms)[0].hotspots.find((h) => h.id === "vossbeckSpot")!;
    spot.onUse(api);
    cafeteriaDialogs.vossbeckVollmacht.onEnd!(api);
    assert.ok(flags.has("knowsAushangNotRevoked"));
    spot.onUse(api);
    assert.deepEqual(opened, ["vossbeckVollmacht", "cafeteriaVossbeck"]);
  });
});
