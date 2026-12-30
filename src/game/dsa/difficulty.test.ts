import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { checkChance, parseCheckLine, rollCheck } from "./checkLine";
import { checkOutcomeNote, fairCheck } from "./difficulty";
import { parseMasterTurn } from "./llmAdventure";
import { TALENTS } from "./rules/talents";

const attrs = { MU: 12, KL: 12, CH: 12, FF: 12, GE: 12, IN: 12, KK: 12 };
const check = (s: string) => parseMasterTurn(`[TJARK] Los. [CHECK: ${s}]`).check;

describe("Schwierigkeitsstufen", () => {
  test("Stufe, Zahl und Einsatz werden erkannt", () => {
    for (const [s, mod] of [
      ["Klettern", 0], ["Klettern | schwer", 3], ["Klettern leicht", -4], ["Klettern (schwer)", 3],
      ["Klettern | sehr schwer", 6], ["Klettern +7", 6], ["Klettern +2", 3], ["Klettern −3", -4],
      ["Klettern | +12", 6], ["Klettern -1", 0], ["Klettern | Meisterlich", 6],
    ] as [string, number][]) {
      const c = check(s);
      assert.equal(c?.talentId, "klettern", s);
      assert.equal(c?.modifier, mod, s);
    }
    const c = check("Klettern | schwer | Die Wache hört dich");
    assert.equal(c?.modifier, 3);
    assert.equal(c?.stake, "Die Wache hört dich");
    assert.equal(check("GE | leicht")?.attr, "GE");
  });

  test("jedes Talent bleibt mit Stufe auffindbar", () => {
    for (const t of TALENTS) assert.equal(check(`${t.name} | schwer`)?.talentId, t.id, t.name);
  });

  test("der Marker verschwindet aus dem Erzähltext", () => {
    const p = parseMasterTurn("[TJARK] Die Mauer ist glatt.\n[CHECK: Klettern | schwer | Du fällst]");
    assert.equal(p.lines.map((l) => l.text).join(""), "Die Mauer ist glatt.");
  });

  test("Ungelerntes wird höchstens normal geprüft", () => {
    const c = check("Klettern | meisterlich")!;
    assert.equal(fairCheck(c, 0).modifier, 0);
    assert.equal(fairCheck(c, 3).modifier, 6);
    assert.equal(fairCheck(check("KK | schwer")!, 0).modifier, 3);
  });

  test("leicht ist mit Übung wirklich leicht, meisterlich bleibt schaffbar", () => {
    const at = (m: number, taw: number) => checkChance({ talentId: "klettern", label: "", modifier: m }, attrs, taw);
    assert.ok(at(-4, 4).success > 70);
    assert.ok(at(0, 4).success + at(0, 4).near > 60);
    assert.ok(at(6, 9).success > 30);
  });

  test("knapp daneben ist weder gelungen noch misslungen", () => {
    const c = check("Klettern")!;
    const near = rollCheck(c, attrs, 0, [15, 5, 5]);
    assert.match(near, /— knapp misslungen$/);
    assert.equal(parseCheckLine(near)?.outcome, "near");
    assert.match(rollCheck(c, attrs, 0, [16, 5, 5]), /— misslungen$/);
    assert.match(rollCheck(c, attrs, 0, [20, 20, 1]), /— misslungen$/);
    assert.match(rollCheck(check("GE")!, attrs, 0, [14, 0, 0]), /— knapp misslungen$/);
    assert.match(rollCheck(check("GE")!, attrs, 0, [20, 0, 0]), /— misslungen$/);
  });

  test("die Regie passt zum Ergebnis", () => {
    assert.equal(checkOutcomeNote("Ich gehe weiter"), "");
    assert.match(checkOutcomeNote(rollCheck(check("Klettern")!, attrs, 0, [15, 5, 5])), /- KNAPP/);
    assert.doesNotMatch(checkOutcomeNote(rollCheck(check("Klettern")!, attrs, 0, [15, 5, 5])), /- MISS/);
    assert.match(checkOutcomeNote(rollCheck(check("Klettern")!, attrs, 0, [20, 20, 5])), /DOPPEL-20/);
    assert.match(checkOutcomeNote(rollCheck(check("Klettern")!, attrs, 0, [1, 1, 5])), /DOPPEL-1:/);
  });
});
