import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { konbiniNight } from "./konbiniHours";
import { dialogs } from "./dialogs";
import { scenes } from "./scenes";
import { gameDay } from "./terminal/machines";
import type { GameApi, StoryFlag } from "./types";

const DAYS: [string, StoryFlag[], night: boolean, kroll: string, minden: string][] = [
  ["Donnerstagabend", ["krollKnownAct1"], true, "krollKonbini", "mindenKonbini"],
  ["Freitagvormittag", ["act2Started"], false, "krollKonbini", "mindenKonbini"],
  ["Freitagabend", ["act2Started", "reportFiled"], true, "krollAbend", "mindenAbend"],
  ["Samstag", ["act2Started", "reportFiled", "act3Started"], false, "krollSamstag", "mindenKonbini"],
  [
    "Samstagabend",
    ["act2Started", "reportFiled", "act3Started", "act3StudioEntered"],
    true,
    "krollAbend",
    "mindenAbend",
  ],
];

function click(scene: "konbiniE67" | "konbiniE71", id: string, flags: StoryFlag[]) {
  const out = { text: "", dialog: "" };
  const api = {
    hasFlag: (f: StoryFlag) => flags.includes(f),
    hasItem: () => false,
    showText: (l: string[]) => void (out.text = l.join(" ")),
    startDialog: (d: string) => void (out.dialog = d),
  } as unknown as GameApi;
  scenes[scene].hotspots.find((h) => h.id === id)!.onUse(api);
  return out;
}

describe("Konbini: Öffnungszeiten 6 bis 19 Uhr", () => {
  for (const [name, flags, night, kroll, minden] of DAYS) {
    it(name, () => {
      const has = (f: StoryFlag) => flags.includes(f);
      const hour = Number(gameDay(has).time.slice(0, 2));
      assert.equal(konbiniNight(has), night);
      assert.equal(hour < 6 || hour >= 19, night);

      assert.equal(click("konbiniE67", "konbiniKroll", flags).dialog, kroll);
      assert.equal(click("konbiniE71", "konbiniMinden", flags).dialog, minden);
      assert.equal(/meldet: Nachtsperre/.test(click("konbiniE67", "konbiniFridge", flags).text), night);
      assert.equal(/kleines rotes Nachtsperre/.test(click("konbiniE67", "konbiniShelf", flags).text), night);
      assert.equal(/0000/.test(click("konbiniE71", "konbiniE71Register", flags).text), night);
      assert.equal(/umgedreht/.test(click("konbiniE71", "konbiniE71Fridge", flags).text), !night);
    });
  }

  it("verkauft abends nichts und sagt es", () => {
    assert.ok(dialogs.krollAbend.lines.a1.text.includes("neunzehn Uhr"));
    assert.ok(dialogs.krollAbend.lines.n1.text.includes("Sonst bleibt das Fach zu"));
    assert.equal(dialogs.krollAbend.lines.n1.next, "n2");
  });
});
