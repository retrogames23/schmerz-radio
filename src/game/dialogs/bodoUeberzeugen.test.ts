import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { bodoDialogs } from "./bodo";
import type { DialogLine } from "../types";

const offered = (line: DialogLine, flags: string[]) =>
  line
    .choices!.filter(
      (c) =>
        (c.requires ?? []).every((f) => flags.includes(f)) &&
        !(c.hiddenWhen ?? []).some((f) => flags.includes(f)),
    )
    .map((c) => c.next);

describe("Bodo überzeugen", () => {
  const hub = bodoDialogs.bodoConvinceLeave!.lines.bcHub!;

  it("bietet nur an, was Layard gesehen hat", () => {
    assert.ok(!offered(hub, []).includes("bcBowl1"));
    assert.ok(!offered(hub, []).includes("bc5"));
    assert.ok(offered(hub, ["sawLottiHungry"]).includes("bcBowl1"));
    assert.ok(offered(hub, ["sawLottiCans"]).includes("bc5"));
  });

  it("lässt ihn erst gehen, wenn beides gesagt ist", () => {
    assert.ok(!offered(hub, ["toldBodoBowl"]).includes("bc6"));
    assert.ok(!offered(hub, ["toldBodoCans"]).includes("bc6"));
    assert.ok(offered(hub, ["toldBodoBowl", "toldBodoCans"]).includes("bc6"));
  });

  it("hat immer einen Ausgang", () => {
    assert.ok(hub.choices!.some((c) => c.endsDialog));
    const second = bodoDialogs.bodoConvinceLeave2!.lines.bd1!;
    assert.ok(second.choices!.some((c) => c.endsDialog));
    assert.ok(!offered(second, []).includes("bd2"));
    assert.ok(offered(second, ["sawLottiWater"]).includes("bd2"));
  });
});
