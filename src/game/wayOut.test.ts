import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { findWayOut, leavesByBus } from "./wayOut";
import { scenes } from "./scenes";
import type { GameApi, SceneId } from "./types";

const open = { hasFlag: () => false, hasItem: () => false } as unknown as GameApi;

/** Aufzug: Die Etagenknöpfe sind die Ausgänge. Sonntag in der Laube: Das Ende läuft. */
const WITHOUT = ["elevator", "gartenSonntag"];

describe("Weg hinaus auf dem Handy", () => {
  for (const [id, scene] of Object.entries(scenes)) {
    it(`${id} hat genau einen`, () => {
      const marked = scene.hotspots.filter((h) => h.wayOut);
      assert.ok(marked.length <= 1);
      for (const h of marked) assert.equal(h.kind, "exit");
      const exits = scene.hotspots
        .filter((h) => h.kind === "exit")
        // Bedingungen prüft der Test nicht, nur ob der Ausgang bestimmt ist.
        .map((h) => ({ ...h, requires: undefined, hiddenWhen: undefined, visible: undefined }));
      const found = leavesByBus(id as SceneId) || !!findWayOut(exits, open);
      assert.equal(found, !WITHOUT.includes(id));
    });
  }
});
