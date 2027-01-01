import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { ACT3_FLAGS, backToFriday } from "./samstag";
import { STUDIO_FLAGS, studioDialogs } from "./studio";
import { SEARCH_FLAGS } from "./suche";
import { getActiveHints } from "../hints";
import { scenes } from "../scenes";
import type { GameApi, StoryFlag } from "../types";

/** Spielt das Studio nach: Dialoge öffnen sich, Antworten werden nach Text gewählt. */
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
    startDialog: (id: string) => {
      assert.ok(studioDialogs[id], id);
      open = id;
      log.push(`dialog:${id}`);
    },
    startCutscene: (id: string) => void log.push(`cutscene:${id}`),
    goTo: (id: string) => void log.push(`goto:${id}`),
    getMiraFloors: () => [],
    getPhilippeFloor: () => 3,
  } as unknown as GameApi;

  /** `picks` der Reihe nach; `closeAt`: Dialog beim Erreichen dieser Zeile mit ✕ schließen. */
  function play(picks: RegExp[] = [], closeAt?: string): string[] {
    const seen: string[] = [];
    while (open) {
      const t = studioDialogs[open];
      open = undefined;
      const visible = (id?: string) => {
        while (id) {
          const c = t.lines[id];
          assert.ok(c, `${t.id}: ${id}`);
          if (
            (c.requires ?? []).every((x) => f.has(x)) &&
            !(c.hiddenWhen ?? []).some((x) => f.has(x))
          )
            return id;
          id = c.next;
        }
        return undefined;
      };
      let id = visible(t.start);
      t.onStart?.(api);
      let switched = false;
      while (id) {
        seen.push(id);
        assert.ok(seen.length < 200, `${t.id} dreht sich im Kreis`);
        if (id === closeAt) {
          t.onEnd?.(api);
          open = undefined;
          return seen;
        }
        const line = t.lines[id];
        const choices = line.choicesFn?.(api) ?? line.choices;
        if (choices) {
          const at = picks.findIndex((p) => choices.some((c) => p.test(c.text)));
          assert.ok(at >= 0, `${t.id}/${id}: ${choices.map((c) => c.text).join(" | ")}`);
          const c = choices.find((x) => picks[at].test(x.text))!;
          picks.splice(at, 1);
          c.action?.(api);
          if (c.nextDialog) {
            api.startDialog(c.nextDialog as string);
            switched = true;
            break;
          }
          id = c.endsDialog ? undefined : visible(c.next);
        } else id = line.end ? undefined : visible(line.next);
      }
      if (!switched) t.onEnd?.(api);
    }
    return seen;
  }
  const klick = (scene: string, spot: string) => {
    const h = scenes[scene].hotspots.find((x) => x.id === spot)!;
    assert.ok(h.visible?.(api) ?? true, spot);
    h.onUse(api);
  };
  return { api, f, log, play, klick, last: () => log[log.length - 1] };
}
type Game = ReturnType<typeof game>;

const base: StoryFlag[] = [
  "act2Started",
  "reportFiled",
  "gotWarnbrief",
  "searchPursued",
  "act3Started",
  "act3LeftHome",
  "metSetsuko",
  "act3SetsukoAdmitted",
];
const visited: StoryFlag[] = ["act3OkwuList", "act3VisitedNeighbor", "act3KnockCounted"];
const evidence: StoryFlag[] = ["sheetBearing", "sheetOrder"];

function enter(g: Game) {
  g.klick("corridor46", "door4603Look");
  const seen = g.play([/Warten/]);
  assert.ok(g.f.has("act3StudioEntered"));
  return seen;
}
const kora = (g: Game) => {
  g.klick("studio4603", "kora4603");
  return g.play([/geantwortet/, /mitgezählt/, /Band 4/, /Moment/]);
};
const torben = (g: Game) => {
  g.klick("studio4603", "torben4603");
  return g.play([/Vorgangsnummer/, /selbst aufheben/, /machen Sie das/]);
};
/** Ohne den Satz aus 1102: Sie sagt ihn hier, und Layard nimmt sie beim Wort. */
const setsuko = (g: Game, picks: RegExp[] = []) => {
  g.klick("studio4603", "setsuko4603");
  return g.play([/nicht dabei/, /Nein sagen kann/, /widersprechen/, ...picks]);
};

describe("Akt III: das Studio in 4603", () => {
  it("führt mit behaltenen Beweisen zu Ende 2", () => {
    const g = game([...base, ...visited]);
    enter(g);
    kora(g);
    torben(g);
    const seen = setsuko(g, [/^Nichts\.$/]);
    assert.ok(seen.includes("b1") && seen.includes("x11"));
    assert.equal(g.last(), "cutscene:act3Ending2");
    assert.ok(g.f.has("act3SwitchedOff") && !g.f.has("act3Arrested"));
    g.klick("corridor46", "door4603Look");
    assert.match(g.last(), /nicht hier/);
    g.klick("apartment", "bed");
    assert.equal(g.last(), "cutscene:act3Ending2");
  });

  it("überzeugt die drei in jeder Reihenfolge", () => {
    const all = { kora, torben, setsuko: (g: Game) => setsuko(g) };
    const names = Object.keys(all) as (keyof typeof all)[];
    for (const a of names)
      for (const b of names.filter((x) => x !== a)) {
        const c = names.find((x) => x !== a && x !== b)!;
        const g = game([...base, ...visited]);
        enter(g);
        all[a](g);
        all[b](g);
        assert.ok(!g.log.includes("dialog:studioAbstimmung"));
        try {
          all[c](g);
        } catch (e) {
          // Die Abstimmung fragt nach einer Antwort, die hier niemand gibt.
          assert.match(String(e), /studioAbstimmung\/b10/);
        }
        assert.ok(g.log.includes("dialog:studioAbstimmung"), `${a} ${b} ${c}`);
      }
  });

  it("führt mit abgegebenen Beweisen immer zu Ende 3, egal was Layard sagt", () => {
    for (const answer of [/aufgeschrieben/, /Nichts sagen/]) {
      const g = game([...base, ...visited, ...evidence]);
      enter(g);
      g.klick("studio4603", "phone4603");
      assert.match(g.last(), /hängt wieder ein/);
      kora(g);
      torben(g);
      const seen = setsuko(g, [answer]);
      assert.ok(seen.includes("d7") && seen.includes("d11"));
      assert.equal(g.last(), "cutscene:act3Ending3");
      assert.ok(g.f.has("act3Arrested") && !g.f.has("act3Called"));
    }
  });

  it("lässt Layard mit behaltenen Beweisen anrufen, vor und nach der Abstimmung", () => {
    const before = game(base);
    enter(before);
    before.klick("studio4603", "phone4603");
    before.play([/hängen lassen/]);
    assert.ok(!before.f.has("act3Called"));
    before.klick("studio4603", "phone4603");
    const seen = before.play([/anrufen/, /Warten/]);
    assert.ok(!seen.includes("d7") && !seen.includes("d11"));
    assert.equal(before.last(), "cutscene:act3Ending3");

    const after = game([...base, ...visited]);
    enter(after);
    kora(after);
    torben(after);
    setsuko(after, [/Zum Wandtelefon/, /anrufen/, /Warten/]);
    assert.equal(after.last(), "cutscene:act3Ending3");
  });

  it("hält ohne den Besuch in 1536 niemanden fest", () => {
    const g = game(base);
    enter(g);
    g.klick("studio4603", "kora4603");
    const lines = studioDialogs.studioKora.lines.k1.choicesFn!(g.api);
    assert.ok(!lines.some((c) => /geantwortet/.test(c.text)));
    g.play([/weiterarbeiten/]);
    g.klick("studio4603", "leave4603");
    assert.equal(g.last(), "goto:corridor46");
    g.klick("corridor46", "door4603Look");
    assert.equal(g.last(), "goto:studio4603");
    assert.ok(getActiveHints(g.api).some((q) => q.id === "act3.kora"));
  });

  it("lässt Kora erst durch das richtige Band überzeugen", () => {
    const g = game([...base, "act3OkwuList", "act3VisitedNeighbor"]);
    enter(g);
    g.klick("studio4603", "plan4603");
    assert.match(g.last(), /Band 4, ab 31\. Oktober: ein 5, aus 5/);
    assert.doesNotMatch(g.last(), /zwölf Schläge/);
    // Ohne die Zahl bleibt das Gespräch offen, aber es geht weiter.
    g.klick("studio4603", "kora4603");
    assert.ok(g.play([/geantwortet/, /Genauer weiß/, /weiterarbeiten/]).includes("n5a"));
    g.klick("studio4603", "leave4603");
    g.klick("room1536", "drawer1536");
    assert.match(g.last(), /12 je Minute/);
    g.klick("studio4603", "plan4603");
    assert.match(g.last(), /zwölf Schläge/);
    g.klick("studio4603", "kora4603");
    const seen = g.play([/habe die Zahl/, /Band 1/, /Band 3/, /noch einmal nachsehen/]);
    assert.equal(seen.filter((x) => x === "n5d").length, 2);
    assert.ok(!g.f.has("act3KoraConvinced"));
    g.klick("studio4603", "kora4603");
    assert.ok(g.play([/habe die Zahl/, /Band 4/, /Moment/]).includes("n6"));
    assert.ok(g.f.has("act3KoraConvinced"));
  });

  it("bleibt spielbar, wenn jemand mitten im Gespräch schließt", () => {
    const g = game([...base, ...visited]);
    enter(g);
    kora(g);
    torben(g);
    g.klick("studio4603", "setsuko4603");
    g.play([/nicht dabei/, /Nein sagen kann/, /widersprechen/], "w8");
    // Die Abstimmung ist verpasst. Der nächste Klick holt sie nach, egal auf wen.
    g.klick("studio4603", "gero4603");
    assert.equal(g.last(), "dialog:studioAbstimmung");
    g.play([/Zum Wandtelefon/, /anrufen/], "p5");
    g.klick("studio4603", "vera4603");
    assert.equal(g.last(), "dialog:studioKlopfen");
  });

  it("lässt Gero und Vera bei ihrer Meinung und stellt jeden nur einmal vor", () => {
    const g = game([...base, ...visited, "elsnerCalled"]);
    enter(g);
    g.klick("studio4603", "gero4603");
    assert.ok(g.play([/senden/, /Einunddreißig/, /Stecker/, /Ruhe/]).includes("g1"));
    g.klick("studio4603", "vera4603");
    g.play([/keiner spricht/, /zusammen/, /Bettkante/, /schreiben lassen/]);
    g.klick("studio4603", "gero4603");
    assert.ok(!g.play([/Ruhe/]).includes("g1"));
    assert.ok(![...g.f].some((x) => /Convinced/.test(x)));
  });

  it("weiß, was die Gruppe nach einer halben Abgabe weiß", () => {
    const person = enter(game([...base, "sheetOrder"]));
    assert.ok(person.includes("a7") && !person.includes("a8"));
    const place = enter(game([...base, "sheetBearing"]));
    assert.ok(place.includes("a8") && !place.includes("a7"));
    for (const e of [[], evidence]) {
      const seen = enter(game([...base, ...e]));
      assert.ok(!seen.includes("a7") && !seen.includes("a8"));
    }
  });

  it("räumt beim Zurückgehen alles ab", () => {
    const g = game([...base, ...STUDIO_FLAGS]);
    backToFriday(g.api);
    assert.ok(![...ACT3_FLAGS, ...SEARCH_FLAGS, ...STUDIO_FLAGS].some((x) => g.f.has(x)));
    assert.ok(g.f.has("searchPursued"));
  });

  it("verweist nur auf vorhandene Zeilen und Dialoge", () => {
    for (const flags of [base, [...base, ...visited, ...evidence, "setsukoToldRuestung"]]) {
      const { api } = game(flags as StoryFlag[]);
      for (const t of Object.values(studioDialogs))
        for (const line of Object.values(t.lines)) {
          const choices = line.choicesFn?.(api) ?? line.choices ?? [];
          for (const n of [line.next, ...choices.map((c) => c.next)])
            if (n) assert.ok(t.lines[n], `${t.id}: ${n}`);
          for (const c of choices)
            if (c.nextDialog) assert.ok(studioDialogs[c.nextDialog as string], t.id);
        }
    }
  });
});
