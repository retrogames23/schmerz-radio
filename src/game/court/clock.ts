/**
 * Die Uhr im Gerichtsgebäude (Akt III, docs/AKT_III_PLAN.md, Abschnitt 8).
 *
 * Sie beginnt, wenn Layard die Halle betritt. Alle Verfahren hängen an ihr
 * und laufen weiter, egal in welchem Raum er ist. Bei offenem Menü und
 * verdecktem Tab steht sie. Die abgelaufene Zeit liegt im Spielstand
 * (`courtMs`), aber nicht im GameContext: Sonst würde das ganze Spiel
 * viermal je Sekunde neu gezeichnet.
 */
import { useSyncExternalStore } from "react";
import type { SceneId } from "../types";

/** Räume, in denen die Uhr läuft. Vor dem Gebäude läuft sie noch nicht. */
export const COURT_ROOMS: SceneId[] = [
  "courtHall",
  "courtCorridor",
  "courtMain",
  "courtSmall",
  "court101",
  "court103",
  "court104",
  "court106",
  "court107",
];

/** Mehr zählt ein einzelner Schritt nicht, etwa nach dem Ruhezustand. */
const MAX_STEP = 2000;

let elapsed = 0;
const listeners = new Set<() => void>();

export const courtTime = () => elapsed;

export function setCourtTime(ms: unknown) {
  elapsed = typeof ms === "number" && Number.isFinite(ms) ? Math.max(0, ms) : 0;
  listeners.forEach((f) => f());
}

export function tickCourt(ms: number) {
  if (ms > 0) setCourtTime(elapsed + Math.min(ms, MAX_STEP));
}

/** Zeichnet nur neu, wenn sich ändert, was `pick` aus der Zeit macht. */
export function useCourt<T extends string | number | boolean>(pick: (ms: number) => T): T {
  const get = () => pick(elapsed);
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    get,
    get,
  );
}

/** Was die Wanduhr zeigt. Layard betritt das Gebäude um 8.40 Uhr. */
export function wallClock(ms: number): string {
  const min = 8 * 60 + 40 + Math.floor(ms / 60000);
  return `${Math.floor(min / 60) % 24}.${String(min % 60).padStart(2, "0")} Uhr`;
}
