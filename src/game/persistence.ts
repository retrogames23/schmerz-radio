/**
 * Form eines Spielstands und seine Wiederherstellung — gemeinsam genutzt von
 * den Cloud-Slots und dem automatischen Spielstand im Browser.
 */
import { STARTER_COUNTERS } from "./bureaucracyDuel";
import type {
  DisclosureMap,
  DsaCharacterSummary,
  InventoryItem,
  KnowledgeFlag,
  SceneId,
  StoryFlag,
} from "./types";

export interface MarvSaveState {
  empathyScore: number;
  unlocked: boolean;
  oiled: boolean;
  messageCount: number;
}

export const INITIAL_MARV_STATE: MarvSaveState = {
  empathyScore: 0,
  unlocked: false,
  oiled: false,
  messageCount: 0,
};

export interface PersistedState {
  scene: SceneId;
  flags: StoryFlag[];
  knowledge: KnowledgeFlag[];
  /** Offenlegen/Verschweigen je Wissensstück (ältere Saves haben es nicht). */
  disclosures?: DisclosureMap;
  inventory: InventoryItem[];
  resonance: number;
  ending: boolean;
  savedAt: string;
  /** Legacy single-floor field — still read for backwards compatibility. */
  miraFloor?: 3 | 4 | 5 | null;
  /** Current encoding: which floors Mira occupies this run (length 2). */
  miraFloors?: Array<3 | 4 | 5> | null;
  /** Floor where Philippe appears in the corridor this run. */
  philippeFloor?: 3 | 4 | 5 | null;
  /** DSA-Charakter, falls Layard schon einen erwürfelt hat. */
  dsaCharacter?: DsaCharacterSummary | null;
  /**
   * UUID des laufenden DSA-Abenteuers. Wird mit dem Save persistiert,
   * damit jeder Slot sein eigenes Meister-Gedächtnis behält.
   */
  dsaSessionId?: string | null;
  /** Gelernte Konter aus dem Paragraphen-Notizbuch. */
  learnedParagraphs?: string[];
  /** Laufende Siegesserie bei Brust; ältere Saves hatten dieses Feld nicht. */
  brustWinStreak?: number;
  /** MARV-9 Empathie-Zustand — hängt am Save, nicht am Account. */
  marvState?: MarvSaveState;
  /** Uhr im Gerichtsgebäude in Millisekunden (Akt III). Fehlt sie, beginnt sie bei null. */
  courtMs?: number;
  /** Schon gewählte Antworten (askedChoices.ts). */
  askedChoices?: string[];
  /** Stand beim Schlafengehen am Freitag (Akt III). Ältere Saves haben ihn nicht. */
  friday?: PersistedState | null;
}

export interface RestoredState {
  scene: SceneId;
  flags: Set<StoryFlag>;
  knowledge: Set<KnowledgeFlag>;
  disclosures: DisclosureMap;
  inventory: InventoryItem[];
  resonance: number;
  ending: boolean;
  learnedParagraphs: Set<string>;
  brustWinStreak: number;
  marvState: MarvSaveState;
  dsaCharacter: DsaCharacterSummary | null;
  dsaSessionId: string;
  courtMs: number;
  askedChoices: string[];
  friday: PersistedState | null;
}

export function newDsaSessionId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `sess-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Baut aus gespeicherten Daten einen vollständigen Zustand. Fehlende Felder
 * älterer Stände bekommen Startwerte. `null`, wenn es kein Spielstand ist.
 */
export function restorePersisted(
  raw: unknown,
  isKnownScene: (id: string) => id is SceneId,
): RestoredState | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Partial<PersistedState>;
  if (typeof p.scene !== "string" || !Array.isArray(p.flags)) return null;

  // Grundstock aus dem Phrasenbuch immer sicherstellen — auch für alte
  // Spielstände, die vor Einführung der Starter-Konter angelegt wurden.
  const learnedParagraphs = new Set([
    ...(p.learnedParagraphs ?? []),
    ...STARTER_COUNTERS,
  ]);

  // Migration alter Spielstände: Vor der Persistenz des Zählers waren die
  // gewonnenen Trainingsfälle nur als Flags vorhanden. Aus ihnen stellen wir
  // die naheliegende laufende Serie wieder her, damit ein Load sie nicht auf 0
  // zurücksetzt.
  const brustWinStreak =
    typeof p.brustWinStreak === "number"
      ? Math.max(0, Math.min(3, p.brustWinStreak))
      : p.flags.includes("vossbeckSummoned")
        ? 3
        : p.flags.includes("duelTrainingWon2")
          ? 2
          : p.flags.includes("duelTrainingWon1")
            ? 1
            : 0;

  // Ohne MARV-Zustand leer starten, damit alte Saves nicht mit Werten aus
  // einem anderen Durchgang beginnen.
  const marvState: MarvSaveState = p.marvState
    ? {
        empathyScore: Math.max(0, Math.min(10, p.marvState.empathyScore ?? 0)),
        unlocked: Boolean(p.marvState.unlocked),
        oiled: Boolean(p.marvState.oiled),
        messageCount: Math.max(0, p.marvState.messageCount ?? 0),
      }
    : INITIAL_MARV_STATE;

  const c = p.dsaCharacter;
  return {
    // Räume können zwischen zwei Versionen wegfallen oder umbenannt werden.
    scene: isKnownScene(p.scene) ? p.scene : "apartment",
    flags: new Set(p.flags),
    knowledge: new Set(p.knowledge ?? []),
    disclosures: p.disclosures ?? {},
    inventory: Array.isArray(p.inventory) ? p.inventory : [],
    resonance: typeof p.resonance === "number" ? p.resonance : 0,
    ending: Boolean(p.ending),
    learnedParagraphs,
    askedChoices: Array.isArray(p.askedChoices) ? p.askedChoices : [],
    brustWinStreak,
    marvState,
    dsaCharacter: c
      ? { ...c, leMax: typeof c.leMax === "number" ? c.leMax : c.le }
      : null,
    // Ältere Saves ohne ID bekommen ein frisches Meister-Gedächtnis.
    dsaSessionId: p.dsaSessionId || newDsaSessionId(),
    courtMs: typeof p.courtMs === "number" ? p.courtMs : 0,
    friday: p.friday && Array.isArray(p.friday.flags) ? p.friday : null,
  };
}
