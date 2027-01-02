import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { bureaucracyDuelDialogs, pickTrainingFallId, standingDialogId } from "./bureaucracyDuel";
import { getDialog } from "./lookup";
import {
  COUNTERS,
  OPENINGS,
  OPPONENT_NOTES,
  PHRASES,
  STARTER_COUNTERS,
  WEAK_SPOT,
} from "../bureaucracyDuel";
import type { DialogChoice, GameApi, StoryFlag } from "../types";

/** Kleiner Spielstand mit Phrasenbuch, Treffern und Merkern. */
function game(...learned: string[]) {
  const flags = new Set<string>();
  const book = new Set<string>([...STARTER_COUNTERS, ...learned]);
  let hits = 0;
  return {
    flags,
    book,
    hits: () => hits,
    api: {
      hasFlag: (f: string) => flags.has(f),
      setFlag: (f: string) => flags.add(f),
      clearFlag: (f: string) => flags.delete(f),
      hasItem: () => false,
      addItem: () => {},
      learnParagraph: (id: string) => book.add(id),
      hasParagraph: (id: string) => book.has(id),
      getDuelHits: () => hits,
      resetDuelHits: () => (hits = 0),
      bumpDuelHit: () => ++hits,
    } as unknown as GameApi,
  };
}
type Game = ReturnType<typeof game>;

/** Spielt einen Fall, wie ihn ein Mensch spielt. Liefert Fall und Ergebnis. */
function play(g: Game, good = true, id = pickTrainingFallId(g.api)): [string, string] {
  const tree = bureaucracyDuelDialogs[id]!;
  tree.onStart?.(g.api);
  let at = tree.start;
  for (let n = 0; n < 30; n++) {
    const line = tree.lines[at]!;
    const offered: DialogChoice[] = line.choices ?? line.choicesFn?.(g.api) ?? [];
    if (!offered.length) {
      at = line.next!;
      continue;
    }
    const hit = offered.find((c) => /bumpDuelHit/.test(String(c.action)));
    const miss = offered.find((c) => c !== hit)!;
    const c: DialogChoice = (good && hit) || miss || hit!;
    c.action?.(g.api);
    if (c.nextDialog) {
      const next = typeof c.nextDialog === "function" ? c.nextDialog(g.api) : c.nextDialog;
      assert.ok(bureaucracyDuelDialogs[next], next);
      return [id.slice(-1), next];
    }
    at = c.next!;
  }
  throw new Error(`${id} endet nicht`);
}

describe("Bürokratie-Duell", () => {
  it("bietet drei Eröffnungen von drei Sorten an, genau eine trifft", () => {
    let seen = 0;
    for (const tree of Object.values(bureaucracyDuelDialogs)) {
      const line = tree.lines.r3Intro;
      if (!line?.choicesFn) continue;
      seen++;
      for (let i = 0; i < 100; i++) {
        const offered: DialogChoice[] = line.choicesFn(game().api);
        const kinds = offered.map((c) => OPENINGS.find((o) => o.text === c.text)!.kind);
        assert.deepEqual(kinds.sort(), ["luecke", "ort", "regel"]);
        assert.equal(offered.filter((c) => c.action).length, 1, tree.id);
      }
    }
    assert.ok(seen > 1);
  });

  it("hat zu jeder Phrase genau eine Antwort und eine Reaktion darauf", () => {
    const beats = Object.values(COUNTERS).flatMap((c) => c.beats);
    assert.deepEqual(beats.sort(), Object.keys(PHRASES).sort());
    for (const c of Object.values(COUNTERS))
      assert.equal(!!c.vossbeck, c.beats.some((id) => id.startsWith("pE-")), c.id);
    // Wer ins Stocken kommt, braucht Regie, sonst wirkt es wie eine Antwort.
    for (const opp of ["brust", "vossbeck"] as const)
      for (const o of OPENINGS)
        assert.equal(o.kind === WEAK_SPOT[opp], !!o[opp].subtext, `${o.id} ${opp}`);
  });

  it("beginnt mit drei festen Fällen und zählt mit", () => {
    const g = game("c-stapel", "c-sprechzeit", "c-vorgesetzte");
    assert.equal(standingDialogId(g.api), "duelStanding0");
    assert.deepEqual(play(g), ["A", "duelTrainingWonOne"]);
    assert.equal(standingDialogId(g.api), "duelStanding1");
    assert.deepEqual(play(g), ["B", "duelTrainingWonTwo"]);
    assert.deepEqual(play(g), ["C", "duelTrainingWonThree"]);
    assert.ok(g.flags.has("gotFormblatt17V"));
    assert.ok(g.book.has(OPPONENT_NOTES.brust.id));
    // Danach nur noch Übung: weder zweites Formblatt noch falsche Drohung.
    assert.equal(play(g, false)[1], "duelTrainingLostExtra");
  });

  it("lässt bestandene Fälle bestehen und wiederholt den verlorenen", () => {
    const g = game();
    play(g);
    play(g);
    assert.deepEqual(play(g, false), ["C", "duelTrainingLost"]);
    assert.equal(standingDialogId(g.api), "duelStanding2");
    // Nach einer Niederlage stehen alle Antworten im Phrasenbuch.
    for (const id of ["c-formsache", "c-sprechzeit", "c-vorgesetzte"]) assert.ok(g.book.has(id));
    assert.deepEqual(play(g), ["C", "duelTrainingWonThree"]);
  });

  it("lässt auch ältere Spielstände mit drei Siegen ohne Formblatt zu Ende kommen", () => {
    const g = game();
    for (const f of ["duelTrainingWon1", "duelTrainingWon2", "duelTrainingWon3"]) g.flags.add(f);
    play(g, false);
    assert.equal(play(g)[1], "duelTrainingWonThree");
  });

  it("macht die festen Fälle schwerer, Bodo und Helka helfen beim dritten", () => {
    const unknown = (g: Game) =>
      ["A", "B", "C"].map((x) => {
        const tree = bureaucracyDuelDialogs[`cafeteriaTraining${x}`]!;
        return ["r1Brust", "r2Brust", "r4Brust"].filter(
          (l) => !tree.lines[l]!.choicesFn!(g.api).some((c) => c.action),
        ).length;
      });
    const g = game();
    assert.deepEqual(unknown(g), [0, 1, 2]);
    for (const [id, line] of [
      ["helkaPhrase", "helkaTeachAttack3"],
      ["bodoSmalltalk", "bodoTeachAttack3"],
    ] as const)
      getDialog(id)!.lines[line]!.choices![0]!.action!(g.api);
    assert.deepEqual(unknown(g), [0, 1, 0]);
    assert.ok(g.flags.has("learnedAttackTuerschild" satisfies StoryFlag));
    // Mit beiden Sätzen gewinnt Layard auch bei Vossbeck.
    assert.equal(play(g, true, "vossbeckDuel")[1], "duelEndgameResult");
    assert.ok(g.flags.has("duelEndgameWon"));
  });

  it("sperrt Vossbeck auch nach drei verlorenen Versuchen nicht", () => {
    const g = game();
    for (let i = 0; i < 3; i++) play(g, false, "vossbeckDuel");
    assert.ok(g.flags.has("duelEndgameLost"));
    assert.ok(!g.flags.has("vossbeckAttempt1Lost") && !g.flags.has("vossbeckAttempt2Lost"));
    g.book.add("c-vorgesetzte");
    play(g, true, "vossbeckDuel");
    assert.ok(g.flags.has("duelEndgameWon") && !g.flags.has("duelEndgameLost"));
  });
});
