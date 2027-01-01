import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { askedList, markAsked, restoreAsked, wasAsked } from "./askedChoices";
import { combineItem } from "./combine";
import { dialogs } from "./dialogs";
import { visibleLineId } from "./dialogs/hub";
import { REACTION_TARGETS, actsAsClick, pairLines, shrugFor } from "./itemReactions";
import { restorePersisted } from "./persistence";
import { scenes } from "./scenes";
import { canonicalCommand, gameDay } from "./terminal/machines";
import type { GameApi, InventoryItemId, StoryFlag } from "./types";

const hotspots = Object.values(scenes).flatMap((s) => s.hotspots);

function use(item: InventoryItemId, target: string, flags: StoryFlag[] = [], clickable = true) {
  const f = new Set<string>(flags);
  const inv = new Set<string>([item]);
  const out = { text: "", dialog: "", clicks: 0, inv, f };
  const api = {
    hasFlag: (x: string) => f.has(x),
    setFlag: (x: string) => void f.add(x),
    hasItem: (x: string) => inv.has(x),
    removeItem: (x: string) => void inv.delete(x),
    showText: (t: string[]) => void (out.text = t.join(" ")),
    startDialog: (d: string) => void (out.dialog = d),
  } as unknown as GameApi;
  combineItem(item, {
    api,
    targetId: target,
    targetKind: "hotspot",
    onClick: clickable
      ? () => {
          out.clicks++;
          hotspots.find((h) => h.id === target)!.onUse(api);
        }
      : undefined,
  });
  return out;
}

describe("Gegenstände auf Ziele", () => {
  it("nennt nur Ziele, die es gibt", () => {
    const ids = new Set(hotspots.map((h) => h.id));
    assert.deepEqual(
      [...REACTION_TARGETS].filter((t) => !ids.has(t)),
      [],
    );
  });

  it("gibt jeder Figur eine eigene Art abzulehnen", () => {
    const mute = hotspots.filter((h) => h.kind === "talk" && !shrugFor(h.id)).map((h) => h.id);
    assert.deepEqual([...new Set(mute)], []);
  });

  it("macht mit dem richtigen Ding dasselbe wie ein Klick", () => {
    const b3 = use("b3Ration", "philippeNpc", ["paramedicsArrived"]);
    assert.equal(b3.dialog, "philippeReceivesB3");
    assert.ok(!b3.inv.has("b3Ration") && b3.f.has("gaveB3ToPhilippe"));
    assert.equal(use("tillaTransfer", "kowalkSpot").dialog, "cafeteriaKowalk");
    assert.equal(use("medMask", "receptionist").f.has("wearingMedMask"), true);
    for (const [i, t] of [
      ["protocol", "insaInPerson"],
      ["teeRalf", "ralfKnown"],
      ["miraEinkauf", "door4601Enter"],
      ["belegAushangAufzug", "miraInRoom"],
      ["formblatt17V", "vossbeckSpot"],
      ["erhebungsmappe", "sasse"],
    ] as [InventoryItemId, string][])
      assert.ok(actsAsClick(i, t), `${i} → ${t}`);
  });

  it("lässt Lotti nur schnuppern: Die Dose bleibt für Philippe", () => {
    const r = use("b3Ration", "lottiSpot", ["knowsLotti"]);
    assert.match(r.text, /Philippes/);
    assert.ok(r.inv.has("b3Ration") && r.clicks === 0);
  });

  it("verrät am Radio nichts vorzeitig", () => {
    for (const t of ["hanne", "walter", "setsuko"]) assert.ok(actsAsClick("painRadio", t));
    assert.match(use("painRadio", "konbiniKroll").text, /neunzehn Uhr/);
    assert.match(use("painRadio", "konbiniKroll", ["act2Started"]).text, /Fundkiste/);
  });

  it("kennt Paare in beiden Reihenfolgen", () => {
    assert.ok(pairLines("teeRalf", "peppermint"));
    assert.equal(pairLines("teeRalf", "peppermint"), pairLines("peppermint", "teeRalf"));
    assert.equal(pairLines("teeRalf", "flyer"), undefined);
  });
});

describe("Zeit und Wiedersehen", () => {
  const first = (id: string, ...flags: StoryFlag[]) => {
    const t = dialogs[id];
    const line = visibleLineId(t, t.start, (f) => flags.includes(f));
    return t.lines[line!].text;
  };
  it("rückt die Uhr nach 19 Uhr, sobald Layard die Nachtsperre erlebt hat", () => {
    const time = (...fl: StoryFlag[]) => gameDay((f) => fl.includes(f)).time;
    assert.match(time(), /^16:14/);
    assert.match(time("calledForCode"), /^16:52/);
    assert.match(time("calledForCode", "krollKnownAct1"), /^19:/);
    assert.match(time("act2Started", "krollKnownAct1"), /^09:/);
  });
  it("stellt Tjark nur einmal vor", () => {
    assert.match(first("tjarkSmalltalk"), /Ich bin Tjark/);
    assert.match(first("tjarkSmalltalk", "tjarkSmalltalkDone"), /noch frei/);
    assert.match(first("tjarkSmalltalk", "tjarkSmalltalkDone", "dsaCharacterRolled"), /Schön/);
  });
  it("grüßt am Samstag anders als am Freitag", () => {
    const fri: StoryFlag[] = ["act2Started", "kowalkKnownAct1"];
    assert.match(first("cafeteriaKowalk", ...fri), /Frühstück/);
    assert.match(first("cafeteriaKowalk", ...fri, "act3Started"), /Samstags ist zu/);
    assert.match(first("cafeteriaKowalk", ...fri, "act3Started", "kowalkAct3Greeted"), /Liste/);
  });
  it("grüßt auch in E71 am Samstag nicht wie am Vormittag danach", () => {
    const sat: StoryFlag[] = ["act2Started", "act3Started"];
    assert.match(first("herbertTalk", ...sat, "herbertKnownAct1"), /auch samstags/);
    assert.match(first("receptionAkt2", ...sat, "receptionKnownAct1"), /Besuchszeit/);
    assert.match(first("mikaelReject", ...sat, "mikaelKnownAct1"), /nicht im Dienst/);
    assert.match(first("ralfTalk", ...sat, "metRalf"), /Tauben/);
  });
  it("sagt bei offenem Laden nicht, das Fach bleibe zu", () => {
    const k = dialogs.krollKonbini;
    const at = (...fl: StoryFlag[]) => visibleLineId(k, "n1", (f) => fl.includes(f));
    assert.equal(at(), "n1");
    assert.equal(at("act2Started"), "n1b");
  });
});

describe("Kleinigkeiten", () => {
  it("versteht hilfe wie help", () => assert.equal(canonicalCommand("hilfe"), "help"));
  it("merkt sich gestellte Fragen im Spielstand", () => {
    restoreAsked(undefined);
    markAsked("a", "Wer sind Sie?");
    const raw = { scene: "apartment", flags: [], askedChoices: askedList() };
    restoreAsked([]);
    assert.ok(!wasAsked("a", "Wer sind Sie?"));
    restoreAsked(
      restorePersisted(raw, (id): id is "apartment" => id === "apartment")!.askedChoices,
    );
    assert.ok(wasAsked("a", "Wer sind Sie?") && !wasAsked("b", "Wer sind Sie?"));
  });
});
