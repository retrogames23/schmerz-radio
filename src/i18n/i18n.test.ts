import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { catalogErrors, readCatalogs } from "../../scripts/i18n-check";
import { readSource, translatable } from "../../scripts/i18n-texte";
import {
  adventureCommand,
  adventureComplete,
  adventureStart,
  newAdventureState,
} from "../game/adventureGame";
import { startHead } from "@/lib/startseite";
import { dialogs } from "../game/dialogs";
import { lottiCommand, lottiStart, newLottiState } from "../game/lottiProgram";
import { helpLines, MACHINES } from "../game/terminal/machines";
import {
  completeInput,
  getLang,
  mergeCatalogs,
  firstLang,
  setLang,
  toGermanInput,
  translate,
  translateChapters,
  type T,
} from ".";

const catalog = {
  "": { Weiter: "Continue", "{n} Dinge": "{n} items" },
  mira: { Weiter: "Go on" },
};

describe("translate", () => {
  test("sucht erst im Zusammenhang, dann allgemein, sonst bleibt es deutsch", () => {
    assert.equal(translate("en", catalog, "Weiter", { ctx: "mira" }), "Go on");
    assert.equal(translate("en", catalog, "Weiter", { ctx: "bodo" }), "Continue");
    assert.equal(translate("en", catalog, "Halt"), "Halt");
    // Namen aus Object.prototype sind keine Übersetzungen.
    assert.equal(translate("en", catalog, "constructor", { ctx: "toString" }), "constructor");
  });

  test("setzt Werte ein, auch auf Deutsch", () => {
    const vars = { n: 3 };
    assert.equal(translate("en", catalog, "{n} Dinge", { vars }), "3 items");
    assert.equal(translate("de", {}, "{n} Dinge", { vars }), "3 Dinge");
    assert.equal(translate("de", {}, "{fehlt} bleibt", { vars }), "{fehlt} bleibt");
  });

  test("Deutsch bleibt Zeichen für Zeichen gleich", () => {
    assert.equal(translate("de", catalog, "  Weiter {n} "), "  Weiter {n} ");
  });

  test("Testsprache klammert und lässt Listen, Zitate und Tabellen erkennbar", () => {
    assert.equal(translate("xx", {}, "Weiter"), "⟦Weiter⟧");
    assert.equal(translate("xx", {}, "- Punkt"), "- ⟦Punkt⟧");
    assert.equal(translate("xx", {}, "> Zitat"), "> ⟦Zitat⟧");
    assert.equal(translate("xx", {}, "| a | b"), "| ⟦a | b⟧");
    assert.equal(translate("xx", {}, ""), "");
  });

  test("Kataloge ergänzen sich je Zusammenhang", () => {
    assert.deepEqual(mergeCatalogs([{ a: { x: "1" } }, { a: { y: "2" } }]), {
      a: { x: "1", y: "2" },
    });
  });
});

describe("zusammengesetzte Sätze", () => {
  const en = {
    "": {
      "{1} gibt Layard {2}.": "{1} gives Layard {2}.",
      "einen Apfel": "an apple",
      "einen Brief": "a letter",
      "Status: {1}": "State: {1}",
      offen: "open",
    },
  };
  const tr = (s: string) => translate("en", en, s);

  test("werden an ihrer Form erkannt, Eingesetztes wird mitübersetzt", () => {
    assert.equal(tr("Mira gibt Layard einen Apfel."), "Mira gives Layard an apple.");
    assert.equal(
      tr("Mira gibt Layard einen Apfel, einen Brief."),
      "Mira gives Layard an apple, a letter.",
    );
    assert.equal(tr("Status: offen"), "State: open");
  });

  test("Zitate und Buchtitel behalten ihre Anführungszeichen", () => {
    assert.equal(tr("„offen“"), "“open”");
    assert.equal(tr("„offen“ — M. Ehrenhart, 1981."), "“open” — M. Ehrenhart, 1981.");
    assert.equal(tr("„zu“"), "„zu“");
  });

  test("Überschriften, Listen und Tabellen behalten ihren Aufbau", () => {
    const table = {
      "": {
        Kiosk: "Newsstand",
        Do: "Thu",
        trocken: "dry",
        "sie wollte heute nicht warten und lief weg.": "today she would not wait and ran off.",
      },
    };
    const row = (s: string) => translate("en", table, s);
    assert.equal(row("── Kiosk"), "── Newsstand");
    assert.equal(row("– Kiosk"), "– Newsstand");
    assert.equal(row("[Kiosk]"), "[Newsstand]");
    assert.equal(row("  06:40   trocken   — Kiosk"), "  06:40   dry       — Newsstand");
    assert.equal(
      row("  Do 06.11.     sie wollte heute nicht…"),
      "  Thu 06.11.    today she would not wa…",
    );
  });

  test("Unbekanntes bleibt deutsch", () => {
    assert.equal(tr("Mira nimmt Layard einen Apfel."), "Mira nimmt Layard einen Apfel.");
  });
});

describe("Eingaben", () => {
  const en = mergeCatalogs(readCatalogs().map(([, c]) => c));
  const typed = (s: string) => toGermanInput(en, "eingabe", s);

  test("englische Worte kommen deutsch an, deutsche bleiben", () => {
    assert.equal(typed("go north"), "geh nord");
    assert.equal(typed("LOOK AT the table"), "untersuche das table");
    assert.equal(typed("nimm mantel"), "nimm mantel");
    assert.equal(toGermanInput(en, "befehl", "feed beef"), "geben rind");
    assert.equal(toGermanInput({}, "befehl", "feed beef"), "feed beef");
    assert.equal(toGermanInput(en, "passwort", "Father"), "vater");
    assert.equal(toGermanInput(en, "passwort", "Lotti"), "Lotti");
  });

  test("Tab ergänzt in der Sprache des Spielers", () => {
    const s = newAdventureState();
    const tab = (input: string) =>
      completeInput(en, "eingabe", input, (i) => adventureComplete(s, i));
    assert.equal(tab("inven").newInput, "inventory ");
    assert.equal(tab("op").newInput, "open ");
  });
});

test("Auf dem Server lässt sich keine Sprache einstellen", async () => {
  assert.equal(typeof window, "undefined");
  await setLang("en");
  assert.equal(getLang(), "de");
});

describe("Sprache beim Öffnen", () => {
  const at = (o: Partial<Parameters<typeof firstLang>[0]>, published?: ("de" | "en")[]) =>
    firstLang({ search: "", path: "/", stored: null, browser: [], ...o }, published);

  test("Solange Englisch nicht fertig ist, bleibt ein englischer Browser deutsch", () => {
    assert.equal(at({ browser: ["en-US"] }, ["de"]), "de");
    assert.equal(at({ browser: ["fr", "en-US", "de"] }, ["de", "en"]), "en");
    assert.equal(at({ browser: ["de-AT", "en"] }, ["de", "en"]), "de");
  });

  test("Adresse vor Wahl vor Browser", () => {
    assert.equal(at({ stored: "de", browser: ["en"] }, ["de", "en"]), "de");
    assert.equal(at({ path: "/en", stored: "de" }), "en");
    assert.equal(at({ path: "/en", search: "?lang=de" }), "de");
    assert.equal(at({ search: "?lang=quatsch", stored: "en" }), "en");
  });
});

test("Die Startseiten verweisen erst aufeinander, wenn beide fertig sind", () => {
  const rel = (head: ReturnType<typeof startHead>) =>
    head.links.filter((l) => l.rel === "alternate").length;
  const hidden = (head: ReturnType<typeof startHead>) =>
    head.meta.some((m) => "name" in m && m.name === "robots");
  assert.deepEqual([rel(startHead("de", ["de"])), hidden(startHead("de", ["de"]))], [0, false]);
  assert.deepEqual([rel(startHead("en", ["de"])), hidden(startHead("en", ["de"]))], [0, true]);
  const both = startHead("en", ["de", "en"]);
  assert.deepEqual([rel(both), hidden(both)], [3, false]);
  assert.ok(both.links[0].href.endsWith("/en"));
});

test("Kapitel ohne Bildzeile bekommen keine", () => {
  const t: T = (s) => s.toUpperCase();
  assert.deepEqual(translateChapters(t, [{ title: "a", shortTitle: "b", body: ["c"] }]), [
    { title: "A", shortTitle: "B", body: ["C"] },
  ]);
});

describe("englischer Katalog", () => {
  const source = readSource();
  const catalogs = readCatalogs();

  test("passt zum Quelltext", () => {
    assert.deepEqual(
      catalogs.flatMap(([, c]) => catalogErrors(c, source)),
      [],
    );
  });

  test('jedes t("…") ist übersetzt', () => {
    const done = new Set(catalogs.flatMap(([, c]) => Object.values(c).flatMap(Object.keys)));
    assert.deepEqual(
      [...source.direct].filter((s) => !done.has(s)),
      [],
    );
  });

  test("kein Text steht fest im Aufbau einer Komponente", () => {
    assert.deepEqual(source.hardWired, []);
  });

  test("jede Ausgabe der Textprogramme ist übersetzbar", () => {
    const ok = translatable(source);
    const out: string[] = [];
    for (const room of [
      "",
      "nimm mantel|raus",
      "nimm mantel|raus|nimm brief|raus|ost|kauf zeitung",
    ]) {
      const s = newAdventureState();
      out.push(...adventureStart(s));
      const path = room.split("|").filter(Boolean);
      const words =
        "schau|hilfe|inventar|verworfen|warte|horch|setz dich|sag hallo|danke|report|antrag|iss apfel|streichle pferd|öffne tür|rede mit nachbar|nimm stuhl|gib brief|leg brief|blubb";
      for (const line of [...path, ...words.split("|")]) out.push(...adventureCommand(s, line).out);
    }
    for (const day of [6, 8]) {
      const s = newLottiState(day);
      out.push(...lottiStart(s));
      for (const line of "heute|woche|vorrat|liefer|hilfe|geben|geben rind|geben rind|geben rind|geben gras|notiz|notiz x|blubb|exit".split(
        "|",
      ))
        out.push(...lottiCommand(s, line).out);
    }
    for (const m of Object.values(MACHINES))
      for (const remote of [false, true])
        for (const on of [false, true])
          out.push(...helpLines(m, () => on, remote).map((l) => l.text));
    assert.deepEqual(
      [...new Set(out)].filter((line) => !ok(line)),
      [],
    );
  });

  test("ein ganzes Gespräch kommt englisch an", () => {
    const en = mergeCatalogs(catalogs.map(([, c]) => c));
    const lines = Object.values(dialogs.helkaAtDoor.lines);
    const german = lines.filter(
      (l) => translate("en", en, l.text, { ctx: "helkaAtDoor" }) === l.text,
    );
    assert.deepEqual(
      german.map((l) => l.text),
      [],
    );
  });
});
