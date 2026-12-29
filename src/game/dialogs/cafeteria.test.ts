import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { cafeteriaDialogs } from "./cafeteria";
import type { StoryFlag } from "../types";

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
