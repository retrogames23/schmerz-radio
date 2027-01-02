import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { catalogErrors, readCatalogs } from "../../scripts/i18n-check";
import { readSource } from "../../scripts/i18n-texte";
import { dialogs } from "../game/dialogs";
import { getLang, mergeCatalogs, setLang, translate, translateChapters, type T } from ".";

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

test("Auf dem Server lässt sich keine Sprache einstellen", async () => {
  assert.equal(typeof window, "undefined");
  await setLang("en");
  assert.equal(getLang(), "de");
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
