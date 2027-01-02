/**
 * Prüft die Übersetzungen gegen den Quelltext (docs/I18N_PLAN.md).
 *
 *   bun run i18n:check                          Übersicht
 *   bun run i18n:check --fehlend src/game/scenes   fehlende Sätze eines Bereichs
 *   bun run i18n:check --offen                  Stellen, die noch umzubauen sind
 *
 * FEHLER (Rückgabe 1): Der deutsche Satz steht nicht mehr im Spiel, Platzhalter
 * oder Zeilenanfang weichen ab, der Zusammenhang fehlt, „Herr“ wurde übersetzt.
 * Fehlende Übersetzungen sind kein Fehler: Das Spiel zeigt dann den deutschen Satz.
 */
import { readdirSync, readFileSync } from "node:fs";
import type { Catalog } from "../src/i18n";
import { readSource, type SourceTexts } from "./i18n-texte";

const DIR = "src/i18n/en";

const placeholders = (s: string) =>
  [...s.matchAll(/\{\w+\}/g)]
    .map((m) => m[0])
    .sort()
    .join();
const marker = (s: string) => /^(- |>|\|)/.exec(s)?.[0] ?? "";

export function catalogErrors(catalog: Catalog, source: SourceTexts): string[] {
  const errors: string[] = [];
  for (const [ctx, entries] of Object.entries(catalog)) {
    if (ctx === "eingabe" || ctx === "befehl" || ctx === "passwort") {
      // Deutsches Wort → "englisches Wort | anderes Wort". Jedes darf nur einmal vorkommen.
      const seen = new Map<string, string>();
      for (const [de, words] of Object.entries(entries)) {
        if (!(ctx === "passwort" ? source.all : source.words).has(de))
          errors.push(`kein Wort eines Programms · ${ctx}: ${de}`);
        for (const w of words.split("|").map((x) => x.trim().toLowerCase())) {
          if (!/^[\p{L}\d][\p{L}\d ]*$/u.test(w)) errors.push(`kein Wort · ${ctx}: ${de} → ${w}`);
          if (seen.has(w)) errors.push(`doppelt · ${ctx}: ${w} (${seen.get(w)} und ${de})`);
          seen.set(w, de);
        }
      }
      continue;
    }
    if (!source.names.has(ctx)) errors.push(`Zusammenhang gibt es nicht: ${ctx}`);
    for (const [de, en] of Object.entries(entries)) {
      const at = `${ctx || "allgemein"}: ${de.slice(0, 70)}`;
      if (!source.all.has(de)) errors.push(`veraltet, nicht mehr im Spiel · ${at}`);
      if (!en.trim()) errors.push(`leer · ${at}`);
      if (placeholders(de) !== placeholders(en)) errors.push(`Platzhalter weichen ab · ${at}`);
      if (marker(de) !== marker(en)) errors.push(`Zeilenanfang weicht ab · ${at}`);
      if (/\b(Mr|Mrs|Ms)\b/.test(en)) errors.push(`„Herr“ und „Frau“ bleiben deutsch · ${at}`);
    }
  }
  return errors;
}

export const readCatalogs = (): [string, Catalog][] =>
  readdirSync(DIR)
    .sort()
    .map((f) => [f, JSON.parse(readFileSync(`${DIR}/${f}`, "utf8")) as Catalog]);

if (import.meta.main) {
  const source = readSource();
  const catalogs = readCatalogs();
  const done = new Set(catalogs.flatMap(([, c]) => Object.values(c).flatMap(Object.keys)));
  const arg = (name: string) => {
    const i = process.argv.indexOf(name);
    return i < 0 ? undefined : (process.argv[i + 1] ?? "");
  };
  const wanted = arg("--fehlend");
  if (wanted !== undefined)
    for (const [name, texts] of source.german)
      if (name.startsWith(wanted))
        for (const s of texts) if (!done.has(s)) console.log(JSON.stringify(s));
  if (process.argv.includes("--offen")) {
    for (const x of source.hardWired)
      console.log(`fest verdrahtet  ${x.at}  ${x.text.slice(0, 90)}`);
    for (const x of source.composed)
      if (!done.has(x.text)) console.log(`zusammengesetzt  ${x.at}  ${x.text.slice(0, 90)}`);
  }
  const errors = catalogs.flatMap(([f, c]) => catalogErrors(c, source).map((e) => `${f} · ${e}`));
  for (const s of source.direct)
    if (!done.has(s)) errors.push(`t("…") ohne Übersetzung · ${s.slice(0, 70)}`);
  for (const e of errors) console.log(`FEHLER ${e}`);

  const words = (texts: Iterable<string>) =>
    [...texts].reduce((n, s) => n + s.trim().split(/\s+/).length, 0);
  console.log("\nBereich                          Sätze  übersetzt  Wörter offen");
  for (const [name, texts] of [...source.german].sort((a, b) => b[1].size - a[1].size)) {
    const open = [...texts].filter((s) => !done.has(s));
    console.log(
      `${name.padEnd(32)}${String(texts.size).padStart(6)}${String(texts.size - open.length).padStart(11)}${String(words(open)).padStart(14)}`,
    );
  }
  console.log(
    `\n${errors.length} Fehler · ${source.hardWired.length} Texte fest verdrahtet · ${source.composed.length} zusammengesetzte Sätze (--offen zeigt beide)`,
  );
  process.exit(errors.length ? 1 : 0);
}
