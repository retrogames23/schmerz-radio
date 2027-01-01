import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { combineGarden, gardenReachable, gartenDialogs } from "./garten";
import { mapPlaces } from "../mapSector28";
import { backToFriday } from "./samstag";
import { NET_HOSTS } from "../netHosts";
import { CHANNELS } from "../tv/channels";
import { scenes } from "../scenes";
import type { DialogChoice, DialogLine, GameApi, StoryFlag } from "../types";

function game(flags: StoryFlag[]) {
  const f = new Set<string>(flags);
  const items = new Set<string>();
  const log: string[] = [];
  const places: string[] = [];
  const api = {
    hasFlag: (x: string) => f.has(x),
    setFlag: (x: string) => void f.add(x),
    clearFlag: (x: string) => void f.delete(x),
    markFriday: () => {},
    restoreFriday: () => false,
    hasItem: (x: string) => items.has(x),
    addItem: (x: { id: string }) => void items.add(x.id),
    removeItem: (x: string) => void items.delete(x),
    showText: (t: string[]) => void log.push(`text:${t.join(" ")}`),
    startDialog: (id: string) => void log.push(`dialog:${id}`),
    goTo: (s: string) => void places.push(s),
  } as unknown as GameApi;
  return { api, last: () => log[log.length - 1], place: () => places[places.length - 1] };
}
const knock = (g: ReturnType<typeof game>) => {
  const spot = Object.values(scenes)
    .flatMap((s) => s.hotspots)
    .find((h) => h.id === "door2614Ennis")!;
  spot.onUse(g.api);
  return g.last();
};

/** Spielt einen Dialog; `picks` sind die gewählten Antworten der Reihe nach. */
function play(g: ReturnType<typeof game>, id: string, picks: RegExp[]) {
  const t = gartenDialogs[id];
  const queue = [...picks];
  const seen: string[] = [];
  let next: string | undefined = t.start;
  for (let n = 0; next; n++) {
    assert.ok(n < 40, `${id} dreht sich im Kreis`);
    const line: DialogLine = t.lines[next];
    assert.ok(line, `${id}: Zeile ${next} fehlt`);
    const hidden =
      (line.requires ?? []).some((x) => !g.api.hasFlag(x)) ||
      (line.hiddenWhen ?? []).some((x) => g.api.hasFlag(x));
    if (hidden) {
      next = line.next;
      continue;
    }
    seen.push(line.id);
    const choices = line.choicesFn?.(g.api) ?? line.choices;
    if (choices) {
      const want = queue.shift();
      assert.ok(want, `${id}: keine Antwort für ${line.id}`);
      const c: DialogChoice | undefined = choices.find((x) => want.test(x.text));
      assert.ok(c, `${id}: ${want} fehlt`);
      c.action?.(g.api);
      next = c.endsDialog || c.nextDialog ? undefined : c.next;
    } else next = line.end ? undefined : line.next;
  }
  assert.equal(queue.length, 0);
  t.onEnd?.(g.api);
  return seen;
}

const FRIDAY: StoryFlag[] = [
  "act2Started",
  "metEnnis",
  "tookFlyer",
  "ennisSawFlyer",
  "ennisCracked",
];
const SATURDAY: StoryFlag[] = [
  ...FRIDAY,
  "gardenSign",
  "gardenList",
  "act3Started",
  "act3LeftHome",
];

describe("Ennis und das Schild", () => {
  it("bleibt ohne Zeitungsnotiz beim alten Gespräch", () => {
    assert.equal(knock(game(FRIDAY)), "dialog:ennisAfterFlyer");
  });
  it("lässt in Akt I alles, wie es war", () => {
    const act1 = FRIDAY.filter((f) => f !== "act2Started");
    assert.equal(knock(game([...act1, "gardenNote"])), "dialog:ennisAfterFlyer");
  });
  it("verrät auf falsche Fragen nichts und macht wieder auf", () => {
    const g = game([...FRIDAY, "gardenNote"]);
    assert.equal(knock(g), "dialog:ennisSchild");
    play(g, "ennisSchild", [/Wann genau/]);
    play(g, "ennisSchild", [/Zeitung/, /üblich/]);
    assert.equal(g.api.hasFlag("gardenSign"), false);
    assert.equal(knock(g), "dialog:ennisSchild");
    play(g, "ennisSchild", [/Zeitung/, /Was fehlt/, /zurückgeben/]);
    assert.equal(g.api.hasFlag("gardenSign"), true);
    assert.match(knock(g), /pfeift/);
  });
  it("liest dieselbe Notiz, die auf seinem Rechner steht", () => {
    const host = NET_HOSTS.find((h) => h.host === "ennis.e67")!;
    const files = host.dynamicFiles!((f) => f === "ennisCracked");
    assert.match(files[".versteckt_presse.txt"].join(" "), /1991, korr, fernmeldetechniker/);
  });
});

describe("Der Brief", () => {
  it("gibt es nur am Samstag und nur, wer die Liste kennt", () => {
    assert.match(knock(game([...FRIDAY, "gardenSign", "gardenList"])), /^text:/);
    assert.match(knock(game(SATURDAY.filter((f) => f !== "gardenList"))), /^text:/);
    assert.match(knock(game([...SATURDAY, "act3StudioEntered"])), /^text:/);
    assert.equal(knock(game(SATURDAY)), "dialog:ennisBrief");
  });
  it("gibt Ennis erst heraus, wenn Layard das Ziel nennt", () => {
    const g = game(SATURDAY);
    for (const wrong of [/E81/, /Verwertungshof/, /noch nicht/]) play(g, "ennisBrief", [wrong]);
    assert.equal(gardenReachable(g.api), false);
    play(g, "ennisBrief", [/Kleingärten/, /Umschlag/]);
    assert.equal(gardenReachable(g.api), true);
    assert.match(knock(g), /Noch nicht/);
  });
  it("ist nach „Ab Freitagabend neu spielen“ wieder bei Ennis, Hinweise vom Freitag bleiben", () => {
    const g = game(SATURDAY);
    play(g, "ennisBrief", [/Kleingärten/, /Umschlag/]);
    backToFriday(g.api);
    assert.equal(g.api.hasItem("briefAnVater"), false);
    assert.equal(g.api.hasFlag("gardenLetter"), false);
    assert.equal(g.api.hasFlag("gardenSign"), true);
    assert.equal(g.api.hasFlag("gardenList"), true);
  });
});

describe("Die übrigen Hinweise", () => {
  it("zeigt die Tafel wie bisher und merkt sich die Liste nur, wenn er sie liest", () => {
    const g = game(["act2Started"]);
    assert.deepEqual(play(g, "zvsTafel", [/Weitergehen/]), ["t1", "t2b", "t3"]);
    assert.equal(g.api.hasFlag("gardenList"), false);
    g.api.setFlag("zvsSentTo5011");
    assert.deepEqual(play(g, "zvsTafel", [/lesen/]).slice(0, 4), ["t1", "t2", "t3", "g1"]);
    assert.equal(g.api.hasFlag("gardenList"), true);
  });
  it("führen über Gebäude und Datum nur zu Parzelle 24", () => {
    const rows = Object.values(gartenDialogs.zvsTafel.lines).map((x) => x.text);
    assert.deepEqual(
      rows
        .filter((t) => t.includes("E81") && t.includes("20. September"))
        .map((t) => t.slice(0, 11)),
      ["Parzelle 24"],
    );
    // 47 Tage vor dem 6. November, so lange schweigt Miras Brieffreund aus E81.
    assert.equal((Date.UTC(1997, 10, 6) - Date.UTC(1997, 8, 20)) / 86_400_000, 47);
  });
  it("zeigt im Bürgerfunk dasselbe Zeichen wie das Schild", () => {
    const sign = /Kupferdraht.*[Dd]rei Windungen.*nach innen/;
    assert.match(gartenDialogs.ennisSchild.lines.s9.text, sign);
    assert.ok(CHANNELS.find((c) => c.id === "z2")!.bulletins.some((b) => sign.test(b)));
  });
});

const use = (g: ReturnType<typeof game>, scene: string, id: string) => {
  scenes[scene].hotspots.find((h) => h.id === id)!.onUse(g.api);
  return g.last();
};
const garden = (g: ReturnType<typeof game>) =>
  mapPlaces(g.api).find((p) => p.id === "gaerten")!.travelTo;
const withLetter = (extra: StoryFlag[] = []) => {
  const g = game([...SATURDAY, "gardenLetter", ...extra]);
  g.api.addItem({ id: "briefAnVater" } as never);
  return g;
};

describe("Die Fahrt", () => {
  it("steht nur mit dem Brief auf der Karte und nur bis zum Abend in 4603", () => {
    assert.equal(garden(game(SATURDAY)), undefined);
    assert.equal(garden(withLetter()), "gartenWeg");
    assert.equal(garden(withLetter(["act3StudioEntered"])), undefined);
    assert.equal(garden(game([...SATURDAY, "gardenMet"])), "gartenWeg");
  });
  it("lässt den Brief an den falschen Toren nicht verloren gehen", () => {
    const g = withLetter();
    for (const no of ["9", "17"]) {
      assert.equal(use(g, "gartenWeg", `gate${no}`), `dialog:tor${no}`);
      assert.ok(combineGarden(g.api, "briefAnVater", `gate${no}`));
      assert.equal(g.last(), "dialog:torZu");
      play(g, `tor${no}`, [/durch das Tor/]);
      play(g, "torZu", []);
    }
    assert.ok(g.api.hasItem("briefAnVater"));
    assert.equal(g.place(), undefined);
  });
  it("öffnet Tor 24 mit dem Brief und danach immer", () => {
    const g = withLetter();
    assert.ok(combineGarden(g.api, "briefAnVater", "gate24"));
    assert.equal(g.last(), "dialog:torAuf");
    play(g, "torAuf", [/Hineingehen/]);
    assert.equal(g.place(), "gartenLaube");
    assert.equal(g.api.hasItem("briefAnVater"), false);
    assert.equal(use(g, "gartenWeg", "gate24"), "dialog:korrAnkunft");
    play(g, "korrAnkunft", []);
    assert.equal(use(g, "gartenLaube", "korr"), "dialog:korr");
  });
});

describe("Korr", () => {
  const inHut = (extra: StoryFlag[] = []) =>
    game([...SATURDAY, "gardenLetter", "gardenMet", "gardenKorrTalked", ...extra]);
  const TALK = [/nie bei Ennis/, /Nichts dazu/, /nicht mehr gleich/, /Fenster/];

  it("erzählt auf die falsche Frage nichts, und man kann weiterfragen", () => {
    const g = inHut();
    play(g, "korr", [/nie bei Ennis/, /Nichts dazu/, /Was hilft/, /Aufstehen/]);
    assert.equal(g.api.hasFlag("gardenWolny"), false);
    play(g, "korr", [/nicht mehr gleich/, /Fenster/, /Aufstehen/]);
    assert.equal(g.api.hasFlag("gardenWolny"), true);
  });
  it("lädt für Sonntag ein, mit und ohne Besuch beim Nachbarn", () => {
    for (const [visited, question] of [
      [[], /brechen Leute zusammen/],
      [["act3VisitedNeighbor"], /In E71 sitzt einer/],
    ] as [StoryFlag[], RegExp][]) {
      const g = inHut(visited);
      play(g, "korr", [...TALK, question, /Morgen um vier/]);
      assert.equal(g.api.hasFlag("gardenInvited"), true);
      assert.equal(knock(g), "dialog:ennisMorgen");
      play(g, "ennisMorgen", [/Gehen/]);
      assert.match(knock(g), /pfeift Ennis/);
    }
  });
  it("vergisst beim Zurückspringen auf Freitag den ganzen Besuch", () => {
    const g = inHut(["gardenInvited", "gardenEnnisTold"]);
    backToFriday(g.api);
    for (const f of ["gardenMet", "gardenKorrTalked", "gardenInvited", "gardenEnnisTold"] as const)
      assert.equal(g.api.hasFlag(f), false, f);
  });
});
