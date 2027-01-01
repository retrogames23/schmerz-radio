import type { DialogLine, DialogTree, GameApi, KnowledgeFlag, StoryFlag } from "../types";
import { setCourtTime } from "../court/clock";
import { l, tree as plainTree } from "./zeilen";

/**
 * Akt III, Etappe 4: das Mandatsgericht am 13. Januar 1998 (docs/AKT_III_PLAN.md,
 * Abschnitt 8). Hierher führen Ende 1 (Layard hat abgegeben und nicht gesucht)
 * und Ende 3 (`act3Arrested`: Er war dabei, als es klopfte).
 *
 * Sein Prozess beginnt erst, wenn er Saal 105 betritt. Er wird belehrt, muss
 * hinaus, wird gerufen, sagt aus und darf das Urteil hören. Was die fünf
 * gesagt haben, während er draußen war, erfährt er nicht.
 */

/** Alles, was dieser Tag setzt. „Ab Freitagabend neu spielen“ räumt es ab. */
export const COURT_FLAGS: StoryFlag[] = [
  "act3SummonsReceived",
  "act3CourtDay",
  "act3GateDone",
  "act3RoomKnown",
  "act3TrialOpened",
  "act3TalkedHanneCourt",
  "act3Testified",
  "act3TrialOver",
  "act3LateSeen",
  "act3NeighboursSeen",
];

export function clearCourt(api: GameApi) {
  COURT_FLAGS.forEach((f) => api.clearFlag(f));
  api.removeItem("vorladung");
  setCourtTime(0);
}

/** Nach der Vorladung: ein Dienstag im Januar, vor dem Gericht. */
export function beginCourtDay(api: GameApi) {
  clearCourt(api);
  api.setFlag("act3SummonsReceived");
  api.setFlag("act3CourtDay");
  api.addItem({
    id: "vorladung",
    name: "Vorladung",
    description:
      "Mandatsgericht Sektor 28. „Sie werden als Zeuge geladen.“ Dienstag, 13. Januar 1998, 9 Uhr. Das Wort „Zeuge“ ist unterstrichen, mit Lineal. Welcher Saal, steht nicht darauf.",
  });
  api.goTo("courtExterior");
}

export const courtDay = (api: GameApi): boolean => api.hasFlag("act3CourtDay");

/** Wer das Gebäude verlassen will: Ausgang, Haltestelle, Karte. */
export function leaveCourt(api: GameApi) {
  if (!api.hasFlag("act3Testified"))
    return api.showText([
      "Er ist geladen. „Als Zeuge“, mit Lineal unterstrichen.",
      "Vorher geht er nirgendwohin.",
    ]);
  api.startDialog("gerichtGehen");
}

/** Saaltür 105. Zu spät kommen kann er nicht, die Sitzung wartet auf ihn. */
export function trialDoor(api: GameApi) {
  if (!api.hasFlag("act3TrialOpened")) {
    api.goTo("courtMain");
    return api.startDialog("prozessAufruf");
  }
  if (!api.hasFlag("act3Testified"))
    return api.showText([
      "Von drinnen hört man die Schreibmaschine, dann eine Stimme, dann wieder die Schreibmaschine.",
      "Verstehen kann man nichts. So ist es gedacht. Auf der Bank kann er warten, bis er gerufen wird.",
    ]);
  api.goTo("courtMain");
}

export function witnessBench(api: GameApi) {
  if (!api.hasFlag("act3TrialOpened") || api.hasFlag("act3Testified"))
    return api.showText([
      "Eine Holzbank, in der Mitte blank gesessen.",
      api.hasFlag("act3Testified") ? "Er muss nicht mehr warten." : "Noch wartet er auf nichts.",
    ]);
  api.startDialog("prozessWarten");
}

export const hanneWaits = (api: GameApi): boolean =>
  api.hasFlag("sheetOrder") && api.hasFlag("metHanne") && !api.hasFlag("act3Testified");

const tree: typeof plainTree = (id, lines, rest = {}) =>
  plainTree(id, lines, { npcId: null, ...rest });

/**
 * Was aus Zimmer 5011 vor Gericht vorgelesen wird: Frau Sasses Vermerk, wenn
 * Layard geantwortet hat, sonst die Frage, hinter der ein Strich steht. Das
 * Heikelste steht oben, vorgelesen wird von jedem höchstens eines.
 */
export const SASSE_RECORD: { id: KnowledgeFlag; vermerk: string; frage: string }[] = [
  {
    id: "miraNetwork",
    vermerk: "Bewohnerin mit eigenem Rechner. Etage und Nummer: später.",
    frage: "ob sich in E67 jemand über den Bestand hinaus mit Technik befasst",
  },
  {
    id: "walterBearing",
    vermerk: "Privatmessung in E71, Gerät nicht anerkannt. Name fehlt.",
    frage: "ob Ihnen private Messungen bekannt sind",
  },
  {
    id: "vorgangsspur5610",
    vermerk: "Bestandsauszug behauptet. Einundvierzig Meldungen, vierunddreißig geschlossen.",
    frage: "was aus den Meldungen in E67 geworden ist",
  },
  {
    id: "radioOrigin",
    vermerk: "Gerät ohne Zuteilungsnachweis. Gesondert zu klären.",
    frage: "ob Sie ein Gerät haben, das die Belastung hörbar macht",
  },
  {
    id: "philippeProbing",
    vermerk: "Wird vom Nachbarn befragt. Geführt unter Nachbarschaft.",
    frage: "ob sich im Haus jemand für Ihre Angaben interessiert",
  },
  {
    id: "carrierTruth",
    vermerk: "Belastung liegt angeblich auf der Hausversorgung. Technisch nicht vorgesehen.",
    frage: "woher die Belastung Ihrer Meinung nach kommt",
  },
  {
    id: "wordControl",
    vermerk: "Hält die Belastung nicht für ein technisches Problem.",
    frage: "ob Sie die Belastung für ein technisches Problem halten",
  },
  {
    id: "protocolContent",
    vermerk: "Schriftstück vorhanden. Widersprüchliche Eintragung.",
    frage: "ob Ihnen etwas Schriftliches vorliegt",
  },
  {
    id: "e71Denial",
    vermerk: "Nichtannahme in E71.",
    frage: "ob Ihnen an anderer Stelle schon etwas abgelehnt wurde",
  },
  {
    id: "responsibilityE67",
    vermerk: "Bearbeitungsweg in E67 unklar.",
    frage: "wie die Bearbeitung vor Ort gelaufen ist",
  },
  {
    id: "collapse2615",
    vermerk: "2615. Aufgebrochen. Klopfen vorlaufend.",
    frage: "ob in E67 etwas vorgefallen ist",
  },
];

/** Die nächste Stelle aus Frau Sasses Kladde, oder zurück in die Vernehmung. */
const sasseEntry = (api: GameApi, choice: "shared" | "withheld"): string | undefined => {
  const hit = SASSE_RECORD.find((e) => api.getDisclosure(e.id) === choice);
  return hit && `${choice === "shared" ? "pv" : "ps"}_${hit.id}`;
};

function sasseLines(): DialogLine[] {
  const toDash = (text: string) => ({
    end: undefined,
    choicesFn: (api: GameApi) => [{ text, next: sasseEntry(api, "withheld") ?? "p8" }],
  });
  return [
    // Ohne abgeschlossene Vorsprache springt die Vernehmung direkt zu v1.
    l(
      "p1",
      "VORSITZENDE",
      "Sie waren im November auch in der Zentralverwaltungsstelle, Zimmer 5011. Frau Sasse hat mitgeschrieben.",
      "v1",
      {
        requires: ["zvsIntakeDone"],
        choicesFn: (api) => [
          {
            text: "Ja.",
            next: sasseEntry(api, "shared") ?? sasseEntry(api, "withheld") ?? "v1",
          },
        ],
      },
    ),
    ...SASSE_RECORD.flatMap((e) => [
      l(
        `pv_${e.id}`,
        "VORSITZENDE",
        `Hier steht: „${e.vermerk}“ Haben Sie das so gesagt?`,
        undefined,
        {
          end: undefined,
          choices: [
            { text: "Ja.", next: "p2" },
            { text: "Ich habe es länger gesagt.", next: "p3" },
          ],
        },
      ),
      l(
        `ps_${e.id}`,
        "VORSITZENDE",
        `Sie wurden auch gefragt, ${e.frage}. Dahinter steht ein Strich. Was heißt der Strich?`,
        undefined,
        {
          end: undefined,
          choices: [
            { text: "Dass ich es wusste und nicht sagen wollte.", next: "p4" },
            { text: "Das müssen Sie Frau Sasse fragen.", next: "p6" },
          ],
        },
      ),
    ]),
    l("p2", "VORSITZENDE", "Dann gilt es als Ihre Aussage.", undefined, toDash("[ Nicken. ]")),
    l("p3", "VORSITZENDE", "Das tun die meisten. Es gilt, was dasteht.", undefined, {
      subtext: "Sie blättert um.",
      ...toDash("[ Nicken. ]"),
    }),
    l("p4", "VORSITZENDE", "Und heute?", "p5"),
    l("p5", "LAYARD", "Heute auch nicht.", "p7"),
    l("p6", "BEISITZER", "Frau Sasse ist nicht geladen.", "p7"),
    l("p7", "VORSITZENDE", "Dann bleibt der Strich ein Strich. Er kommt mit zu den Akten.", "v1"),
    l("p8", "BEISITZER", "Kein einziger Strich. Das sieht man hier selten.", "v1", {
      subtext: "Es klingt nicht wie ein Lob.",
    }),
  ];
}

export const gerichtDialogs: Record<string, DialogTree> = {
  gerichtSchleuse: tree(
    "gerichtSchleuse",
    [
      l("s1", "WACHTMEISTER", "Morgen. Einmal alles in die Schale, was aus Metall ist.", "s2"),
      l("s2", "SYSTEM", "Schlüssel, Kleingeld, ein Kugelschreiber.", "s3"),
      l("s3", "WACHTMEISTER", "Und was ist das hier?", "s4", { requires: ["tookPainRadio"] }),
      l("s4", "LAYARD", "Ein Radio.", "s5", { requires: ["tookPainRadio"] }),
      l(
        "s5",
        "WACHTMEISTER",
        "Das bleibt hier, bis Sie gehen. Letzte Woche hat bei einer Scheidung eins gespielt.",
        "s6",
        { requires: ["tookPainRadio"] },
      ),
      l("s6", "SYSTEM", "Layard geht durch den Rahmen. Es piept.", "s7"),
      l("s7", "WACHTMEISTER", "Das macht er immer. Gehen Sie nur weiter.", undefined, {
        subtext: "Er notiert nichts. Er hat nicht einmal hingesehen.",
      }),
    ],
    { onEnd: (api) => api.setFlag("act3GateDone") },
  ),

  gerichtEmpfang: tree(
    "gerichtEmpfang",
    [
      l("e1", "PFÖRTNERIN", "Sie wünschen?", "e2", { hiddenWhen: ["act3RoomKnown"] }),
      l("e2", "SYSTEM", "Layard schiebt die Vorladung unter der Scheibe durch.", "e3", {
        hiddenWhen: ["act3RoomKnown"],
      }),
      l(
        "e3",
        "PFÖRTNERIN",
        "Worag, Zeuge. Saal 105, erster Stock, die Tür rechts in der Mitte. Da steht zwar nichts dran, aber da ist es.",
        "e4",
        { hiddenWhen: ["act3RoomKnown"] },
      ),
      l("e4", "LAYARD", "Muss ich mich beeilen?", "e5", { hiddenWhen: ["act3RoomKnown"] }),
      l(
        "e5",
        "PFÖRTNERIN",
        "Ohne den Zeugen fangen die nicht an. Und die anderen Säle sind öffentlich. Hinten hinsetzen, nichts sagen.",
        "e6",
        { hiddenWhen: ["act3RoomKnown"], end: true },
      ),
      l("e6", "PFÖRTNERIN", "Saal 105. Die Treppe hoch.", "e7", {
        hiddenWhen: ["act3Testified"],
        end: true,
        subtext: "Sie sagt es, ohne den Finger aus dem Buch zu nehmen.",
      }),
      l("e7", "PFÖRTNERIN", "Fertig? Dann geht es da hinaus, wo Sie hereingekommen sind.", undefined, {
        requires: ["act3Testified"],
      }),
    ],
    { onEnd: (api) => api.setFlag("act3RoomKnown") },
  ),

  gerichtHanne: tree(
    "gerichtHanne",
    [
      l("h1", "HANNE", "Herr Worag. Setzen Sie sich, die Bank ist lang genug.", "h2", {
        hiddenWhen: ["act3TalkedHanneCourt"],
      }),
      l(
        "h2",
        "HANNE",
        "Erst hat mir die Bank geschrieben, dann das Gericht. Ich soll sagen, wofür ich das Geld gegeben habe.",
        "h3",
        { hiddenWhen: ["act3TalkedHanneCourt"] },
      ),
      l("h3", "LAYARD", "Und wissen Sie es?", "h4", {
        hiddenWhen: ["act3TalkedHanneCourt", "act3HanneTold"],
      }),
      l(
        "h4",
        "HANNE",
        "Ich habe nicht gefragt. Bei Freunden fragt man nicht. Das glaubt einem hier keiner, aber aufschreiben tun sie es.",
        "h3b",
        { hiddenWhen: ["act3TalkedHanneCourt", "act3HanneTold"] },
      ),
      // Sie hat Layard vorher erzählt, wofür Setsuko das Geld wollte.
      l("h3b", "LAYARD", "Was werden Sie sagen?", "h4b", {
        requires: ["act3HanneTold"],
        hiddenWhen: ["act3TalkedHanneCourt"],
      }),
      l(
        "h4b",
        "HANNE",
        "Werkzeuge. Das hat sie gesagt, und mehr habe ich nicht gefragt. Das glaubt einem hier keiner, aber aufschreiben tun sie es.",
        "h5",
        { requires: ["act3HanneTold"], hiddenWhen: ["act3TalkedHanneCourt"] },
      ),
      l("h5", "HANNE", "Haben Sie denen meinen Namen gesagt?", "h8", {
        hiddenWhen: ["act3TalkedHanneCourt"],
        end: undefined,
        choices: [
          { text: "Nein. Nur, dass es ein Bankscheck war.", next: "h6" },
          { text: "Es tut mir leid.", next: "h7" },
        ],
      }),
      l("h8", "HANNE", "Gehen Sie ruhig. Ich habe ein Buch dabei.", undefined, {
        subtext: "Sie hat es noch nicht aufgeschlagen.",
      }),
      l("h6", "HANNE", "Da steht der Name drauf, Herr Worag. Dafür ist so ein Scheck da.", "h9"),
      l("h7", "HANNE", "Das glaube ich Ihnen. Lesen Sie es da drin bitte nicht vor.", "h9"),
      l(
        "h9",
        "SYSTEM",
        "Sie rückt ihre Handtasche ein Stück zur Seite. Der Platz neben ihr ist frei.",
      ),
    ],
    {
      onEnd: (api) => api.setFlag("act3TalkedHanneCourt"),
    },
  ),

  prozessAufruf: tree(
    "prozessAufruf",
    [
      l(
        "a1",
        "SYSTEM",
        "Hinter dem langen Tisch sitzen eine Frau und zwei Männer in Schwarz. Rechts sitzt eine Frau an der Schreibmaschine.",
        "a2",
      ),
      l(
        "a2",
        "SYSTEM",
        "Links sitzen alle fünf. Seit dem Abend in 4603 hat er keinen von ihnen gesehen.",
        "a3",
        { requires: ["act3Arrested"] },
      ),
      l(
        "a3",
        "SYSTEM",
        "Links sitzen fünf Menschen nebeneinander. In Layards Bericht kommen sie nicht vor. Da steht nur, wo man suchen muss.",
        "a4",
        { hiddenWhen: ["act3Arrested"] },
      ),
      l(
        "a4",
        "SYSTEM",
        "Die Frau am Ende der Reihe trägt ein rotes Kleid mit weißen Punkten. Setsuko Arai, Wohnung 1102. Vier kennt er nicht. Sie kennt er.",
        "a5",
        { requires: ["metSetsuko"], hiddenWhen: ["act3Arrested"] },
      ),
      l("a5", "SYSTEM", "Setsuko Arai nickt ihm zu, wie man im Aufzug nickt.", "a6", {
        requires: ["metSetsuko"],
      }),
      l(
        "a6",
        "VORSITZENDE",
        "Mandatsgericht Sektor 28, Aktenzeichen 28/1194. Fünf Betroffene sind erschienen, ein Zeuge fehlte noch. Sind Sie das?",
        "a7",
      ),
      l("a7", "LAYARD", "Ja. Layard Worag, E67, Wohnung 2611.", "a8"),
      l(
        "a8",
        "VORSITZENDE",
        "Sie müssen hier die Wahrheit sagen. Sie dürfen nichts weglassen und nichts dazutun. Haben Sie das verstanden?",
        undefined,
        {
          end: undefined,
          choices: [
            { text: "Ja.", next: "a10" },
            { text: "Und wenn ich etwas lieber nicht sagen möchte?", next: "a9" },
          ],
        },
      ),
      l("a9", "VORSITZENDE", "Dann sagen Sie das, und ich frage Sie noch einmal.", "a10"),
      l(
        "a10",
        "VORSITZENDE",
        "Dann warten Sie jetzt bitte draußen. Ein Zeuge soll nicht hören, was vor ihm gesagt wird. Wir rufen Sie.",
        "a11",
      ),
      l("a11", "SYSTEM", "Die Schreibmaschine schreibt auch das mit. Hinter ihm geht die Tür zu."),
    ],
    {
      onEnd: (api) => {
        api.setFlag("act3TrialOpened");
        api.goTo("courtCorridor");
      },
    },
  ),

  prozessWarten: tree("prozessWarten", [
    l(
      "w1",
      "SYSTEM",
      "Hinter der Tür reden sie jetzt. Er könnte auch noch in einen anderen Saal gehen. Gerufen wird er erst, wenn er hier sitzt.",
      undefined,
      {
        end: undefined,
        choices: [
          { text: "[ Sitzen bleiben, bis er gerufen wird. ]", next: "w2" },
          { text: "[ Noch nicht. ]", endsDialog: true },
        ],
      },
    ),
    l(
      "w2",
      "SYSTEM",
      "Es dauert. Einmal wird drinnen jemand lauter, ein einziges Mal. Dann die Schreibmaschine.",
      "w3",
    ),
    l("w3", "WACHTMEISTER", "Herr Worag? Sie wären dann so weit.", undefined, {
      end: undefined,
      choices: [
        {
          text: "[ Hineingehen. ]",
          action: (a) => a.goTo("courtMain"),
          nextDialog: "prozessAussage",
        },
      ],
    }),
  ]),

  prozessAussage: tree(
    "prozessAussage",
    [
      l(
        "t1",
        "SYSTEM",
        "Der kleine Tisch in der Mitte. Das Glas Wasser ist frisch eingeschenkt.",
        "t2",
      ),
      l("t2", "VORSITZENDE", "Ihr Beruf?", "t3"),
      l("t3", "LAYARD", "Verwaltungsangestellter. Abteilung Informationsbeschaffung.", "t4"),
      l("t4", "VORSITZENDE", "Sind Sie mit einem der Betroffenen verwandt oder befreundet?", "t5"),
      l("t5", "LAYARD", "Vier kenne ich seit einem Abend. Eine etwas länger.", "t5b", { requires: ["act3Arrested"] }),
      l("t5b", "LAYARD", "Nein.", "t6", { hiddenWhen: ["act3Arrested"] }),
      l(
        "t6",
        "VORSITZENDE",
        "Sie haben am 8. November die Leitstelle angerufen. Haben Sie sich Notizen gemacht?",
        "t7",
        { requires: ["act3Called"] },
      ),
      l(
        "t7",
        "VORSITZENDE",
        "Von Ihnen stammt der Bericht vom 7. November. Haben Sie Ihre Unterlagen dabei?",
        "t8",
        { hiddenWhen: ["act3Called"] },
      ),
      l("t8", "LAYARD", "Ja.", "t9"),
      l("t9", "VORSITZENDE", "Dann lesen Sie bitte vor.", "t10"),
      l(
        "t10",
        "SYSTEM",
        "Er liest. Datum, Uhrzeit, Ort. Seine Stimme ist ruhig. Das kann er.",
        "t11",
      ),
      l(
        "t11",
        "LAYARD",
        "„Träger auf 104,6, Dauerbetrieb. Peilung Nordwest, bis zu fünfhundert Meter.“",
        "t12",
        { requires: ["sheetBearing"] },
      ),
      l(
        "t12",
        "LAYARD",
        "„Hundertzwanzig Geräte, bezahlt mit einem Bankscheck, abgeholt an einer Laderampe.“",
        "t13",
        { requires: ["sheetOrder"] },
      ),
      l(
        "t13",
        "LAYARD",
        "„Wohnung 4603. Zwei Bandmaschinen, ein Verstärker, ein Kabel in die Decke. Fünf Personen, ein angeschnittenes Brot.“",
        "t14",
        { requires: ["act3Arrested"] },
      ),
      l("t14", "BEISITZER", "Das Brot können Sie weglassen.", "t15", {
        requires: ["act3Arrested"],
      }),
      l(
        "t15",
        "LAYARD",
        "„Wohnung 2615, ein Bewohner, zusammengebrochen. Vom Rettungsdienst abgeholt.“",
        "t16",
      ),
      l("t16", "BEISITZER", "Haben Sie diese Übertragung selbst gehört?", "t17"),
      l("t17", "LAYARD", "Jeden Abend.", "t18"),
      l("t18", "BEISITZER", "Und was hat das mit Ihnen gemacht?", undefined, {
        end: undefined,
        choices: [
          { text: "Es hat mir gutgetan.", next: "u1" },
          { text: "Ich habe schlecht geschlafen. Vorher auch.", next: "u3" },
          { text: "Das steht nicht in meinen Unterlagen.", next: "u6" },
        ],
      }),
      l("u1", "SYSTEM", "Die Schreibmaschine setzt aus. Links hebt jemand den Kopf.", "u2"),
      l("u2", "VORSITZENDE", "Das nehmen wir nicht auf. Danach war auch nicht gefragt.", "p1"),
      l("u3", "BEISITZER", "Also keine Veränderung.", "u4"),
      l("u4", "LAYARD", "Das habe ich nicht gesagt.", "u5"),
      l("u5", "BEISITZER", "„Keine Veränderung.“ Haben Sie das?", "p1", {
        subtext: "Er fragt die Frau an der Schreibmaschine, nicht Layard.",
      }),
      l("u6", "VORSITZENDE", "Dann brauchen wir es nicht.", "p1"),
      ...sasseLines(),
      l("v1", "VORSITZENDE", "Möchten Sie noch etwas hinzufügen?", undefined, {
        end: undefined,
        choices: [
          { text: "Nein.", next: "x1" },
          {
            text: "Eine von ihnen wollte es an dem Abend selbst abschalten.",
            next: "v2",
            requires: ["act3Arrested", "act3KoraConvinced"],
          },
          { text: "Hat sie jemand gefragt, warum sie es getan haben?", next: "v4" },
        ],
      }),
      l("v2", "VORSITZENDE", "Hat sie es abgeschaltet?", "v3"),
      l("v3", "LAYARD", "Es hat geklopft.", "v3b"),
      l("v3b", "VORSITZENDE", "Also nein. Wir nehmen es trotzdem auf.", "x1"),
      l("v4", "VORSITZENDE", "Ja, Herr Worag. Vorhin, als Sie draußen waren.", "v5"),
      l(
        "v5",
        "SYSTEM",
        "Er hätte es gern gehört. Es steht jetzt in einer Akte, die er nicht bekommt.",
        "x1",
      ),
      l(
        "x1",
        "VORSITZENDE",
        "Danke. Als Zeuge sind Sie entlassen. Sie können gehen oder sich hinten hinsetzen. Das Urteil gibt es gleich.",
      ),
    ],
    { onEnd: (api) => api.setFlag("act3Testified") },
  ),

  prozessUrteil: tree(
    "prozessUrteil",
    [
      l(
        "j1",
        "SYSTEM",
        "Die drei beraten nebenan. Es dauert zwölf Minuten. Man hört, wie jemand eine Tasse abstellt.",
        "j2",
      ),
      l(
        "j2",
        "VORSITZENDE",
        "Das Gericht stellt fest: Die Frequenz 104,6 war unbefugt belegt und die Leistung ohne Genehmigung erhöht.",
        "j3",
      ),
      l(
        "j3",
        "VORSITZENDE",
        "Wohnung 4603 wurde zweckentfremdet, das Siegel dort missbraucht. Die Resonanz-Hygiene war durch eine ungenehmigte Übertragung gefährdet.",
        "j4",
      ),
      l(
        "j4",
        "VORSITZENDE",
        "Gero Malchow und Vera Kesten zahlen eine Geldbuße. Beide haben beantragt, sie abzuarbeiten. Dem gibt das Gericht statt: Herr Malchow in der Haustechnik, Frau Kesten in der Poststelle.",
        "j5",
      ),
      l("j5", "VERA", "In der Poststelle.", "j6", {
        subtext: "Es ist das erste Mal, dass sie beinahe lächelt.",
      }),
      l(
        "j6",
        "VORSITZENDE",
        "Kora Lindt und Setsuko Arai zahlen eine Geldbuße, auf Antrag in Raten. Torben Heise wird versetzt. Siegel führt er dort nicht.",
        "j7",
      ),
      l("j7", "TORBEN", "Danke. Entschuldigung.", "j8"),
      l("j8", "VORSITZENDE", "Eine politische Absicht hat das Gericht nicht festgestellt.", "j9"),
      l("j9", "VERA", "Ich habe sie Ihnen vorgelesen.", "j10"),
      l("j10", "VORSITZENDE", "Und wir haben sie zu den Akten genommen, Frau Kesten.", "j11"),
      l(
        "j11",
        "VORSITZENDE",
        "Der Vorgang 28/1194 ist abgeschlossen. Die Geräte bleiben eingezogen. Denken Sie an Ihre Mäntel.",
        "j12",
      ),
      l(
        "j12",
        "SYSTEM",
        "Die Frau an der Schreibmaschine zieht das letzte Blatt heraus und legt es auf den Stapel. Darunter liegt schon die nächste Akte.",
        "k1",
      ),
      // Ende 3: Er kennt sie, und Kora bleibt kurz stehen.
      l("k1", "KORA", "Schlafen Sie jetzt?", "k2", { requires: ["act3Arrested", "act3MetKora"] }),
      l("k2", "LAYARD", "Besser.", "k3", { requires: ["act3Arrested", "act3MetKora"] }),
      l("k3", "KORA", "Ich nicht.", "k4", {
        requires: ["act3Arrested", "act3MetKora"],
        subtext: "Sie sagt es ohne Vorwurf. Sie hat nur jemanden gebraucht, der es versteht.",
      }),
      // Ende 1: Setsuko hat er gekannt und trotzdem nicht gesucht.
      l("k4", "SETSUKO", "Sie hätten auch klopfen können.", "k5", {
        requires: ["metSetsuko"],
        hiddenWhen: ["act3Arrested"],
      }),
      l("k5", "LAYARD", "Ich wusste nicht, an welcher Tür.", "k6", {
        requires: ["metSetsuko"],
        hiddenWhen: ["act3Arrested"],
      }),
      l("k6", "SETSUKO", "Das haben Sie ja aufgeschrieben.", "k7", {
        requires: ["metSetsuko"],
        hiddenWhen: ["act3Arrested"],
      }),
      l("k7", "SYSTEM", "Der Saal leert sich. Jemand macht das Licht über dem Richtertisch aus."),
    ],
    { onEnd: (api) => api.setFlag("act3TrialOver") },
  ),

  gerichtGehen: tree("gerichtGehen", [
    l("g1", "SYSTEM", "Seine Aussage ist gemacht. Das Urteil hat er noch nicht gehört.", "g2", {
      hiddenWhen: ["act3TrialOver"],
    }),
    l(
      "g2",
      "SYSTEM",
      "Oben wird schon der Nächste aufgerufen. Layard hat hier nichts mehr zu tun.",
      "g3",
      {
        requires: ["act3TrialOver"],
      },
    ),
    l("g3", "WACHTMEISTER", "Ihr Radio. Und Ihr Kleingeld, bitte nachzählen.", "g4", {
      requires: ["tookPainRadio"],
    }),
    l("g4", "SYSTEM", "Draußen kommt gleich der Bus.", undefined, {
      end: undefined,
      choices: [
        {
          text: "[ Nach Hause fahren. ]",
          endsDialog: true,
          action: (a) => a.startCutscene("act3CourtEnd"),
        },
        { text: "[ Noch bleiben. ]", endsDialog: true },
      ],
    }),
  ]),
};
