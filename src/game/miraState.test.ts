import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { improveMiraEndState, miraIsHome, miraMood } from "./miraState";
import type { GameApi, StoryFlag } from "./types";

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

describe("Miras Haltung", () => {
  const mood = (...on: StoryFlag[]) => miraMood((f) => on.includes(f));
  test("die Lüge wiegt schwerer als die Hilfe, das Geständnis hebt sie auf", () => {
    assert.equal(mood(), "neutral");
    assert.equal(mood("miraEvidenceDelivered"), "geholfen");
    assert.equal(mood("miraEvidenceDelivered", "miraConfrontedTrespass"), "belogen");
    assert.equal(mood("miraConfrontedTrespass", "miraTrespassAdmitted"), "gestanden");
  });
  test("späte Hilfe zählt, schlechter wird es nach Akt I nicht", () => {
    const run = (...on: StoryFlag[]) => {
      const f = new Set(on);
      improveMiraEndState({
        hasFlag: (x: StoryFlag) => f.has(x),
        setFlag: (x: StoryFlag) => void f.add(x),
        clearFlag: (x: StoryFlag) => void f.delete(x),
      } as unknown as GameApi);
      return f;
    };
    const late = run("act2Started", "miraEndSkeptical", "miraEvidenceDelivered");
    assert.ok(late.has("miraEndFriendly") && late.has("miraEndLate"));
    assert.ok(!late.has("miraEndSkeptical"));
    assert.ok(run("act2Started", "miraEndFriendly", "miraSystemic").has("miraEndFriendly"));
  });
});
