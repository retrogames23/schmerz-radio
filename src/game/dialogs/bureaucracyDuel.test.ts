import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { bureaucracyDuelDialogs } from "./bureaucracyDuel";
import type { DialogChoice, GameApi } from "../types";

const api = { hasFlag: () => false } as unknown as GameApi;

describe("Bürokratie-Duell", () => {
  it("bietet in der Angriffsrunde immer einen Treffer an", () => {
    let seen = 0;
    for (const tree of Object.values(bureaucracyDuelDialogs)) {
      const line = tree.lines.r3Intro;
      if (!line?.choicesFn) continue;
      seen++;
      for (let i = 0; i < 200; i++) {
        const own: DialogChoice[] = line.choicesFn(api).filter((c: DialogChoice) => !c.requires);
        assert.equal(own.length, 4);
        assert.equal(new Set(own.map((c) => c.text)).size, 4);
        assert.ok(
          own.some((c) => c.action),
          tree.id,
        );
      }
    }
    assert.ok(seen > 1);
  });
});
