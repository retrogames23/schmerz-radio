#!/usr/bin/env bun
/**
 * Spielt das ganze Spiel mit Zufallsklicks durch, von der ersten Szene bis zu
 * allen fünf Enden.
 *
 *   bun run quest:play                    # 6 Partien ab Startzahl 1
 *   bun run quest:play --games 20 --seed 100
 *
 * Eine Partie klickt anfangs wahllos, bricht Gespräche ab und verbrennt auch
 * mal die Platine in 5610. Danach spielt sie aufmerksamer und steuert die
 * Enden der Reihe nach an: 4, 2, 5 (ohne Belege bei Frau Sasse), dann 3 und 1.
 * Zwischen zwei Enden geht sie zurück auf Freitagabend, wie der Knopf im Spiel.
 *
 * Ein Fehler ist: ein fehlendes Gespräch, eine fehlende Zeile oder Szene, eine
 * Ausnahme, ein verschluckter Text, ein Ende, das nicht erreicht wird, oder ein
 * gezeigter Satz, den kein Übersetzungskatalog finden kann.
 *
 * Grenze: Szenen, Gespräche und Gegenstände sind echt. Die Overlays (Radio,
 * Terminals, Rohrpost, Automat, Tastenfeld) sind hier durch ihre Wirkung
 * ersetzt, siehe `overlay`. Die Bedienung im Browser prüft das Skript nicht.
 */
import type {
  CutsceneId,
  DialogChoice,
  DialogLine,
  DialogTree,
  GameApi,
  InventoryItem,
  InventoryItemId,
  KnowledgeFlag,
  SceneId,
  StoryFlag,
} from "../src/game/types";

/** Texte, die das Spiel gezeigt hat, für die Prüfung auf Übersetzbarkeit. */
const shown = new Set<string>();

// Browser-Umgebung, die einzelne Klickzonen anfassen.
let timers: (() => void)[] = [];
const storage = { getItem: () => null, setItem() {}, removeItem() {} };
Object.assign(globalThis, {
  window: {
    setTimeout: (f: () => void) => timers.push(f),
    clearTimeout() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => true,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    localStorage: storage,
    sessionStorage: storage,
    location: { href: "http://localhost/", origin: "http://localhost", search: "" },
    navigator: { userAgent: "" },
  },
  document: { createElement: () => ({ style: {} }), body: { appendChild() {} } },
  Audio: class {
    play() {
      return Promise.resolve();
    }
    pause() {}
  },
  fetch: async () => {
    throw new Error("Das Prüfskript geht nicht ins Netz.");
  },
});

const { scenes } = await import("../src/game/scenes/index");
const { getDialog } = await import("../src/game/dialogs/lookup");
const { combineItem } = await import("../src/game/combine");
const { miraIsHome, persistMiraEndState, computeMiraEndState } =
  await import("../src/game/miraState");
const { beginCourtDay, courtDay, leaveCourt } = await import("../src/game/dialogs/gericht");
const { backToFriday, saturdayDoor } = await import("../src/game/dialogs/samstag");
const { mapPlaces } = await import("../src/game/mapSector28");
const { MACHINES } = await import("../src/game/terminal/machines");
const { STARTER_COUNTERS } = await import("../src/game/bureaucracyDuel");
const { readSource, translatable } = await import("./i18n-texte");
const { noteClue, searching } = await import("../src/game/dialogs/suche");

type Ending = 1 | 2 | 3 | 4 | 5;
/** Erst die Enden ohne Belege: Gestempeltes kommt am Freitag nicht zurück. */
const ORDER: Ending[] = [4, 2, 5, 3, 1];
const MAX_STEPS = 600_000;

const START_ITEMS: [InventoryItemId, number][] = [
  ["residentId", 1],
  ["e67Handbook", 1],
  ["reichsmark", 3],
];

/** Zufall mit Startzahl: Dieselbe Zahl ergibt dieselbe Partie. */
const makeRandom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type Named<T> = { name: string; value: T };
type Gated = { requires?: StoryFlag[]; hiddenWhen?: StoryFlag[] };
type Overlay =
  "radio" | "keypad" | "node" | "pneu" | "automat" | "dsa" | "layard" | "bodo" | "mira";

interface Friday {
  flags: Set<StoryFlag>;
  knowledge: Set<KnowledgeFlag>;
  items: Map<InventoryItemId, number>;
}

class Game {
  scene: SceneId = "apartment";
  flags = new Set<StoryFlag>();
  knowledge = new Set<KnowledgeFlag>();
  items = new Map(START_ITEMS);
  disclosures = new Map<KnowledgeFlag, string>();
  paragraphs = new Set<string>(STARTER_COUNTERS ?? []);
  friday: Friday | null = null;
  brustStreak = 0;
  duelHits = 0;
  radioOn = false;
  dsaCharacter: unknown = null;

  /** Offenes Textfenster, samt dem, was beim Schließen passiert. */
  text: { onClose?: () => void } | null = null;
  dialog: { id: string; line: string } | null = null;
  overlays: Overlay[] = [];
  cutscene: CutsceneId | null = null;
  act1Ending = false;

  steps = 0;
  reached = new Map<Ending, number>();
  /** Wie der Aufzug frei wurde: im Gespräch über 2615 oder an Bodos Terminal. */
  lift: "ehrlich" | "heimlich" | null = null;
  errors = new Set<string>();
  log: string[] = [];

  /** Ab diesem Schritt spielt die Partie aufmerksam. */
  private readonly clumsyUntil: number;
  private readonly abortRate: number;
  private tries = new Map<string, number>();
  /** Gegenstände und Wissen landen wie in React erst nach dem Klick im Stand. */
  private afterClick: (() => void)[] = [];

  constructor(private readonly random: () => number) {
    this.clumsyUntil = Math.floor(random() * 30_000);
    this.abortRate = 0.03 + random() * 0.2;
  }

  private get clumsy() {
    return this.steps < this.clumsyUntil;
  }
  private get target(): Ending | undefined {
    return ORDER.find((e) => !this.reached.has(e));
  }
  get done() {
    return this.target === undefined;
  }

  // ── Was das Spiel vom Spieler sieht ──────────────────────────────
  readonly api: GameApi = {
    markFriday: () => {
      this.friday = {
        flags: new Set(this.flags),
        knowledge: new Set(this.knowledge),
        items: new Map(this.items),
      };
    },
    restoreFriday: () => {
      if (!this.friday) return false;
      this.flags = new Set(this.friday.flags);
      this.knowledge = new Set(this.friday.knowledge);
      this.items = new Map(this.friday.items);
      this.scene = "apartment";
      return true;
    },
    goTo: (scene: SceneId) => {
      if (!scenes[scene]) this.fail(`Szene fehlt: ${scene}`);
      else this.scene = scene;
    },
    setFlag: (f: StoryFlag) => {
      if (!this.flags.has(f)) this.news();
      this.flags.add(f);
    },
    clearFlag: (f: StoryFlag) => void this.flags.delete(f),
    hasFlag: (f: StoryFlag) => this.flags.has(f),
    setKnowledge: (k: KnowledgeFlag) =>
      void this.afterClick.push(() => {
        if (!this.knowledge.has(k)) this.news();
        this.knowledge.add(k);
      }),
    hasKnowledge: (k: KnowledgeFlag) => this.knowledge.has(k),
    setDisclosure: (k: KnowledgeFlag, c: string) => void this.disclosures.set(k, c),
    getDisclosure: (k: KnowledgeFlag) => this.disclosures.get(k) ?? null,
    addItem: (item: InventoryItem) => this.give(item.id, item.count ?? 1),
    hasItem: (id: InventoryItemId) => this.items.has(id),
    getItemCount: (id: InventoryItemId) => this.items.get(id) ?? 0,
    removeItem: (id: InventoryItemId, n = 1) =>
      void this.afterClick.push(() => {
        const left = (this.items.get(id) ?? 0) - n;
        if (left > 0) this.items.set(id, left);
        else this.items.delete(id);
      }),
    showText: (lines: string[], onClose?: () => void) => {
      if (lines.some((l) => typeof l !== "string" || /undefined|NaN|\[object/.test(l)))
        this.fail(`Text kaputt: ${JSON.stringify(lines).slice(0, 120)}`);
      if (this.text?.onClose)
        this.fail(`Textfenster überschrieben, seine Folge geht verloren: ${lines[0]}`);
      for (const l of lines) shown.add(l);
      this.text = { onClose };
    },
    startDialog: (id: string) => {
      const tree = getDialog(id);
      if (!tree) return this.fail(`Gespräch fehlt: ${id}`);
      const line = this.visibleLine(tree, tree.start);
      if (!line) return this.fail(`Gespräch ohne sichtbare erste Zeile: ${id} in ${this.scene}`);
      tree.onStart?.(this.api);
      this.dialog = { id, line };
      this.log.push(`Gespräch ${id}`);
    },
    openTerminal: (who?: boolean | { bodo?: boolean; mira?: boolean }) => {
      const mira = typeof who === "object" && who.mira;
      const bodo = typeof who === "object" ? who.bodo : who;
      this.overlays.push(mira ? "mira" : bodo ? "bodo" : "layard");
    },
    openRadio: () => void this.overlays.push("radio"),
    openKeypad: () => void this.overlays.push("keypad"),
    openNode5610: () => void this.overlays.push("node"),
    openPneumaticTube: () => void this.overlays.push("pneu"),
    openCondomAutomat: () => void this.overlays.push("automat"),
    openDsaCreator: () => {
      this.closeAll();
      this.overlays.push("dsa");
    },
    openDsaAdventure: () => this.closeAll(),
    // Reine Lese- und Schaufenster, sie ändern nichts am Stand.
    openTelevision() {},
    openAmigaWorkbench() {},
    openAlmanach() {},
    openHistoryBook() {},
    openBook() {},
    closeBook() {},
    openParagraphenNotizbuch() {},
    openKantinenverordnung() {},
    hasParagraph: (p: string) => this.paragraphs.has(p),
    learnParagraph: (p: string) => {
      if (!this.paragraphs.has(p)) this.news();
      this.paragraphs.add(p);
      if (!this.items.has("paragraphenNotizbuch")) this.give("paragraphenNotizbuch", 1);
    },
    getBrustWinStreak: () => this.brustStreak,
    bumpBrustWinStreak: () => ++this.brustStreak,
    resetBrustWinStreak: () => void (this.brustStreak = 0),
    bumpDuelHit: () => ++this.duelHits,
    getDuelHits: () => this.duelHits,
    resetDuelHits: () => void (this.duelHits = 0),
    markMarvOiled() {},
    isRadioActive: () => this.radioOn,
    setEnding: () => void (this.act1Ending = true),
    clearEnding: () => void (this.act1Ending = false),
    playBurnSequence() {},
    startCutscene: (id: CutsceneId) => {
      this.closeAll();
      this.cutscene = id;
      this.log.push(`Sequenz ${id}`);
    },
    getMiraFloors: () => (miraIsHome((f) => this.flags.has(f)) ? [] : [4]),
    getPhilippeFloor: () => 5,
    getDsaCharacter: () => this.dsaCharacter,
    clearDsaCharacter: () => void (this.dsaCharacter = null),
    getDsaSessionId: () => "pruefung",
    getDsaBeat: () => null,
    setDsaBeat() {},
  } as unknown as GameApi;

  private fail(message: string) {
    this.errors.add(message);
  }
  private closeAll() {
    this.text = null;
    this.dialog = null;
    this.overlays = [];
  }
  private give(id: InventoryItemId, n: number) {
    this.afterClick.push(() => {
      if (!this.items.has(id)) this.news();
      this.items.set(id, (this.items.get(id) ?? 0) + n);
    });
  }
  private chance(p: number) {
    return this.random() < p;
  }
  /** Es gibt etwas Neues: Was schon oft probiert war, lohnt wieder. */
  private news() {
    for (const [k, n] of this.tries) this.tries.set(k, n * 0.5);
  }
  /** Nimmt, was am seltensten probiert wurde, manchmal irgendetwas. */
  private pick<T>(options: Named<T>[]): Named<T> {
    let best = options;
    if (!this.chance(0.08)) {
      let least = Infinity;
      for (const o of options) {
        const n = (this.tries.get(o.name) ?? 0) + this.random() * 0.9;
        if (n < least) [least, best] = [n, [o]];
      }
    }
    const chosen = best[Math.floor(this.random() * best.length)];
    this.tries.set(chosen.name, (this.tries.get(chosen.name) ?? 0) + 1);
    return chosen;
  }

  // ── Ein Schritt: genau das, was gerade vorn liegt ────────────────
  step() {
    this.steps++;
    try {
      this.act();
    } catch (e) {
      this.fail(`Ausnahme: ${String((e as Error)?.stack ?? e).slice(0, 300)}`);
      this.closeAll();
    }
    const due = [...timers, ...this.afterClick];
    timers = [];
    this.afterClick = [];
    due.forEach((f) => f());
    // Wie GameContext: Layard bemerkt den Code von selbst.
    if (
      !this.flags.has("noticedTransferCode") &&
      this.flags.has("gotParamedicsReport") &&
      this.flags.has("kowalkToldHerDaughter") &&
      this.flags.has("gaveB3ToPhilippe")
    )
      this.api.setFlag("noticedTransferCode");
    if (!this.lift && this.flags.has("elevatorMaintCleared"))
      this.lift = this.flags.has("bodo2615Told") ? "ehrlich" : "heimlich";
  }

  private act() {
    if (this.cutscene) return this.endCutscene();
    if (this.act1Ending) return this.startAct2();
    if (this.text) {
      const { onClose } = this.text;
      this.text = null;
      return onClose?.();
    }
    if (this.dialog) return this.talk();
    const overlay = this.overlays.pop();
    if (overlay) return this.overlay(overlay);
    if (
      this.flags.has("burnedNode5610") &&
      !this.flags.has("insaCallbackBurnDone") &&
      (this.scene === "apartment" || this.scene === "corridor56")
    )
      return this.api.startDialog("insaCallbackAfterBurn");
    if (
      this.scene === "floor1Lobby" &&
      !this.flags.has("lobbyClearedDay") &&
      !this.flags.has("enteredE71")
    ) {
      if (this.chance(0.25)) return this.api.goTo("elevator");
      this.api.setFlag("lobbyClearedDay");
      if (this.chance(0.2)) this.api.startDialog("insaLobbyEscalation");
      return;
    }
    this.click();
  }

  private startAct2() {
    persistMiraEndState(this.api, computeMiraEndState(this.api));
    this.api.setFlag("act2Started");
    this.act1Ending = false;
    this.api.goTo("apartment");
    this.api.startCutscene("act2Assignment");
  }

  private endCutscene() {
    const id = this.cutscene;
    const { api } = this;
    this.cutscene = null;
    switch (id) {
      case "paramedics":
        api.setFlag("doorBrokenOpen");
        api.setFlag("paramedicsCutsceneSeen");
        if (!api.hasFlag("protocolReceived")) {
          api.setFlag("protocolReceived");
          this.give("protocol", 1);
          api.setKnowledge("responsibilityE67");
          api.setFlag("elevatorMaintBlocked");
        }
        return api.goTo("hallway");
      case "sectorThreshold":
        api.setFlag("sectorThresholdSeen");
        api.setFlag("feetWontMove");
        return api.goTo("passage");
      case "act2Assignment":
        return api.setFlag("act2MailReceived");
      case "miraRepair":
        api.goTo("apartment");
        return api.startDialog("miraRepairScene");
      case "act3Summons":
        return beginCourtDay(api);
      case "act3Ending2":
        return this.ended(2);
      case "act3Ending4":
        api.setFlag("act3Ending4Seen");
        return this.ended(4);
      case "act3Ending5":
        return this.ended(5);
      case "act3CourtEnd":
        return this.ended(api.hasFlag("act3Arrested") ? 3 : 1);
      case "act3Ending3": // Erst die Vorladung, das Ende kommt im Gericht.
        return beginCourtDay(api);
      default:
        return;
    }
  }

  private ended(ending: Ending) {
    if (!this.reached.has(ending)) this.reached.set(ending, this.steps);
    this.log.push(`Ende ${ending}, zurück auf Freitagabend`);
    if (!this.done) backToFriday(this.api);
  }

  // ── Gespräche ────────────────────────────────────────────────────
  private open = (o: Gated) =>
    (o.requires ?? []).every((f) => this.flags.has(f)) &&
    !(o.hiddenWhen ?? []).some((f) => this.flags.has(f));

  /** Erste sichtbare Zeile ab `id`; ausgeblendete gehen in ihr `next` über. */
  private visibleLine(tree: DialogTree, id?: string): string | null {
    const seen = new Set<string>();
    while (id && !seen.has(id)) {
      seen.add(id);
      const line: DialogLine | undefined = tree.lines[id];
      if (!line) {
        this.fail(`Zeile fehlt: ${tree.id}.${id}`);
        return null;
      }
      if (this.open(line)) return id;
      id = line.next;
    }
    return null;
  }

  private endDialog(tree: DialogTree) {
    this.dialog = null;
    tree.onEnd?.(this.api);
  }

  private continueAt(tree: DialogTree, next?: string) {
    const line = this.visibleLine(tree, next);
    if (line) this.dialog = { id: tree.id, line };
    else this.endDialog(tree);
  }

  private talk() {
    const { id, line: lineId } = this.dialog!;
    const tree = getDialog(id)!;
    const line = tree.lines[lineId];
    if (this.clumsy && this.chance(this.abortRate)) return this.endDialog(tree);

    shown.add(line.text);
    if (line.subtext) shown.add(line.subtext);
    const offered = (line.choices ?? line.choicesFn?.(this.api) ?? []).filter(
      (c) => this.open(c) && (!c.requiresRadio || this.radioOn),
    );
    for (const c of offered) shown.add(c.text);
    const choices = this.steer(offered);
    const go = (next?: string) => this.continueAt(tree, next ?? (line.end ? undefined : line.next));
    if (!choices.length) return go();

    const trained = /Training|vossbeckDuel/.test(id) && this.chance(this.clumsy ? 0.3 : 0.95);
    const choice =
      (trained && choices.find((c) => /bumpDuelHit/.test(String(c.action)))) ||
      this.pick(choices.map((c) => ({ name: `${id}.${lineId}|${c.text}`, value: c }))).value;
    this.log.push(`  > ${choice.text.slice(0, 80)}`);
    choice.action?.(this.api);
    if (choice.endsDialog) return this.leave(tree);
    if (choice.nextDialog) {
      const { nextDialog } = choice;
      return this.api.startDialog(
        typeof nextDialog === "function" ? nextDialog(this.api) : nextDialog,
      );
    }
    go(choice.next);
  }

  /** `endsDialog`: schließt auch ein Gespräch, das die Aktion selbst begonnen hat. */
  private leave(tree: DialogTree) {
    if (this.dialog && this.dialog.id !== tree.id)
      this.fail(`${tree.id} startet ${this.dialog.id} und schließt es sofort wieder`);
    this.endDialog(tree);
  }

  /**
   * Lenkt die Partie auf das nächste offene Ende. Lässt nur weg, was davon
   * wegführt; bleibt dabei nichts übrig, gilt die ganze Auswahl.
   */
  private steer(choices: DialogChoice[]): DialogChoice[] {
    const t = this.target;
    const avoid: RegExp[] = [];
    // Belege bleiben liegen, bis nur noch die Enden vor Gericht fehlen.
    if (t === 4 || t === 2 || t === 5) avoid.push(/^\[ Auf den Tisch legen/, /den Sender melden/);
    if (t === 1) avoid.push(/^\[ In der Mappe lassen/, /^Das ist alles\./);
    if (t === 4 || t === 1) avoid.push(/Ich gehe der Sache auf den Grund/);
    if (t === 2 || t === 3 || t === 5) avoid.push(/Das geht zu weit/);
    if (t === 2) avoid.push(/Auf das leere Blatt zeigen/, /Zum Wandtelefon gehen/);
    if (t === 5) avoid.push(/Zum Wandtelefon gehen/, /^Nichts\.$/);
    if (t === 3) avoid.push(/^Nichts\.$/, /Auf das leere Blatt zeigen/, /Den Hörer hängen lassen/);
    if (t !== 4 && t !== 1 && !this.flags.has("searchPursued"))
      avoid.push(/^\[ (Hinausgehen|Schlafen)/);
    if (t === 5 && !this.flags.has("gardenInvited")) avoid.push(/Warten, bis es Abend/);
    const kept = choices.filter((c) => !avoid.some((re) => re.test(c.text)));
    return kept.length ? kept : choices;
  }

  // ── Klicken ──────────────────────────────────────────────────────
  private click() {
    const { api, flags, items } = this;
    const hotspots = scenes[this.scene].hotspots.filter(
      (h) => this.open(h as Gated) && (!h.visible || h.visible(api)),
    );
    if (!hotspots.length) this.fail(`Szene ohne Klickzonen: ${this.scene}`);
    const options: Named<() => void>[] = hotspots.map((h) => ({
      name: `${this.scene}/${h.id}`,
      value: () => h.onUse(api),
    }));
    const offer = (name: string, value: () => void) => options.push({ name, value });

    if (this.chance(0.22)) {
      const bag = [...items.keys()];
      for (const item of bag)
        for (const h of hotspots)
          offer(`${this.scene}/${h.id} mit ${item}`, () =>
            combineItem(item, {
              api,
              targetId: h.id,
              targetKind: "hotspot",
              targetLabel: "",
              onClick: () => h.onUse(api),
            }),
          );
      const any = () => bag[Math.floor(this.random() * bag.length)];
      const [a, b] = [any(), any()];
      if (a)
        offer(`${a} mit ${b}`, () =>
          combineItem(a, { api, targetId: b, targetKind: "item", targetLabel: "" }),
        );
    }
    if (items.has("painRadio") && !flags.has("radioMutedAtLeast60s"))
      offer("Radio aus der Tasche", () => api.openRadio());
    if (flags.has("sectorMapUnlocked") && this.scene !== "gartenSonntag")
      for (const place of mapPlaces(api)) {
        const to = place.travelTo;
        if (to && to !== this.scene)
          offer(`Karte/${place.id}`, () => {
            if (courtDay(api)) return leaveCourt(api);
            if (this.scene === "apartment" && saturdayDoor(api)) return;
            api.goTo(to);
          });
      }
    // Handbuch: den Code mit dem Bleistift durchreiben (eigenes Overlay).
    if (
      items.has("pencilStub") &&
      items.has("e67Handbook") &&
      flags.has("noticedTransferCode") &&
      !flags.has("extractedAushang71")
    )
      offer("Handbuch", () => {
        api.setFlag("extractedAushang71");
        this.give("aushang71Original", 1);
      });
    // MARV-9 gibt den Automaten im KI-Gespräch frei.
    if (this.scene === "pubVestibule" && !flags.has("marvOiled") && this.chance(0.02))
      offer("MARV-9 überreden", () => api.setFlag("marvUnlocked"));

    // Wer sucht, legt sich nicht hin, bevor in 4603 etwas entschieden ist.
    const busy =
      flags.has("act3LeftHome") &&
      flags.has("searchPursued") &&
      !flags.has("act3SwitchedOff") &&
      !flags.has("act3Arrested");
    const awake = busy ? options.filter((o) => !/^apartment\/.*bed/i.test(o.name)) : options;
    const { name, value } = this.pick(awake);
    this.log.push(name);
    value();
  }

  // ── Overlays: nur das, was sie am Spielstand ändern ──────────────
  private overlay(kind: Overlay) {
    const { api, flags } = this;
    if (this.chance(0.15)) return; // Wieder geschlossen, nichts getan.
    switch (kind) {
      case "radio":
        this.radioOn = this.chance(0.7);
        api.setFlag("radioTunedTo1046");
        if (this.chance(0.3)) api.setFlag("radioMutedAtLeast60s");
        if (!flags.has("doorbellRang")) {
          api.setFlag("doorbellRang");
          if (this.scene === "apartment") this.philippeRings();
        }
        return;
      case "keypad":
        if (flags.has("readTagescodeViaMira") || flags.has("readTagescodeMail"))
          api.setFlag("sectorDoorOpen");
        return;
      case "automat": {
        const goods = [
          ["tookCondomFromAutomat", "condom"],
          ["tookPeppermintFromAutomat", "peppermint"],
          ["tookMedMaskFromAutomat", "medMask"],
        ] as [StoryFlag, InventoryItemId][];
        const [flag, item] = goods[Math.floor(this.random() * goods.length)];
        if (flags.has(flag) || api.hasItem(item) || !api.hasItem("reichsmark")) return;
        api.removeItem("reichsmark", 1);
        this.give(item, 1);
        return api.setFlag(flag);
      }
      case "pneu":
        if (!api.hasItem("quittungForged4317")) return;
        api.setFlag("sentForgedQuittung");
        api.removeItem("quittungForged4317");
        if (!flags.has("receivedTillaTransfer")) {
          api.setFlag("receivedTillaTransfer");
          this.give("tillaTransfer", 1);
        }
        return;
      case "dsa":
        this.dsaCharacter = { name: "Prüfheld" };
        return api.setFlag("dsaCharacterRolled");
      case "node":
        return this.node5610();
      case "bodo":
        if (flags.has("elevatorMaintBlocked") && this.chance(0.7))
          api.setFlag("elevatorMaintCleared");
        if (this.chance(0.3)) api.setFlag("centralOsUpdatedBodo");
        return;
      case "mira":
        if (this.chance(0.7)) api.setFlag("readMiraManifest");
        if (this.chance(0.5)) api.setFlag("readMiraPapa");
        if (this.chance(0.3)) api.setFlag("gardenNote");
        if (flags.has("calledForCode") && this.chance(0.7)) api.setFlag("readTagescodeViaMira");
        return;
      case "layard": {
        if (this.chance(0.5)) api.setFlag("knowsMiraNetAccess");
        if (this.chance(0.1)) api.setFlag("gardenNote");
        const locked = MACHINES.layard.mailbox?.locked?.((f: StoryFlag) => flags.has(f));
        if (flags.has("calledForCode") && !locked) api.setFlag("readTagescodeMail");
        if (flags.has("calledStegmann")) {
          api.setFlag("centralOsUpdated");
          api.setFlag("troubleReported");
          if (flags.has("calledInsa2")) api.setFlag("reportedExit");
        }
      }
    }
  }

  private philippeRings() {
    this.api.setFlag("metPhilippe");
    this.api.startDialog("philippeAtDoor");
  }

  private node5610() {
    const { api, flags } = this;
    if (flags.has("burnedNode5610")) return;
    const x = this.random();
    if (x < 0.3 && searching(api)) return noteClue(api, "act3ClueNode");
    if (x < 0.5) {
      api.setFlag("tappedNode5610");
      api.setFlag("readVorgangsliste5610");
      api.setKnowledge("vorgangsspur5610");
      this.overlays.push("node");
    } else if (x < 0.8) {
      if (!flags.has("tappedNode5610") || flags.has("printedVorgangsstreifen")) return;
      api.setFlag("printedVorgangsstreifen");
      this.give("vorgangsstreifen5610", 1);
    } else if (this.clumsy && x < 0.9) {
      api.setFlag("burnedNode5610");
      api.setFlag("wipedNode5610");
      if (!flags.has("doorbellRang")) {
        api.setFlag("doorbellRang");
        this.philippeRings();
      }
    }
  }
}

// ── Lauf ───────────────────────────────────────────────────────────
const option = (name: string, fallback: number) => {
  const i = process.argv.indexOf(`--${name}`);
  const n = i < 0 ? fallback : Number(process.argv[i + 1]);
  if (!Number.isInteger(n) || n < 1) throw new Error(`--${name} braucht eine ganze Zahl ab 1.`);
  return n;
};
const games = option("games", 6);
const firstSeed = option("seed", 1);

let failed = 0;
for (let seed = firstSeed; seed < firstSeed + games; seed++) {
  const random = makeRandom(seed * 13 + 5);
  Math.random = random; // Auch der Zufall im Spiel selbst bleibt wiederholbar.
  const game = new Game(random);
  while (!game.done && game.steps < MAX_STEPS) game.step();
  const ok = game.done && !game.errors.size;
  const ends = [...game.reached].map(([e, s]) => `Ende ${e} (${s})`).join(", ");
  console.log(
    `${ok ? "OK  " : "FEHL"} Partie ${seed}, Aufzug ${game.lift ?? "gesperrt"}: ${ends || "kein Ende erreicht"}`,
  );
  if (ok) continue;
  failed++;
  for (const e of game.errors) console.log(`     ${e}`);
  if (!game.done)
    console.log(
      `     Nach ${game.steps} Schritten in ${game.scene}. Zuletzt:\n       ${game.log.slice(-25).join("\n       ")}`,
    );
}
const canTranslate = translatable(readSource());
const stuck = [...shown].filter((text) => !canTranslate(text));
for (const text of stuck) console.log(`NICHT ÜBERSETZBAR  ${text.slice(0, 160)}`);
console.log(`${shown.size} gezeigte Texte, ${stuck.length} davon kann kein Katalog übersetzen.`);
console.log(`\n${games - failed} von ${games} Partien ohne Fehler durch alle fünf Enden.`);
process.exit(failed || stuck.length ? 1 : 0);
