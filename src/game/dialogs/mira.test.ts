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

  const pick = (id: string, line: string, i: number, g: ReturnType<typeof game>) =>
    miraDialogs[id].lines[line].choices![i].action!(g.api);

  it("lässt sich um den Rechner bitten, bis er offen steht oder aufgebrochen wurde", () => {
    const g = game("metMira", "port2611Locked");
    assert.ok(g.offered().includes("miraAskTerminal"));
    for (const f of ["miraTerminalUnlocked", "miraConfrontedTrespass", "act2Started"])
      assert.ok(!game("metMira", "port2611Locked", f).offered().includes("miraAskTerminal"));
  });

  it("nimmt ein spätes Geständnis an, und es zählt noch in Akt II", () => {
    const g = game(
      "metMira",
      "act2Started",
      "miraEndSkeptical",
      "miraTerminalTrespass",
      "miraConfrontedTrespass",
    );
    assert.ok(g.offered().includes("miraConfess"));
    pick("miraConfess", "mco4", 0, g);
    assert.ok(!g.offered().includes("miraConfess"));
    assert.ok(g.f.has("miraEndNeutral") && !g.f.has("miraEndSkeptical"));
  });

  it("schließt wieder ab, wenn er den Strang abdreht, ohne am Rechner gewesen zu sein", () => {
    const g = game("heatingStrang46Raised", "miraFlatOpen");
    pick("strang46", "st1", 0, g);
    assert.ok(!g.f.has("miraFlatOpen") && !g.f.has("heatingStrang46Raised"));
    const h = game("heatingStrang46Raised", "miraFlatOpen", "miraTerminalTrespass");
    pick("strang46", "st1", 0, h);
    assert.ok(h.f.has("miraFlatOpen"), "sonst käme er nicht mehr an den Code");
  });

  it("erzählt von ihrem Vater nur, wem sie vertraut", () => {
    for (const id of ["mrs6b", "mrs7b", "mrs8b"])
      assert.deepEqual(miraDialogs.miraRepairScene.lines[id].requires, ["miraTrustEarned"]);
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
