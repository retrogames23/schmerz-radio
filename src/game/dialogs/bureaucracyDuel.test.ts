import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { bureaucracyDuelDialogs, pickTrainingFallId, standingDialogId } from "./bureaucracyDuel";
import {
  COUNTERS,
  LEARNED_ATTACKS,
  OWN_ATTACKS,
  PHRASES,
  STARTER_COUNTERS,
} from "../bureaucracyDuel";
import type { DialogChoice, GameApi } from "../types";

const api = { hasFlag: () => false } as unknown as GameApi;

describe("Bürokratie-Duell", () => {
  it("bietet in der Angriffsrunde immer einen Treffer an", () => {
    let seen = 0;
    for (const tree of Object.values(bureaucracyDuelDialogs)) {
      const line = tree.lines.r3Intro;
      if (!line?.choicesFn) continue;
      seen++;
      for (let i = 0; i < 200; i++) {
        const own: DialogChoice[] = line.choicesFn(api).filter((c: DialogChoice) => !c.requires);
        assert.equal(own.length, 4);
        assert.equal(new Set(own.map((c) => c.text)).size, 4);
        assert.ok(
          own.some((c) => c.action),
          tree.id,
        );
      }
    }
    assert.ok(seen > 1);
  });

  it("hat zu jeder Phrase genau einen Konter und gegen jeden Gegner Treffer und Nieten", () => {
    const beats = Object.values(COUNTERS).flatMap((c) => c.beats);
    assert.deepEqual(beats.sort(), Object.keys(PHRASES).sort());
    for (const opp of ["brust", "vossbeck"] as const) {
      assert.ok(OWN_ATTACKS.some((a) => a[opp].hit));
      assert.ok(OWN_ATTACKS.some((a) => !a[opp].hit));
      assert.ok(LEARNED_ATTACKS.every((a) => a[opp].hit));
      // Ein Aussetzer braucht seine eigene Regie, sonst wirkt er wie ein Konter.
      for (const a of OWN_ATTACKS) assert.equal(!!a[opp].hit, !!a[opp].subtext, a.id);
    }
  });

  /** Kleiner Spielstand mit Serie, Treffern und Merkern. */
  function game() {
    const flags = new Set<string>();
    let streak = 0;
    let hits = 0;
    return {
      flags,
      setHits: (n: number) => (hits = n),
      api: {
        hasFlag: (f: string) => flags.has(f),
        setFlag: (f: string) => flags.add(f),
        clearFlag: (f: string) => flags.delete(f),
        hasItem: () => false,
        addItem: () => {},
        learnParagraph: () => {},
        hasParagraph: () => false,
        getDuelHits: () => hits,
        resetDuelHits: () => (hits = 0),
        bumpDuelHit: () => ++hits,
        getBrustWinStreak: () => streak,
        bumpBrustWinStreak: () => ++streak,
        resetBrustWinStreak: () => (streak = 0),
      } as unknown as GameApi,
    };
  }

  function finish(g: ReturnType<typeof game>, won: boolean): [string, string] {
    const id = pickTrainingFallId(g.api);
    g.setHits(won ? 2 : 1);
    const next = bureaucracyDuelDialogs[id]!.lines.r4HitResolve!.choices![0]!.nextDialog;
    assert.ok(typeof next === "function");
    const result = next(g.api);
    assert.ok(bureaucracyDuelDialogs[result], result);
    return [id.slice(-1), result];
  }

  it("beginnt mit drei festen Fällen und zählt mit", () => {
    const g = game();
    assert.equal(standingDialogId(g.api), "duelStanding0");
    assert.deepEqual(finish(g, true), ["A", "duelTrainingWonOne"]);
    assert.equal(standingDialogId(g.api), "duelStanding1");
    assert.deepEqual(finish(g, true), ["B", "duelTrainingWonTwo"]);
    assert.deepEqual(finish(g, true), ["C", "duelTrainingWonThree"]);
    assert.ok(g.flags.has("gotFormblatt17V"));
    // Danach nur noch Übung: weder zweites Formblatt noch falsche Drohung.
    assert.equal(finish(g, false)[1], "duelTrainingLostExtra");
    assert.equal(finish(g, true)[1], "duelTrainingWonExtra");
  });

  it("wiederholt einen verlorenen Fall und zieht danach weitere", () => {
    const g = game();
    finish(g, true);
    assert.deepEqual(finish(g, false), ["B", "duelTrainingLost"]);
    assert.equal(standingDialogId(g.api), "duelStanding0");
    assert.deepEqual(finish(g, true), ["B", "duelTrainingWonOne"]);
    assert.deepEqual(finish(g, true), ["C", "duelTrainingWonTwo"]);
    assert.equal(finish(g, true)[1], "duelTrainingWonThree");
  });

  it("macht die festen Fälle schwerer", () => {
    const g = game();
    const starters = [...STARTER_COUNTERS];
    const unknown = ["A", "B", "C"].map((x) => {
      const tree = bureaucracyDuelDialogs[`cafeteriaTraining${x}`]!;
      return ["r1Brust", "r2Brust", "r4Brust"].filter(
        (l) => !tree.lines[l]!.choicesFn!(g.api).some((c) => c.action),
      ).length;
    });
    assert.equal(starters.length, 4);
    assert.deepEqual(unknown, [0, 1, 2]);
  });
});
