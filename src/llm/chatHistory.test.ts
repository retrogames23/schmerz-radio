import assert from "node:assert/strict";
import { test } from "node:test";
import { recentHistory } from "./chatHistory";

test("Ein langer oder kaputter Verlauf bricht das Gespräch nicht ab", () => {
  const long = Array.from({ length: 90 }, (_, i) => ({ role: "user", content: `n${i}` }));
  const kept = recentHistory(long);
  assert.equal(kept.length, 40);
  assert.equal(kept.at(-1)?.content, "n89");
  assert.deepEqual(recentHistory("x"), []);
  assert.deepEqual(recentHistory([null, { role: "system", content: "a" }, { role: "user" }]), []);
  assert.ok(recentHistory([{ role: "user", content: "a".repeat(9000) }])[0].content.length <= 2000);
});
