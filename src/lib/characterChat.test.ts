import { afterEach, describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { AI_MODEL_FALLBACK, AI_MODEL_MAIN } from "./aiModel";
import { askCharacter } from "./characterChat";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

type Reply = { status: number; content?: string } | "throw";

function mock(replies: Reply[]) {
  const sent: Array<Record<string, unknown>> = [];
  globalThis.fetch = (async (_url: unknown, init: { body: string }) => {
    sent.push(JSON.parse(init.body));
    const r = replies[sent.length - 1];
    if (r === "throw" || !r) throw new Error("Netz weg");
    return new Response(JSON.stringify({ choices: [{ message: { content: r.content ?? "" } }] }), {
      status: r.status,
    });
  }) as unknown as typeof fetch;
  return sent;
}

describe("askCharacter", () => {
  it("fragt nur das Haupt-Modell, solange es antwortet, und nur private Anbieter", async () => {
    const sent = mock([{ status: 200, content: "Moin." }]);
    const r = await askCharacter("k", { messages: [], max_tokens: 10 });
    assert.equal(r.ok, true);
    assert.deepEqual(
      sent.map((s) => s.model),
      [AI_MODEL_MAIN],
    );
    const provider = sent[0].provider as Record<string, unknown>;
    assert.equal(provider.zdr, true);
    assert.equal(provider.data_collection, "deny");
    assert.equal(sent[0].reasoning_effort, "none");
  });

  for (const [name, reply] of [
    ["Serverfehler", { status: 503 }],
    ["Überlast", { status: 429 }],
    ["leerer Antwort", { status: 200, content: " " }],
    ["Netzfehler", "throw"],
  ] as Array<[string, Reply]>) {
    it(`nimmt bei ${name} das Ersatz-Modell`, async () => {
      const sent = mock([reply, { status: 200, content: "Moin." }]);
      const r = await askCharacter("k", { messages: [] });
      assert.equal(r.ok, true);
      assert.deepEqual(
        sent.map((s) => s.model),
        [AI_MODEL_MAIN, AI_MODEL_FALLBACK],
      );
    });
  }

  it("versucht bei leerem Guthaben kein zweites Modell", async () => {
    const sent = mock([{ status: 402 }]);
    assert.deepEqual(await askCharacter("k", { messages: [] }), { ok: false, status: 402 });
    assert.equal(sent.length, 1);
  });
});
