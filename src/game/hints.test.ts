import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { getActiveHints, HINT_QUESTS, HINTS_UI_TEXT } from "./hints";
import type { GameApi, StoryFlag } from "./types";

const ids = (...flags: StoryFlag[]) =>
  getActiveHints({
    hasFlag: (f: StoryFlag) => flags.includes(f),
    hasItem: () => false,
  } as unknown as GameApi).map((q) => q.id);

describe("Tipps", () => {
  it("nennen jede Aufgabe nur einmal", () => {
    for (const of of ["id", "title"] as const)
      assert.equal(new Set(HINT_QUESTS.map((q) => q[of])).size, HINT_QUESTS.length);
  });

  it("nennen die letzte Stufe immer Lösung", () => {
    const label = HINTS_UI_TEXT.hintLevelLabel;
    assert.deepEqual([label(1, 3), label(2, 3), label(3, 3)], [
      "Hinweis 1 — Andeutung",
      "Hinweis 2 — Richtung",
      "Hinweis 3 — Lösung",
    ]);
    assert.match(label(2, 2), /Lösung/);
    assert.equal(label(1, 1), "Hinweis — Lösung");
  });

  it("zeigen die Lobby-Schleuse erst, wenn der Aufzug wieder fährt", () => {
    assert.ok(!ids("protocolReceived", "elevatorMaintBlocked").includes("act1.lobbyGate"));
    assert.ok(
      ids("protocolReceived", "elevatorMaintBlocked", "elevatorMaintCleared").includes(
        "act1.lobbyGate",
      ),
    );
  });

  it("sagen am Freitag, dass man für die Suche jetzt fragen muss", () => {
    const friday: StoryFlag[] = ["act2Started", "act2MailReceived", "act2LetterPickedUp"];
    assert.ok(ids(...friday).includes("act2.askAround"));
    assert.ok(!ids(...friday, "gotWarnbrief").includes("act2.askAround"));
    // Insa ist freiwillig und steht deshalb nicht vor der Hauptaufgabe.
    const first = ids("act2Started", "act2MailReceived");
    assert.ok(first.indexOf("act2.rechercheauftrag") < first.indexOf("act2.visitInsa"));
  });
});
