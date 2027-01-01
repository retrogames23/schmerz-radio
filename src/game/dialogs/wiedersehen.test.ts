import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import { getDialog } from "./lookup";
import { visibleLineId } from "./hub";
import type { GameApi, StoryFlag } from "../types";

/** Erste Zeile und alle Zeilen, die ohne Auswahl darauf folgen. */
function said(id: string, ...flags: StoryFlag[]): string {
  const tree = getDialog(id)!;
  const has = (f: StoryFlag) => flags.includes(f);
  const out: string[] = [];
  let cursor = visibleLineId(tree, tree.start, has);
  while (cursor) {
    const line = tree.lines[cursor];
    out.push(line.text);
    if (line.choices || line.choicesFn || line.end || !line.next) break;
    cursor = visibleLineId(tree, line.next, has);
  }
  return out.join(" | ");
}

const has = (...flags: StoryFlag[]) => {
  const f = new Set<StoryFlag>(flags);
  return {
    f,
    api: {
      hasFlag: (x: StoryFlag) => f.has(x),
      setFlag: (x: StoryFlag) => void f.add(x),
    } as unknown as GameApi,
  };
};

describe("Wiedersehen", () => {
  it("stellt sich niemand zweimal vor", () => {
    assert.match(said("okwu1", "metOkwu"), /Adaeze Okwu/);
    assert.doesNotMatch(said("okwuWieder", "metOkwu"), /Adaeze|Falsche Tür/);
    assert.match(said("e71NerdDetlef"), /neu hier/);
    assert.doesNotMatch(said("e71NerdDetlef", "metE71Nerd1"), /neu hier/);
    assert.match(said("ralfDeep"), /duze/);
    assert.equal(said("ralfDeep", "ralfSaidDu").includes("duze"), false);
  });

  it("nach jedem Thema kommt man bei Detlef zur Auswahl zurück", () => {
    const { lines } = getDialog("e71NerdDetlef")!;
    for (const id of ["dAmiga2", "dImport2", "dChip2"]) assert.equal(lines[id].next, "dHub");
  });

  it("Layard hat nur am Donnerstag Urlaub, und Bodo fragt nur einmal", () => {
    assert.match(said("bodoSmalltalk"), /Urlaub/);
    assert.doesNotMatch(said("bodoSmalltalk", "act2Started"), /Urlaub|Weiter\. Schönes/);
    assert.doesNotMatch(said("bodoSmalltalk", "bodoAskedErrand"), /Urlaub|Weiter\. Schönes/);
  });

  it("Mira stellt ihre Frage nach einer guten Antwort nicht noch einmal", () => {
    assert.match(said("miraTrustProbe"), /als Erstes/);
    const again = said("miraTrustProbe", "miraTrustAnswered");
    assert.doesNotMatch(again, /als Erstes/);
    assert.match(again, /wenn du beides hast/);
    assert.match(
      said("miraTrustProbe", "miraTrustAnswered", "readMiraManifest", "sawResonanzAushang"),
      /Beides erledigt/,
    );
  });

  it("Dr. Okwu und Mikael grüßen am Freitag vor dem Gespräch", () => {
    const fri: StoryFlag[] = ["act2Started", "okwuKnownAct1", "mikaelKnownAct1"];
    assert.match(said("okwuRecherche", ...fri), /^Herr Worag\. Vormittagssprechstunde/);
    assert.match(said("mikaelRecherche", ...fri), /^Sie schon wieder/);
  });

  it("Wer sich am Freitag vorgestellt hat, wird am Samstag erkannt", () => {
    for (const [tree, line] of [
      ["mindenKonbini", /Am Wochenende kommen mehr/],
      ["herbertTalk", /auch samstags/],
    ] as const) {
      const g = has("act2Started");
      const t = getDialog(tree)!;
      t.onStart?.(g.api);
      t.onEnd?.(g.api);
      g.f.add("act3Started");
      assert.match(said(tree, ...g.f), line);
    }
  });

  it("Kroll und Minden beginnen auch am Freitag mit einem Gruß", () => {
    assert.match(said("krollKonbini", "act2Started"), /^Tag\./);
    assert.match(said("mindenKonbini", "act2Started"), /^Guten Tag/);
    assert.match(said("krollKonbini", "act2Started", "krollKnownAct1"), /^Morgen/);
  });

  it("Vossbeck zählt die Versuche mit", () => {
    const base: StoryFlag[] = ["metVossbeck", "vossbeckSummoned"];
    const t = getDialog("cafeteriaVossbeck")!;
    const at = (...f: StoryFlag[]) => visibleLineId(t, "v5", (x) => [...base, ...f].includes(x));
    assert.equal(at(), "v5");
    assert.equal(at("vossbeckAttempt1Lost"), "v5b");
    assert.equal(at("vossbeckAttempt1Lost", "vossbeckAttempt2Lost"), "v5c");
  });
});
