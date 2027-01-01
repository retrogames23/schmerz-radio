import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { DialogTree, StoryFlag } from "../types";
import { dialogs } from "./index";
import { getDialog } from "./lookup";
import { isDialogHub, visibleLineId } from "./hub";

const tree: DialogTree = {
  id: "t",
  start: "hub",
  lines: {
    hub: {
      id: "hub",
      speaker: "KOWALK",
      text: "Was wollen Sie wissen?",
      choices: [
        { text: "eins", next: "a" },
        { text: "zwei", next: "b" },
      ],
    },
    a: { id: "a", speaker: "KOWALK", text: "Eins.", next: "gate" },
    gate: { id: "gate", speaker: "KOWALK", text: "Nur einmal.", next: "hub", hiddenWhen: ["metMira"] },
    b: { id: "b", speaker: "KOWALK", text: "Zwei.", next: "hub" },
    solo: { id: "solo", speaker: "KOWALK", text: "?", choices: [{ text: "ja", next: "end" }] },
    vor: { id: "vor", speaker: "KOWALK", text: "Vorher.", next: "solo" },
    end: { id: "end", speaker: "KOWALK", text: "Ende.", end: true },
  },
};

describe("Verteiler im Gespräch", () => {
  test("Verteiler ist nur, wohin mehrere Antworten zurückführen", () => {
    assert.equal(isDialogHub(tree, "hub"), true);
    assert.equal(isDialogHub(tree, "solo"), false);
    assert.equal(isDialogHub(tree, "a"), false);
    assert.equal(isDialogHub(tree, "gibtEsNicht"), false);
  });

  test("ausgeblendete Zeilen werden übersprungen", () => {
    const has = (on: StoryFlag[]) => (f: StoryFlag) => on.includes(f);
    assert.equal(visibleLineId(tree, "gate", has([])), "gate");
    assert.equal(visibleLineId(tree, "gate", has(["metMira"])), "hub");
  });

  test("Kowalks Theke ist ein Verteiler", () => {
    assert.equal(isDialogHub(getDialog("cafeteriaKowalk")!, "k0"), true);
  });
});

describe("Dr. Okwu", () => {
  test("wer weiterfragt, bekommt die nächste Antwort im selben Gespräch", () => {
    const t = getDialog("okwu1")!;
    for (const [von, nach] of [["ok_handoff", "ok2a"], ["ok2_handoff", "ok3a"], ["ok3_handoff", "ok4a"]]) {
      assert.ok(!t.lines[von].end);
      assert.equal(t.lines[von].next, nach);
      assert.ok(t.lines[nach]);
    }
  });
});

describe("Alle Gespräche", () => {
  // Deckt auch Antworten ab, die erst zur Laufzeit gebaut werden (choicesFn).
  test("keine Antwort führt auf eine Zeile, die es nicht gibt", () => {
    for (const [id, t] of Object.entries(dialogs)) {
      assert.ok(t.lines[t.start], `${id}: Startzeile ${t.start}`);
      for (const line of Object.values(t.lines)) {
        const targets = [line.next, ...(line.choices ?? []).map((c) => c.next)];
        for (const m of String(line.choicesFn ?? "").matchAll(/next:\s*["'](\w+)["']/g)) {
          targets.push(m[1]);
        }
        for (const next of targets) {
          if (next) assert.ok(t.lines[next], `${id}.${line.id} → ${next}`);
        }
      }
    }
  });
});
