import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  knownPlaces,
  memoryFromRow,
  openThreads,
  readHeroMemory,
  rememberAdventure,
} from "./heroMemory";

const meta = { setting: "gareth", status: "victory" as const, fallback: "Es ging gut aus." };

describe("Heldengedächtnis", () => {
  test("Versprechen bleiben offen, bis sie als erledigt gemeldet sind", () => {
    const a = rememberAdventure(null, { summary: "Eins.", open: ["Schuldet Alrik 5 Dukaten", "Sucht den Ring"] }, meta);
    assert.deepEqual(openThreads(a), ["Schuldet Alrik 5 Dukaten", "Sucht den Ring"]);
    const b = rememberAdventure(a, { summary: "Zwei.", done: [1], open: ["sucht den ring", "Rache an Isleif"] }, meta);
    assert.deepEqual(openThreads(b), ["Sucht den Ring", "Rache an Isleif"]);
    // Fällt der Chronist aus, geht nichts verloren.
    const c = rememberAdventure(b, null, meta);
    assert.deepEqual(openThreads(c), openThreads(b));
    assert.equal(c.chronicle.length, 3);
    assert.equal(c.chronicle[2].summary, "Es ging gut aus.");
  });

  test("Leute und Orte: Bekannte werden erneuert, die ältesten fallen weg", () => {
    let m = rememberAdventure(null, { npcs: [{ name: "Isleif", role: "Hehler", note: "nett", stance: "freund" }] }, meta);
    for (let i = 0; i < 15; i++) {
      m = rememberAdventure(m, { npcs: [{ name: `N${i}`, role: "Bauer", note: "" }], places: [{ name: `Ort ${i}`, note: "" }] }, meta);
    }
    m = rememberAdventure(m, { npcs: [{ name: "isleif", role: "Hehler", note: "verraten", stance: "feind" }] }, meta);
    m = rememberAdventure(m, { npcs: [{ name: "Neu", role: "Wirt", note: "" }] }, meta);
    assert.equal(m.npcs.length, 16);
    const isleif = m.npcs.find((n) => n.name.toLowerCase() === "isleif");
    assert.equal(isleif?.stance, "feind");
    assert.equal(m.npcs.some((n) => n.name === "N0"), false);
    assert.equal(knownPlaces(m).length, 10);
    assert.equal(m.chronicle.length, 8);
  });

  test("liest alte Einträge und verwirft Unsinn", () => {
    const old = { chronicle: [{ setting: "x", status: "victory", summary: "Alt." }], npcs: [{ name: "A", role: "B", note: "C" }] };
    const m = readHeroMemory(old);
    assert.equal(m?.chronicle[0].summary, "Alt.");
    assert.deepEqual(openThreads(m), []);
    assert.equal(readHeroMemory({ chronicle: "nein", npcs: [1, null] }), null);
    assert.equal(memoryFromRow({ chronicle: [], npcs: [], hero: { memory: old } })?.npcs[0].name, "A");
  });
});
