import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import {
  capStoredMessages,
  countMasterTurns,
  readAdventureLog,
  readGroupSummary,
  stripEndMarker,
  writeGroupSummary,
} from "./adventureLog";
import { DSA_CLASSES } from "./classes";
import { readHeroSheet } from "./heroSheet";
import { parseMasterTurn, type StoredTurn } from "./llmAdventure";
import { summarizeOlderHalf } from "./summarize.server";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
const answer = (content: string, status = 200) => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status })) as unknown as typeof fetch;
};
const turn = (i: number): StoredTurn[] => [
  { role: "user", content: `u${i}` },
  { role: "assistant", content: `a${i}` },
];

describe("Verlauf eines Abenteuers", () => {
  test("Wenden zählen über Zusammenfassungen hinweg weiter, nichts geht verloren", async () => {
    answer("- Ort: Turm");
    let messages: StoredTurn[] = [];
    let log = readAdventureLog({}, messages, "");
    let summary = "";
    for (let i = 0; i < 80; i++) {
      assert.equal(countMasterTurns(log, messages), i);
      const [u, a] = turn(i);
      const open = [...messages.slice(log.summarized), u];
      const r = await summarizeOlderHalf("k", summary, open, 40);
      summary = r.summary;
      log = { ...log, summarized: log.summarized + r.folded };
      assert.ok(open.length - r.folded <= 40);
      ({ log, messages } = capStoredMessages(log, [...messages, u, a]));
    }
    assert.equal(messages.length, 160);
    assert.equal(summary, "- Ort: Turm");
  });

  test("Ausfall oder leere Zusammenfassung verwirft nichts", async () => {
    const open = Array.from({ length: 41 }, (_, i) => turn(i)[0]);
    answer("", 200);
    assert.deepEqual(await summarizeOlderHalf("k", "alt", open, 40), { summary: "alt", folded: 0 });
    answer("neu", 500);
    assert.deepEqual(await summarizeOlderHalf("k", "alt", open, 40), { summary: "alt", folded: 0 });
  });

  test("alte Abenteuer ohne Buchführung gelten als fortgeschritten", () => {
    const msgs = turn(0);
    assert.equal(countMasterTurns(readAdventureLog({}, msgs, "- früher"), msgs), 21);
    assert.equal(countMasterTurns(readAdventureLog({}, msgs, ""), msgs), 1);
  });

  test("Kappen entfernt nur Zusammengefasstes und behält die Zahl der Wenden", () => {
    const msgs = Array.from({ length: 20 }, (_, i) => turn(i)).flat();
    const r = capStoredMessages({ summarized: 10, turnOffset: 0 }, msgs, 20);
    assert.equal(r.messages.length, 30);
    assert.deepEqual(r.log, { summarized: 0, turnOffset: 5 });
    assert.equal(countMasterTurns(r.log, r.messages), 20);
  });

  test("Gruppen-Zusammenfassung trägt ihren Stand mit sich", () => {
    assert.deepEqual(readGroupSummary(""), { text: "", upTo: -1, lang: "de" });
    assert.deepEqual(readGroupSummary(writeGroupSummary("- a\n- b", 57)), { text: "- a\n- b", upTo: 57, lang: "de" });
  });
});

test("zu frühes Ende verschwindet auch mitten in der Zeile", () => {
  for (const sep of [" ", "\n"]) {
    const out = stripEndMarker(`[TJARK] Der Turm fällt.${sep}[END: victory]\n[BREM] Puh.`);
    assert.equal(parseMasterTurn(out).end, null);
    assert.equal(parseMasterTurn(out).lines.length, 2);
  }
});

test("Bogen aus dem Client: Unsinn fliegt raus", () => {
  const clean = (t: unknown, n: number) => (typeof t === "string" ? t.replace(/[[\]]/g, "").slice(0, n) : "");
  const r = readHeroSheet(
    { talents: { klettern: 99, "x y": 3 }, gear: { weaponId: "a b", armorId: "kettenhemd", items: [{ id: "x", name: "[END] Seil", count: 2 }, null] } },
    clean,
  );
  assert.deepEqual(r.talents, { klettern: 20 });
  assert.equal(r.spells, null);
  assert.deepEqual(r.gear, { weaponId: null, armorId: "kettenhemd", shieldId: null, items: [{ id: "x", name: "END Seil", count: 2 }] });
  assert.deepEqual(readHeroSheet(null, clean), { talents: null, spells: null, gear: null, flaws: undefined });
});

test("jede Klasse lässt sich mit 1W6+7 erwürfeln", () => {
  for (const c of DSA_CLASSES) for (const v of Object.values(c.min ?? {})) assert.ok(v <= 13);
});
