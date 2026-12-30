import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { blinkAt, createFigureMotion } from "./figureMotion";
import { mouthTrack } from "./speechMouth";
import { FIGURE_RIGS, MIRA_RIG, PET_RIGS, PHILIPPE_RIG } from "./rigs";

function seeded() {
  let s = 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

describe("Lebendige Figuren", () => {
  it("schließt den Mund bei Pausen, m/b/p und am Ende", () => {
    const t = mouthTrack("Am.");
    assert.ok(t.at(0).open > 0.9);
    assert.equal(t.at(0.2).open, 0);
    assert.equal(t.at(1).open, 0);
    assert.equal(mouthTrack("…").durationMs, 0);
    assert.equal(mouthTrack("[ Regie ]").durationMs, 0);
  });

  it("schätzt eine glaubhafte Sprechdauer", () => {
    const line = "Ich nehme auf, was Sie wissen — nicht, was Sie vermuten.";
    const perSecond = line.length / (mouthTrack(line).durationMs / 1000);
    assert.ok(perSecond > 9 && perSecond < 18, String(perSecond));
  });

  it("bleibt klein, schweigt ohne Text und blinzelt wie ein Mensch", () => {
    const step = createFigureMotion(seeded());
    let blinks = 0;
    let shut = false;
    let looksDown = 0;
    for (let ms = 0; ms < 120_000; ms += 33) {
      const p = step(33, { mouth: null, attentive: false });
      assert.equal(p.open, 0);
      assert.ok(Math.abs(p.headTurn) < 0.02 && Math.abs(p.headX) < 1 && p.headY < 2.3);
      assert.ok(p.lids >= 0 && p.lids <= 1);
      if (p.lids > 0.8 && !shut) blinks++;
      shut = p.lids > 0.8;
      if (p.gazeY > 1.5) looksDown++;
    }
    assert.ok(blinks > 15 && blinks < 70, String(blinks));
    assert.ok(looksDown > 0);
  });

  it("sieht im Gespräch nicht nach unten", () => {
    const step = createFigureMotion(seeded());
    for (let ms = 0; ms < 60_000; ms += 33)
      assert.ok(step(33, { mouth: null, attentive: true }).gazeY < 0.01);
  });

  it("öffnet die Augen nach jedem Lidschlag wieder ganz", () => {
    assert.equal(blinkAt(-1), 0);
    assert.equal(blinkAt(500), 0);
    assert.equal(blinkAt(84), 1);
  });

  it("hat Markierungen, die im gezeichneten Ausschnitt liegen", () => {
    for (const rig of [
      ...Object.values(FIGURE_RIGS),
      ...Object.values(PET_RIGS),
      PHILIPPE_RIG,
      MIRA_RIG,
    ]) {
      const { x, y, w, h } = rig.area;
      const points = [
        ...(rig.eyes ?? []).flatMap((e) => [e.left, e.right]),
        ...(rig.mouth ? [rig.mouth.left, rig.mouth.right] : []),
        rig.neck,
      ];
      for (const [px, py] of points) assert.ok(px > x && px < x + w && py > y && py < y + h);
      assert.ok(x >= 0 && y >= 0 && x + w <= rig.image[0] && y + h <= rig.image[1]);
      assert.ok(rig.chin < rig.throat && rig.throat < rig.body.still);
    }
  });
});
