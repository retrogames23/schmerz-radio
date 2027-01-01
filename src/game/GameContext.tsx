import { miraIsHome } from "./miraState";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Context,
  type ReactNode,
} from "react";
import { getDialog } from "./dialogs/lookup";
import { scenes } from "./scenes";
import { STARTER_COUNTERS } from "./bureaucracyDuel";
import { readAutosaveState, writeAutosave } from "./autosave";
import { endBusRide, getBusRide } from "./busRideState";
import {
  INITIAL_MARV_STATE,
  newDsaSessionId,
  restorePersisted,
  type MarvSaveState,
  type PersistedState,
  type RestoredState,
} from "./persistence";
import { askedList, restoreAsked } from "./askedChoices";
import { courtTime, setCourtTime } from "./court/clock";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/auth/AuthContext";
import { markEssentialAssetsLoaded as notifyLoaderEssentialAssets } from "@/llm/webLlmLoader";
import type {
  GameApi,
  CutsceneId,
  DsaCharacterSummary,
  InventoryItem,
  InventoryItemId,
  KnowledgeFlag,
  DisclosureMap,
  SceneId,
  StoryFlag,
} from "./types";
import { getBook } from "./books";
import "./books/history";
import "./books/almanach";
import "./books/gfaManifest";
import "./books/fullerZettel";
import { getLibraryReadableBook } from "./books/libraryBooks";

export type { MarvSaveState };

interface GameState {
  scene: SceneId;
  flags: Set<StoryFlag>;
  knowledge: Set<KnowledgeFlag>;
  inventory: InventoryItem[];
  caption: string | null;
  textOverlay: string[] | null;
  dialogId: string | null;
  dialogLineId: string | null;
  radioOpen: boolean;
  terminalOpen: boolean;
  terminalBodoMode: boolean;
  terminalMiraMode: boolean;
  keypadOpen: boolean;
  tvOpen: boolean;
  /** Amiga-Workbench-Overlay (Gemeinschaftsraum E71) sichtbar. */
  amigaWorkbenchOpen: boolean;
  /** Welche Tür wird gerade am Keypad geprüft. */
  keypadTarget: "sectorDoor";
  /** Wartungsterminal hinter Tür 5610 sichtbar. */
  nodeOpen: boolean;
  /** Pneumatik-Rohrpost-Overlay in der Kantine 3602. */
  pneumaticOpen: boolean;
  /** Kondomautomat-Overlay in der Kneipen-Toilette. */
  condomAutomatOpen: boolean;
  radioActive: boolean; // tuned to 104.6, providing subtext
  resonance: number; // 0–100
  ending: boolean;
  /** Aktive Burn-Sequenz nach Knoten-5610-Aktion. */
  burnSequence: boolean;
  /** Aktive narrative Cutscene (z. B. Sanitäter-Bergung). */
  cutscene: CutsceneId | null;
  /** DSA-Charaktererschaffungs-Modal sichtbar. */
  dsaCreatorOpen: boolean;
  /** Aktueller DSA-Charakter, oder `null`. */
  dsaCharacter: DsaCharacterSummary | null;
  /** DSA-Charakterbogen-Overlay (Lese-Ansicht) sichtbar. */
  dsaSheetOpen: boolean;
  /** Handbuch-Lese-Overlay sichtbar. */
  handbookOpen: boolean;
  /** Buch-Lese-Overlay sichtbar (allgemein, für registrierte Bücher). */
  bookOpen: boolean;
  /** Bewohner-Ausweis-Lese-Overlay sichtbar. */
  idCardOpen: boolean;
  /** Sektor-28-Karte sichtbar. */
  mapOpen: boolean;
  /** Lobby-Schleuse-Overlay sichtbar (Tagesmodus, vor Erstbetreten). */
  lobbyGateOpen: boolean;
  /** Notizbuch-Overlay (gelernte Paragraphen) sichtbar. */
  notizbuchOpen: boolean;
  /** Kantinenverordnung-Lese-Overlay sichtbar. */
  kantinenverordnungOpen: boolean;
}

interface GameContextValue extends GameState {
  api: GameApi;
  previousScene: SceneId | null;
  freeChatNpcId: string | null;
  openFreeChat: (npcId: string) => void;
  closeFreeChat: () => void;
  /** True, sobald die Assets der ersten Szene geladen sind. */
  isEssentialAssetsLoaded: boolean;
  /** Aktuell geöffnetes Buch (id), oder null. */
  currentBookId: string | null;
  /** Wird aus der SceneView aufgerufen, wenn der erste Hintergrund da ist. */
  markEssentialAssetsLoaded: () => void;
  setCaption: (s: string | null) => void;
  closeText: () => void;
  advanceDialog: (nextId?: string) => void;
  closeDialog: () => void;
  closeRadio: () => void;
  closeTerminal: () => void;
  closeKeypad: () => void;
  closeTelevision: () => void;
  closeAmigaWorkbench: () => void;
  closeNode: () => void;
  closePneumatic: () => void;
  closeCondomAutomat: () => void;
  endBurnSequence: () => void;
  endCutscene: () => void;
  closeDsaCreator: () => void;
  setDsaCharacter: (c: DsaCharacterSummary | null) => void;
  /** Charakterbogen-Overlay öffnen / schließen / umschalten. */
  openDsaSheet: () => void;
  closeDsaSheet: () => void;
  toggleDsaSheet: () => void;
  /** Handbuch / Ausweis Overlays. */
  openHandbook: () => void;
  closeHandbook: () => void;
  /** Sektoren-Almanach Overlay. */
  openAlmanach: () => void;
  openHistoryBook: () => void;
  /** Beliebiges registriertes Buch öffnen / schließen. */
  openBook: (bookId: string) => void;
  closeBook: () => void;
  openIdCard: () => void;
  closeIdCard: () => void;
  /** Sektor-28-Karte öffnen / schließen. */
  openMap: () => void;
  closeMap: () => void;
  /** Lobby-Schleuse manuell öffnen / schließen. */
  openLobbyGate: () => void;
  closeLobbyGate: () => void;
  /** Notizbuch schließen. */
  closeNotizbuch: () => void;
  /** Kantinenverordnung schließen. */
  closeKantinenverordnung: () => void;
  /** Set der gelernten Paragraphen-IDs (für Notizbuch-UI). */
  learnedParagraphs: ReadonlySet<string>;
  /** MARV-9 Empathie-Zustand (Save-lokal, nicht Account-lokal). */
  marvState: MarvSaveState;
  /** Neuen Marv-Zustand persistieren (wird im Save mitgespeichert). */
  updateMarvState: (next: MarvSaveState) => void;
  /** Marv-Zustand auf Startwerte zurücksetzen. */
  resetMarvState: () => void;
  /** Lobby-Schleusen-Eskalation (Fehlversuche, transient). */
  getLobbyGateAttempts: () => number;
  bumpLobbyGateAttempts: () => number;
  resetLobbyGateAttempts: () => void;
  /** DSA-Abenteuer-Overlay sichtbar (nach Charaktererstellung). */
  dsaAdventureOpen: boolean;
  /** Aktueller Beat im Abenteuer, oder null. */
  dsaBeat: string | null;
  closeDsaAdventure: () => void;
  setRadioActive: (active: boolean) => void;
  bumpResonance: (delta: number) => void;
  resetResonance: () => void;
  saveGame: (slot: number) => Promise<SaveSummary>;
  loadGame: (slot: number) => Promise<boolean>;
  listSaves: () => Promise<Array<SaveSummary | null>>;
  deleteSave: (slot: number) => Promise<void>;
}

export interface SaveSummary {
  slot: number;
  scene: SceneId;
  savedAt: string; // ISO
  flagCount: number;
  inventoryCount: number;
}

const NUM_SLOTS = 3;

// Keep the context identity when Vite refreshes this module: an already
// mounted provider and freshly loaded consumers must use the same object.
const GameContext =
  (import.meta.hot?.data.gameContext as Context<GameContextValue | null> | undefined) ??
  createContext<GameContextValue | null>(null);
if (import.meta.hot) {
  import.meta.hot.data.gameContext = GameContext;
}

const isKnownScene = (id: string): id is SceneId => id in scenes;

/** Debug-Sprünge (?scene=, ?flags=) laden und schreiben keinen Autosave. */
function isDebugJump(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.has("scene") || params.has("flags");
}

export function GameProvider({
  children,
  resume = false,
}: {
  children: ReactNode;
  /** Mit dem automatischen Spielstand dieses Browsers weiterspielen. */
  resume?: boolean;
}) {
  const [autosaveEnabled] = useState(() => !isDebugJump());
  const [restored] = useState(() =>
    resume && autosaveEnabled ? restorePersisted(readAutosaveState(), isKnownScene) : null,
  );
  // Die Gerichtsuhr liegt außerhalb von React (court/clock.ts).
  useState(() => setCourtTime(restored?.courtMs));
  useState(() => restoreAsked(restored?.askedChoices));
  const { user } = useAuth();
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const [scene, setScene] = useState<SceneId>(() => restored?.scene ?? "apartment");
  const [previousScene, setPreviousScene] = useState<SceneId | null>(null);
  const [flags, setFlags] = useState<Set<StoryFlag>>(() => restored?.flags ?? new Set());
  const [knowledge, setKnowledge] = useState<Set<KnowledgeFlag>>(
    () => restored?.knowledge ?? new Set(),
  );
  // Offenlegen/Verschweigen pro Wissensstück. Wird wie `knowledge`
  // persistiert und ist die Grundlage für spätere Entscheidungen.
  const [disclosures, setDisclosures] = useState<DisclosureMap>(() => restored?.disclosures ?? {});
  const [inventory, setInventory] = useState<InventoryItem[]>(() => restored?.inventory ?? []);
  const [caption, setCaption] = useState<string | null>(null);
  const [textOverlay, setTextOverlay] = useState<string[] | null>(null);
  const textOverlayCloseRef = useRef<(() => void) | null>(null);
  const [dialogId, setDialogId] = useState<string | null>(null);
  const [dialogLineId, setDialogLineId] = useState<string | null>(null);
  const [radioOpen, setRadioOpen] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalBodoMode, setTerminalBodoMode] = useState(false);
  const [terminalMiraMode, setTerminalMiraMode] = useState(false);
  const [keypadOpen, setKeypadOpen] = useState(false);
  // Aktuell nur eine Sorte Keypad (Quadrantenschleuse). Tür 5610 öffnet über
  // Wartungs-Override / Wartungskarte ohne Keypad.
  const keypadTarget = "sectorDoor" as const;
  const [nodeOpen, setNodeOpen] = useState(false);
  const [pneumaticOpen, setPneumaticOpen] = useState(false);
  const [condomAutomatOpen, setCondomAutomatOpen] = useState(false);
  const [radioActive, setRadioActive] = useState(false);
  const [tvOpen, setTvOpen] = useState(false);
  const [amigaWorkbenchOpen, setAmigaWorkbenchOpen] = useState(false);
  const [resonance, setResonance] = useState(() => restored?.resonance ?? 0);
  const [ending, setEnding] = useState(() => restored?.ending ?? false);
  const [burnSequence, setBurnSequence] = useState<boolean>(false);
  const [cutscene, setCutscene] = useState<CutsceneId | null>(null);
  const [dsaCreatorOpen, setDsaCreatorOpen] = useState(false);
  const [dsaSheetOpen, setDsaSheetOpen] = useState(false);
  const [dsaCharacter, setDsaCharacterState] = useState<DsaCharacterSummary | null>(
    () => restored?.dsaCharacter ?? null,
  );
  const dsaCharacterRef = useRef<DsaCharacterSummary | null>(null);
  dsaCharacterRef.current = dsaCharacter;
  // UUID für die laufende DSA-Sitzung (= Save-Slot oder frischer
  // Spielstart). Neue Spielinstanz → frische UUID → frisches
  // LLM-Gedächtnis serverseitig. Load eines Saves → restored.
  const [initialDsaSessionId] = useState(() => restored?.dsaSessionId ?? newDsaSessionId());
  const dsaSessionIdRef = useRef<string>(initialDsaSessionId);
  const [dsaAdventureOpen, setDsaAdventureOpen] = useState(false);
  const [dsaBeat, setDsaBeatState] = useState<string | null>(null);
  const dsaBeatRef = useRef<string | null>(null);
  dsaBeatRef.current = dsaBeat;
  const [handbookOpen, setHandbookOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [currentBookId, setCurrentBookId] = useState<string | null>(null);
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [lobbyGateOpen, setLobbyGateOpen] = useState(false);
  const [notizbuchOpen, setNotizbuchOpen] = useState(false);
  const [kantinenverordnungOpen, setKantinenverordnungOpen] = useState(false);
  const [learnedParagraphs, setLearnedParagraphs] = useState<Set<string>>(
    () => restored?.learnedParagraphs ?? new Set(STARTER_COUNTERS),
  );
  const learnedParagraphsRef = useRef(learnedParagraphs);
  learnedParagraphsRef.current = learnedParagraphs;
  const brustWinStreakRef = useRef(restored?.brustWinStreak ?? 0);
  const duelHitsRef = useRef(0);
  const [marvState, setMarvStateInternal] = useState<MarvSaveState>(
    () => restored?.marvState ?? INITIAL_MARV_STATE,
  );
  const marvStateRef = useRef(marvState);
  marvStateRef.current = marvState;
  const updateMarvState = useCallback((next: MarvSaveState) => {
    marvStateRef.current = next;
    setMarvStateInternal(next);
  }, []);
  const resetMarvState = useCallback(() => {
    marvStateRef.current = INITIAL_MARV_STATE;
    setMarvStateInternal(INITIAL_MARV_STATE);
  }, []);
  const [freeChatNpcId, setFreeChatNpcId] = useState<string | null>(null);
  const [isEssentialAssetsLoaded, setIsEssentialAssetsLoaded] = useState(false);
  // Eskalationszähler der Lobby-Schleuse (Fehlversuche), nicht persistiert.
  const lobbyGateAttemptsRef = useRef(0);
  // Mira lebt fest in Wohnung 4601 (Etage 4) — sie taucht im Korridor 46 auf
  // und kann später dort zu Hause besucht werden. Philippe wohnt fest auf
  // Etage 5. Etage 3 (Verwaltung / Kantine) bleibt für beide NPCs frei.
  // (Die Refs bleiben für Save-Migration alter Stände aus früheren Builds.)
  const miraFloorsRef = useRef<Array<3 | 4 | 5> | null>(null);
  const philippeFloorRef = useRef<3 | 4 | 5 | null>(null);
  if (miraFloorsRef.current === null) {
    miraFloorsRef.current = [4];
    philippeFloorRef.current = 5;
  }

  // Debug-Sprung über URL-Parameter:
  //   ?scene=apt2612
  //   ?scene=apt2615&flags=doorBrokenOpen,paramedicsArrived,protocolReceived
  //   ?scene=corridor36&flags=enteredE71            (Akt 2)
  // Wird genau einmal beim ersten Render ausgewertet.
  const debugAppliedRef = useRef(false);
  if (!debugAppliedRef.current && typeof window !== "undefined") {
    debugAppliedRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const sceneParam = params.get("scene");
    const flagsParam = params.get("flags");
    if (sceneParam && sceneParam in scenes) {
      // useState lazy initial values laufen schon — wir überschreiben hier
      // synchron via setter (React kümmert sich um den Re-Render).
      setScene(sceneParam as SceneId);
    }
    if (flagsParam) {
      const list = flagsParam
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean) as StoryFlag[];
      if (list.length > 0) {
        setFlags((prev) => {
          const n = new Set(prev);
          list.forEach((f) => n.add(f));
          return n;
        });
      }
    }
  }

  // Keep latest values in refs so api callbacks remain stable
  const flagsRef = useRef(flags);
  flagsRef.current = flags;
  const inventoryRef = useRef(inventory);
  inventoryRef.current = inventory;
  const knowledgeRef = useRef(knowledge);
  knowledgeRef.current = knowledge;
  const disclosuresRef = useRef(disclosures);
  disclosuresRef.current = disclosures;
  const radioActiveRef = useRef(radioActive);
  radioActiveRef.current = radioActive;
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const resonanceRef = useRef(resonance);
  resonanceRef.current = resonance;
  const endingRef = useRef(ending);
  endingRef.current = ending;

  // Stand beim Schlafengehen am Freitag: Wer den Samstag neu spielt, soll nichts
  // vom ersten Mal mitbringen, weder Gegenstände noch Gespräche.
  const fridayRef = useRef<PersistedState | null>(restored?.friday ?? null);

  /** Vollständiger Spielstand aus den aktuellen Refs — für Slot und Autosave. */
  const snapshot = useCallback(
    (): PersistedState => ({
      scene: sceneRef.current,
      flags: Array.from(flagsRef.current),
      knowledge: Array.from(knowledgeRef.current),
      disclosures: disclosuresRef.current,
      inventory: inventoryRef.current,
      resonance: resonanceRef.current,
      ending: endingRef.current,
      savedAt: new Date().toISOString(),
      miraFloors: miraFloorsRef.current,
      philippeFloor: philippeFloorRef.current,
      dsaCharacter: dsaCharacterRef.current,
      dsaSessionId: dsaSessionIdRef.current,
      learnedParagraphs: Array.from(learnedParagraphsRef.current),
      brustWinStreak: brustWinStreakRef.current,
      marvState: marvStateRef.current,
      courtMs: courtTime(),
      askedChoices: askedList(),
      friday: fridayRef.current,
    }),
    [],
  );

  /** Setzt einen geladenen Stand ein und schließt alles, was noch offen ist. */
  const applyState = useCallback((r: RestoredState) => {
    setScene(r.scene);
    setPreviousScene(null);
    setFlags(r.flags);
    setKnowledge(r.knowledge);
    disclosuresRef.current = r.disclosures;
    setDisclosures(r.disclosures);
    setInventory(r.inventory);
    setResonance(r.resonance);
    setEnding(r.ending);
    learnedParagraphsRef.current = r.learnedParagraphs;
    setLearnedParagraphs(r.learnedParagraphs);
    brustWinStreakRef.current = r.brustWinStreak;
    duelHitsRef.current = 0;
    marvStateRef.current = r.marvState;
    setMarvStateInternal(r.marvState);
    dsaCharacterRef.current = r.dsaCharacter;
    setDsaCharacterState(r.dsaCharacter);
    dsaSessionIdRef.current = r.dsaSessionId;
    setCourtTime(r.courtMs);
    restoreAsked(r.askedChoices);
    fridayRef.current = r.friday;
    miraFloorsRef.current = [4];
    philippeFloorRef.current = 5;
    setCaption(null);
    setTextOverlay(null);
    setDialogId(null);
    setDialogLineId(null);
    setRadioOpen(false);
    setTerminalOpen(false);
    setKeypadOpen(false);
    setRadioActive(false);
    setNodeOpen(false);
    setDsaCreatorOpen(false);
    // Nichts aus dem alten Stand darf weiterlaufen: Eine Busfahrt käme sonst
    // im neuen Stand an, ein offenes Fenster stünde über der falschen Szene.
    endBusRide();
    setCutscene(null);
    setBurnSequence(false);
    setTvOpen(false);
    setAmigaWorkbenchOpen(false);
    setPneumaticOpen(false);
    setCondomAutomatOpen(false);
    setDsaAdventureOpen(false);
    setDsaBeatState(null);
    setDsaSheetOpen(false);
    setHandbookOpen(false);
    setBookOpen(false);
    setCurrentBookId(null);
    setIdCardOpen(false);
    setMapOpen(false);
    setLobbyGateOpen(false);
    setNotizbuchOpen(false);
    setKantinenverordnungOpen(false);
    setFreeChatNpcId(null);
    setTerminalBodoMode(false);
    setTerminalMiraMode(false);
  }, []);

  const api = useMemo<GameApi>(
    () => ({
      markFriday: () => {
        fridayRef.current = { ...snapshot(), friday: null };
      },
      restoreFriday: () => {
        const r = restorePersisted(fridayRef.current, isKnownScene);
        if (r) applyState(r);
        return r !== null;
      },
      goTo: (s) => {
        setPreviousScene(sceneRef.current);
        setScene(s);
        setCaption(null);
      },
      setFlag: (f) => {
        if (flagsRef.current.has(f)) return;
        const next = new Set(flagsRef.current);
        next.add(f);
        // Dialog-Aktionen können unmittelbar danach per `nextDialog` einen
        // neuen Baum starten. Der Resolver muss das neue Flag schon in
        // demselben Klick sehen, nicht erst nach Reacts nächstem Render.
        flagsRef.current = next;
        setFlags(next);
      },
      clearFlag: (f) => {
        if (!flagsRef.current.has(f)) return;
        const next = new Set(flagsRef.current);
        next.delete(f);
        flagsRef.current = next;
        setFlags(next);
      },
      hasFlag: (f) => flagsRef.current.has(f),
      setKnowledge: (k) =>
        setKnowledge((prev) => {
          if (prev.has(k)) return prev;
          const n = new Set(prev);
          n.add(k);
          return n;
        }),
      hasKnowledge: (k) => knowledgeRef.current.has(k),
      setDisclosure: (k, choice) => {
        const next = { ...disclosuresRef.current, [k]: choice };
        disclosuresRef.current = next;
        setDisclosures(next);
      },
      getDisclosure: (k) => disclosuresRef.current[k] ?? null,
      addItem: (item) =>
        setInventory((prev) =>
          prev.find((i) => i.id === item.id)
            ? prev.map((i) =>
                i.id === item.id
                  ? {
                      ...i,
                      count: (i.count ?? 1) + (item.count ?? 1),
                    }
                  : i,
              )
            : [...prev, item],
        ),
      hasItem: (id: InventoryItemId) => inventoryRef.current.some((i) => i.id === id),
      getItemCount: (id: InventoryItemId) => {
        const it = inventoryRef.current.find((i) => i.id === id);
        if (!it) return 0;
        return it.count ?? 1;
      },
      removeItem: (id: InventoryItemId, n = 1) =>
        setInventory((prev) => {
          const it = prev.find((i) => i.id === id);
          if (!it) return prev;
          const cur = it.count ?? 1;
          const next = cur - n;
          if (next <= 0) return prev.filter((i) => i.id !== id);
          return prev.map((i) => (i.id === id ? { ...i, count: next } : i));
        }),
      showText: (lines, onClose) => {
        textOverlayCloseRef.current = onClose ?? null;
        setTextOverlay(lines);
      },
      startDialog: (id) => {
        const tree = getDialog(id);
        if (!tree) return;
        // Resolve to the first visible line — auto-skip start lines whose
        // requires/hiddenWhen do not match current flags.
        let cursor: string | undefined = tree.start;
        const seen = new Set<string>();
        while (cursor && !seen.has(cursor)) {
          seen.add(cursor);
          const candidate: (typeof tree.lines)[string] | undefined = tree.lines[cursor];
          if (!candidate) {
            cursor = undefined;
            break;
          }
          const reqOk =
            !candidate.requires ||
            candidate.requires.every((f: StoryFlag) => flagsRef.current.has(f));
          const hideOk =
            !candidate.hiddenWhen ||
            !candidate.hiddenWhen.some((f: StoryFlag) => flagsRef.current.has(f));
          if (reqOk && hideOk) break;
          // Wichtig: `end: true` heißt nur „schließe beim Advance, wenn
          // sichtbar" — beim Auflösen der Start-Zeile MUSS der Resolver
          // weiter dem `next`-Faden folgen. Sonst bleibt ein verzweigter
          // Result-Tree hängen (siehe duelTrainingResult).
          if (!candidate.next) {
            cursor = undefined;
            break;
          }
          cursor = candidate.next;
        }
        if (!cursor) return;
        tree.onStart?.(api);
        setDialogId(id);
        setDialogLineId(cursor);
      },
      openTerminal: (asBodoOrOpts) => {
        setRadioOpen(false);
        const opts =
          typeof asBodoOrOpts === "boolean"
            ? { bodo: asBodoOrOpts, mira: false }
            : { bodo: !!asBodoOrOpts?.bodo, mira: !!asBodoOrOpts?.mira };
        // Mira-Modus hat Vorrang vor Bodo-Modus, falls jemand beides setzt.
        setTerminalMiraMode(opts.mira);
        setTerminalBodoMode(opts.bodo && !opts.mira);
        setTerminalOpen(true);
      },
      openRadio: () => {
        setTerminalOpen(false);
        setRadioOpen(true);
      },
      openAlmanach: () => {
        setRadioOpen(false);
        setTerminalOpen(false);
        setCurrentBookId("almanach");
        setBookOpen(true);
      },
      openHistoryBook: () => {
        setRadioOpen(false);
        setTerminalOpen(false);
        setCurrentBookId("history");
        setBookOpen(true);
      },
      openBook: (id: string) => {
        setRadioOpen(false);
        setTerminalOpen(false);
        if (id === "e67Handbook") {
          setHandbookOpen(true);
          return;
        }
        const book = getBook(id) ?? getLibraryReadableBook(id);
        if (!book) {
          console.warn(`Unknown book id: ${id}`);
          return;
        }
        setCurrentBookId(id);
        setBookOpen(true);
      },
      closeBook: () => setBookOpen(false),
      openKeypad: () => {
        setKeypadOpen(true);
      },
      isRadioActive: () => radioActiveRef.current,
      openTelevision: () => {
        setRadioOpen(false);
        setTerminalOpen(false);
        setTvOpen(true);
      },
      openAmigaWorkbench: () => {
        setRadioOpen(false);
        setTerminalOpen(false);
        setTvOpen(false);
        setAmigaWorkbenchOpen(true);
      },
      openNode5610: () => {
        setRadioOpen(false);
        setTerminalOpen(false);
        setNodeOpen(true);
      },
      openPneumaticTube: () => {
        setRadioOpen(false);
        setTerminalOpen(false);
        setPneumaticOpen(true);
      },
      openCondomAutomat: () => {
        setRadioOpen(false);
        setTerminalOpen(false);
        setCondomAutomatOpen(true);
      },
      openParagraphenNotizbuch: () => {
        setNotizbuchOpen(true);
      },
      openKantinenverordnung: () => {
        setKantinenverordnungOpen(true);
      },
      hasParagraph: (id: string) => learnedParagraphsRef.current.has(id),
      learnParagraph: (id: string) => {
        setLearnedParagraphs((prev) => {
          if (prev.has(id)) return prev;
          const n = new Set(prev);
          n.add(id);
          // Sicherstellen, dass das Notizbuch im Inventar liegt, sobald
          // Layard zum ersten Mal etwas lernt.
          if (!inventoryRef.current.some((i) => i.id === "paragraphenNotizbuch")) {
            setInventory((inv) =>
              inv.find((i) => i.id === "paragraphenNotizbuch")
                ? inv
                : [
                    ...inv,
                    {
                      id: "paragraphenNotizbuch",
                      name: "Paragraphen-Notizbuch",
                      description:
                        "Ein abgegriffenes Heft mit Karohaltung. Vorne Layards Initialen, innen wachsende Listen aus Aushängen, Schicht- und Vollmachtsklauseln. Wer Brust an seinem Tresen schlagen will, muss hier nachschlagen.",
                    },
                  ],
            );
          }
          return n;
        });
      },
      getBrustWinStreak: () => brustWinStreakRef.current,
      bumpBrustWinStreak: () => {
        brustWinStreakRef.current += 1;
        return brustWinStreakRef.current;
      },
      resetBrustWinStreak: () => {
        brustWinStreakRef.current = 0;
      },
      bumpDuelHit: () => {
        duelHitsRef.current += 1;
        return duelHitsRef.current;
      },
      getDuelHits: () => duelHitsRef.current,
      resetDuelHits: () => {
        duelHitsRef.current = 0;
      },
      markMarvOiled: () => {
        const cur = marvStateRef.current;
        if (cur.oiled) return;
        // Ölen zählt einmalig als echte Zuwendung: +1 Resonanz.
        const empathyScore = Math.min(10, cur.empathyScore + 1);
        updateMarvState({
          ...cur,
          oiled: true,
          empathyScore,
          // Die Tür öffnet erst das nächste Gespräch, nie das Öl allein.
        });
      },
      setEnding: () => setEnding(true),
      clearEnding: () => setEnding(false),
      playBurnSequence: () => {
        // Node-Terminal schließen, Sequenz übernimmt den Bildschirm.
        setNodeOpen(false);
        setBurnSequence(true);
      },
      startCutscene: (id) => {
        // Alles Overlay-haftige zumachen, damit die Cutscene allein den
        // Bildschirm bekommt.
        setRadioOpen(false);
        setTerminalOpen(false);
        setNodeOpen(false);
        setKeypadOpen(false);
        setTvOpen(false);
        setTextOverlay(null);
        setDialogId(null);
        setDialogLineId(null);
        setCutscene(id);
      },
      getMiraFloors: () =>
        miraIsHome((f) => flagsRef.current.has(f)) ? [] : (miraFloorsRef.current ?? [4]),
      getPhilippeFloor: () => philippeFloorRef.current ?? 5,
      openDsaCreator: () => {
        setRadioOpen(false);
        setTerminalOpen(false);
        setNodeOpen(false);
        setKeypadOpen(false);
        setTvOpen(false);
        setTextOverlay(null);
        setDialogId(null);
        setDialogLineId(null);
        setDsaCreatorOpen(true);
      },
      getDsaCharacter: () => dsaCharacterRef.current,
      getDsaSessionId: () => dsaSessionIdRef.current,
      clearDsaCharacter: () => {
        dsaCharacterRef.current = null;
        setDsaCharacterState(null);
      },
      openDsaAdventure: (beatId?: string) => {
        setRadioOpen(false);
        setTerminalOpen(false);
        setNodeOpen(false);
        setKeypadOpen(false);
        setTvOpen(false);
        setTextOverlay(null);
        setDialogId(null);
        setDialogLineId(null);
        setDsaCreatorOpen(false);
        if (beatId) {
          dsaBeatRef.current = beatId;
          setDsaBeatState(beatId);
        } else if (!dsaBeatRef.current) {
          dsaBeatRef.current = "s1b1";
          setDsaBeatState("s1b1");
        }
        setDsaAdventureOpen(true);
      },
      getDsaBeat: () => dsaBeatRef.current,
      setDsaBeat: (beatId: string | null) => {
        dsaBeatRef.current = beatId;
        setDsaBeatState(beatId);
      },
    }),
    [snapshot, applyState],
  );

  // Insa-Rückruf nach burn: einmalig, sobald Layard nach der Sequenz wieder
  // in seine Wohnung oder den Korridor 56 kommt.
  useEffect(() => {
    if (burnSequence) return;
    if (!flags.has("burnedNode5610")) return;
    if (flags.has("insaCallbackBurnDone")) return;
    if (dialogId) return;
    if (scene !== "apartment" && scene !== "corridor56") return;
    // Kleine Verzögerung, damit Szenenwechsel/Sequenz-Cleanup durch ist.
    const t = setTimeout(() => {
      api.startDialog("insaCallbackAfterBurn");
    }, 600);
    return () => clearTimeout(t);
  }, [burnSequence, flags, scene, dialogId, api]);

  // Start-Items: Bewohner-Ausweis & E67-Handbuch landen einmalig im Inventar,
  // sobald der GameProvider mountet (Spielstart). Ein vorhandener Eintrag
  // (z. B. nach Save-Load) wird respektiert.
  // Guard gegen React-StrictMode-Doppel-Mount: ohne ihn liefe der Effect
  // im Dev-Mode zweimal, bevor inventoryRef die neu gesetzten Items sieht,
  // und Ausweis/Handbuch bekämen einen Stack-Zähler "2".
  const startItemsInitRef = useRef(false);
  useEffect(() => {
    if (startItemsInitRef.current) return;
    startItemsInitRef.current = true;
    if (!inventoryRef.current.some((i) => i.id === "residentId")) {
      api.addItem({
        id: "residentId",
        name: "E67-Bewohner-Ausweis",
        description:
          "Beige Plastikkarte mit Lichtbild und Magnetstreifen. Vorne: Worag, Layard — Wohnung 2611. Auf der Rückseite ist etwas geprägt; im Tageslicht schwer zu erkennen.",
      });
    }
    if (!inventoryRef.current.some((i) => i.id === "e67Handbook")) {
      api.addItem({
        id: "e67Handbook",
        name: "E67-Handbuch (7. rev. Fassung)",
        description:
          "Eine geheftete Broschüre mit Eselsohren. Trägt den Stempel der Leitstelle E67. Acht Kapitel und ein Anhang. Wohlmeinend formuliert. Trotzdem: kompliziert.",
      });
    }
    // Nur zum Spielstart: Wer alles ausgegeben hat, bekommt es nicht beim Neuladen zurück.
    if (!restored && !inventoryRef.current.some((i) => i.id === "reichsmark")) {
      api.addItem({
        id: "reichsmark",
        name: "Reichsmark",
        count: 3,
        description:
          "Drei abgegriffene Münzen aus Aluminiumbronze. Reichswährung der zentralen Verwaltung. Reicht in der Kneipe für drei Knöpfe am Automaten — oder ein lauwarmes Bier.",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Akt-I-Pflichträtsel: Sobald Layard den Sanitäter-Bericht UND
  // Kowalks Tochter-Geschichte UND die B3 an Philippe übergeben hat,
  // fällt ihm beim nächsten Szenenwechsel die Bewohnernummer auf der
  // Kopie auf. Setzt `noticedTransferCode`, das den Pickup-Hotspot
  // (Bleistift) und den Quittungsblock freischaltet.
  useEffect(() => {
    if (flags.has("noticedTransferCode")) return;
    if (
      flags.has("gotParamedicsReport") &&
      flags.has("kowalkToldHerDaughter") &&
      flags.has("gaveB3ToPhilippe")
    ) {
      api.setFlag("noticedTransferCode");
      api.showText([
        "Layard zieht den Sanitäter-Bericht noch einmal heraus.",
        "Am rechten Rand, mit Kuli, klein: »TRANSFER E70 / 4317-K«.",
        "Er hat das beim ersten Lesen übersehen.",
        "Vier-Drei-Eins-Sieben. Das ist nicht Philippes Vollmacht.",
        "Das ist eine Transfernummer. Und 4317-K — das K steht für",
        "Kowalk.",
      ]);
    }
  }, [flags, api]);

  // Lobby-Schleuse (Tagesmodus): Beim Betreten der Etage-1-Lobby vor dem
  // Aufbruch nach E71 muss Layard sich am Eingangsterminal ausweisen.
  // Ab `enteredE71` (Akt II) entfällt die Schleuse — der Ausgang gilt als
  // gemeldet und das Personal hat ohnehin Schichtwechsel.
  useEffect(() => {
    if (scene !== "floor1Lobby") return;
    if (flags.has("lobbyClearedDay")) return;
    if (flags.has("enteredE71")) return;
    if (dialogId || textOverlay || keypadOpen || nodeOpen || terminalOpen) return;
    setLobbyGateOpen(true);
  }, [scene, flags, dialogId, textOverlay, keypadOpen, nodeOpen, terminalOpen]);

  // Free-Chat per Custom-Event öffnen (z. B. MARV-9 aus dem Vorraum-Hotspot).
  useEffect(() => {
    function onOpen(e: Event) {
      const detail = (e as CustomEvent).detail as { npcId?: unknown } | null;
      const id = detail && typeof detail.npcId === "string" ? detail.npcId : "";
      if (id) setFreeChatNpcId(id);
    }
    window.addEventListener("freechat:open", onOpen as EventListener);
    return () => window.removeEventListener("freechat:open", onOpen as EventListener);
  }, []);

  const advanceDialog = useCallback(
    (nextId?: string) => {
      if (!dialogId) return;
      const tree = getDialog(dialogId);
      if (!tree) return;
      // Resolve a target line, auto-skipping lines whose requires/hiddenWhen
      // conditions are not met. Jumps along `next` until a visible line is
      // found or the dialog ends.
      const resolveVisible = (startId: string | undefined): string | null => {
        let cursor = startId;
        const seen = new Set<string>();
        while (cursor && !seen.has(cursor)) {
          seen.add(cursor);
          const candidate = tree.lines[cursor];
          if (!candidate) return null;
          const reqOk =
            !candidate.requires || candidate.requires.every((f) => flagsRef.current.has(f));
          const hideOk =
            !candidate.hiddenWhen || !candidate.hiddenWhen.some((f) => flagsRef.current.has(f));
          if (reqOk && hideOk) return cursor;
          // Skip past this line even if it is marked `end: true` — `end`
          // only means "close on advance when displayed", it must not stop
          // the resolver from searching for the first visible line.
          if (!candidate.next) return null;
          cursor = candidate.next;
        }
        return null;
      };
      if (!nextId) {
        // auto-advance from current
        const current = dialogLineId ? tree.lines[dialogLineId] : null;
        if (!current) return;
        if (current.end || !current.next) {
          setDialogId(null);
          setDialogLineId(null);
          tree.onEnd?.(api);
          return;
        }
        const target = resolveVisible(current.next);
        if (!target) {
          setDialogId(null);
          setDialogLineId(null);
          tree.onEnd?.(api);
          return;
        }
        setDialogLineId(target);
        return;
      }
      const target = resolveVisible(nextId);
      if (!target) {
        setDialogId(null);
        setDialogLineId(null);
        tree.onEnd?.(api);
        return;
      }
      setDialogLineId(target);
    },
    [dialogId, dialogLineId, api],
  );

  // Stabile Action-Identitäten: Alle Setter sind bereits stabil, alle
  // Refs sind ebenfalls stabil — daher reicht ein einmaliges useMemo
  // mit leeren Deps. Dadurch behalten Consumer (Overlays, Listener-
  // Effekte etc.) konstante Callback-Referenzen und re-rendern nicht
  // bei jedem Tick im Provider.
  const actions = useMemo(
    () => ({
      openFreeChat: (npcId: string) => setFreeChatNpcId(npcId),
      closeFreeChat: () => setFreeChatNpcId(null),
      markEssentialAssetsLoaded: () => {
        setIsEssentialAssetsLoaded((v) => {
          if (!v) notifyLoaderEssentialAssets();
          return true;
        });
      },
      closeDsaAdventure: () => setDsaAdventureOpen(false),
      setCaption,
      closeText: () => {
        const cb = textOverlayCloseRef.current;
        textOverlayCloseRef.current = null;
        setTextOverlay(null);
        if (cb) cb();
      },
      closeRadio: () => setRadioOpen(false),
      closeTerminal: () => setTerminalOpen(false),
      closeKeypad: () => setKeypadOpen(false),
      closeTelevision: () => setTvOpen(false),
      closeAmigaWorkbench: () => setAmigaWorkbenchOpen(false),
      closeNode: () => setNodeOpen(false),
      closePneumatic: () => setPneumaticOpen(false),
      closeCondomAutomat: () => setCondomAutomatOpen(false),
      endBurnSequence: () => setBurnSequence(false),
      endCutscene: () => setCutscene(null),
      closeDsaCreator: () => setDsaCreatorOpen(false),
      openDsaSheet: () => setDsaSheetOpen(true),
      closeDsaSheet: () => setDsaSheetOpen(false),
      toggleDsaSheet: () => setDsaSheetOpen((v) => !v),
      openHandbook: () => setHandbookOpen(true),
      closeHandbook: () => setHandbookOpen(false),
      openAlmanach: () => {
        setCurrentBookId("almanach");
        setBookOpen(true);
      },
      openHistoryBook: () => {
        setCurrentBookId("history");
        setBookOpen(true);
      },
      openBook: (id: string) => {
        if (id === "e67Handbook") {
          setHandbookOpen(true);
          return;
        }
        const book = getBook(id) ?? getLibraryReadableBook(id);
        if (!book) {
          console.warn(`Unknown book id: ${id}`);
          return;
        }
        setCurrentBookId(id);
        setBookOpen(true);
      },
      closeBook: () => setBookOpen(false),
      openIdCard: () => setIdCardOpen(true),
      closeIdCard: () => setIdCardOpen(false),
      openMap: () => setMapOpen(true),
      closeMap: () => setMapOpen(false),
      openLobbyGate: () => setLobbyGateOpen(true),
      closeLobbyGate: () => setLobbyGateOpen(false),
      closeNotizbuch: () => setNotizbuchOpen(false),
      closeKantinenverordnung: () => setKantinenverordnungOpen(false),
      getLobbyGateAttempts: () => lobbyGateAttemptsRef.current,
      bumpLobbyGateAttempts: () => {
        lobbyGateAttemptsRef.current += 1;
        return lobbyGateAttemptsRef.current;
      },
      resetLobbyGateAttempts: () => {
        lobbyGateAttemptsRef.current = 0;
      },
      setDsaCharacter: (c: DsaCharacterSummary | null) => {
        dsaCharacterRef.current = c;
        setDsaCharacterState(c);
      },
      setRadioActive,
      bumpResonance: (d: number) => setResonance((r) => Math.max(0, Math.min(100, r + d))),
      resetResonance: () => setResonance(0),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const closeDialog = useCallback(() => {
    if (dialogId) {
      const tree = getDialog(dialogId);
      tree?.onEnd?.(api);
    }
    setDialogId(null);
    setDialogLineId(null);
  }, [dialogId, api]);

  // Automatischer Spielstand. Gesichert wird nur in ruhigen Momenten: Mitten
  // in einem Dialog oder einer Sequenz sind Flags oft erst halb gesetzt, ein
  // Neuladen an dieser Stelle könnte das Spiel blockieren.
  const calm =
    !dialogId &&
    !textOverlay &&
    !cutscene &&
    !burnSequence &&
    !ending &&
    !nodeOpen &&
    !keypadOpen &&
    !pneumaticOpen &&
    !dsaCreatorOpen;
  const calmRef = useRef(calm);
  calmRef.current = calm;
  const lastAutosaveRef = useRef<string | null>(null);
  const autosaveNow = useCallback(() => {
    if (!autosaveEnabled || !calmRef.current || getBusRide()) return;
    const state = snapshot();
    // Ein frisch gestartetes Spiel überschreibt noch keinen alten Stand.
    if (
      state.scene === "apartment" &&
      state.flags.length === 0 &&
      state.knowledge.length === 0 &&
      !state.dsaCharacter
    ) {
      return;
    }
    const fingerprint = JSON.stringify({ ...state, savedAt: "" });
    if (fingerprint === lastAutosaveRef.current) return;
    const ok = writeAutosave(
      { savedAt: state.savedAt, sceneTitle: scenes[state.scene]?.title ?? "" },
      state,
    );
    if (ok) lastAutosaveRef.current = fingerprint;
  }, [autosaveEnabled, snapshot]);

  useEffect(() => {
    if (!calm) return;
    const t = setTimeout(autosaveNow, 600);
    return () => clearTimeout(t);
  }, [
    calm,
    autosaveNow,
    scene,
    flags,
    knowledge,
    disclosures,
    inventory,
    resonance,
    learnedParagraphs,
    marvState,
    dsaCharacter,
  ]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") autosaveNow();
    };
    window.addEventListener("pagehide", autosaveNow);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", autosaveNow);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [autosaveNow]);

  // Save/Load-Callbacks: stabilisiert via useCallback, damit Save-Menüs
  // nicht bei jedem State-Tick re-rendern.
  const saveGame = useCallback(
    async (slot: number): Promise<SaveSummary> => {
      const u = userRef.current;
      if (!u) throw new Error("Nicht angemeldet.");
      // Mitten in einem Gespräch oder im Bus fehlte dem Stand die Hälfte.
      if (!calmRef.current || getBusRide())
        throw new Error("Gerade geht das nicht. Beende erst, was läuft.");
      const payload = snapshot();
      const summary: SaveSummary = {
        slot,
        scene: payload.scene,
        savedAt: payload.savedAt,
        flagCount: payload.flags.length,
        inventoryCount: payload.inventory.length,
      };
      const { error } = await supabase.from("game_saves").upsert(
        [
          {
            user_id: u.id,
            slot: slot + 1,
            payload: payload as unknown as never,
            scene: payload.scene,
            inventory_count: payload.inventory.length,
            flag_count: payload.flags.length,
            saved_at: payload.savedAt,
          },
        ],
        { onConflict: "user_id,slot" },
      );
      if (error) throw new Error(error.message);
      return summary;
    },
    [snapshot],
  );

  const loadGame = useCallback(async (slot: number): Promise<boolean> => {
    const u = userRef.current;
    if (!u) return false;
    const { data, error } = await supabase
      .from("game_saves")
      .select("payload")
      .eq("user_id", u.id)
      .eq("slot", slot + 1)
      .maybeSingle();
    if (error || !data) return false;
    const r = restorePersisted(data.payload, isKnownScene);
    if (!r) return false;
    applyState(r);
    return true;
  }, [applyState]);

  const listSaves = useCallback(async (): Promise<Array<SaveSummary | null>> => {
    const u = userRef.current;
    const out: Array<SaveSummary | null> = Array(NUM_SLOTS).fill(null);
    if (!u) return out;
    const { data, error } = await supabase
      .from("game_saves")
      .select("slot, scene, inventory_count, flag_count, saved_at")
      .eq("user_id", u.id);
    if (error || !data) return out;
    for (const row of data) {
      const idx = (row.slot as number) - 1;
      if (idx < 0 || idx >= NUM_SLOTS) continue;
      out[idx] = {
        slot: idx,
        scene: row.scene as SceneId,
        savedAt: row.saved_at as string,
        flagCount: row.flag_count as number,
        inventoryCount: row.inventory_count as number,
      };
    }
    return out;
  }, []);

  const deleteSave = useCallback(async (slot: number): Promise<void> => {
    const u = userRef.current;
    if (!u) return;
    const { error } = await supabase
      .from("game_saves")
      .delete()
      .eq("user_id", u.id)
      .eq("slot", slot + 1);
    if (error) throw new Error(error.message);
  }, []);

  const value = useMemo<GameContextValue>(
    () => ({
      scene,
      previousScene,
      flags,
      knowledge,
      inventory,
      caption,
      textOverlay,
      dialogId,
      dialogLineId,
      radioOpen,
      terminalOpen,
      terminalBodoMode,
      terminalMiraMode,
      keypadOpen,
      tvOpen,
      amigaWorkbenchOpen,
      keypadTarget,
      nodeOpen,
      pneumaticOpen,
      condomAutomatOpen,
      radioActive,
      resonance,
      ending,
      burnSequence,
      cutscene,
      dsaCreatorOpen,
      dsaCharacter,
      dsaAdventureOpen,
      dsaBeat,
      dsaSheetOpen,
      handbookOpen,
      bookOpen,
      currentBookId,
      idCardOpen,
      lobbyGateOpen,
      notizbuchOpen,
      learnedParagraphs,
      kantinenverordnungOpen,
      freeChatNpcId,
      marvState,
      updateMarvState,
      resetMarvState,
      isEssentialAssetsLoaded,
      mapOpen,
      api,
      advanceDialog,
      closeDialog,
      saveGame,
      loadGame,
      listSaves,
      deleteSave,
      ...actions,
    }),
    [
      scene,
      previousScene,
      flags,
      knowledge,
      inventory,
      caption,
      textOverlay,
      dialogId,
      dialogLineId,
      radioOpen,
      terminalOpen,
      terminalBodoMode,
      terminalMiraMode,
      keypadOpen,
      tvOpen,
      amigaWorkbenchOpen,
      nodeOpen,
      pneumaticOpen,
      condomAutomatOpen,
      radioActive,
      resonance,
      ending,
      burnSequence,
      cutscene,
      dsaCreatorOpen,
      dsaCharacter,
      dsaAdventureOpen,
      dsaBeat,
      dsaSheetOpen,
      handbookOpen,
      bookOpen,
      currentBookId,
      idCardOpen,
      lobbyGateOpen,
      notizbuchOpen,
      learnedParagraphs,
      kantinenverordnungOpen,
      freeChatNpcId,
      marvState,
      updateMarvState,
      resetMarvState,
      isEssentialAssetsLoaded,
      mapOpen,
      api,
      advanceDialog,
      closeDialog,
      saveGame,
      loadGame,
      listSaves,
      deleteSave,
      actions,
    ],
  );

  // expose scenes for components
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
}

/**
 * Selektiver Lesezugriff auf den GameContext. Nutzt React's eingebaute
 * `useContext`-Subscription und reicht das Ergebnis durch eine
 * Equality-Funktion. Wenn der Selektor das gleiche Ergebnis liefert
 * (Standard: Object.is), unterdrücken wir den Re-Render via `useMemo`.
 *
 * Hinweis: Echte Subscription-Selektoren (à la Zustand) brauchen
 * `useSyncExternalStore`. Hier reicht aber bereits die memoisierte
 * Variante, weil `value` selbst memoisiert ist (siehe oben) und nur
 * dann eine neue Identität bekommt, wenn sich der relevante State
 * ändert.
 */
export function useGameSelector<T>(
  selector: (ctx: GameContextValue) => T,
  equals: (a: T, b: T) => boolean = Object.is,
): T {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGameSelector must be used within GameProvider");
  const value = selector(ctx);
  const lastRef = useRef<T>(value);
  if (!equals(lastRef.current, value)) {
    lastRef.current = value;
  }
  return lastRef.current;
}

export { scenes };
