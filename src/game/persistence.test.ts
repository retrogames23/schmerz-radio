import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { restorePersisted } from "./persistence";
import type { SceneId } from "./types";

const known = (id: string): id is SceneId => id === "apartment" || id === "pub";

describe("Spielstand wiederherstellen", () => {
  it("übernimmt einen Stand nach dem Weg durch JSON", () => {
    const raw = JSON.parse(
      JSON.stringify({
        scene: "pub",
        flags: ["marvUnlocked"],
        knowledge: [],
        inventory: [{ id: "reichsmark", name: "Reichsmark", count: 2 }],
        resonance: 12,
        ending: false,
        savedAt: "2026-12-30T10:00:00Z",
        brustWinStreak: 2, // aus älteren Ständen, wird übergangen
        dsaSessionId: "abc",
        marvState: { empathyScore: 4, unlocked: true, oiled: false, messageCount: 3 },
      }),
    );
    const r = restorePersisted(raw, known);
    assert.ok(r);
    assert.equal(r.scene, "pub");
    assert.ok(r.flags.has("marvUnlocked"));
    assert.equal(r.inventory[0].count, 2);
    assert.equal(r.marvState.unlocked, true);
    assert.equal(r.dsaSessionId, "abc");
  });

  it("füllt alte Stände auf und fängt unbekannte Räume ab", () => {
    const r = restorePersisted({ scene: "wegGefallen", flags: ["learnedAttackTuerschild"] }, known);
    assert.ok(r);
    assert.equal(r.scene, "apartment");
    assert.ok(r.learnedParagraphs.has("c-sprechzeit"));
    assert.ok(!r.learnedParagraphs.has("c-vorgesetzte"));
    assert.ok(r.learnedParagraphs.size > 0);
    assert.ok(r.dsaSessionId);
  });

  it("trägt den gemerkten Freitagabend mit, und nur einen brauchbaren", () => {
    const friday = { scene: "apartment", flags: ["reportFiled"], inventory: [] };
    const state = (f: unknown) =>
      restorePersisted(JSON.parse(JSON.stringify({ scene: "pub", flags: [], friday: f })), known)!;
    const back = restorePersisted(state(friday).friday, known)!;
    assert.deepEqual([...back.flags], ["reportFiled"]);
    assert.equal(back.scene, "apartment");
    for (const bad of [null, undefined, "x", {}]) assert.equal(state(bad).friday, null);
  });

  it("lehnt Unbrauchbares ab", () => {
    for (const raw of [null, "x", {}, { scene: "pub" }]) {
      assert.equal(restorePersisted(raw, known), null);
    }
  });
});
