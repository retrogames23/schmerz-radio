import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { dialogs } from "./dialogs";
import { visibleLineId } from "./dialogs/hub";
import { scenes } from "./scenes";
import type { GameApi, StoryFlag } from "./types";

const FRIDAY: StoryFlag[] = ["act2Started", "act2LetterPickedUp", "zvsIntakeDone", "tookReportFolder"];
const EVENING: StoryFlag[] = [...FRIDAY, "reportFiled"];
const MORNING_WORDS = /vormittag|morgenlicht|am morgen|frühstück|heller als gestern/i;

const intro = (id: string, flags: StoryFlag[]) => {
  const api = {
    hasFlag: (f: StoryFlag) => flags.includes(f),
    hasItem: () => false,
    getMiraFloors: () => [],
  } as unknown as GameApi;
  const text = scenes[id as keyof typeof scenes].intro;
  return typeof text === "function" ? text(api) : (text ?? "");
};
const first = (id: string, flags: StoryFlag[]) => {
  const tree = dialogs[id];
  return tree.lines[visibleLineId(tree, tree.start, (f) => flags.includes(f))!].text;
};

describe("Freitagabend, nach dem abgegebenen Bericht", () => {
  for (const id of Object.keys(scenes))
    it(`${id}: kein Morgen mehr im Raumtext`, () => {
      assert.doesNotMatch(intro(id, EVENING), MORNING_WORDS);
      // Wo es morgens ausdrücklich Morgen ist, steht abends etwas anderes.
      if (MORNING_WORDS.test(intro(id, FRIDAY)))
        assert.notEqual(intro(id, EVENING), intro(id, FRIDAY));
    });

  it("grüßt abends anders, und nur, wer morgens noch nicht gegrüßt hat", () => {
    const known: StoryFlag[] = ["kowalkKnownAct1", "okwuKnownAct1", "bodoKnownAct1"];
    assert.match(first("cafeteriaKowalk", [...FRIDAY, ...known]), /Frühstücksausgabe/);
    assert.match(first("cafeteriaKowalk", [...EVENING, ...known]), /ab Mittag zu/);
    assert.match(first("okwuWieder", [...EVENING, ...known]), /letzte Termin/);
    assert.match(first("bodoSmalltalk", [...EVENING, ...known]), /^Abend/);
    assert.match(first("bodoSmalltalk", [...EVENING, ...known, "bodo2615Told"]), /zurückgeklopft/);
    assert.doesNotMatch(
      first("cafeteriaKowalk", [...EVENING, ...known, "kowalkAct2Greeted"]),
      /ab Mittag zu|Frühstück/,
    );
    assert.match(first("cafeteriaKowalk", [...EVENING, ...known, "act3Started"]), /Samstags ist zu/);
  });
});
