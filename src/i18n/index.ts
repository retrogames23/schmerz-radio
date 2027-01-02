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
 * Sätze, die Spieldaten erst beim Anzeigen zusammensetzen (`Status: ${x}`),
 * stehen mit Nummern im Katalog: "Status: {1}". Im Quelltext ist dafür nichts
 * zu tun, siehe composed().
 *
 * `xx` ist die Testsprache: Sie klammert jeden Text, der hier durchläuft. Was
 * ohne Klammern erscheint, ist noch fest verdrahtet.
 */
export const LANGS = ["de", "en", "xx"] as const;
export type Lang = (typeof LANGS)[number];

/**
 * Fertige Sprachen. Nur sie bietet das Spiel an, und nur sie gelten beim ersten
 * Besuch nach der Sprache des Browsers. Steht hier "en", erscheint auch die
 * Sprachwahl und `/en` wird für Suchmaschinen freigegeben.
 */
export const PUBLISHED: readonly Lang[] = ["de"];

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
      // Zuerst die Namen des Rollenspiels: Ein eigener Eintrag geht vor.
      import("@/game/dsa/names/catalog").then((m) => m.namesCatalog("en")),
      import("./en/oberflaeche.json").then((m): Catalog => m.default),
      import("./en/dialoge.json").then((m): Catalog => m.default),
      import("./en/rollenspiel.json").then((m): Catalog => m.default),
      import("./en/geschichte.json").then((m): Catalog => m.default),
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

// ── Zusammengesetzte Sätze ─────────────────────────────────────────
interface Shape {
  match: RegExp;
  entry: string;
}
interface Shapes {
  list: Shape[];
  cache: Map<string, string | undefined>;
}
const SHAPES = new WeakMap<Record<string, string>, Shapes>();
const CACHE_LIMIT = 2000;
const NUMBERED = /\{\d+\}/;

function shapesOf(entries: Record<string, string>): Shapes {
  let shapes = SHAPES.get(entries);
  if (!shapes) {
    const size = (key: string) => key.replace(/\{\d+\}/g, "").length;
    shapes = {
      cache: new Map(),
      // Der längste feste Wortlaut zuerst: Er passt am genauesten.
      list: Object.keys(entries)
        .filter((key) => NUMBERED.test(key))
        .sort((a, b) => size(b) - size(a))
        .map((key) => ({
          entry: entries[key],
          match: new RegExp(
            `^${key
              .split(/\{\d+\}/)
              .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
              .join("([^]*?)")}$`,
          ),
        })),
    };
    SHAPES.set(entries, shapes);
  }
  return shapes;
}

/** Eingesetzter Teil: bekannter Text, Aufzählung bekannter Texte oder unverändert. */
function part(entries: Record<string, string>, text: string, depth: number): string {
  const whole = own(entries, text);
  if (whole !== undefined) return whole;
  const core = text.trim();
  if (!core || !/\p{L}/u.test(core)) return text;
  const wrap = (s: string) => text.replace(core, () => s);
  const hit = own(entries, core) ?? (depth < 3 ? composed(entries, core, depth + 1) : undefined);
  if (hit !== undefined) return wrap(hit);
  const items = core.split(/(, | · | und | oder )/);
  if (items.length < 3 || items.some((s, i) => i % 2 === 0 && own(entries, s) === undefined))
    return text;
  const between: Record<string, string> = { " und ": " and ", " oder ": " or " };
  return wrap(
    items.map((s, i) => (i % 2 ? (own(entries, s) ?? between[s] ?? s) : own(entries, s))).join(""),
  );
}

/** Bekannter Text oder Muster, sonst nichts. */
const known = (entries: Record<string, string>, text: string, depth: number) =>
  own(entries, text) ?? (depth < 3 ? composed(entries, text, depth + 1) : undefined);

/** Bekannter Text in Anführungszeichen, danach darf noch etwas folgen: „Titel“ — Autor, 1981. */
function quoted(entries: Record<string, string>, text: string, depth: number): string | undefined {
  const [, inner, rest] = /^„([^„“]+)“([^„“]*)$/.exec(text) ?? [];
  const hit = inner && known(entries, inner, depth);
  return hit ? `“${hit}”${rest}` : undefined;
}

/** Überschrift, Aufzählung oder Klammer der Textprogramme: „── Kiosk“, „– Brief“, „[…]“. */
function marked(entries: Record<string, string>, text: string, depth: number): string | undefined {
  const [, before, inner, after] = /^(── |– |\[)([^]+?)(\]?)$/.exec(text) ?? [];
  const hit = inner && known(entries, inner, depth);
  return hit ? before + hit + after : undefined;
}

/** Tabellenzeile: Spalten stehen mindestens zwei Leerzeichen auseinander und behalten ihren Platz. */
function columns(entries: Record<string, string>, text: string): string | undefined {
  const cells = text.split(/(\s{2,}(?:— )?)/);
  if (cells.length < 3) return undefined;
  const cell = (s: string): string | undefined => {
    const hit = own(entries, s);
    if (hit !== undefined) return hit;
    const [, day, date] = /^(\p{L}+)( [\d.]+)$/u.exec(s) ?? [];
    if (day && own(entries, day)) return own(entries, day) + date;
    // Gekürzte Notiz: den ganzen Satz suchen und ebenso kürzen.
    if (s.length < 20 || !s.endsWith("…")) return undefined;
    const full = Object.keys(entries).find((key) => key.startsWith(s.slice(0, -1)));
    return full && `${entries[full].slice(0, s.length - 1)}…`;
  };
  let shift = 0;
  let found = false;
  const out = cells.map((s, i) => {
    if (i % 2) {
      // Was eine Spalte länger oder kürzer wurde, gleicht der Abstand danach aus.
      const gap = " ".repeat(Math.max(1, s.length - s.trimStart().length - shift));
      shift = 0;
      return gap + s.trimStart();
    }
    const hit = s ? cell(s) : undefined;
    if (hit === undefined) return s;
    found = true;
    shift = hit.length - s.length;
    return hit;
  });
  return found ? out.join("") : undefined;
}

/** Findet zu „Status: AKTIV“ den Eintrag "Status: {1}" und übersetzt auch das Eingesetzte. */
function composed(entries: Record<string, string>, text: string, depth = 0): string | undefined {
  const { list, cache } = shapesOf(entries);
  if (cache.has(text)) return cache.get(text);
  let out: string | undefined;
  for (const { match, entry } of list) {
    const found = match.exec(text);
    if (!found) continue;
    out = entry.replace(/\{(\d+)\}/g, (_, n: string) =>
      part(entries, found[Number(n)] ?? "", depth),
    );
    break;
  }
  out ??= quoted(entries, text, depth) ?? marked(entries, text, depth) ?? columns(entries, text);
  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(text, out);
  return out;
}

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
  return fill(hit ?? (catalog[""] && composed(catalog[""], text)) ?? text, vars);
}

// ── Getippte Befehle ───────────────────────────────────────────────
/**
 * Worte, die man tippt. Der Katalog führt sie in einem eigenen Zusammenhang:
 * deutsches Wort → "englisches Wort | anderes Wort", das erste ist das übliche.
 * Die Programme verstehen nur Deutsch; davor wird übersetzt. Deutsche Worte
 * gelten in jeder Sprache weiter.
 */
export type TypedContext = "eingabe" | "befehl" | "passwort";

const typedWords = (catalog: Catalog, ctx: TypedContext): [string, string[]][] =>
  Object.entries(catalog[ctx] ?? {}).map(([de, words]) => [
    de,
    words.split("|").map((w) => w.trim().toLowerCase()),
  ]);

export function toGermanInput(catalog: Catalog, ctx: TypedContext, text: string): string {
  const german = new Map<string, string>();
  for (const [de, words] of typedWords(catalog, ctx)) for (const w of words) german.set(w, de);
  if (!german.size) return text;
  const any = [...german.keys()].sort((a, b) => b.length - a.length).join("|");
  return text.replace(
    new RegExp(`(?<![\\p{L}\\d])(${any})(?![\\p{L}\\d])`, "giu"),
    (w) => german.get(w.toLowerCase()) ?? w,
  );
}

interface Completion {
  newInput: string;
  matches: string[];
}
/** Tab-Ergänzung eines deutschen Programms in der Sprache des Spielers. */
export function completeInput(
  catalog: Catalog,
  ctx: TypedContext,
  input: string,
  german: (input: string) => Completion,
): Completion {
  const words = typedWords(catalog, ctx);
  if (!words.length) return german(input);
  const usual = new Map(words.map(([de, list]) => [de, list[0]]));
  const before = /^(.*\s)?/.exec(input)?.[0] ?? "";
  const last = input.slice(before.length).toLowerCase();
  const matches = german(toGermanInput(catalog, ctx, before))
    .matches.map((m) => usual.get(m) ?? m)
    .filter((m) => m.toLowerCase().startsWith(last));
  if (!matches.length) return { newInput: input, matches };
  let done = matches[0];
  for (const m of matches) while (!m.startsWith(done)) done = done.slice(0, -1);
  if (matches.length === 1) done += " ";
  return { newInput: before + (done.length >= last.length ? done : last), matches };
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
    localStorage.setItem(KEY, lang);
  } catch {
    // Ohne Speicher gilt die Wahl bis zum Neuladen.
  }
  for (const f of listeners) f();
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

/** Startseite einer Sprache. */
export const startPath = (lang: Lang) => (lang === "en" ? "/en" : "/");

/** Sprache beim Öffnen: Adresse, dann frühere Wahl, dann Browser, sonst Deutsch. */
export function firstLang(
  from: { search: string; path: string; stored: string | null; browser: readonly string[] },
  published: readonly Lang[] = PUBLISHED,
): Lang {
  const asked = new URLSearchParams(from.search).get("lang");
  if (isLang(asked)) return asked;
  if (from.path === startPath("en")) return "en";
  if (isLang(from.stored)) return from.stored;
  for (const tag of from.browser) {
    const hit = published.find((lang) => tag.toLowerCase().split("-")[0] === lang);
    if (hit) return hit;
  }
  return "de";
}

/** Stellt die Sprache beim Öffnen ein. Gehört in die oberste Komponente. */
export function useFirstLang() {
  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {
      // siehe setLang
    }
    const { search, pathname: path } = window.location;
    const lang = firstLang({ search, path, stored, browser: navigator.languages ?? [] });
    if (lang !== wanted)
      setLang(lang).catch((err) => console.warn("Sprache nicht ladbar:", err));
  }, []);
}

/** Wahl durch den Spieler. Die Adresse der Startseite zieht mit, das Spiel läuft weiter. */
export async function chooseLang(lang: Lang): Promise<void> {
  await setLang(lang);
  const url = new URL(window.location.href);
  url.searchParams.delete("lang");
  if (url.pathname === "/" || url.pathname === startPath("en")) url.pathname = startPath(lang);
  // Am Router vorbei: Er würde die Seite wechseln und das laufende Spiel beenden.
  History.prototype.replaceState.call(window.history, window.history.state, "", url);
}

export const useLang = (): Lang =>
  useSyncExternalStore(subscribe, getLang, () => START.lang);

/** Übersetzungsfunktion für Komponenten. Sie bleibt dieselbe, bis die Sprache wechselt. */
export function useT(): T {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => START,
  );
  return useMemo<T>(() => (text, options) => translate(s.lang, s.catalog, text, options), [s]);
}

/** Für Eingabefelder mit Befehlen, siehe toGermanInput und completeInput. */
export function useTypedInput() {
  const { catalog } = useSyncExternalStore(
    subscribe,
    () => state,
    () => START,
  );
  return useMemo(
    () => ({
      toGerman: (ctx: TypedContext, text: string) => toGermanInput(catalog, ctx, text),
      complete: (ctx: TypedContext, input: string, german: (input: string) => Completion) =>
        completeInput(catalog, ctx, input, german),
    }),
    [catalog],
  );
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

/** Alle festen Texte eines `…_UI_TEXT`. */
export const translateTexts = <O extends object>(t: T, texts: O): O =>
  Object.fromEntries(
    Object.entries(texts).map(([k, v]) => [k, typeof v === "string" ? t(v) : v]),
  ) as O;
