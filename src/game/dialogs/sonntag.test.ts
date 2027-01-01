import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { studioDialogs } from "./studio";
import { sonntagDialogs } from "./sonntag";
import { backToFriday } from "./samstag";
import { getActiveHints } from "../hints";
import { scenes } from "../scenes";
import type { DialogChoice, GameApi, StoryFlag } from "../types";

const dialogs = { ...studioDialogs, ...sonntagDialogs };

function game(flags: StoryFlag[]) {
  const f = new Set<string>(flags);
  const log: string[] = [];
  let open: string | undefined;
  const api = {
    hasFlag: (x: string) => f.has(x),
    setFlag: (x: string) => void f.add(x),
    clearFlag: (x: string) => void f.delete(x),
    markFriday: () => {},
    restoreFriday: () => false,
    hasItem: () => false,
    removeItem: () => {},
    showText: (t: string[]) => void log.push(`text:${t.join(" ")}`),
    startDialog: (id: string) => void (open = id),
    startCutscene: (id: string) => void log.push(`cutscene:${id}`),
    goTo: (id: string) => void log.push(`goto:${id}`),
    getMiraFloors: () => [],
    getPhilippeFloor: () => 3,
  } as unknown as GameApi;
  /** Spielt ab `id` weiter und gibt alles Gesprochene zurück. */
  const play = (id: string, picks: RegExp[] = []): string => {
    const said: string[] = [];
    open = id;
    while (open) {
      const t = dialogs[open];
      assert.ok(t, open);
      open = undefined;
      let at: string | undefined = t.start;
      let switched = false;
      while (at) {
        assert.ok(said.length < 100, `${t.id} dreht sich im Kreis`);
        const line: (typeof t.lines)[string] = t.lines[at];
        if (
          (line.requires ?? []).some((x) => !f.has(x)) ||
          (line.hiddenWhen ?? []).some((x) => f.has(x))
        ) {
          at = line.next;
          continue;
        }
        said.push(line.text);
        const choices = line.choicesFn?.(api) ?? line.choices;
        if (!choices) {
          at = line.next;
          continue;
        }
        const want = picks.shift();
        const c: DialogChoice | undefined = choices.find((x) => want?.test(x.text));
        assert.ok(c, `${t.id}/${line.id}: ${want} fehlt in ${choices.map((x) => x.text)}`);
        c.action?.(api);
        if (c.nextDialog) {
          api.startDialog(c.nextDialog as string);
          switched = true;
        }
        at = c.next;
      }
      if (!switched) t.onEnd?.(api);
    }
    assert.equal(picks.length, 0);
    return said.join(" ");
  };
  const use = (scene: string, spot: string) => {
    const before = open;
    scenes[scene].hotspots.find((h) => h.id === spot)!.onUse(api);
    const started = open;
    open = before;
    return started ?? log[log.length - 1];
  };
  return { api, f, log, play, use };
}

const READY: StoryFlag[] = [
  "act2Started",
  "searchPursued",
  "act3Started",
  "act3LeftHome",
  "act3StudioEntered",
  "act3VisitedNeighbor",
  "act3KoraConvinced",
  "act3TorbenConvinced",
  "act3SetsukoConvinced",
];
const INVITED: StoryFlag[] = [...READY, "gardenMet", "gardenKorrTalked", "gardenInvited"];
const RIGHT = [/Layard Worag/, /nie gefragt/, /in den Kleingärten/];

describe("Ende 5: Besuch", () => {
  it("gibt es nur mit der Einladung und ohne abgegebene Beweise", () => {
    const b10 = studioDialogs.studioAbstimmung.lines.b10;
    const sheet = (flags: StoryFlag[]) =>
      b10.choicesFn!(game(flags).api).some((c) => c.nextDialog === "studioBlatt");
    assert.equal(sheet(READY), false);
    assert.equal(sheet(INVITED), true);
    assert.equal(sheet([...INVITED, "reportFiled", "sheetBearing", "sheetOrder"]), false);
  });

  it("lässt falsche Sätze streichen und sendet die richtigen", () => {
    const g = game(INVITED);
    const said = g.play("studioAbstimmung", [
      /leere Blatt/,
      /Mitteilung/,
      /Wir sind viele/,
      RIGHT[0],
      /Beunruhigung/,
      /zu wenig/,
      RIGHT[1],
      /besser gehen/,
      /immer jemand/,
      RIGHT[2],
      /Blatt aus der Maschine/,
    ]);
    assert.match(said, /wohne in 2611\. Ich höre das hier jeden Abend/);
    assert.doesNotMatch(said, /essen Sie etwas/);
    assert.deepEqual(g.log, ["goto:gartenSonntag"]);
    assert.ok(g.f.has("act3SwitchedOff") && g.f.has("act3Broadcast"));
  });

  it("Elsners Rat kommt nur, wer mit ihm gesprochen hat", () => {
    const g = game([...INVITED, "elsnerCalled"]);
    assert.match(g.play("studioBlatt", [...RIGHT, /Elsners Rat/]), /essen Sie etwas/);
  });

  it("endet am Ofen, mit und ohne Nachricht an Ennis", () => {
    for (const told of [false, true]) {
      const g = game([...INVITED, "act3SwitchedOff", "act3Broadcast"]);
      if (told) g.f.add("gardenEnnisTold");
      assert.ok(getActiveHints(g.api).some((h) => h.id === "act3.sunday"));
      assert.ok(!getActiveHints(g.api).some((h) => h.id === "act3.over"));
      assert.equal(g.use("gartenSonntag", "sunNeighbor"), "sonntagEnde");
      const said = g.play("sonntagEnde");
      assert.equal(/heute früh/.test(said), !told);
      assert.match(said, /Mir ist kalt\. Korr/);
      assert.deepEqual(g.log, ["goto:apartment", "cutscene:act3Ending5"]);
      assert.ok(getActiveHints(g.api).some((h) => h.id === "act3.over"));
      g.use("apartment", "bed");
      assert.equal(g.log[g.log.length - 1], "cutscene:act3Ending5");
    }
  });

  it("nennt an der Tür nur, wen Layard kennt", () => {
    const nobody = game(INVITED).use("gartenSonntag", "sunDoor")!;
    assert.doesNotMatch(nobody, /Helka|Bodo|Mira|Walter/);
    const all: StoryFlag[] = ["metHelka", "metBodo", "metWalter", "act3BagDelivered"];
    assert.match(
      game([...INVITED, ...all]).use("gartenSonntag", "sunDoor")!,
      /Helka.*Bodo.*Mira.*Walter/,
    );
    const lied: StoryFlag[] = [...all, "miraConfrontedTrespass"];
    assert.doesNotMatch(game([...INVITED, ...lied]).use("gartenSonntag", "sunDoor")!, /Mira/);
  });

  it("räumt „Ab Freitagabend neu spielen“ ganz ab", () => {
    const g = game([
      ...INVITED,
      "act3SwitchedOff",
      "act3Broadcast",
      "act3SundayOver",
      "act3ElsnerLine",
    ]);
    backToFriday(g.api);
    for (const x of ["act3Broadcast", "act3SundayOver", "act3ElsnerLine", "gardenInvited"])
      assert.equal(g.f.has(x), false, x);
  });
});
