import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { dialogs } from "./index";
import { meldungDialogs, meldungNight, meldungStand } from "./meldung";
import { sundayDoor } from "./sonntag";
import { abspannPanels, type EndingNo } from "../abspann";
import { backToFriday } from "./samstag";
import { npcPersonas, personaFlags } from "../npcPersonas";
import { buildSystemPrompt } from "../promptBuilder";
import { scenes } from "../scenes";
import type { DialogChoice, DialogLine, GameApi, StoryFlag } from "../types";

function game(flags: StoryFlag[], start: string[] = []) {
  const f = new Set<string>(flags);
  const items = new Set<string>(start);
  const log: string[] = [];
  const api = {
    hasFlag: (x: string) => f.has(x),
    setFlag: (x: string) => void f.add(x),
    clearFlag: (x: string) => void f.delete(x),
    markFriday: () => {},
    restoreFriday: () => false,
    startCutscene: () => {},
    hasItem: (x: string) => items.has(x),
    addItem: (x: { id: string }) => void items.add(x.id),
    removeItem: (x: string) => void items.delete(x),
    showText: (t: string[]) => void log.push(`text:${t.join(" ")}`),
    startDialog: (id: string) => void log.push(id),
    goTo: () => {},
  } as unknown as GameApi;
  const knock = (id: string) => {
    Object.values(scenes)
      .flatMap((s) => s.hotspots)
      .find((h) => h.id === id)!
      .onUse(api);
    return log[log.length - 1];
  };
  return {
    api,
    f,
    helka: () => knock("door2610Helka"),
    ennis: () => knock("door2614Ennis"),
    sleep: () => {
      meldungNight(api);
      f.add("act3Started").add("act3LeftHome");
    },
  };
}

/** Spielt einen Dialog; `picks` sind die gewählten Antworten der Reihe nach. */
function play(g: ReturnType<typeof game>, id: string, ...picks: RegExp[]) {
  const t = meldungDialogs[id] ?? dialogs[id];
  const shown = (x: { requires?: StoryFlag[]; hiddenWhen?: StoryFlag[] }) =>
    (x.requires ?? []).every((r) => g.f.has(r)) && !(x.hiddenWhen ?? []).some((h) => g.f.has(h));
  t.onStart?.(g.api);
  let next: string | undefined = t.start;
  const queue = [...picks];
  const seen: string[] = [];
  while (next) {
    const line: DialogLine = t.lines[next];
    assert.ok(line, `${id}: Zeile ${next} fehlt`);
    if (!shown(line)) {
      next = line.next;
      continue;
    }
    seen.push(line.text);
    const choices: DialogChoice[] = (line.choicesFn?.(g.api) ?? line.choices ?? []).filter(shown);
    if (!choices.length) {
      next = line.end ? undefined : line.next;
      continue;
    }
    const want = queue.shift();
    assert.ok(want, `${id}: keine Antwort für ${line.id}`);
    const c: DialogChoice | undefined = choices.find((x) => want.test(x.text));
    assert.ok(c, `${id}: ${want} fehlt`);
    c.action?.(g.api);
    next = c.endsDialog || c.nextDialog ? undefined : c.next;
  }
  assert.equal(queue.length, 0);
  t.onEnd?.(g.api);
  return seen.join(" ");
}

const FRIDAY: StoryFlag[] = [
  "act2Started",
  "metHelka",
  "metEnnis",
  "tookFlyer",
  "helkaSawFlyer",
  "ennisSawFlyer",
  "ennisCracked",
  "talkedHelka2",
  "talkedHelka3",
  "helkaToldWire",
  "gardenNote",
  "gardenSign",
  "gardenList",
];
const CLOSE: StoryFlag[] = [...FRIDAY, "helkaHeideggerDone"];

describe("Wie Layard darauf kommt", () => {
  it("fehlt eine Hälfte, bleibt alles wie heute", () => {
    const ohneSchild = game(FRIDAY.filter((f) => f !== "gardenSign" && f !== "gardenNote"));
    assert.equal(ohneSchild.helka(), "helkaHeidegger");
    assert.equal(ohneSchild.ennis(), "ennisAfterFlyer");
  });
  it("reicht alten Spielständen den Draht nach", () => {
    const g = game(FRIDAY.filter((f) => f !== "helkaToldWire"));
    assert.match(g.ennis(), /^text:/);
    assert.equal(g.helka(), "helkaNachtrag");
    play(g, "helkaNachtrag");
    assert.equal(g.helka(), "helkaDraht");
    assert.equal(g.ennis(), "ennisMeldung");
  });
  it("erzählt den Draht im dritten Gespräch", () => {
    const g = game([]);
    assert.match(play(g, "helkaSmalltalk2", /Beenden/), /drei Windungen/);
    assert.ok(g.f.has("helkaToldWire"));
  });
  it("lässt den Weg zu Heidegger offen", () => {
    const d1 = meldungDialogs.helkaDraht.lines.d1.choices!.find((c) => /anderem/.test(c.text))!;
    const next = d1.nextDialog as (a: GameApi) => string;
    assert.equal(next(game(FRIDAY).api), "helkaHeidegger");
    assert.equal(next(game(CLOSE).api), "helkaHeideggerShort");
  });
});

describe("Layard sagt es Ennis", () => {
  const told = (flags = FRIDAY) => {
    const g = game(flags);
    play(g, g.ennis(), /es ihm sagen/, /Helka Vint/);
    assert.match(g.ennis(), /^text:/);
    return g;
  };
  it("am Samstag hängt das Schild, und der Brief bleibt erreichbar", () => {
    const g = told();
    g.sleep();
    assert.equal(g.helka(), "helkaSchild");
    assert.match(play(g, "helkaSchild"), /MELDET/);
    assert.match(g.helka(), /^text:.*MELDET/);
    assert.equal(g.ennis(), "ennisNachMeldung");
    play(g, "ennisNachMeldung");
    assert.equal(g.ennis(), "ennisBrief");
  });
  it("auch dann bekommt Helka Karstens Brief", () => {
    const g = told();
    g.sleep();
    g.api.addItem({ id: "eilpostBuechse" } as never);
    assert.equal(g.helka(), "helkaEilpostSchlitz");
    play(g, "helkaEilpostSchlitz");
    assert.ok(g.f.has("eilpostDelivered"));
    assert.equal(g.helka(), "helkaSchild");
  });
  it("gilt auch, wenn Helka schon gehen wollte", () => {
    const g = told([...CLOSE, "meldungHelkaKnows", "meldungHelkaAsked"]);
    g.sleep();
    assert.equal(g.helka(), "helkaSchild");
  });
  it("ohne Namen fragt er am Samstag noch einmal, genau einmal von sich aus", () => {
    const g = game(FRIDAY);
    play(g, g.ennis(), /es ihm sagen/, /nicht sagen/);
    g.sleep();
    assert.equal(g.ennis(), "ennisFragt");
    play(g, "ennisFragt", /nicht sagen/);
    assert.equal(g.ennis(), "ennisBrief");
    g.f.add("gardenLetter");
    play(g, g.ennis(), /Namen/, /Helka Vint/);
    assert.match(play(g, g.helka()), /schneller als Layard/);
  });
});

describe("Helka sagt es selbst", () => {
  const ask = (flags: StoryFlag[]) => {
    const g = game(flags);
    play(g, g.helka(), /nach innen/, /Korr/, /selbst/);
    assert.notEqual(g.helka(), "helkaDraht");
    g.sleep();
    return g;
  };
  it("geht hinüber, wenn Layard ihr nähergekommen ist", () => {
    for (const first of ["helka", "ennis"] as const) {
      const g = ask(CLOSE);
      assert.match(g[first](), /^text:.*Pausen/);
      assert.equal(g.helka(), "helkaNachBesuch");
      assert.equal(g.ennis(), "ennisNachBesuch");
      assert.equal(g.ennis(), "ennisBrief");
      assert.equal(g.helka(), "helkaHeideggerShort");
      g.f.add("gardenLetter");
      assert.match(g.ennis(), /^text:/);
    }
  });
  it("bleibt sonst vor der Tür stehen, und Layard kann es noch tun", () => {
    const g = ask(FRIDAY);
    assert.equal(g.helka(), "helkaGezoegert");
    play(g, "helkaGezoegert", /sage ich/);
    assert.equal(g.ennis(), "ennisBrief");
    g.f.add("gardenLetter");
    assert.equal(g.ennis(), "ennisMeldung");
  });
});

describe("Layard schweigt", () => {
  it("und kann es sich am Samstag anders überlegen", () => {
    const g = game(CLOSE);
    play(g, g.helka(), /nach innen/, /geraten/);
    assert.ok(!g.f.has("meldungHelkaKnows"));
    g.sleep();
    assert.match(play(g, g.helka(), /nicht geraten/, /Nichts/), /noch einmal geraten/);
    assert.equal(g.helka(), "helkaSamstag");
    assert.match(play(g, "helkaSamstag", /selbst/), /nichts von mir erwartet/);
    assert.equal(g.helka(), "helkaHeideggerShort");
  });
  it("sie merkt, dass er es Ennis nicht gesagt hat", () => {
    const g = game(CLOSE);
    play(g, g.helka(), /nach innen/, /Korr/, /ihm sagen/);
    g.sleep();
    assert.match(play(g, g.helka(), /Nichts dazu/), /nicht gesagt/);
  });
});

it("„Ab Freitagabend neu spielen“ nimmt den Samstag zurück, auch ohne gemerkten Freitag", () => {
  const g = game([...FRIDAY, "act3Started", "act3LeftHome", "gardenLetter"]);
  play(g, g.ennis(), /es ihm sagen/, /Helka Vint/);
  g.helka();
  backToFriday(g.api);
  assert.deepEqual(
    [...g.f].filter((x) => x.startsWith("meldung")),
    [],
  );
});

describe("Wie es ausgeht", () => {
  const sunday = (flags: StoryFlag[]) => {
    const g = game([...FRIDAY, "act3Started", ...flags]);
    meldungNight(g.api);
    let text = "";
    sundayDoor({ ...g.api, showText: (t: string[]) => void (text = t.join(" ")) } as GameApi);
    const end = (n: EndingNo) =>
      abspannPanels(n, (f) => g.f.has(f))
        .find((p) => p.id === "helka")!
        .lines.join(" ");
    return { g, text, end, stand: meldungStand((f) => g.f.has(f)) };
  };
  const KNOWS: StoryFlag[] = ["meldungHelkaKnows", "meldungHelkaAsked"];
  it("ohne Gespräch bleibt alles wie heute", () => {
    const s = sunday([]);
    assert.equal(s.stand, null);
    assert.match(s.text, /auch nicht hinein\.( |$)/);
    assert.match(s.end(5), /Handbreit weiter/);
  });
  it("zeigt in jedem Ende denselben Ausgang", () => {
    const cases: [StoryFlag[], string, RegExp, RegExp][] = [
      [["meldungEnnisTold"], "schild", /nicht dabei/, /putzt es/],
      [[...KNOWS, "helkaHeideggerDone"], "besuch", /hineingegangen/, /zwei Stühle/],
      [KNOWS, "schweigen", /weiß, warum/, /ein Brot/],
      [["meldungGuessed"], "schweigen", /weiß, warum/, /ein Brot/],
      [[...KNOWS, "helkaHeideggerDone", "meldungEnnisTold"], "schild", /nicht dabei/, /putzt es/],
    ];
    for (const [flags, stand, door, credits] of cases) {
      const s = sunday(flags);
      assert.equal(s.stand, stand);
      assert.match(s.text, door);
      for (const n of [1, 2, 3, 4, 5] as const) assert.match(s.end(n), credits);
    }
    assert.match(sunday(["meldungEnnisTold", "eilpostDelivered"]).end(5), /putzt.*auf dem Amt/);
  });
  it("wer am Freitag nicht geklopft hat, holt es am Sonntag nicht heimlich nach", () => {
    const s = sunday([...KNOWS, "meldungHelkaTried", "eilpostDelivered"]);
    assert.equal(s.stand, "schweigen");
    assert.ok(!s.g.f.has("meldungHelkaWent"));
  });
  it("Ennis nickt ihr nur zu, wenn sie drinnen sitzt", () => {
    assert.match(play(sunday([...KNOWS, "helkaHeideggerDone"]).g, "sonntagEnde"), /nickt ihr zu/);
    assert.doesNotMatch(play(sunday(KNOWS).g, "sonntagEnde"), /nickt ihr zu/);
  });
});

describe("Korr in der Laube", () => {
  it("weiß es längst und erklärt die Antenne", () => {
    const g = game([...FRIDAY, "act3Started", "meldungEnnisTold", "meldungSchildSeen"]);
    const said = play(g, "korr", /wer Sie 1989/, /dabei lassen/, /Kabel/, /Nicken/, /Aufstehen/);
    assert.match(said, /Aufzugtür.*nach innen gebogen.*Antenne/);
    assert.throws(() => play(g, "korr", /wer Sie 1989/, /dabei/), /fehlt/);
  });
  it("nur, wer beide Seiten kennt, kann fragen", () => {
    const g = game(["act2Started", "act3Started", "gardenSign"]);
    assert.throws(() => play(g, "korr", /wer Sie 1989/), /fehlt/);
  });
});

describe("Helkas KI-Gespräch", () => {
  const prompt = (...flags: StoryFlag[]) => {
    const helka = npcPersonas.helka;
    assert.deepEqual(
      flags.filter((f) => !personaFlags(helka).includes(f)),
      [],
    );
    return buildSystemPrompt(helka, {
      sceneTitle: "Korridor 26",
      resonance: 30,
      activeFlags: flags,
      playedDialogIds: [],
    });
  };
  it("nennt Korr erst, wenn Layard es weiß, und leugnet die Meldung nie", () => {
    const fremd = prompt("metHelka");
    assert.match(fremd, /streitest du es nicht ab/);
    assert.doesNotMatch(fremd, /Kupferdraht/);
    const draht = prompt("metHelka", "helkaToldWire");
    assert.match(draht, /wer es war, sagst du nicht/);
    assert.match(draht, /weder ja noch nein/);
    assert.doesNotMatch(draht, /streitest du es nicht ab|Vater von Ennis/);
    const weiss = prompt("metHelka", "helkaToldWire", "meldungHelkaKnows");
    assert.match(weiss, /Streite das nie ab/);
    assert.doesNotMatch(weiss, /wer es war, sagst du nicht/);
  });
});
