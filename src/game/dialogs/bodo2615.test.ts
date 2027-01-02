import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { scenes } from "../scenes";
import { npcPersonas, personaFlags } from "../npcPersonas";
import { buildSystemPrompt } from "../promptBuilder";
import type { GameApi, StoryFlag } from "../types";
import { abspannPanels, type EndingNo } from "../abspann";
import { dialogs } from "./index";
import { sundayDoor } from "./sonntag";
import { bodoDialogs } from "./bodo";
import { bodo2615Dialogs } from "./bodo2615";

const DAY: StoryFlag[] = ["metBodo", "paramedicsCutsceneSeen", "elevatorMaintBlocked"];

function world(...start: StoryFlag[]) {
  const flags = new Set<string>([...DAY, ...start]);
  const items = new Set<string>();
  const started: string[] = [];
  const api = {
    hasFlag: (f: string) => flags.has(f),
    setFlag: (f: string) => void flags.add(f),
    hasItem: (i: string) => items.has(i),
    addItem: (i: { id: string }) => void items.add(i.id),
    showText: () => {},
    startDialog: (id: string) => void started.push(id),
  } as unknown as GameApi;
  const open = (o: { requires?: StoryFlag[]; hiddenWhen?: StoryFlag[] }) =>
    (o.requires ?? []).every((f) => flags.has(f)) &&
    !(o.hiddenWhen ?? []).some((f) => flags.has(f));

  /** Ob die 2615 in einem von Bodos Gesprächen zur Wahl steht. */
  const offers = (dialog: string, line: string) =>
    bodoDialogs[dialog].lines[line].choices!.some((c) => c.nextDialog === "bodo2615" && open(c));
  const use = (scene: string, id: string) =>
    scenes[scene].hotspots.find((h) => h.id === id)!.onUse(api);

  /** Führt das Gespräch; `picks` sind Anfänge der gewählten Antworten. Gibt die Zeilen zurück. */
  const talk = (...picks: string[]) => {
    const { lines } = bodo2615Dialogs.bodo2615;
    const heard: string[] = [];
    let id: string | undefined = bodo2615Dialogs.bodo2615.start;
    while (id) {
      const line: (typeof lines)[string] = lines[id];
      assert.ok(line, `Zeile ${id} fehlt`);
      if (!open(line)) {
        id = line.next;
        continue;
      }
      heard.push(id);
      if (!line.choices) {
        id = line.end ? undefined : line.next;
        continue;
      }
      const choice =
        line.choices.length === 1
          ? line.choices[0]
          : line.choices.find((c) => picks.some((p) => c.text.startsWith(p)));
      assert.ok(choice, `keine Antwort für ${id}`);
      choice.action?.(api);
      id = choice.endsDialog ? undefined : choice.next;
    }
    return heard;
  };
  return { flags, items, started, offers, use, talk };
}

const HONEST = ["Ich habe die Sanitäter", "[ Nichts sagen"];

describe("Bodo und die 2615", () => {
  it("steht erst nach dem Blick auf das Siegel zur Wahl", () => {
    const w = world();
    assert.ok(!w.offers("bodoSmalltalk", "bk5"));
    w.use("hallway", "door2615Sealed");
    assert.ok(w.offers("bodoSmalltalk", "bk5"));
    assert.ok(w.offers("bodoConvinceLeave", "bcHub"));
    assert.ok(w.offers("bodoConvinceLeave2", "bd1"));
  });

  it("macht den Aufzug bei jeder Antwort frei und gibt die Karte", () => {
    for (const answer of ["Ich wohne vier", "Sie hätten", "[ Nichts sagen"]) {
      const w = world("saw2615Seal", "elevatorMaintSeen");
      const heard = w.talk(HONEST[0], answer);
      assert.ok(heard.includes("k1") && heard.includes("k6") && !heard.includes("k7"));
      assert.ok(w.flags.has("elevatorMaintCleared") && w.flags.has("bodo2615Told"));
      assert.ok(w.items.has("wartungsnotiz5610") && w.flags.has("bodoGaveWartungskarte"));
      assert.ok(!w.offers("bodoSmalltalk", "bk5"));
    }
  });

  it("kennt den Aufzug auch, wenn Layard ihn noch nicht gesehen hat", () => {
    const heard = world("saw2615Seal").talk(...HONEST);
    assert.ok(heard.includes("k3") && !heard.includes("k1"));
  });

  it("lässt den Aufzug nach einer Ausrede zu, und Layard kann sie zurücknehmen", () => {
    const w = world("saw2615Seal", "elevatorMaintSeen");
    assert.equal(w.talk("Nein.").at(-1), "e1");
    assert.ok(!w.flags.has("elevatorMaintCleared") && w.offers("bodoSmalltalk", "bk5"));
    assert.equal(w.talk(...HONEST)[0], "n1");
    assert.ok(w.flags.has("elevatorMaintCleared"));
  });

  it("lässt Bodo danach nicht mehr wegschicken", () => {
    const w = world("saw2615Seal", "elevatorMaintSeen", "knowsLotti");
    w.use("apt2612", "bodoNpc");
    w.talk(...HONEST);
    w.use("apt2612", "bodoNpc");
    assert.deepEqual(w.started, ["bodoConvinceLeave", "bodoSmalltalk"]);
  });

  it("geht auch nach dem heimlichen Weg, dann ohne Aufzug und ohne zweite Karte", () => {
    const w = world(
      "saw2615Seal",
      "elevatorMaintSeen",
      "elevatorMaintCleared",
      "bodoGaveWartungskarte",
    );
    const heard = w.talk(...HONEST);
    assert.ok(heard.includes("k7"));
    assert.ok(!heard.some((id) => ["k1", "k4", "k5", "k6", "c1", "c3"].includes(id)));
    assert.ok(!w.items.has("wartungsnotiz5610"));
  });

  it("streitet das Klopfen auch im KI-Gespräch nicht ab", () => {
    const prompt = (...flags: StoryFlag[]) =>
      buildSystemPrompt(npcPersonas.bodo, {
        sceneTitle: "Wohnung 2612",
        resonance: 30,
        activeFlags: flags.filter((f) => personaFlags(npcPersonas.bodo).includes(f)),
        playedDialogIds: [],
      });
    const before = prompt("metBodo", "paramedicsArrived");
    assert.match(before, /streitest es aber nicht ab/);
    const after = prompt("metBodo", "paramedicsArrived", "bodo2615Told");
    assert.match(after, /redest offen darüber/);
    assert.doesNotMatch(after, /weichst du aus/);
    // Die Sperre kennt er, solange sie gilt.
    assert.match(prompt("metBodo", "elevatorMaintBlocked"), /auf der Anzeige stehst du/);
    assert.doesNotMatch(
      prompt("metBodo", "elevatorMaintBlocked", "elevatorMaintCleared"),
      /auf der Anzeige stehst du/,
    );
  });

  /** Alle Texte eines Gesprächs, die bei diesen Merkern zu sehen sind. */
  const visible = (id: string, ...flags: StoryFlag[]) =>
    Object.values(dialogs[id].lines)
      .filter(
        (x) =>
          (x.requires ?? []).every((f) => flags.includes(f)) &&
          !(x.hiddenWhen ?? []).some((f) => flags.includes(f)),
      )
      .map((x) => x.text)
      .join(" ");

  it("klingt am Freitag und am Samstag nach, sonst bleibt alles beim Alten", () => {
    const friday: StoryFlag[] = ["act2Started", "bodoKnownAct1", "ennisKnownAct1"];
    const cases: [string, StoryFlag[], RegExp, RegExp][] = [
      ["bodoSmalltalk", friday, /an jede Tür geklopft/, /heute einen Termin/],
      ["ennisSmalltalk", friday, /Der Hausmeister war eben da/, /Gut geschlafen/],
      ["bodoHeise", [], /Ich habe gesagt: Ja\. Ich\./, /Nur, ob sich jemand beschwert hat/],
      ["studioTorben", [], /Er selbst\./, /nie jemand beschwert/],
    ];
    for (const [id, flags, told, plain] of cases) {
      assert.match(visible(id, ...flags, "bodo2615Told"), told, id);
      assert.doesNotMatch(visible(id, ...flags), told, id);
      assert.match(visible(id, ...flags), plain, id);
    }
  });

  it("klingt in der Laube und im Abspann nach", () => {
    const sunday = (...flags: StoryFlag[]) => {
      let text = "";
      sundayDoor({
        hasFlag: (f: StoryFlag) => flags.includes(f),
        showText: (lines: string[]) => void (text = lines.join(" ")),
      } as unknown as GameApi);
      return text;
    };
    assert.match(sunday("metBodo", "bodo2615Told"), /„Marschke“, sagt er/);
    assert.doesNotMatch(sunday("metBodo"), /„Marschke“/);
    const evening = (end: EndingNo) =>
      abspannPanels(end, (f) => f === "metBodo" || f === "bodo2615Told")
        .find((p) => p.id === "bodo")!
        .lines.join(" ");
    for (const end of [1, 2, 3, 5] as EndingNo[]) assert.match(evening(end), /seit Februar/);
    assert.match(evening(4), /niemand auf/);
  });
});
