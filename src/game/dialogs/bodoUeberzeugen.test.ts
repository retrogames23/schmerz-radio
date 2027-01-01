import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { bodoDialogs } from "./bodo";
import { scenes } from "../scenes";
import type { DialogLine, GameApi } from "../types";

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

  // Ohne Aufzug kein Weg zu Mira, ohne Mira kein Telefon: Wer erst das tote
  // Telefon findet und dann den gesperrten Aufzug, muss Bodo noch losschicken können.
  it("bleibt auf Lotti ansprechbar, wenn das Telefon schon tot ist", () => {
    const flags = new Set(["metBodo", "knowsLotti", "elevatorMaintSeen", "elevatorMaintBlocked", "phoneBroken"]);
    const started: string[] = [];
    const api = {
      hasFlag: (f: string) => flags.has(f),
      setFlag: (f: string) => void flags.add(f),
      hasItem: () => false,
      startDialog: (id: string) => void started.push(id),
    } as unknown as GameApi;
    const talk = () =>
      scenes.apt2612.hotspots.find((h) => h.id === "bodoNpc")!.onUse(api);
    talk();
    talk();
    assert.deepEqual(started, ["bodoPhoneRefusal", "bodoConvinceLeave"]);
    flags.add("elevatorMaintCleared");
    talk();
    assert.equal(started.at(-1), "bodoPhoneRefusalShort");
  });
});
