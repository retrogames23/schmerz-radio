import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { speakable } from "./germanNumbers";
import { PROFILES, spokenText, voiceKey } from "./voices";
import { voiceLines } from "./voiceLines";

describe("Zeilenliste", () => {
  // Wirft auch, wenn zwei Zeilen denselben Dateinamen bekämen.
  const lines = voiceLines();
  it("enthält Dialoge, Sanitäter-Szene und Fernseher", () => {
    assert.ok(lines.length > 1000);
    for (const w of ["Sanitäter-Szene", "ZDS · Sektorbericht"])
      assert.ok(
        lines.some((l) => l.where.includes(w)),
        w,
      );
  });
  it("hat für jede Zeile eine Stimme, einen kurzen Text und keine Ziffern", () => {
    for (const l of lines) {
      assert.ok(l.profile?.voiceId, l.speaker);
      assert.ok(l.spoken.length <= 2000, l.spoken);
      assert.doesNotMatch(l.spoken, /\d/);
    }
  });
  it("findet schon bezahlte Aufnahmen wieder", () => {
    // Steht: Diese Datei liegt seit August 2026 im Speicher.
    const text = "Warum hat er, JA, gesagt? Er hätte auch NEIN sagen können.";
    assert.equal(voiceKey(PROFILES.SYSTEM, spokenText(text)), "00027b88");
  });
});

describe("Zahlen werden deutsch gesprochen", () => {
  const cases: [string, string][] = [
    ["Gebäude E67, Tür 2613", "Gebäude E siebenundsechzig, Tür sechsundzwanzig dreizehn"],
    ["Auf 104,6.", "Auf einhundertvier Komma sechs."],
    ["Korridor 15", "Korridor fünfzehn"],
    ["Datum: 06.11.1997.", "Datum: sechster elfter neunzehnhundertsiebenundneunzig."],
    ["am 30. November", "am dreißigsten November"],
    ["seit 1991, in 1534", "seit neunzehnhunderteinundneunzig, in fünfzehn vierunddreißig"],
    ["1.240 Kinder, Wählt 001.", "eintausendzweihundertvierzig Kinder, Wählt null null eins."],
    ["Formblatt 17/V, E70-K", "Formblatt siebzehn Strich V, E siebzig-K"],
    ["Ohne Zahl.", "Ohne Zahl."],
  ];
  for (const [text, want] of cases) it(text, () => assert.equal(speakable(text), want));
});

it("Nur die Verwaltung der Aufnahmen fragt ElevenLabs", () => {
  const src = fileURLToPath(new URL("..", import.meta.url));
  const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
    (f) => /\.tsx?$/.test(f) && !/\.test\./.test(f),
  );
  const using = (what: RegExp) =>
    files.filter((f) => what.test(readFileSync(src + f, "utf8"))).sort();
  assert.deepEqual(using(/api\.elevenlabs\.io|ELEVENLABS_API_KEY/), ["routes/api/voice-studio.ts"]);
  assert.deepEqual(using(/fetch\(["']\/api\/voice-studio/), ["routes/vertonung.tsx"]);
});
