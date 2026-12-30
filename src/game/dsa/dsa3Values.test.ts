/** Werte und Weltwissen, wie sie in den DSA3-Grundregeln stehen. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { upgradeToHero } from "./advancement";
import { checkChance, rollCheck } from "./checkLine";
import { DSA_CLASSES, qualifiesFor } from "./classes";
import { balancedAttrsFor } from "./creator/data";
import { rollLE } from "./dice";
import { FLAWS, readFlawValues, rollFlawValues } from "./flaws";
import { ARMORS } from "./rules/armor";
import { SPELLS } from "./rules/spells";
import { TALENTS } from "./rules/talents";

const HERE = dirname(fileURLToPath(import.meta.url));

test("Rüstungen, Zauber und Talente haben die Werte des Regelbuchs", () => {
  assert.deepEqual(["lederharnisch", "kettenhemd", "schuppenpanzer", "plattenharnisch"].map((id) => ARMORS[id].rs), [3, 4, 5, 6]);
  const spell = (id: string) => { const s = SPELLS.find((x) => x.id === id)!; return s.probe.join("/"); };
  assert.equal(spell("flim_flam"), "KL/KL/FF");
  assert.equal(spell("odem_arcanum"), "KL/IN/CH");
  assert.equal(SPELLS.find((s) => s.id === "odem_arcanum")!.minCost, 5);
  const book: Record<string, string> = {
    schwimmen: "MU/GE/KK", selbstbeherrschung: "MU/KK/KK", feilschen: "MU/KL/CH", wildnisleben: "IN/FF/GE",
    tierkunde: "MU/KL/IN", alchimie: "MU/KL/FF", taschendiebstahl: "MU/IN/FF", musizieren: "KL/IN/FF",
  };
  for (const [id, probe] of Object.entries(book)) assert.equal(TALENTS.find((t) => t.id === id)!.probe.join("/"), probe, id);
});

test("Jede Klasse ist erreichbar, Zwerge sind zäher", () => {
  for (const c of DSA_CLASSES) assert.ok(qualifiesFor(c, balancedAttrsFor(c)), c.id);
  for (let i = 0; i < 50; i++) {
    assert.ok(rollLE(12, "zwerg") >= 37 && rollLE(12, "zwerg") <= 42);
    assert.ok(rollLE(12, "krieger") >= 28 && rollLE(12, "krieger") <= 33);
  }
});

test("Schwächen bekommen eigene Werte und die Probe nutzt sie", () => {
  for (const c of DSA_CLASSES)
    for (const r of [0, 0.5, 0.999])
      for (const v of Object.values(rollFlawValues(c.id, FLAWS.map((f) => f.id), () => r))) assert.ok(v >= 2 && v <= 7);
  assert.ok(rollFlawValues("krieger", ["jaehzorn"], () => 0.999).jaehzorn! <= 5);
  assert.equal(rollFlawValues("streuner", ["goldgier"], () => 0).goldgier, 7);
  assert.deepEqual(readFlawValues({ neugier: 99, quatsch: 3 }), { neugier: 8 });
  const check = { flawId: "neugier", label: "Neugier", modifier: 0, flawValue: 4 };
  assert.match(rollCheck(check, {}, 0, [5, 1, 1]), /gegen 4 — widerstanden/);
  assert.match(rollCheck(check, {}, 0, [4, 1, 1]), /gegen 4 — nachgegeben/);
  assert.equal(checkChance(check, {}, 0).success, 80);
  // Ältere Helden ohne Werte behalten die 7.
  assert.equal(checkChance({ ...check, flawValue: undefined }, {}, 0).success, 65);
  const h = upgradeToHero({ name: "A", className: "K", classId: "krieger", attrs: {}, le: 30, leMax: 30, ae: null, rerolled: false, flaws: ["neugier", "jaehzorn"], flawValues: { neugier: 3, jaehzorn: 5 } })!;
  assert.deepEqual(h.flawValues, { neugier: 3, jaehzorn: 5 });
});

test("Widerlegte Lore taucht nicht wieder auf", () => {
  const files = ["llmLore.ts", "llmMasterPrompt.ts", "creator/data.ts", ...readdirSync(join(HERE, "lore")).map((f) => `lore/${f}`)].filter((f) => f.endsWith(".ts"));
  const all = files.map((f) => readFileSync(join(HERE, f), "utf8")).join("\n");
  for (const wrong of [/Hetfrau Otta|Otta, die/, /Pheks/, /Sumu · Tairach/, /Amene IV/, /90\.000 Einwohner/, /(bei|mit|Anbetung|Anhänger) der Namenlosen/, /Steinerne Stadt/, /Havena \(Garetien/, /(?<!KEINE )Grenze (zum )?Orkland/])
    assert.doesNotMatch(all, wrong);
});
