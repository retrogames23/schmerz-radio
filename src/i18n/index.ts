import { useEffect, useMemo, useSyncExternalStore } from "react";

/**
 * Mehrsprachigkeit (docs/I18N_PLAN.md). Der deutsche Satz bleibt im Code und
 * ist zugleich der Schlüssel. Übersetzt wird erst an der Anzeige, nie in
 * Spielständen, Vergleichen oder festen Texten am Dateianfang.
 *
 *   const t = useT();
 *   t("Karte schließen")
 *   t("{n} Dinge", { vars: { n } })
 *   t(line.text, { ctx: tree.id })   // erst im Dialog suchen, dann allgemein
 *
 * `xx` ist die Testsprache: Sie klammert jeden Text, der hier durchläuft. Was
 * ohne Klammern erscheint, ist noch fest verdrahtet.
 */
export const LANGS = ["de", "en", "xx"] as const;
export type Lang = (typeof LANGS)[number];

/** Zusammenhang → deutscher Satz → Übersetzung. "" gilt überall. */
export type Catalog = Record<string, Record<string, string>>;
export type Vars = Record<string, string | number>;
export interface TOptions {
  /** Id des Dialogs oder Raums. Nur nötig, wo derselbe Satz Verschiedenes meint. */
  ctx?: string;
  vars?: Vars;
}
export type T = (text: string, options?: TOptions) => string;

/** Sprachkürzel für Browserstimme, Zahlen und `<html lang>`. */
export const LOCALES: Record<Lang, string> = { de: "de-DE", en: "en-GB", xx: "de-DE" };

const CATALOGS: Partial<Record<Lang, () => Promise<Catalog[]>>> = {
  en: () =>
    Promise.all([
      import("./en/oberflaeche.json").then((m): Catalog => m.default),
      import("./en/dialoge.json").then((m): Catalog => m.default),
    ]),
};

export function mergeCatalogs(parts: Catalog[]): Catalog {
  const out: Catalog = {};
  for (const part of parts)
    for (const [ctx, entries] of Object.entries(part)) out[ctx] = { ...out[ctx], ...entries };
  return out;
}

const own = (o: Record<string, string> | undefined, key: string) =>
  o && Object.hasOwn(o, key) ? o[key] : undefined;

const fill = (text: string, vars?: Vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m)) : text;

/** Zeichen, an denen die Buchseiten Listen, Zitate und Tabellen erkennen. */
const MARKER = /^(- |> ?|\| ?)/;

/** Reine Übersetzung ohne gemeinsamen Zustand, auch für Server und Skripte. */
export function translate(
  lang: Lang,
  catalog: Catalog,
  text: string,
  { ctx, vars }: TOptions = {},
): string {
  if (lang === "de" || !text.trim()) return fill(text, vars);
  if (lang === "xx") {
    const marker = MARKER.exec(text)?.[0] ?? "";
    return `${marker}⟦${fill(text.slice(marker.length), vars)}⟧`;
  }
  const hit = (ctx ? own(catalog[ctx], text) : undefined) ?? own(catalog[""], text);
  return fill(hit ?? text, vars);
}

// ── Aktive Sprache im Browser ──────────────────────────────────────
// Der Server bedient viele zugleich: Dort bleibt es immer bei Deutsch.
interface State {
  lang: Lang;
  catalog: Catalog;
}
const START: State = { lang: "de", catalog: {} };
let state = START;
const listeners = new Set<() => void>();
const KEY = "schmerz-radio-sprache";

const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);

export const getLang = (): Lang => state.lang;

/** Jüngste Wahl. Eine ältere, langsam geladene Sprache darf sie nicht überschreiben. */
let wanted: Lang = "de";

export async function setLang(lang: Lang): Promise<void> {
  if (typeof window === "undefined") return;
  wanted = lang;
  const catalog = mergeCatalogs((await CATALOGS[lang]?.()) ?? []);
  if (wanted !== lang) return;
  state = { lang, catalog };
  document.documentElement.lang = LOCALES[lang].slice(0, 2);
  try {
    if (lang === "de") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, lang);
  } catch {
    // Ohne Speicher gilt die Wahl bis zum Neuladen.
  }
  for (const f of listeners) f();
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

/**
 * Noch gibt es keine sichtbare Auswahl (Etappe 6). Bis dahin stellt `?lang=en`
 * oder `?lang=xx` die Sprache ein und `?lang=de` zurück.
 */
export function useLangFromUrl() {
  useEffect(() => {
    let lang: unknown = new URLSearchParams(window.location.search).get("lang");
    try {
      if (!isLang(lang)) lang = localStorage.getItem(KEY);
    } catch {
      // siehe setLang
    }
    if (isLang(lang) && lang !== wanted)
      setLang(lang).catch((err) => console.warn("Sprache nicht ladbar:", err));
  }, []);
}

/** Übersetzungsfunktion für Komponenten. Sie bleibt dieselbe, bis die Sprache wechselt. */
export function useT(): T {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => START,
  );
  return useMemo<T>(() => (text, options) => translate(s.lang, s.catalog, text, options), [s]);
}

/** Tafeln einer Zwischensequenz mit übersetzter Kopfzeile und übersetzten Zeilen. */
export const translateBeats = <B extends { header?: string; lines: string[] }>(
  t: T,
  beats: readonly B[],
): B[] =>
  beats.map((b) => ({
    ...b,
    ...(b.header ? { header: t(b.header) } : {}),
    lines: b.lines.map((line) => t(line)),
  }));

interface Chapter {
  title: string;
  shortTitle: string;
  imageCaption?: string;
  body: string[];
}
/** Kapitel eines Buchs, fertig übersetzt. */
export const translateChapters = <C extends Chapter>(t: T, chapters: readonly C[]): C[] =>
  chapters.map((c) => ({
    ...c,
    title: t(c.title),
    shortTitle: t(c.shortTitle),
    ...(c.imageCaption ? { imageCaption: t(c.imageCaption) } : {}),
    body: c.body.map((line) => t(line)),
  }));

/** Alle festen Texte eines `…_UI_TEXT`. Funktionen darin folgen in Etappe 2. */
export const translateTexts = <O extends object>(t: T, texts: O): O =>
  Object.fromEntries(
    Object.entries(texts).map(([k, v]) => [k, typeof v === "string" ? t(v) : v]),
  ) as O;
