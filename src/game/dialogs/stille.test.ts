import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { combineItem } from "../combine";
import { getActiveHints } from "../hints";
import { scenes } from "../scenes";
import type { DialogChoice, GameApi, InventoryItemId, SceneId, StoryFlag } from "../types";
import { dialogs } from "./index";
import { backToFriday } from "./samstag";
import { QUIET_FLAGS } from "./stille";

/** Kleines Spiel: führt Dialoge mit denselben Regeln wie der Spielkern. */
function game(flags: StoryFlag[] = [], items: InventoryItemId[] = []) {
  const f = new Set<string>(flags);
  const inv = new Map<string, string>(items.map((i) => [i, i]));
  const g = { dialog: "", texts: [] as string[], scene: "" };
  const api = {
    hasFlag: (x: string) => f.has(x),
    setFlag: (x: string) => void f.add(x),
    clearFlag: (x: string) => void f.delete(x),
    markFriday: () => {},
    restoreFriday: () => false,
    hasItem: (x: string) => inv.has(x),
    addItem: (x: { id: string; name: string }) => void (inv.has(x.id) || inv.set(x.id, x.name)),
    removeItem: (x: string) => void inv.delete(x),
    getItemCount: (x: string) => (inv.has(x) ? 1 : 0),
    getDisclosure: () => undefined,
    showText: (t: string[]) => void g.texts.push(...t),
    startDialog: (id: string) => {
      g.dialog = id;
      dialogs[id].onStart?.(api);
    },
    goTo: (id: string) => void (g.scene = id),
    getMiraFloors: () => [],
    getPhilippeFloor: () => 3,
  } as unknown as GameApi;
  const ok = (x: { requires?: StoryFlag[]; hiddenWhen?: StoryFlag[] }) =>
    !x.requires?.some((k) => !f.has(k)) && !x.hiddenWhen?.some((k) => f.has(k));

  /** Spielt den offenen Dialog, wählt nacheinander die Antworten, die `picks` enthalten. */
  function play(...picks: string[]) {
    const said: string[] = [];
    let end = dialogs[g.dialog].onEnd;
    let id = dialogs[g.dialog].start as string | undefined;
    for (let n = 0; id && n < 80; n++) {
      const line = dialogs[g.dialog].lines[id];
      assert.ok(line, `${g.dialog} → ${id}`);
      if (!ok(line)) {
        id = line.next;
        continue;
      }
      said.push(line.text);
      const choices: DialogChoice[] = (line.choicesFn?.(api) ?? line.choices ?? []).filter(ok);
      if (!choices.length) {
        id = line.end ? undefined : line.next;
        continue;
      }
      const want = picks.shift();
      if (want === undefined) break;
      const c = choices.find((x) => x.text.includes(want));
      assert.ok(
        c,
        `„${want}“ fehlt in ${g.dialog}/${id}: ${choices.map((x) => x.text).join(" | ")}`,
      );
      c.action?.(api);
      if (c.endsDialog) break;
      if (c.nextDialog) {
        api.startDialog(typeof c.nextDialog === "string" ? c.nextDialog : c.nextDialog(api));
        end?.(api);
        end = dialogs[g.dialog].onEnd;
        id = dialogs[g.dialog].start;
      } else id = c.next;
    }
    end?.(api);
    assert.deepEqual(picks, [], "nicht alle Antworten verbraucht");
    return said.join("\n");
  }
  return { api, g, play, inv, f };
}

const base: StoryFlag[] = [
  "act2Started",
  "searchPursued",
  "act3Started",
  "act3LeftHome",
  "act3Shopped",
  "act3BagDelivered",
];
const door = (api: GameApi, id: string, scene: SceneId = "corridor46") =>
  scenes[scene].hotspots.find((h) => h.id === id)!.onUse(api);
const quietHint = (api: GameApi) => getActiveHints(api).some((q) => q.id === "act3.quiet");

/** Bis alles aus ist. */
function untilQuiet(t: ReturnType<typeof game>) {
  const { api, play, inv, f } = t;
  door(api, "door4601Enter");
  assert.match(play("Vordruck", "Ich frage sie"), /Warte mal/);
  door(api, "door4605");
  assert.match(play("Knöpfe", "weiterspielen"), /umfallen/);
  door(api, "door4604");
  assert.match(play("Tüte", "höre mich um"), /knistert/);
  door(api, "door4602Look");
  play("Einkaufsnetz", "Das Netz nehmen");
  assert.ok(inv.has("einkaufsnetz"));
  door(api, "door4604");
  play("Einkaufsnetz geben");
  assert.ok(!inv.has("einkaufsnetz") && inv.has("sicherungen"));
  door(api, "door4605");
  play("Sicherung auf das Brett");
  assert.ok(!inv.has("sicherungen"));
  door(api, "door4605");
  assert.match(play("weiterspielen"), /Zwei Könige/);
  door(api, "door4602Look");
  assert.match(play("zwei Könige", "Ich gehe mit"), /Salz und Pfeffer/);
  assert.ok(f.has("act3QuietTv"));
}

describe("Akt III: eine Stunde Stille", () => {
  it("führt von Tür zu Tür bis zu einer Spur", () => {
    const t = game(base);
    assert.ok(quietHint(t.api));
    untilQuiet(t);
    door(t.api, "door4601Enter");
    assert.equal(t.g.dialog, "stilleStunde");
    assert.match(t.play("Miras Wand", "Aufzug", "Tür 4603"), /Hausschwamm hat Strom/);
    assert.ok(t.f.has("act3QuietDone") && t.f.has("act3ClueQuiet"));
    assert.match(t.g.texts.at(-1)!, /Eine Spur/);
    assert.ok(!quietHint(t.api));
    const before = t.g.texts.length;
    for (const d of ["door4602", "door4604", "door4605"])
      door(t.api, `${d === "door4602" ? "door4602Look" : d}`);
    assert.equal(t.g.texts.length, before + 6);
  });

  it("nimmt die Dinge auch aus der Tasche an", () => {
    const { api, g, play, inv } = game([...base, "act3QuietAsked"], ["einkaufsnetz"]);
    combineItem("einkaufsnetz", { api, targetId: "door4604" } as never);
    assert.equal(g.dialog, "stilleNetz");
    play();
    combineItem("sicherungen", { api, targetId: "door4605" } as never);
    assert.equal(g.dialog, "stille4605");
    play("weiterspielen");
    combineItem("sicherungen", { api, targetId: "door4605" } as never);
    assert.equal(g.dialog, "stilleSchach");
    play();
    assert.ok(!inv.has("sicherungen"));
  });

  it("schließt an Miras Tüte an, aber nur für den, der sucht", () => {
    for (const [flags, next] of [
      [base, "stilleMira"],
      [base.filter((x) => x !== "searchPursued"), "miraSamstag"],
    ] as const) {
      const { api, g, play } = game(
        flags.filter((x) => x !== "act3BagDelivered"),
        ["miraEinkauf"],
      );
      door(api, "door4601Enter");
      play("schlafe auch", "Nichts sagen");
      assert.equal(g.dialog, next);
    }
  });

  it("zwingt niemanden und versperrt Miras Zimmer nicht", () => {
    const { api, g, play, f } = game([...base, "miraTrustEarned"]);
    door(api, "door4601Enter");
    play("Vordruck", "Heute nicht");
    assert.ok(!f.has("act3QuietAsked"));
    door(api, "door4601Enter");
    assert.match(play("hineingehen"), /Fragst du sie/);
    assert.equal(g.scene, "aptMira4601");
    // Zugesagt, aber noch nicht fertig: Die Tür führt wie immer hinein.
    f.add("act3QuietAsked");
    g.scene = "";
    door(api, "door4601Enter");
    assert.equal(g.scene, "aptMira4601");
    // Abends in 4603 ist es vorbei.
    f.add("act3StudioEntered");
    assert.ok(!quietHint(api));
  });

  it("lässt den Korridor vor Samstag und ohne Suche, wie er ist", () => {
    for (const flags of [[], base.filter((x) => x !== "searchPursued")] as StoryFlag[][]) {
      const { api, g } = game(flags);
      for (const d of ["door4602Look", "door4604", "door4605"]) door(api, d);
      assert.equal(g.dialog, "");
      assert.equal(g.texts.length, 5);
    }
  });

  it("räumt beim Zurückgehen alles ab", () => {
    const { api, f, inv } = game([...base, ...QUIET_FLAGS], ["einkaufsnetz", "sicherungen"]);
    backToFriday(api);
    assert.ok(!QUIET_FLAGS.some((x) => f.has(x)));
    assert.equal(inv.size, 0);
  });
});
