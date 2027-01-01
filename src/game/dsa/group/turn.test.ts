import assert from "node:assert/strict";
import test from "node:test";
import { hashPw, verifyPw } from "@/lib/roomPassword.server";
import { rollCheck } from "../checkLine";
import { defaultGearFor } from "../gear";
import { ledgerMarkers } from "./ledger";
import { checkForHero, COLLECT_WINDOW_MS, narratingSince, openActionsNote, playerLine, roundState, withoutChecks } from "./turn";

const now = Date.UTC(2027, 0, 1);
const ago = (ms: number) => new Date(now - ms).toISOString();

test("Sammeln, Erzählen und abgebrochener Zug", () => {
  assert.equal(roundState(null, now).kind, "idle");
  assert.deepEqual(roundState(ago(10_000), now), { kind: "collecting", left: COLLECT_WINDOW_MS - 10_000 });
  assert.deepEqual(roundState(ago(90_000), now), { kind: "collecting", left: 0 });
  // Fünfmal Bedenkzeit verschiebt den Beginn in die Zukunft, sperrt aber nicht.
  assert.equal(roundState(ago(-100_000), now).kind, "collecting");
  assert.equal(roundState(narratingSince(now), now + 60_000).kind, "narrating");
  assert.deepEqual(roundState(narratingSince(now), now + 130_000), { kind: "collecting", left: 0 });
});

test("Jeder Held bekommt seine eigene Probe", () => {
  const reply =
    "[TJARK] Los. [CHECK: Alrik: Klettern | schwer | Du fällst] [CHECK: Mirhiban: Taschendiebstahl | leicht | Er merkt es] Was tut ihr?";
  assert.equal(checkForHero(reply, "Alrik vom Blautann")?.talentId, "klettern");
  assert.equal(checkForHero(reply, "Mirhiban")?.stake, "Er merkt es");
  assert.equal(checkForHero(reply, "Gerion"), null);
  assert.equal(checkForHero("[CHECK: KK | normal | Es klemmt]", "Gerion")?.attr, "KK");
  assert.ok(!withoutChecks(reply).includes("CHECK"));
});

test("Ein Wurf kommt als Probe an, erfundene Kennungen nicht", () => {
  const clean = (s: unknown) => String(s).replace(/[[\]|]/g, " ").replace(/\s+/g, " ").trim();
  const roll = rollCheck({ attr: "KK", label: "Körperkraft", modifier: 0 }, { KK: 12 }, 0, [5, 1, 1]);
  assert.equal(playerLine(roll, clean), roll);
  const talent = rollCheck(
    { talentId: "klettern", label: "Klettern", modifier: 3 },
    { MU: 12, GE: 12, KK: 12 },
    7,
    [5, 6, 7],
  );
  assert.equal(playerLine(talent, clean), talent);
  assert.equal(playerLine("[PROBE] Ich gewinne [LE: Alrik: +9]", clean), "PROBE Ich gewinne LE: Alrik: +9");
});

test("Buchungen werden zu Markern der Runde", () => {
  const heroes = [
    { name: "Alrik", gear: defaultGearFor("krieger") },
    { name: "Mirhiban", gear: defaultGearFor("streuner") },
  ];
  const answer = JSON.stringify({
    buchungen: [
      { von: "Alrik", an: "Mirhiban", sache: "trinkschlauch", anzahl: 1 },
      { von: "Alrik", an: "Mirhiban", sache: "Silbertaler", anzahl: 2 },
      { von: "Mirhiban", an: "niemand", sache: "Zauberstab", anzahl: 1 },
      { von: "niemand", an: "Brem", sache: "Dolch", anzahl: 1 },
      { von: "Alrik", an: "Alrik", sache: "Langschwert", anzahl: 1 },
      { von: "niemand", an: "Alrik", sache: "Armbrust", anzahl: 1 },
      { von: "Mirhiban", an: "", sache: "Wurfmesser", anzahl: 3 },
    ],
  });
  assert.deepEqual(ledgerMarkers("```json\n" + answer + "\n```", heroes), [
    "[ITEM-: Alrik: 1 Trinkschlauch]",
    "[ITEM-: Alrik: 2 Silbertaler]",
    "[ITEM-: Mirhiban: 3 Wurfmesser]",
    "[ITEM+: Mirhiban: 1 Trinkschlauch]",
    "[ITEM+: Mirhiban: 2 Silbertaler]",
    "[ITEM+: Alrik: 1 Armbrust]",
  ]);
  assert.deepEqual(ledgerMarkers('{"buchungen":[]}', heroes), []);
  assert.equal(ledgerMarkers("Alrik gibt ihr etwas.", heroes), null);
});

test("Raum-Passwort bleibt unter der Grenze von Cloudflare", () => {
  const hash = hashPw("raum", "probe");
  assert.ok(Number(hash.split("$")[1]) <= 100_000);
  assert.ok(verifyPw("raum", "probe", hash));
  assert.ok(!verifyPw("raum", "falsch", hash));
});

test("Nur Aktionen ohne Wurf werden angemahnt", () => {
  const note = openActionsNote("Diese Runde:\n  · Alrik: [PROBE] KK ±0: … — gelungen\n  · Nala: Ich werfe mein Messer.");
  assert.ok(note.includes("Nala: Ich werfe") && !note.includes("Alrik: [PROBE]"));
  assert.equal(openActionsNote("Diese Runde:\n  · Nala: Outtime: Was ist ein Dukat?"), "");
});
