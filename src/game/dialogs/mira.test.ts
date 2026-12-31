import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import type { GameApi } from "../types";
import { miraDialogs } from "./mira";

function game(...flags: string[]) {
  const f = new Set(flags);
  const api = {
    hasFlag: (x: string) => f.has(x),
    setFlag: (x: string) => void f.add(x),
    clearFlag: (x: string) => void f.delete(x),
  } as unknown as GameApi;
  const offered = () =>
    miraDialogs.miraHub.lines.mhubChoices.choicesFn!(api).map((c) => c.nextDialog);
  return { api, f, offered };
}

describe("Mira", () => {
  it("fragt nach einer falschen Antwort noch einmal, sobald Layard gelesen hat", () => {
    const g = game("metMira", "tookFlyer", "miraTrustWithheld");
    assert.ok(!g.offered().includes("miraTrustRetry"));
    g.f.add("sawResonanzAushang");
    assert.ok(g.offered().includes("miraTrustRetry"));
    const { lines } = miraDialogs.miraTrustRetry;
    lines.mtrGood.choices![0].action!(g.api);
    assert.ok(!g.f.has("miraTrustWithheld"));
    assert.ok(g.offered().includes("miraTrustProbe"));
    assert.ok(lines.mtpReveal2, "der Zettel mit der Adresse ist auch hier zu haben");
  });

  it("erzählt erst in Akt II von der Wand, und nur einmal", () => {
    const g = game("metMira");
    assert.ok(!g.offered().includes("miraWandbrummen"));
    g.f.add("act2Started");
    assert.ok(g.offered().includes("miraWandbrummen"));
    miraDialogs.miraWandbrummen.onEnd!(g.api);
    assert.ok(!g.offered().includes("miraWandbrummen"));
  });
});
