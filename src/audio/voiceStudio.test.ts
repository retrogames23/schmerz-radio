import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PROFILES } from "./voices";
import { recordLine, RUNNING_MS, type StudioDeps, type VoiceRow } from "./voiceStudio";

const line = {
  key: "k",
  speaker: "INSA",
  profile: PROFILES.INSA,
  spoken: "Guten Abend.",
  where: ["x"],
};
const sound = () =>
  new Response(new Uint8Array([1, 2, 3]), { headers: { "history-item-id": "h1" } });

function world(speech: () => Response | Promise<Response> = sound) {
  const w = {
    paid: 0,
    row: null as VoiceRow | null,
    file: false,
    now: 1_000_000_000_000,
    storageDown: false,
    storeFails: 0,
    dbDown: false,
    history: () => sound() as Response,
  };
  const deps: StudioDeps = {
    exists: async () => {
      if (w.storageDown) throw new Error("Speicher");
      return w.file;
    },
    store: async () => {
      if (w.storeFails-- > 0) throw new Error("Speicher");
      w.file = true;
    },
    row: async () => {
      if (w.dbDown) throw new Error("Datenbank");
      return w.row && { ...w.row };
    },
    insert: async (_l, status) => {
      if (w.row) return false;
      w.row = { status, history_id: null, claimed_at: new Date(w.now).toISOString() };
      return true;
    },
    take: async (_k, seen) => {
      if (w.row?.status !== seen.status || w.row.claimed_at !== seen.claimed_at) return false;
      w.row = { ...w.row, status: "laeuft", claimed_at: new Date(++w.now).toISOString() };
      return true;
    },
    update: async (_k, c) => {
      w.row = { ...w.row!, ...c };
    },
    call: async (path) => {
      if (path.includes("/history/")) return w.history();
      w.paid++;
      return speech();
    },
    wait: async () => {},
    now: () => w.now,
  };
  return { w, go: (release = false) => recordLine(line, deps, release) };
}

describe("Eine Zeile wird höchstens einmal bezahlt", () => {
  it("auch bei wiederholtem Aufruf", async () => {
    const { w, go } = world();
    assert.deepEqual(await go(), { status: "fertig", paid: true });
    assert.deepEqual(await go(), { status: "fertig", paid: false });
    assert.equal(w.paid, 1);
  });
  it("auch bei zwei gleichzeitigen Aufrufen", async () => {
    const { w, go } = world();
    await Promise.all([go(), go(), go()]);
    assert.equal(w.paid, 1);
  });
  it("nutzt vorhandene Dateien ohne Eintrag", async () => {
    const { w, go } = world();
    w.file = true;
    assert.deepEqual(await go(), { status: "fertig", paid: false });
    assert.equal(w.paid, 0);
  });
  it("zahlt nichts, wenn Speicher oder Datenbank nicht antworten", async () => {
    for (const k of ["storageDown", "dbDown"] as const) {
      const { w, go } = world();
      w[k] = true;
      await assert.rejects(go());
      assert.equal(w.paid, 0);
    }
  });
  it("holt eine bezahlte, nicht gespeicherte Aufnahme kostenlos nach", async () => {
    const { w, go } = world();
    w.storeFails = 4;
    assert.equal((await go()).status, "unklar");
    assert.deepEqual(await go(), { status: "fertig", paid: false });
    assert.equal(w.paid, 1);
  });
  it("sperrt nach abgebrochener Verbindung, bis jemand freigibt", async () => {
    let first = true;
    const { w, go } = world(() => {
      if (first) {
        first = false;
        throw new Error("weg");
      }
      return sound();
    });
    assert.equal((await go()).status, "unklar");
    assert.equal((await go()).status, "unklar");
    assert.equal(w.paid, 1);
    assert.deepEqual(await go(true), { status: "fertig", paid: true });
  });
  it("sperrt bei Serverfehlern, versucht abgelehnte Aufträge aber erneut", async () => {
    const down = world(() => new Response("", { status: 500 }));
    await down.go();
    await down.go();
    assert.equal(down.w.paid, 1);
    let n = 0;
    const quota = world(() => (n++ ? sound() : new Response("", { status: 401 })));
    assert.equal((await quota.go()).status, "abgelehnt");
    assert.deepEqual(await quota.go(), { status: "fertig", paid: true });
  });
  it("hält einen verwaisten Auftrag für unklar, nicht für offen", async () => {
    const { w, go } = world();
    w.row = { status: "laeuft", history_id: null, claimed_at: new Date(w.now).toISOString() };
    assert.equal((await go(true)).status, "laeuft");
    w.now += RUNNING_MS + 1;
    assert.equal((await go()).status, "unklar");
    assert.equal(w.paid, 0);
  });
  it("kauft nach Freigabe nur neu, wenn ElevenLabs die alte Aufnahme nicht mehr hat", async () => {
    const { w, go } = world();
    w.row = { status: "unklar", history_id: "h1", claimed_at: new Date(w.now).toISOString() };
    w.history = () => new Response("", { status: 503 });
    assert.equal((await go(true)).status, "unklar");
    w.history = () => new Response("", { status: 404 });
    assert.equal((await go()).status, "unklar");
    assert.equal(w.paid, 0);
    assert.deepEqual(await go(true), { status: "fertig", paid: true });
  });
});
