/**
 * Automatischer Spielstand im Browser.
 *
 * Ergänzt die drei Cloud-Slots: funktioniert auch ohne Anmeldung, gilt aber
 * nur für diesen Browser. Diese Datei wird vom Titelbild geladen und darf
 * deshalb keine Szenen oder Dialoge importieren.
 */
import { getLang, LOCALES } from "@/i18n";

const KEY = "e67.autosave.v1";

export interface AutosaveMeta {
  savedAt: string;
  sceneTitle: string;
}

interface AutosaveRecord extends AutosaveMeta {
  state: unknown;
}

function readRecord(): AutosaveRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const rec = JSON.parse(raw) as Partial<AutosaveRecord> | null;
    if (!rec || typeof rec.savedAt !== "string" || !rec.state || typeof rec.state !== "object") {
      return null;
    }
    return {
      savedAt: rec.savedAt,
      sceneTitle: typeof rec.sceneTitle === "string" ? rec.sceneTitle : "",
      state: rec.state,
    };
  } catch {
    return null;
  }
}

export function readAutosaveMeta(): AutosaveMeta | null {
  const rec = readRecord();
  return rec && { savedAt: rec.savedAt, sceneTitle: rec.sceneTitle };
}

export function readAutosaveState(): unknown {
  return readRecord()?.state ?? null;
}

/** Gibt `false` zurück, wenn der Browser das Speichern verweigert. */
export function writeAutosave(meta: AutosaveMeta, state: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...meta, state }));
    return true;
  } catch {
    return false;
  }
}

export function formatSaveDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(LOCALES[getLang()], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
