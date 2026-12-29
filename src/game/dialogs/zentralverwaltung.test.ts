import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { closingLine } from "./zentralverwaltung";
import type { DisclosureMap, GameApi, KnowledgeFlag } from "../types";

function api(d: DisclosureMap): GameApi {
  return {
    hasKnowledge: (k: KnowledgeFlag) => k in d,
    getDisclosure: (k: KnowledgeFlag) => d[k] ?? null,
  } as unknown as GameApi;
}

describe("Sasses Schlusswort", () => {
  it("unterscheidet alles, einiges und nichts offengelegt", () => {
    assert.equal(
      closingLine(api({ collapse2615: "shared", e71Denial: "shared" })),
      "close1All",
    );
    assert.equal(
      closingLine(api({ collapse2615: "shared", e71Denial: "withheld" })),
      "close1",
    );
    assert.equal(
      closingLine(api({ collapse2615: "withheld", e71Denial: "withheld" })),
      "close1None",
    );
  });
});
