import type { GameApi } from "./types";

/** Hat Layard den Tagescode gelesen, im Verteiler oder im eigenen Postfach? */
export const tagescodeRead = (api: GameApi): boolean =>
  api.hasFlag("readTagescodeViaMira") || api.hasFlag("readTagescodeMail");
