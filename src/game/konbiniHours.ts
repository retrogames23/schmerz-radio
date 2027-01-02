import type { StoryFlag } from "./types";

/**
 * Regelverkauf ist täglich von 6 bis 19 Uhr (Handbuch §5.2), auch samstags.
 * Danach gilt die Nachtsperre: besetzt, aber ohne Verkauf.
 *
 * Nacht ist es in drei Lagen: am Donnerstag (Layard kommt erst nach 19 Uhr
 * her, siehe LORE.md), am Freitag, sobald der Bericht abgegeben ist, und am
 * Samstag ab dem Abend in 4603.
 */
export function konbiniNight(has: (f: StoryFlag) => boolean): boolean {
  if (!has("act2Started")) return true;
  return has("act3Started") ? has("act3StudioEntered") : has("reportFiled");
}
