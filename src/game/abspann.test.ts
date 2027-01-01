import { test } from "node:test";
import assert from "node:assert/strict";
import { abspannHolds, abspannPanels, SONG_MS, type EndingNo } from "./abspann";
import type { StoryFlag } from "./types";

const ENDS: EndingNo[] = [1, 2, 3, 4, 5];
const none = () => false;
const all = () => true;
const only =
  (...flags: StoryFlag[]) =>
  (f: StoryFlag) =>
    flags.includes(f);
const text = (end: EndingNo, has: (f: StoryFlag) => boolean) =>
  abspannPanels(end, has)
    .flatMap((p) => p.lines)
    .join(" ");

test("beginnt mit dem Abend, endet bei Layard, jede Tafel einmal", () => {
  for (const end of ENDS)
    for (const has of [none, all]) {
      const ids = abspannPanels(end, has).map((p) => p.id);
      assert.equal(ids[0], "abend");
      assert.equal(ids.at(-1), "layard");
      assert.equal(new Set(ids).size, ids.length);
    }
});

test("alle Tafeln passen in das Lied, auch wenn Layard jeden kennt", () => {
  for (const end of ENDS) {
    const holds = abspannHolds(abspannPanels(end, all));
    assert.ok(holds.reduce((a, b) => a + b, 0) + 9000 <= SONG_MS + 100);
    assert.ok(holds.every((h) => h >= 4000));
  }
});

test("wem Layard nie begegnet ist, der kommt nicht vor", () => {
  for (const end of ENDS)
    assert.doesNotMatch(
      text(end, none),
      /Okwu|Helka|Bodo|Tjark|Setsuko|Walter|Hanne|Herbert|Mikael|Elsner|Ralf|Kora/,
    );
  assert.match(text(1, only("metWalter")), /Walter/);
});

test("Ende 1 ohne Urteil nennt keinen der fünf", () => {
  assert.doesNotMatch(text(1, none), /Malchow|Kesten|Lindt|Heise/);
  assert.match(text(1, only("act3TrialOver")), /Malchow/);
});

test("nur in Ende 4 wird noch gesendet", () => {
  for (const end of ENDS)
    assert.equal(/Auf 104,6 ist alles wie immer/.test(text(end, all)), end === 4);
});

test("jede Tafel hat ein Foto, Layards passt zum Ende", () => {
  for (const end of ENDS)
    for (const has of [none, all]) {
      const panels = abspannPanels(end, has);
      assert.ok(panels.every((p) => p.image));
      const typing = /Schreibmaschine/.test(panels.at(-1)!.lines.join(" "));
      assert.equal(panels.at(-1)!.image, typing ? "layardSchreibmaschine" : "layardRadio");
    }
});

test("Ennis sitzt im Bus, sobald Layard seinen Vater gefunden hat, in jedem Ende", () => {
  for (const end of ENDS) {
    const ids = (has: (f: StoryFlag) => boolean) => abspannPanels(end, has).map((p) => p.id);
    assert.ok(ids(only("gardenKorrTalked")).includes("ennis"));
    assert.ok(ids(all).includes("ennis"));
    assert.equal(ids(none).includes("ennis"), end === 5);
    assert.equal(ids(all).includes("garten"), end === 5);
  }
});
