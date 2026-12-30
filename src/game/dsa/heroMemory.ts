/**
 * Gedächtnis eines Helden über Abenteuer hinweg: Chronik, bekannte Leute,
 * offene Versprechen und Orte. Reine Helfer, ohne Netz.
 */

export type NpcStance = "freund" | "feind" | "neutral";

export interface HeroPlace {
  name: string;
  note: string;
}

export interface HeroChronicleEntry {
  setting: string;
  status: "victory" | "defeat" | "aborted";
  summary: string;
  /** Kurzer Titel, fehlt bei alten Einträgen. */
  title?: string;
  /** Alles, was nach diesem Abenteuer noch offen ist. Der letzte Eintrag gilt. */
  open?: string[];
  /** Alle bekannten Orte nach diesem Abenteuer. Der letzte Eintrag gilt. */
  places?: HeroPlace[];
}

export interface HeroKnownNpc {
  name: string;
  role: string;
  note: string;
  stance?: NpcStance;
}

export interface HeroMemory {
  chronicle: HeroChronicleEntry[];
  npcs: HeroKnownNpc[];
}

const MAX_CHRONICLE = 8;
const MAX_NPCS = 16;
const MAX_OPEN = 8;
const MAX_PLACES = 10;

type Clean = (text: unknown, max: number) => string;
const plain: Clean = (t, max) =>
  typeof t === "string" ? t.replace(/\s+/g, " ").trim().slice(0, max) : "";

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const record = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : {};

function readPlaces(input: unknown, clean: Clean): HeroPlace[] {
  return list(input)
    .map((p) => ({ name: clean(record(p).name, 60), note: clean(record(p).note, 160) }))
    .filter((p) => p.name)
    .slice(-MAX_PLACES);
}

function readNpcs(input: unknown, clean: Clean): HeroKnownNpc[] {
  const out: HeroKnownNpc[] = [];
  for (const raw of list(input)) {
    const n = record(raw);
    const name = clean(n.name, 60);
    const role = clean(n.role, 80);
    if (!name || !role) continue;
    const npc: HeroKnownNpc = { name, role, note: clean(n.note, 200) };
    if (n.stance === "freund" || n.stance === "feind" || n.stance === "neutral") {
      npc.stance = n.stance;
    }
    out.push(npc);
  }
  return out.slice(-MAX_NPCS);
}

/** Prüft ein Gedächtnis aus Datenbank, Spielstand oder Anfrage. Leer → null. */
export function readHeroMemory(input: unknown, clean: Clean = plain): HeroMemory | null {
  const src = record(input);
  const chronicle: HeroChronicleEntry[] = [];
  for (const raw of list(src.chronicle)) {
    const e = record(raw);
    const summary = clean(e.summary, 500);
    if (!summary) continue;
    const entry: HeroChronicleEntry = {
      setting: clean(e.setting, 40),
      status: e.status === "victory" || e.status === "defeat" ? e.status : "aborted",
      summary,
    };
    const title = clean(e.title, 60);
    if (title) entry.title = title;
    if (Array.isArray(e.open)) {
      entry.open = e.open.map((t) => clean(t, 160)).filter(Boolean).slice(-MAX_OPEN);
    }
    if (Array.isArray(e.places)) entry.places = readPlaces(e.places, clean);
    chronicle.push(entry);
  }
  const npcs = readNpcs(src.npcs, clean);
  if (chronicle.length === 0 && npcs.length === 0) return null;
  return { chronicle: chronicle.slice(-MAX_CHRONICLE), npcs };
}

/** Gedächtnis aus einer Zeile von `dsa_heroes`: Spalten vor Heldenbogen. */
export function memoryFromRow(
  row: { hero?: unknown; chronicle?: unknown; npcs?: unknown },
  clean: Clean = plain,
): HeroMemory | null {
  return readHeroMemory(row, clean) ?? readHeroMemory(record(row.hero).memory, clean);
}

export function openThreads(memory: HeroMemory | null | undefined): string[] {
  return memory?.chronicle[memory.chronicle.length - 1]?.open ?? [];
}

export function knownPlaces(memory: HeroMemory | null | undefined): HeroPlace[] {
  return memory?.chronicle[memory.chronicle.length - 1]?.places ?? [];
}

/** Bestehende Einträge behalten, gleichnamige erneuern und nach hinten stellen. */
function upsert<T extends { name: string }>(prior: T[], next: T[], max: number): T[] {
  const map = new Map(prior.map((p) => [p.name.toLowerCase(), p]));
  for (const n of next) {
    const key = n.name.toLowerCase();
    const old = map.get(key);
    map.delete(key);
    map.set(key, { ...old, ...n });
  }
  return [...map.values()].slice(-max);
}

/**
 * Übernimmt den Bericht des Chronisten. Offenes verschwindet nur, wenn er
 * die Nummer ausdrücklich als erledigt nennt; `report` darf unbrauchbar sein.
 */
export function rememberAdventure(
  prior: HeroMemory | null,
  report: unknown,
  meta: { setting: string; status: HeroChronicleEntry["status"]; fallback: string },
  clean: Clean = plain,
): HeroMemory {
  const r = record(report);
  const done = new Set(list(r.done).map(Number));
  const known = openThreads(prior);
  const open = known.filter((_, i) => !done.has(i + 1));
  for (const raw of list(r.open).slice(0, 4)) {
    const text = clean(raw, 160);
    if (text && !open.some((o) => o.toLowerCase() === text.toLowerCase())) open.push(text);
  }
  const entry: HeroChronicleEntry = {
    setting: meta.setting,
    status: meta.status,
    summary: clean(r.summary, 500) || meta.fallback,
    open: open.slice(-MAX_OPEN),
    places: upsert(knownPlaces(prior), readPlaces(r.places, clean).slice(0, 4), MAX_PLACES),
  };
  const title = clean(r.title, 60);
  if (title) entry.title = title;
  return {
    chronicle: [...(prior?.chronicle ?? []), entry].slice(-MAX_CHRONICLE),
    npcs: upsert(prior?.npcs ?? [], readNpcs(r.npcs, clean).slice(0, 6), MAX_NPCS),
  };
}
