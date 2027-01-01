import type { GameApi, StoryFlag } from "./types";

/**
 * Wo ist Mira? Zu Hause in 4601, sobald Layard dort hineinkann, sonst im
 * Korridor 46. Einzige Quelle für beide Szenen, damit sie nie an zwei
 * Orten zugleich ist.
 */
export function miraIsHome(has: (f: StoryFlag) => boolean): boolean {
  // Heizungspfad: Die Wohnung glüht, sie steht draußen, bis sie Layard
  // darauf angesprochen hat. Am nächsten Tag ist es wieder kühl.
  if (has("miraFlatOpen") && !has("miraConfrontedTrespass") && !has("act2Started")) {
    return false;
  }
  return (
    has("miraTrustEarned") ||
    has("miraTerminalUnlocked") ||
    has("miraFlatOpen") ||
    (has("phoneBroken") && !has("phoneRepaired"))
  );
}

/**
 * Drei kanonische Mira-States für Akt II.
 *
 * - friendly:  Layard hat Mira die drei widersprüchlichen Aushang-Belege
 *              gebracht.
 * - skeptical: Layard hat sich mehrfach systemkonform geoutet (Stufe 3 =
 *              miraSystemic) oder die Vertrauensprobe verloren
 *              (miraTrustWithheld). Einzelne kühle Antworten (miraDistance1/2)
 *              reichen dafür bewusst nicht.
 * - neutral:   Alles dazwischen — inkl. „nie mit Mira gesprochen".
 */
export type MiraEndState = "friendly" | "neutral" | "skeptical";

/** Layard war an ihrem Rechner und hat es ihr ins Gesicht abgestritten. */
export const miraLiedTo = (has: (f: StoryFlag) => boolean): boolean =>
  has("miraConfrontedTrespass") && !has("miraTrespassAdmitted");

export type MiraMood = "belogen" | "geholfen" | "gestanden" | "vertraut" | "neutral";

/** Woran Mira zuerst denkt, wenn sie Layard sieht. */
export function miraMood(has: (f: StoryFlag) => boolean): MiraMood {
  if (miraLiedTo(has)) return "belogen";
  if (has("miraEvidenceDelivered")) return "geholfen";
  if (has("miraTrespassAdmitted")) return "gestanden";
  if (has("miraTrustEarned")) return "vertraut";
  return "neutral";
}

/** Berechnet (ohne zu speichern) den Mira-State aus den aktuellen Flags. */
export function computeMiraEndState(api: GameApi): MiraEndState {
  // Hilfe und Lüge heben sich auf, bis er es zugibt.
  if (miraLiedTo(api.hasFlag) && api.hasFlag("miraEvidenceDelivered")) return "neutral";
  if (api.hasFlag("miraEvidenceDelivered")) return "friendly";
  if (api.hasFlag("miraSystemic") || api.hasFlag("miraTrustWithheld")) {
    return "skeptical";
  }
  // Heizungspfad: unerlaubter Zugriff auf ihre Maschine. Wer ihn zugibt,
  // bleibt neutral; wer leugnet (oder sie nie wieder anspricht), nicht.
  if (api.hasFlag("miraTerminalTrespass") && !api.hasFlag("miraTrespassAdmitted")) {
    return "skeptical";
  }
  return "neutral";
}

/** Liest den persistierten Mira-State. Default: neutral (z. B. vor Akt II). */
export function getMiraEndState(api: GameApi): MiraEndState {
  if (api.hasFlag("miraEndFriendly")) return "friendly";
  if (api.hasFlag("miraEndSkeptical")) return "skeptical";
  return "neutral";
}

/** Hält den Mira-State fest. Beim Übergang in Akt II einmal aufgerufen. */
export function persistMiraEndState(api: GameApi, state: MiraEndState): void {
  if (state === "friendly" && !api.hasFlag("miraEndFriendly")) {
    api.setFlag("miraEndFriendly");
  } else if (state === "neutral" && !api.hasFlag("miraEndNeutral")) {
    api.setFlag("miraEndNeutral");
  } else if (state === "skeptical" && !api.hasFlag("miraEndSkeptical")) {
    api.setFlag("miraEndSkeptical");
  }
}

const RANK: MiraEndState[] = ["skeptical", "neutral", "friendly"];

/**
 * Hilfe oder ein Geständnis nach Akt I: Miras Haltung bessert sich auch dann
 * noch. Schlechter wird sie hier nie.
 */
export function improveMiraEndState(api: GameApi): void {
  if (!api.hasFlag("act2Started")) return;
  const next = computeMiraEndState(api);
  if (RANK.indexOf(next) <= RANK.indexOf(getMiraEndState(api))) return;
  api.clearFlag("miraEndSkeptical");
  api.clearFlag("miraEndNeutral");
  persistMiraEndState(api, next);
  api.setFlag("miraEndLate");
}
