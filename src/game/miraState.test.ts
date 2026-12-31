import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { miraIsHome } from "./miraState";
import type { StoryFlag } from "./types";

const home = (...on: StoryFlag[]) => miraIsHome((f) => on.includes(f));

describe("Miras Aufenthaltsort", () => {
  test("ohne Zugang zur Wohnung steht sie im Korridor", () => {
    assert.equal(home(), false);
    assert.equal(home("metMira"), false);
  });
  test("mit Zugang ist sie zu Hause", () => {
    assert.equal(home("miraTrustEarned"), true);
    assert.equal(home("miraTerminalUnlocked"), true);
    assert.equal(home("phoneBroken"), true);
    assert.equal(home("phoneBroken", "phoneRepaired"), false);
  });
  test("in der Hitze wartet sie draußen, bis zur Aussprache oder zum nächsten Tag", () => {
    assert.equal(home("miraFlatOpen"), false);
    assert.equal(home("miraFlatOpen", "miraConfrontedTrespass"), true);
    assert.equal(home("miraFlatOpen", "act2Started"), true);
  });
});
