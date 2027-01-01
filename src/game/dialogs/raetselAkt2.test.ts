import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { combineItem } from "../combine";
import { getActiveHints } from "../hints";
import { communalE67Scenes } from "../scenes/communalE67";
import { kellerE67Scenes } from "../scenes/kellerE67";
import { konbiniE67Scenes } from "../scenes/konbiniE67";
import type { DialogChoice, GameApi, InventoryItemId, StoryFlag } from "../types";
import { evidenceResult, openSheets, reportChoices } from "./bericht";
import { dialogs } from "./index";

/** Kleines Spiel: führt Dialoge mit denselben Regeln wie der Spielkern. */
function game(flags: StoryFlag[] = [], items: InventoryItemId[] = []) {
  const f = new Set<string>(flags);
  const inv = new Map<string, string>(items.map((i) => [i, i]));
  const g = { dialog: "", texts: [] as string[], tube: 0 };
  const api = {
    hasFlag: (x: string) => f.has(x),
    setFlag: (x: string) => void f.add(x),
    clearFlag: (x: string) => void f.delete(x),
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
    openPneumaticTube: () => void g.tube++,
    goTo: () => {},
  } as unknown as GameApi;
  const ok = (x: { requires?: StoryFlag[]; hiddenWhen?: StoryFlag[] }) =>
    !x.requires?.some((k) => !f.has(k)) && !x.hiddenWhen?.some((k) => f.has(k));

  /** Spielt den offenen Dialog, wählt nacheinander die Antworten, die `picks` enthalten. */
  function play(...picks: string[]) {
    const said: string[] = [];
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
        id = dialogs[g.dialog].start;
      } else id = c.next;
    }
    assert.deepEqual(picks, [], "nicht alle Antworten verbraucht");
    return said.join("\n");
  }
  return { api, g, play, inv, f };
}

const click = (api: GameApi, id: string) => {
  const all = [communalE67Scenes, kellerE67Scenes, konbiniE67Scenes].flatMap((s) =>
    Object.values(s).flatMap((x) => x!.hotspots),
  );
  all.find((h) => h.id === id)!.onUse(api);
};
const reportHint = (api: GameApi) =>
  getActiveHints(api)
    .map((q) => q.id)
    .filter((id) => ["act2.stamp", "act2.report", "act2.reportHand"].includes(id))
    .join();
const friday: StoryFlag[] = ["act2Started", "zvsIntakeDone", "tookReportFolder"];

describe("Eingangsstempel", () => {
  it("hält den Bericht auf, bis Layard sich die Mappe selbst schickt", () => {
    const { api, g, play, inv, f } = game(friday, ["erhebungsmappe"]);
    assert.equal(reportChoices(api)[0].next, "mNo1");
    assert.equal(reportHint(api), "act2.stamp");
    api.startDialog("cafeteriaBrust");
    play("Eingangsstempel");
    assert.ok(!f.has("reportReceived"));
    click(api, "cafeteriaPneumaticTube");
    assert.equal(g.dialog, "rohrpostMappe");
    assert.match(play("5011", "E70-K", "3602"), /Für dieses Jahr/);
    assert.ok(f.has("reportReceived"));
    assert.match(inv.get("erhebungsmappe")!, /eingegangen/);
    assert.equal(reportChoices(api)[0].next, "mStamped");
    assert.equal(reportHint(api), "act2.reportHand");
    click(api, "cafeteriaPneumaticTube");
    assert.equal(g.texts.length, 2);
  });

  it("führt in 5011 ohne Stempel hinaus und mit Stempel zum Bericht", () => {
    const { api } = game(friday, ["erhebungsmappe"]);
    const lines = dialogs.sasse5011.lines;
    assert.ok(lines.mNo6.end && lines.mStill.end);
    assert.equal(lines.mStamped.next, "m0");
    assert.equal(lines.mNo5.choices!.length, 1);
    lines.mNo5.choices![0].action!(api);
    assert.equal(reportChoices(api)[0].next, "mStill");
  });

  it("lässt alte Spielstände mit abgegebenem Bericht in Ruhe", () => {
    const { api, g } = game([...friday, "reportFiled"], ["erhebungsmappe", "lieferschein"]);
    assert.equal(reportChoices(api)[0].next, "mMore");
    click(api, "cafeteriaPneumaticTube");
    assert.equal(g.dialog, "");
  });

  it("versperrt die Quittung für Tilla nicht", () => {
    const { api, g, play } = game(
      [...friday, "forgedQuittung4317"],
      ["erhebungsmappe", "quittungForged4317"],
    );
    click(api, "cafeteriaPneumaticTube");
    play("Quittung 4317-K");
    assert.equal(g.tube, 1);
  });

  it("nimmt die Mappe auch als Gegenstand an", () => {
    for (const [target, dialog] of [
      ["cafeteriaPneumaticTube", "rohrpostMappe"],
      ["brustSpot", "brustStempel"],
    ]) {
      const { api, g } = game(friday, ["erhebungsmappe"]);
      combineItem("erhebungsmappe", { api, targetId: target, targetKind: "hotspot" });
      assert.equal(g.dialog, dialog);
    }
  });
});

describe("Die Kasse", () => {
  it("führt über Setsuko zu Fach vier und einem Blatt ohne Folgen", () => {
    const { api, g, play, f } = game(["act2Started", "metSetsuko"]);
    click(api, "konbiniRegister");
    play("mitschreiben");
    assert.ok(api.hasItem("kasseNotiz"));
    api.startDialog("setsukoHub");
    play("übersetzen", "Was hat keiner abgeholt");
    assert.equal(g.dialog, "setsukoKasse");
    api.startDialog("krollKonbini");
    play("Ich weiß, was die Kasse sagt", "Blatt behalten");
    assert.ok(f.has("fachVierOpened") && api.hasItem("lieferschein"));
    assert.deepEqual(
      openSheets(api).map((s) => s.id),
      ["slip"],
    );
    f.add("sheetSlip");
    assert.equal(evidenceResult(api), "none");
    g.dialog = "";
    click(api, "konbiniRegister");
    assert.equal(g.dialog, "");
  });

  it("bleibt am ersten Abend und am Samstag still, wenn nichts notiert ist", () => {
    for (const flags of [[], ["act2Started", "act3Started"]] as StoryFlag[][]) {
      const { api, g } = game(flags);
      click(api, "konbiniRegister");
      assert.equal(g.dialog, "");
    }
  });

  it("lässt sich am Samstag noch zu Ende bringen", () => {
    const { api, g } = game(["act2Started", "act3Started", "kasseNoted", "kasseTranslated"]);
    click(api, "konbiniRegister");
    assert.equal(g.dialog, "krollFachVier");
  });
});

describe("Eilpost", () => {
  it("braucht das Kondom und Klappe 36, dann bekommt Helka ihren Brief", () => {
    const { api, g, play, f } = game(["act2Started", "metHelka"]);
    click(api, "rohrpostKeller");
    play("Hinter die 26", "nicht dabei");
    api.addItem({ id: "condom", name: "Kondom", description: "" });
    click(api, "rohrpostKeller");
    play("Hinter die 26", "Kondom", "Klappe 26", "Klappe 16", "Klappe 46", "Klappe 36");
    assert.ok(f.has("eilpostSent") && !api.hasItem("condom"));
    click(api, "cafeteriaPneumaticTube");
    assert.ok(api.hasItem("eilpostBuechse"));
    combineItem("eilpostBuechse", { api, targetId: "door2610Helka", targetKind: "hotspot" });
    assert.equal(g.dialog, "helkaEilpost");
    play();
    assert.ok(f.has("eilpostDelivered") && !api.hasItem("eilpostBuechse"));
  });

  it("nennt den Donnerstag passend zum Tag und genau einmal", () => {
    for (const [flags, want] of [
      [[], "Heute ist"],
      [["act2Started"], "Gestern war"],
      [["act2Started", "act3Started"], "Vorgestern war"],
    ] as [StoryFlag[], string][]) {
      const { api, play } = game(flags, ["eilpostBuechse"]);
      api.startDialog("helkaEilpost");
      const text = play();
      assert.match(text, new RegExp(`(${want}) Donnerstag\\.`));
      assert.equal(text.match(/(ist|war) Donnerstag\./g)!.length, 1);
    }
  });

  it("lässt die Büchse neben der Mappe durch dasselbe Rohr", () => {
    const { api, g } = game([...friday, "eilpostSent"], ["erhebungsmappe"]);
    click(api, "cafeteriaPneumaticTube");
    assert.ok(api.hasItem("eilpostBuechse"));
    click(api, "cafeteriaPneumaticTube");
    assert.equal(g.dialog, "rohrpostMappe");
  });
});
