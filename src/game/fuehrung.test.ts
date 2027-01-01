import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { ACT3_UI_TEXT, act3MorningFrames } from "./cutscenes";
import { dialogs } from "./dialogs";
import { reportChoices } from "./dialogs/bericht";
import { saturdayBed } from "./dialogs/samstag";
import { searchDoor4603 } from "./dialogs/suche";
import { getActiveHints } from "./hints";
import { apartmentAct1Scenes } from "./scenes/apartmentAct1";
import { sectorAct1Scenes } from "./scenes/sectorAct1";
import type { GameApi, InventoryItemId, Scene, StoryFlag } from "./types";

/** Weiß der Spieler an jeder Stelle, was fehlt? Widerspricht kein Text dem Stand? */
function game(flags: StoryFlag[] = [], items: InventoryItemId[] = []) {
  const f = new Set<string>(flags);
  const inv = new Set<string>(items);
  const g = { dialog: "", text: "", keypad: 0 };
  const api = {
    hasFlag: (x: string) => f.has(x),
    setFlag: (x: string) => void f.add(x),
    clearFlag: (x: string) => void f.delete(x),
    hasItem: (x: string) => inv.has(x),
    addItem: (x: { id: string }) => void inv.add(x.id),
    removeItem: (x: string) => void inv.delete(x),
    getDisclosure: () => null,
    showText: (t: string[]) => void (g.text = t.join("\n")),
    startDialog: (id: string) => void (g.dialog = id),
    openKeypad: () => void g.keypad++,
    goTo: () => {},
  } as unknown as GameApi;
  const click = (scenes: Record<string, Scene>, scene: string, id: string) => {
    g.text = g.dialog = "";
    scenes[scene].hotspots.find((h) => h.id === id)!.onUse(api);
    return g.text;
  };
  /** Alle Zeilen, die ohne Auswahl der Reihe nach erscheinen. */
  const said = (id: string) => {
    const out: string[] = [];
    let k: string | undefined = dialogs[id].start as string;
    while (k) {
      const x: (typeof dialogs)[string]["lines"][string] = dialogs[id].lines[k];
      const ok = !x.requires?.some((r) => !f.has(r)) && !x.hiddenWhen?.some((h) => f.has(h));
      if (ok) out.push(x.text);
      k = ok && (x.end || x.choices || x.choicesFn) ? undefined : x.next;
    }
    return out.join("\n");
  };
  const hints = () => getActiveHints(api).map((q) => q.id);
  return { api, f, g, click, said, hints };
}

describe("Tastenfeld an der Quadrantenschleuse", () => {
  const pad = (flags: StoryFlag[], items: InventoryItemId[] = []) => {
    const x = game(flags, items);
    return { text: x.click(sectorAct1Scenes, "sectorDoor", "keypadCall"), ...x };
  };

  it("nennt den nächsten Schritt zum Stand", () => {
    assert.match(pad([]).text, /nichts zu suchen/);
    assert.match(pad(["protocolReceived"]).text, /E71, Zimmer 1534/);
    assert.match(pad(["protocolReceived", "sawEmptyOffice"]).text, /Leitstelle: 001/);
    assert.match(pad(["calledInsa2", "insaSentToKowalkForCode"]).text, /Frau Kowalk/);
    assert.match(pad(["knowsVossbeckPath"]).text, /Herr Brust/);
    assert.match(pad(["knowsVossbeckPath"], ["formblatt17V"]).text, /3603/);
  });

  it("nimmt den Code auch, wenn Layard ihn im eigenen Postfach gelesen hat", () => {
    assert.match(pad(["calledForCode"]).text, /noch nicht gelesen/);
    assert.equal(pad(["calledForCode", "readTagescodeMail"]).g.keypad, 1);
    // Danach ummelden darf ihm den gelesenen Code nicht wieder nehmen.
    assert.equal(pad(["calledForCode", "readTagescodeMail", "port2611Locked"]).g.keypad, 1);
    assert.equal(pad(["calledForCode", "port2611Locked"]).g.keypad, 0);
  });
});

describe("Nebenwege in Akt I", () => {
  it("holt Helkas Satz und Philippes Vollmacht nach", () => {
    const h = game(["metHelka", "talkedHelka2", "talkedHelka3", "kowalkHintedBodoHelka"]);
    h.click(apartmentAct1Scenes, "hallway", "door2610Helka");
    assert.equal(h.g.dialog, "helkaPhrase");
    assert.match(h.said("helkaPhrase"), /Türschild/);

    const p = game([
      "paramedicsArrived",
      "protocolReceived",
      "talkedPhilippeAfter",
      "sawEmptyOffice",
      "philippeAskedFavor",
      "refusedB3Favor",
    ]);
    p.click(apartmentAct1Scenes, "apt2613", "philippeNpc");
    assert.notEqual(p.g.dialog, "philippeFavorAgain");
    p.f.add("kowalkOfferedForgery");
    p.click(apartmentAct1Scenes, "apt2613", "philippeNpc");
    assert.equal(p.g.dialog, "philippeFavorAgain");
    dialogs.philippeFavorAgain.lines.pg2.choices![0].action!(p.api);
    assert.ok(p.api.hasItem("b3Authorization") && !p.f.has("refusedB3Favor"));
  });

  it("begrüßt Philippe als Bekannten, wenn man ihm schon begegnet ist", () => {
    assert.match(game(["metPhilippeBefore"]).said("philippeAtDoor"), /vorhin erst gesehen/);
    assert.doesNotMatch(game().said("philippeAtDoor"), /vorhin erst gesehen/);
  });
});

describe("Akt II", () => {
  it("sagt, wo die Mappe liegt und warum Layard noch nicht schläft", () => {
    const { api, click, f } = game(["act2Started", "zvsIntakeDone", "act2LetterPickedUp"]);
    const intro = () => (apartmentAct1Scenes.apartment.intro as (a: GameApi) => string)(api);
    assert.equal(reportChoices(api)[0].next, "mHome");
    assert.match(intro(), /graue Mappe/);
    assert.match(click(apartmentAct1Scenes, "apartment", "bed"), /Frau Sasse/);
    f.add("tookReportFolder").add("reportFiled");
    assert.match(intro(), /Bericht ist abgegeben/);
  });

  it("zeigt Nebenaufgaben aus Akt I weiter, am Samstag nicht mehr", () => {
    const { hints, f } = game(["act2Started", "saw5610Door", "philippeAskedFavor"]);
    assert.ok(hints().includes("act1.serverRoom5610") && hints().includes("act1.b3Authorization"));
    f.add("act3Started");
    assert.ok(!hints().some((id) => id.startsWith("act1.")));
  });

  it("spricht am Freitag nicht mehr vom Urlaub", () => {
    assert.match(game().said("ennisAtDoor"), /Urlaub/);
    assert.doesNotMatch(game(["act2Started"]).said("ennisAtDoor"), /Urlaub/);
    assert.doesNotMatch(game(["act2Started"]).said("okwu1"), /1534|Stegmann/);
  });
});

describe("Akt III", () => {
  const search: StoryFlag[] = ["act2Started", "act3Started", "act3LeftHome", "searchPursued"];

  it("lässt Setsuko auf den Scheck ansprechen, auch ohne die Tür", () => {
    const { api, f } = game([...search, "act3HanneTold"]);
    const texts = () =>
      dialogs.setsukoHub.lines.sh1.choicesFn!(api)
        .map((c) => c.text)
        .join("\n");
    assert.match(texts(), /Bankscheck/);
    f.add("act3ClueSeal").add("act3ClueHeise");
    assert.doesNotMatch(texts(), /Bankscheck/);
  });

  it("sagt bei Kora und an Tür 4603, was fehlt", () => {
    const { api, f, g } = game([...search, "act3ClueSeal", "act3ClueHeise"]);
    assert.ok(dialogs.studioKora.lines.k1.choicesFn!(api).some((c) => c.next === "v1"));
    f.add("act3VisitedNeighbor");
    assert.ok(!dialogs.studioKora.lines.k1.choicesFn!(api).some((c) => c.next === "v1"));
    for (const [flag, want] of [
      ["elsnerOrderTold", /Hanne/],
      ["act3HanneTold", /Setsuko/],
    ] as const) {
      f.add(flag);
      searchDoor4603(api);
      assert.match(g.text, want);
    }
  });

  it("schickt vom Bett aus nicht noch einmal zum Einkaufen", () => {
    const { api, f, g } = game(search);
    saturdayBed(api);
    assert.match(g.text, /Konbini/);
    f.add("act3Shopped");
    saturdayBed(api);
    assert.match(g.text, /4601/);
  });

  it("behauptet nur, was zum Brief passt", () => {
    const c = {
      evidence: false,
      pursued: false,
      dropped: false,
      called: false,
      arrested: false,
      bearing: false,
      order: false,
      okwuList: false,
      verdict: false,
    };
    const night = (letter: boolean) =>
      act3MorningFrames({ ...c, letter })
        .flat()
        .join("\n");
    assert.match(night(true), /Umschlag/);
    assert.doesNotMatch(night(false), /Umschlag/);
    assert.match(ACT3_UI_TEXT.backHint(false, false), /Hanne/);
    assert.match(ACT3_UI_TEXT.backHint(true, true), /bleibt abgegeben/);
  });
});
