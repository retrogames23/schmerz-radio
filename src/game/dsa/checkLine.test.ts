import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { checkChance, parseCheckLine } from "./checkLine";
import { drainMasterNotes, queueMasterNote, requeueMasterNotes, rollTalentCheck } from "./pendingMasterNotes";
import { rollThreeD20Probe } from "./rules/probe";
import { TALENTS } from "./rules/talents";

const attrs = { MU: 13, KL: 13, CH: 13, FF: 13, GE: 13, IN: 13, KK: 13 };

describe("Probenzeile", () => {
  test("jede Talentprobe lässt sich für die Anzeige zerlegen", () => {
    for (const t of TALENTS) {
      for (const rolls of [[12, 7, 8], [1, 1, 20], [20, 20, 3]] as [number, number, number][]) {
        for (const mod of [-3, 0, 7]) {
          const r = rollTalentCheck(t.id, attrs, 2, mod, rolls);
          const p = parseCheckLine(r.line);
          assert.ok(p, r.line);
          assert.equal(p.label, t.name);
          assert.equal(p.outcome === "success", r.success);
          assert.deepEqual(p.dice.map((d) => d.roll), rolls);
        }
      }
    }
  });

  test("Eigenschaftsprobe und Unbekanntes", () => {
    const p = parseCheckLine("[PROBE] MU +3: 1W20=12 gegen 10 — misslungen");
    assert.deepEqual(p?.dice, [{ label: "MU", roll: 12, target: 10 }]);
    assert.equal(p?.outcome, "fail");
    assert.equal(parseCheckLine("Ich mache eine [PROBE]"), null);
    assert.equal(parseCheckLine("[PROBE] irgendwas"), null);
  });

  test("Erfolgschance folgt den Würfelregeln", () => {
    assert.equal(checkChance({ attr: "MU", label: "Mut", modifier: 0 }, attrs, 0).success, 65);
    assert.equal(checkChance({ attr: "MU", label: "Mut", modifier: 30 }, attrs, 0).success, 5);
    assert.equal(checkChance({ attr: "MU", label: "Mut", modifier: -30 }, attrs, 0).success, 95);
    const id = TALENTS[0].id;
    const c = (m: number, taw: number) => checkChance({ talentId: id, label: "", modifier: m }, attrs, taw).success;
    assert.ok(c(0, 0) > c(3, 0) && c(3, 0) > c(7, 0));
    assert.ok(c(0, 7) > c(0, 0));
    assert.ok(rollThreeD20Probe([13, 13, 13], 0, 0, [13, 13, 13]).success);
  });
});

test("nicht zugestellte Bogen-Notizen gehen nicht verloren", () => {
  queueMasterNote("Zieht das Schwert.");
  const sent = drainMasterNotes();
  assert.equal(drainMasterNotes(), "");
  requeueMasterNotes(sent);
  queueMasterNote("Wirft den Krug weg.");
  assert.equal(drainMasterNotes(), "[INVENTAR] Zieht das Schwert. Wirft den Krug weg.");
});
