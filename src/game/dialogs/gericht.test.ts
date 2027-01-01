import { beforeEach, describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { COURT_ROOMS, courtTime, setCourtTime, tickCourt, wallClock } from "../court/clock";
import { ABSENT, HEARINGS, lineAt, readingTime, WATER } from "../court/hearings";
import { act3CourtEndFrames, ACT3_UI_TEXT } from "../cutscenes";
import { getActiveHints } from "../hints";
import { restorePersisted } from "../persistence";
import { scenes } from "../scenes";
import { courtPhase, hearingIn } from "../scenes/gericht";
import type { DialogLine, GameApi, KnowledgeFlag, SceneId } from "../types";
import { KNOWLEDGE_ENTRIES } from "../knowledge";
import { beginCourtDay, COURT_FLAGS, gerichtDialogs, SASSE_RECORD } from "./gericht";
import { backToFriday } from "./samstag";

function game(flags: string[] = [], told: Partial<Record<KnowledgeFlag, string>> = {}) {
  const f = new Set<string>(flags);
  const items = new Set<string>();
  const texts: string[] = [];
  const cutscenes: string[] = [];
  let scene = "apartment";
  let open: string | undefined;
  const api = {
    hasFlag: (x: string) => f.has(x),
    setFlag: (x: string) => void f.add(x),
    clearFlag: (x: string) => void f.delete(x),
    markFriday: () => {},
    restoreFriday: () => false,
    hasItem: (x: string) => items.has(x),
    addItem: (x: { id: string }) => void items.add(x.id),
    removeItem: (x: string) => void items.delete(x),
    showText: (t: string[]) => void texts.push(t.join(" ")),
    startDialog: (id: string) => {
      assert.ok(gerichtDialogs[id], id);
      open = id;
    },
    startCutscene: (id: string) => void cutscenes.push(id),
    goTo: (id: string) => {
      assert.ok(scenes[id], id);
      scene = id;
    },
    getDisclosure: (k: KnowledgeFlag) => told[k] ?? null,
    getMiraFloors: () => [],
    getPhilippeFloor: () => 3,
  } as unknown as GameApi;
  /** Klickt an und spielt, was sich öffnet. Ohne passende Antwort die erste. */
  const use = (id: string, picks: RegExp[] = [], closeAt?: string): string[] => {
    const spot = scenes[scene].hotspots.find((h) => h.id === id);
    assert.ok(spot, `${scene}: ${id}`);
    assert.ok(spot.visible?.(api) ?? true, id);
    spot.onUse(api);
    const seen: string[] = [];
    while (open) {
      const t = gerichtDialogs[open];
      open = undefined;
      const visible = (at?: string) => {
        while (at) {
          const c = t.lines[at];
          assert.ok(c, `${t.id}: ${at}`);
          if ((c.requires ?? []).every((x) => f.has(x)) && !c.hiddenWhen?.some((x) => f.has(x)))
            return at;
          at = c.next;
        }
        return undefined;
      };
      let at: string | undefined = visible(t.start);
      assert.ok(at, `${t.id} beginnt leer`);
      let switched = false;
      while (at) {
        seen.push(at);
        assert.ok(seen.length < 120, t.id);
        if (at === closeAt) break;
        const line: DialogLine = t.lines[at];
        const choices = line.choices ?? line.choicesFn?.(api);
        if (choices) {
          const cs = choices.filter((c) => (c.requires ?? []).every((x) => f.has(x)));
          const c = cs.find((x) => picks.some((p) => p.test(x.text))) ?? cs[0];
          c.action?.(api);
          if (c.nextDialog) {
            api.startDialog(c.nextDialog as string);
            switched = true;
            break;
          }
          at = c.endsDialog ? undefined : visible(c.next);
        } else {
          assert.ok(line.end || line.next, `${t.id}/${at} führt nirgendwohin`);
          at = line.end ? undefined : visible(line.next);
        }
      }
      if (!switched) t.onEnd?.(api);
    }
    return seen;
  };
  return { api, f, items, texts, cutscenes, use, at: () => scene };
}

const ENDING1 = [
  "act2Started",
  "act3Started",
  "sheetBearing",
  "sheetOrder",
  "reportFiled",
  "metHanne",
];
const ENDING3 = [...ENDING1, "metSetsuko", "act3Arrested", "act3MetKora", "act3KoraConvinced"];

beforeEach(() => setCourtTime(0));

describe("Gerichtstag", () => {
  for (const [name, flags] of [
    ["Ende 1", ENDING1],
    ["Ende 1 mit Setsuko", [...ENDING1, "metSetsuko"]],
    ["Ende 3", ENDING3],
    ["Ende 3 nach Anruf", ["act3Started", "act3Arrested", "act3Called", "tookPainRadio"]],
  ] as const) {
    it(`${name}: von der Vorladung bis nach Hause`, () => {
      const g = game([...flags]);
      beginCourtDay(g.api);
      assert.equal(g.at(), "courtExterior");
      assert.ok(g.items.has("vorladung"));
      g.use("courtBus");
      assert.deepEqual(g.cutscenes, []);
      g.use("courtEntrance");
      g.use("courtStairs");
      assert.equal(g.at(), "courtHall", "erst durch die Schleuse");
      assert.ok(g.use("courtReception").includes("e5"));
      assert.deepEqual(g.use("courtReception"), ["e6"]);
      g.use("courtStairs");
      g.use("courtBench");
      assert.ok(!g.f.has("act3Testified"), "vor dem Aufruf wird niemand gerufen");
      const first = g.use("court105");
      assert.equal(first.includes("a2"), g.f.has("act3Arrested"));
      assert.equal(first.includes("a4"), g.f.has("metSetsuko") && !g.f.has("act3Arrested"));
      assert.equal(g.at(), "courtCorridor");
      g.use("court105");
      assert.equal(g.at(), "courtCorridor", "Zeugen warten draußen");
      const said = g.use("courtBench", [/Sitzen bleiben/]);
      assert.equal(said.includes("t11"), g.f.has("sheetBearing"));
      assert.equal(said.includes("t6"), g.f.has("act3Called"));
      assert.equal(said.includes("t7"), !g.f.has("act3Called"));
      assert.equal(said.includes("t5"), g.f.has("act3Arrested"));
      assert.equal(said.includes("t5b"), !g.f.has("act3Arrested"));
      assert.equal(g.at(), "courtMain");
      const verdict = g.use("courtLastRow");
      assert.ok(verdict.includes("j11"));
      assert.equal(verdict.includes("k6"), first.includes("a4"));
      g.use("courtMainOut");
      g.use("courtDown");
      const out = g.use("courtExit", [/Nach Hause/]);
      assert.ok(out.includes("g2") && !out.includes("g1"));
      assert.deepEqual(g.cutscenes, ["act3CourtEnd"]);
    });
  }

  it("lässt sich mit ✕ nicht festfahren", () => {
    const g = game(ENDING3);
    beginCourtDay(g.api);
    g.use("courtEntrance");
    g.use("courtGate", [], "s1");
    g.use("courtStairs");
    g.use("court105", [], "a1");
    g.use("courtBench", [/Sitzen bleiben/], "w2");
    assert.ok(!g.f.has("act3Testified"));
    g.use("courtBench", [/Sitzen bleiben/], "t3");
    assert.ok(g.f.has("act3Testified"));
    g.use("courtLastRow", [], "j1");
    assert.ok(g.f.has("act3TrialOver"));
  });

  it("darf nach der Aussage gehen, ohne das Urteil zu hören", () => {
    const g = game(ENDING1);
    beginCourtDay(g.api);
    g.f.add("act3Testified");
    assert.ok(g.use("courtBus", [/Nach Hause/]).includes("g1"));
    assert.deepEqual(g.cutscenes, ["act3CourtEnd"]);
  });

  it("lässt Hanne nur warten, wenn der Bankscheck abgegeben ist", () => {
    const hanne = scenes.courtCorridor.hotspots.find((h) => h.id === "courtHanne")!;
    assert.equal(hanne.visible!(game(ENDING1).api), true);
    assert.equal(hanne.visible!(game(["metHanne"]).api), false);
    const g = game(ENDING1);
    g.api.goTo("courtCorridor");
    assert.deepEqual(g.use("courtHanne", [/leid/]), ["h1", "h2", "h3", "h4", "h5", "h7", "h9"]);
    assert.deepEqual(g.use("courtHanne"), ["h8"]);
  });

  it("wird vom Rückweg zum Freitagabend ganz abgeräumt", () => {
    const g = game([...ENDING3, ...COURT_FLAGS]);
    g.items.add("vorladung");
    setCourtTime(5000);
    backToFriday(g.api);
    assert.ok(COURT_FLAGS.every((x) => !g.f.has(x)));
    assert.ok(!g.items.has("vorladung"));
    assert.equal(courtTime(), 0);
  });

  it("zeigt an diesem Tag nur Tipps zum Gericht", () => {
    const g = game(ENDING3);
    beginCourtDay(g.api);
    for (const next of ["act3TrialOpened", "act3Testified", ""]) {
      const ids = getActiveHints(g.api).map((q) => q.id);
      assert.ok(ids[0].startsWith("court."), ids.join());
      assert.ok(!ids.some((x) => /^act[23]\./.test(x)), ids.join());
      if (next) g.f.add(next);
    }
  });

  it("nennt im Schluss nur, was Layard abgegeben hat", () => {
    const c = { evidence: true, pursued: true, dropped: false, called: false };
    const text = (x: object) =>
      act3CourtEndFrames({
        ...c,
        arrested: true,
        bearing: false,
        order: false,
        okwuList: false,
        verdict: true,
        ...x,
      })
        .flat()
        .join(" ");
    assert.doesNotMatch(text({}), /Walter|Elsner|mit der Post/);
    assert.match(text({ bearing: true }), /Walter/);
    assert.match(text({ order: true }), /Elsner/);
    assert.doesNotMatch(text({}), /Okwu/);
    assert.match(text({ okwuList: true }), /Dr\. Okwus Liste/);
    assert.match(text({ verdict: false }), /mit der Post/);
    assert.match(text({ arrested: false }), /Sasse/);
    assert.doesNotMatch(ACT3_UI_TEXT.backHint(true, false), /: \./);
  });
});

describe("Gerichtsuhr", () => {
  it("zählt weiter und springt nach einer langen Pause nicht", () => {
    tickCourt(250);
    tickCourt(3_600_000);
    assert.equal(courtTime(), 2250);
    tickCourt(-5);
    assert.equal(courtTime(), 2250);
    assert.equal(wallClock(0), "8.40 Uhr");
    assert.equal(wallClock(21 * 60000), "9.01 Uhr");
  });

  it("steht im Spielstand, alte Stände beginnen bei null", () => {
    const known = (id: string): id is SceneId => id in scenes;
    const old = { scene: "apartment", flags: [] };
    assert.equal(restorePersisted(old, known)!.courtMs, 0);
    assert.equal(restorePersisted({ ...old, courtMs: 42000 }, known)!.courtMs, 42000);
  });

  it("führt durch jedes Verfahren bis zum leeren Saal", () => {
    for (const h of HEARINGS) {
      h.lines.forEach((line, i) => {
        assert.equal(lineAt(h, line.at), i);
        assert.equal(lineAt(h, line.at + readingTime(line.text) - 1), i);
      });
      assert.equal(lineAt(h, h.endsAt), -1);
    }
    // Geplante Dauer je Saal in Minuten (docs/STORY_PROGRESSION.md).
    const plan: Record<string, number> = { 101: 9, 102: 4, 103: 8, 104: 7, 106: 6, 107: 5 };
    assert.deepEqual(
      HEARINGS.map((h) => h.room),
      Object.keys(plan),
    );
    for (const h of HEARINGS) {
      const minutes = h.endsAt / 60000;
      assert.ok(Math.abs(minutes - plan[h.room]) < 1.5, `Saal ${h.room}: ${minutes} Minuten`);
    }
  });

  it("hat für jedes Verfahren einen Saal mit Tür hin und zurück", () => {
    const rooms = COURT_ROOMS.filter((r) => hearingIn(r));
    assert.deepEqual(new Set(rooms.map((r) => hearingIn(r))), new Set(HEARINGS));
    for (const r of rooms) {
      const g = game();
      setCourtTime(0);
      g.api.goTo("courtCorridor");
      g.use(`court${hearingIn(r)!.room}`);
      assert.equal(g.at(), r);
      const bg = scenes[r].background as (api: GameApi) => string;
      const busy = bg(g.api);
      const looks = scenes[r].hotspots.filter((h) => h.kind === "look");
      looks.forEach((h) => g.use(h.id));
      const before = g.texts.splice(0);
      setCourtTime(hearingIn(r)!.endsAt);
      looks.forEach((h) => g.use(h.id));
      assert.notEqual(g.texts[0], before[0], `${r} sieht nach dem Ende gleich aus`);
      assert.equal(typeof busy, "string");
      g.use(scenes[r].hotspots.find((h) => h.kind === "exit")!.id);
      assert.equal(g.at(), "courtCorridor");
    }
  });

  it("zeigt die beiden Nachbarn nach Saal 101 einmal auf der Treppe", () => {
    const g = game();
    g.api.goTo("courtCorridor");
    setCourtTime(WATER.endsAt);
    g.use("court101");
    assert.match(g.texts.at(-1)!, /Terpentin/);
    assert.equal(g.at(), "courtCorridor");
    g.use("court101");
    assert.equal(g.at(), "court101");
  });

  it("schließt Saal 102, und ein Mann kommt zu spät", () => {
    const g = game();
    g.api.goTo("courtCorridor");
    g.use("court102");
    assert.equal(g.at(), "courtSmall");
    assert.equal(courtPhase("courtSmall", 0), "");
    g.api.goTo("courtCorridor");
    setCourtTime(ABSENT.endsAt);
    assert.equal(courtPhase("courtSmall", courtTime()), "over");
    g.use("court102");
    assert.match(g.texts.at(-1)!, /außer Atem/);
    assert.equal(g.at(), "courtCorridor");
    g.use("court102");
    assert.equal(g.at(), "courtSmall");
  });
});

describe("Frau Sasses Kladde vor Gericht", () => {
  const testify = (told: Partial<Record<KnowledgeFlag, string>>, flags: string[] = []) => {
    const g = game([...ENDING1, ...flags], told);
    beginCourtDay(g.api);
    g.use("courtEntrance");
    g.use("courtStairs"); // erst die Schleuse
    g.use("courtStairs");
    g.use("court105");
    return g.use("courtBench", [/Sitzen bleiben/]).filter((x) => /^p/.test(x));
  };
  const done = ["zvsIntakeDone"];

  it("ohne Vorsprache in 5011 wird nichts vorgelesen", () => {
    assert.deepEqual(testify({ walterBearing: "shared" }), []);
  });
  it("liest eine Aussage und einen Strich vor", () => {
    assert.deepEqual(testify({ walterBearing: "shared", radioOrigin: "withheld" }, done), [
      "p1",
      "pv_walterBearing",
      "p2",
      "ps_radioOrigin",
      "p4",
      "p5",
      "p7",
    ]);
  });
  it("alles gesagt, alles verschwiegen", () => {
    assert.deepEqual(testify({ collapse2615: "shared" }, done), [
      "p1",
      "pv_collapse2615",
      "p2",
      "p8",
    ]);
    assert.deepEqual(testify({ collapse2615: "withheld" }, done).slice(0, 2), [
      "p1",
      "ps_collapse2615",
    ]);
  });
  it("kennt jede Frage aus 5011", () => {
    assert.deepEqual(
      SASSE_RECORD.map((e) => e.id).sort(),
      KNOWLEDGE_ENTRIES.filter((e) => e.askedAt5011)
        .map((e) => e.id)
        .sort(),
    );
  });
});
