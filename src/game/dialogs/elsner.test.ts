import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { elsnerCallId, elsnerDialogs } from "./elsner";
import type { GameApi, StoryFlag } from "../types";

function api(...flags: StoryFlag[]) {
  const set = new Set<StoryFlag>(flags);
  return { set, hasFlag: (f: StoryFlag) => set.has(f), setFlag: (f: StoryFlag) => void set.add(f) } as unknown as GameApi & { set: Set<StoryFlag> };
}
const next = (a: GameApi) =>
  elsnerDialogs.elsnerCallBack.lines.hub.choicesFn!(a).map((c) => c.next);

describe("Anruf bei Elsner", () => {
  it("wählt das passende Gespräch", () => {
    assert.equal(elsnerCallId(api()), "elsnerCall");
    assert.equal(elsnerCallId(api("elsnerHungUp")), "elsnerCallRetry");
    assert.equal(elsnerCallId(api("elsnerHungUp", "elsnerReached")), "elsnerCallBack");
  });

  it("lässt nach dem Auflegen immer einen neuen Versuch zu", () => {
    const a = api();
    elsnerDialogs.elsnerCall.onEnd!(a);
    assert.equal(elsnerCallId(a), "elsnerCallRetry");
    assert.ok(elsnerDialogs.elsnerCallRetry.lines.e2.choices!.some((c) => c.next === "r1"));
  });

  it("verabschiedet sich erst, wenn die Bestellung erzählt ist", () => {
    assert.ok(next(api()).includes("n1") && !next(api()).includes("bye1"));
    assert.ok(next(api("elsnerOrderTold")).includes("bye1"));
  });

  it("spricht Funde nur an, wenn Layard sie kennt", () => {
    assert.ok(!next(api("elsnerOrderTold")).some((n) => n === "ramp1" || n === "gift1"));
    const n = next(api("elsnerOrderTold", "ralfToldDelivery", "askedKrollFundsache", "walterBearing"));
    for (const id of ["ramp1", "gift1", "v1Walter"]) assert.ok(n.includes(id));
  });

  it("hat keine Verweise ins Leere", () => {
    const all = api("elsnerOrderTold", "ralfToldDelivery", "sawGiveawayRadio");
    for (const tree of Object.values(elsnerDialogs))
      for (const l of Object.values(tree.lines))
        for (const n of [l.next, ...(l.choices ?? l.choicesFn?.(all) ?? []).map((c) => c.next)])
          if (n) assert.ok(tree.lines[n], `${tree.id}: ${n}`);
  });
});
