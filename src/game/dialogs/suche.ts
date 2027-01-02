import type { DialogTree, GameApi, StoryFlag } from "../types";
import { studioDoor } from "./studio";
import { l, tree } from "./zeilen";

/**
 * Akt III, Etappe 2: Layard sucht den Sender (docs/AKT_III_PLAN.md, Abschnitt 4 und 5).
 *
 * Zwei von fünf Spuren führen zu Tür 4603. Das Siegel und Bodo stehen jedem
 * Spielstand offen; Vorgangsknoten und Keller nur, wer in Akt I dort war.
 * Die fünfte ist die freiwillige Stunde Stille (dialogs/stille.ts).
 * Setsuko lässt sich erst ansprechen, wenn Layard die Tür kennt und weiß,
 * dass sie etwas damit zu tun hat. Okwu und der Nachbar sind freiwillig,
 * zählen aber in 4603 (Etappe 3).
 */

export const SEARCH_CLUES: StoryFlag[] = [
  "act3ClueSeal",
  "act3ClueNode",
  "act3ClueHeat",
  "act3ClueHeise",
  "act3ClueQuiet",
];

/** Alles, was die Suche setzt. „Ab Freitagabend neu spielen“ räumt es ab. */
export const SEARCH_FLAGS: StoryFlag[] = [
  ...SEARCH_CLUES,
  "act3HanneTold",
  "act3OkwuList",
  "act3VisitedNeighbor",
  "act3KnockCounted",
  "act3SetsukoAdmitted",
];

/** Ist Layard am Samstag auf der Suche? */
export const searching = (api: GameApi): boolean =>
  api.hasFlag("act3LeftHome") && api.hasFlag("searchPursued");

const clueCount = (api: GameApi) => SEARCH_CLUES.filter((f) => api.hasFlag(f)).length;

export const doorKnown = (api: GameApi): boolean => clueCount(api) >= 2;

/** Weiß Layard, dass Setsuko dazugehört oder die Gruppe zumindest kennt? */
export const setsukoSuspected = (api: GameApi): boolean =>
  api.hasFlag("act3HanneTold") || api.hasFlag("heardZeroIsInfinity");

export const canConfrontSetsuko = (api: GameApi): boolean =>
  searching(api) && doorKnown(api) && setsukoSuspected(api);

/** Merkt eine Spur und liefert die Meldung dazu, leer bei bekannten Spuren. */
export function noteClue(api: GameApi, clue: StoryFlag): string[] {
  if (api.hasFlag(clue)) return [];
  const before = clueCount(api);
  api.setFlag(clue);
  if (before === 0) return ["[ Eine Spur zum Sender. Eine allein beweist noch nichts. ]"];
  if (before === 1) return ["[ Zwei Spuren, eine Tür. Der Sender steht hinter 4603. ]"];
  return [];
}

/** Wer könnte Layard die Tür 4603 aufmachen? */
function whoOpens(api: GameApi): string {
  if (api.hasFlag("act3HanneTold"))
    return "Setsuko in 1102 hat das Geld für die Radios genommen. Sie wird wissen, wer hier sitzt.";
  if (api.hasFlag("heardZeroIsInfinity"))
    return "Setsuko in 1102 macht Leuten Kaffee, deren Namen sie nicht sagt. Sie wird wissen, wer hier sitzt.";
  if (api.hasFlag("elsnerOrderTold"))
    return "Jemand hat hundertzwanzig Radios bezahlt. Hanne kennt den Mann, der sie verkauft hat.";
  if (!api.hasFlag("metSetsuko"))
    return "Drüben in E71, im Korridor 11, reden die Leute offener als hier. Dort könnte einer etwas wissen.";
  return "Setsuko in 1102 kennt jeden, der sich nicht an Vorschriften hält. Man müsste nur lange genug mit ihr reden.";
}

/** Tür 4603, solange Layard sucht. */
export function searchDoor4603(api: GameApi) {
  if (api.hasFlag("act3SetsukoAdmitted")) return studioDoor(api);
  const first = !api.hasFlag("act3ClueSeal");
  const note = noteClue(api, "act3ClueSeal");
  if (first) {
    api.showText([
      "Tür 4603. Am Rahmen klebt ein kleines Siegel der Abteilung Liegenschaften: „Hausschwammverdacht. Betreten untersagt.“",
      "Auf dem Boden davor: ein Graubrot in der Tüte, frisch von heute. Jemand hat es ordentlich an den Rahmen gerückt.",
      "Layard beugt sich zum Siegel. Stempel, Unterschrift, Datum. Das Feld für die Vorgangsnummer ist leer.",
      ...note,
    ]);
    return;
  }
  api.showText(
    doorKnown(api)
      ? [
          "Tür 4603. Layard hebt die Hand und lässt sie wieder sinken.",
          "Wer hier klopft, den hören sie drinnen zuerst. Es muss ihm jemand aufmachen.",
          whoOpens(api),
        ]
      : [
          "Tür 4603. Ein Siegel ohne Vorgangsnummer. Das kann Absicht sein oder Schlamperei.",
          "Allein damit kann er niemandem kommen, auch sich selbst nicht.",
          ...(api.hasFlag("act3ClueHeise")
            ? []
            : ["Bodo weiß sonst von jedem Zettel an jeder Tür."]),
        ],
  );
}

/** Heizungssteuerung im Keller, solange Layard sucht. `true`: abgefangen. */
export function searchHeating(api: GameApi): boolean {
  if (!searching(api)) return false;
  // Wer noch nicht oben war, hat nichts zu vergleichen.
  if (!api.hasFlag("act3BagDelivered") && !api.hasFlag("act3ClueSeal")) {
    api.showText([
      "Regler vier steht auf null. Strang 46 ist kalt.",
      "Wie warm es oben in Korridor 46 ist, müsste er nachsehen.",
    ]);
    return true;
  }
  api.showText([
    "Regler vier steht auf null. Strang 46 ist kalt, Layard hält die Hand ans Rohr.",
    "Oben in Korridor 46 hat er vorhin den Mantel aufgeknöpft.",
    "Etwas heizt da oben, und die Heizung ist es nicht.",
    ...noteClue(api, "act3ClueHeat"),
  ]);
  return true;
}

export function neighborVisit(api: GameApi) {
  if (!api.hasFlag("act3VisitedNeighbor")) {
    api.startDialog("nachbar2615");
    return;
  }
  api.showText([
    "Er sieht auf und nickt, freundlich, wie man einem Fahrgast zunickt.",
    "Ob er Layard wiedererkennt, ist nicht zu sehen. Es scheint ihn auch nicht zu beschäftigen.",
  ]);
}

/** Schublade im Nachttisch, 1536: die Zahl, nach der Kora fragt. */
export function neighborDrawer(api: GameApi) {
  api.setFlag("act3KnockCounted");
  api.showText([
    "In der Schublade liegt das Überführungsblatt der Sanitäter, zweimal gefaltet.",
    "Unten, mit Kugelschreiber: „Klopft beim Eintreffen. Ein Schlag beim Einatmen, einer beim Ausatmen. 12 je Minute, zehn Minuten gezählt, keine Abweichung.“",
    "Zehn Minuten lang hat jemand danebengestanden und gezählt. Gefragt hat er ihn nichts, das stünde sonst da.",
  ]);
}

/* ------------------------------------------------------------------ */

export const sucheDialogs: Record<string, DialogTree> = {
  bodoHeise: tree(
    "bodoHeise",
    [
      l("b1", "BODO", "Samstag. Und Sie laufen. — Tee?", "b2"),
      l("b2", "LAYARD", "Wer klebt bei uns im Haus eigentlich die Siegel an die Türen?", "b3"),
      l(
        "b3",
        "BODO",
        "Kommt darauf an. Bei Resonanz die Sanitäter, bei Schäden die Liegenschaften. Ich kriege jedes Mal einen Durchschlag. Von jedem Siegel im Haus.",
        undefined,
        { end: undefined, choices: [{ text: "Auch von 4603?", next: "b4" }] },
      ),
      l(
        "b4",
        "BODO",
        "Von 4603 nicht. Hausschwammverdacht. Ich rieche Schwamm durch zwei Wände, Herr Worag. Da oben riecht es nach warmem Staub.",
        "b5",
        { subtext: "Er sagt es wie etwas, das er schon länger jemandem sagen wollte." },
      ),
      l("b5", "LAYARD", "Und wer hat es geklebt?", "b6"),
      l(
        "b6",
        "BODO",
        "Heise, Liegenschaften. Höflicher Mann. Grauer Kittel, bedankt sich für alles dreimal. Früher kam er einmal im Quartal und hat gefragt, ob im 46er alles ruhig ist. Seit September kommt er jede Woche.",
        "b7",
      ),
      l("b7", "LAYARD", "Fragt er nach den Messwerten?", "b8"),
      l(
        "b8",
        "BODO",
        "Nie. Nur, ob sich jemand beschwert hat. — Den Strang 46 habe ich übrigens zugedreht, gestern. Zu warm da oben. Es ist immer noch zu warm.",
        "b8b",
        { hiddenWhen: ["heatingStrang46Raised"] },
      ),
      // War Layard am Donnerstag am Regler, hat Mira ihn selbst abgedreht.
      l(
        "b8b",
        "BODO",
        "Nie. Nur, ob sich jemand beschwert hat. — Der Strang 46 ist übrigens zu, seit gestern. Das hat das Mädchen von der Wartung selbst gemacht. Es ist da oben immer noch zu warm.",
        "b9",
        { requires: ["heatingStrang46Raised"] },
      ),
      // Nach dem Gespräch über 2615 (dialogs/bodo2615.ts).
      l("b9", "BODO", "Gestern war er wieder da. Ob sich jemand beschwert hat. Ich habe gesagt: Ja. Ich.", undefined, {
        requires: ["bodo2615Told"],
      }),
    ],
    {
      onEnd: (api) => {
        const note = noteClue(api, "act3ClueHeise");
        if (note.length) api.showText(note);
      },
    },
  ),

  okwuSamstag: tree(
    "okwuSamstag",
    [
      l(
        "o1",
        "OKWU",
        "Samstags ist keine Sprechstunde. Die Tür steht trotzdem offen, das hat sich herumgesprochen. — Setzen Sie sich.",
        "o2",
      ),
      l(
        "o2",
        "LAYARD",
        "Ich komme nicht als Patient. Es geht um die Resonanz-Überlastungen.",
        "o3",
      ),
      l("o3", "OKWU", "Dann bin ich die Falsche. Ich habe Schweigepflicht.", undefined, {
        end: undefined,
        choices: [
          { text: "Ich brauche keine Namen. Nur, wann es angefangen hat.", next: "o4" },
          { text: "Einer davon wohnt auf meinem Flur.", next: "o4" },
        ],
      }),
      l(
        "o4",
        "SYSTEM",
        "Sie sieht ihn eine Weile an. Dann nimmt sie ein Blatt aus der Schublade. Es liegt ganz oben.",
        "o5",
      ),
      l(
        "o5",
        "OKWU",
        "Datum, Etage, Dauer. Keine Namen. Das führe ich für mich. Es hat noch nie jemand danach gefragt.",
        "o6",
      ),
      l(
        "o6",
        "SYSTEM",
        "Januar bis August: zwei Zeilen. Ab dem 19. September: einunddreißig.",
        "o7",
      ),
      l("o7", "LAYARD", "Anfang September hat jemand hundertzwanzig Radios bestellt.", "o8", {
        requires: ["elsnerOrderTold"],
      }),
      l(
        "o8",
        "OKWU",
        "Sagen Sie mir das, wenn Sie es sicher wissen. Dann muss ich es nämlich aufschreiben, und zwar mit Namen.",
        "o9",
        { requires: ["elsnerOrderTold"] },
      ),
      l("o9", "LAYARD", "Was heißt „Dauer“?", "o10"),
      l("o10", "OKWU", "Wie viele Tage es gedauert hat, bis jemand die Tür aufgemacht hat.", "o11"),
      l(
        "o11",
        "SYSTEM",
        "Layard sucht die Zeile mit seiner eigenen Etage. Er findet sie. Dauer: vier.",
        "o12",
      ),
      l("o12", "OKWU", "Ich sage sonst immer, es ist noch keiner dran …", "o13", {
        subtext: "Sie sagt den Satz nicht zu Ende.",
      }),
      l(
        "o13",
        "OKWU",
        "Er liegt ein paar Türen weiter, in 1536. Im Feld „Besuch“ steht seit Donnerstag: keiner. Das dürfen Sie ändern.",
        "o14",
      ),
      l("o14", "SYSTEM", "[ Dr. Okwus Liste eingesteckt. ]"),
    ],
    {
      onEnd: (api) => {
        if (api.hasFlag("act3OkwuList")) return;
        api.setFlag("metOkwu");
        api.setFlag("act3OkwuList");
        api.addItem({
          id: "okwuListe",
          name: "Dr. Okwus Liste",
          description:
            "Ein Blatt mit drei Spalten: Datum, Etage, Dauer. Keine Namen. Von Januar bis August zwei Zeilen, ab dem 19. September einunddreißig. „Dauer“ heißt: Tage, bis jemand die Tür aufgemacht hat.",
        });
      },
    },
  ),

  nachbar2615: tree(
    "nachbar2615",
    [
      l("n1", "LAYARD", "Worag, aus 2611. Wir sind Nachbarn.", "n2"),
      l("n2", "NACHBAR", "Guten Tag. Das ist freundlich.", "n3"),
      l("n3", "LAYARD", "Wie geht es Ihnen?", "n4"),
      l(
        "n4",
        "NACHBAR",
        "Gut. Das fragen alle, und es stimmt. Ich habe nachgesehen, ob mir etwas fehlt. Mir fehlt nichts.",
        "n4b",
      ),
      // In Akt I sah Layard in diesen Augen „eine seltsame Klarheit“.
      l(
        "n4b",
        "SYSTEM",
        "Layard sucht in seinen Augen, was er am Donnerstag darin gesehen hat. Sie sind immer noch grün.",
        "n5",
      ),
      l("n5", "LAYARD", "Sie haben geklopft. Tagelang.", "n6"),
      l("n6", "NACHBAR", "Ich habe geantwortet.", "n7", {
        subtext: "Er sieht seine verbundene Hand an, als gehörte sie zur Einrichtung.",
      }),
      l(
        "n7",
        "NACHBAR",
        "Das Radio hat geatmet. Ein, aus, ein, aus. Immer gleich. Ich dachte, da ist jemand. Also habe ich im selben Takt zurückgeklopft, damit er weiß, dass ich ihn höre.",
        "n8",
      ),
      l("n8", "LAYARD", "Und dann?", "n9"),
      l(
        "n9",
        "NACHBAR",
        "Es ist niemand gekommen. Und irgendwann hat es mir nichts mehr ausgemacht.",
        "n10",
      ),
      l(
        "n10",
        "NACHBAR",
        "Früher habe ich mich auf Sachen gefreut. Das weiß ich noch. So wie man eine alte Telefonnummer noch weiß.",
        undefined,
        {
          end: undefined,
          choices: [
            { text: "Soll ich jemanden für Sie anrufen?", next: "n11" },
            { text: "[ Sich auf den Stuhl setzen. ]", next: "n12" },
          ],
        },
      ),
      l(
        "n11",
        "NACHBAR",
        "Es gibt eine Schwester. Sie können sie anrufen. Mir fällt nur nicht ein, was ich ihr sagen soll.",
        "n13",
      ),
      l(
        "n12",
        "SYSTEM",
        "Layard setzt sich. Aufrecht, die Hände flach auf den Knien. Er merkt erst nach einer Weile, dass sie beide gleich dasitzen.",
        "n13",
      ),
      l(
        "n13",
        "NACHBAR",
        "Das Radio können Sie mitnehmen. Es hing ein Zettel daran, für schlaflose Nächte. Das stimmt. Ich schlafe jetzt sehr gut.",
        "n14",
      ),
      l("n14", "LAYARD", "Ich komme wieder.", "n15"),
      l("n15", "NACHBAR", "Ja. Oder nicht. Beides ist in Ordnung."),
    ],
    { onEnd: (api) => api.setFlag("act3VisitedNeighbor") },
  ),

  setsukoSamstag: tree(
    "setsukoSamstag",
    [
      l(
        "s0",
        "SETSUKO",
        "Nicht in der Tür stehen bleiben, da steht man am schlechtesten. — Setsuko. Und Sie sind der Mantel, von dem der ganze Korridor redet.",
        "s2",
        { hiddenWhen: ["metSetsuko"] },
      ),
      l(
        "s2",
        "SETSUKO",
        "Es ist Samstag, und Sie haben keine Mappe dabei. Dann ist es keine dienstliche Frage.",
        undefined,
        {
          end: undefined,
          choices: [
            { text: "Tür 4603. In E67.", next: "s3" },
            { text: "[ Noch nichts sagen. Wieder gehen. ]", endsDialog: true },
          ],
        },
      ),
      l(
        "s3",
        "SYSTEM",
        "Sie malt den Punkt zu Ende, bei dem sie gerade ist. Dann wäscht sie den Pinsel aus. Sie lässt sich Zeit damit.",
        "s4",
      ),
      l(
        "s4",
        "SETSUKO",
        "Ich habe Ihnen gesagt, ich gehöre nicht dazu. Das war gelogen. Ich war vom ersten Tag an dabei.",
        "s5",
        { requires: ["heardZeroIsInfinity"] },
      ),
      l("s5", "SETSUKO", "Hanne. Natürlich, Hanne. — Ja. Ich war vom ersten Tag an dabei.", "s6", {
        hiddenWhen: ["heardZeroIsInfinity"],
      }),
      l("s6", "LAYARD", "Was machen Sie da oben?", "s7"),
      l(
        "s7",
        "SETSUKO",
        "Wir senden. Damit die Leute wieder etwas spüren! Sie wohnen doch hier, Sie hören das doch: „Danke, gut.“ Den ganzen Tag „danke, gut“, und keiner meint etwas damit.",
        "s8",
      ),
      l("s8", "LAYARD", "Die Leute brechen zusammen.", "s9"),
      l(
        "s9",
        "SETSUKO",
        "Sie wachen auf. Wenn ein eingeschlafener Arm wieder warm wird, tut das auch weh. Das ist Entzug von der Taubheit. Das vergeht.",
        "s10",
      ),
      l(
        "s10",
        "LAYARD",
        "Ich habe einen besucht. Er ist nicht aufgewacht. Er spürt gar nichts mehr.",
        "s11",
        {
          requires: ["act3VisitedNeighbor"],
        },
      ),
      l("s11", "SETSUKO", "Dann waren Sie zu früh da.", "s12", {
        requires: ["act3VisitedNeighbor"],
        subtext: "Es kommt zu schnell. Sie hört es selbst.",
      }),
      l("s12", "SYSTEM", "Sie trocknet den Pinsel ab. Er ist längst trocken.", undefined, {
        end: undefined,
        choices: [
          {
            text: "Machen Sie es aus.",
            next: "s13",
            action: (a) => a.setFlag("act3SetsukoAdmitted"),
          },
          {
            text: "Ich will es sehen.",
            next: "s14",
            action: (a) => a.setFlag("act3SetsukoAdmitted"),
          },
        ],
      }),
      l(
        "s13",
        "SETSUKO",
        "Das kann ich nicht. Ich habe es nicht gebaut, und die es gebaut haben, hören nicht auf mich.",
        "s14",
      ),
      l(
        "s14",
        "SETSUKO",
        "Kommen Sie heute Abend. Und hören Sie erst zu, bevor Sie etwas sagen. Klopfen Sie nicht, da oben klopft niemand. Ich mache Ihnen auf.",
        "s15",
      ),
      l("s15", "LAYARD", "Warum lassen Sie mich hinein?", "s16"),
      l("s16", "SETSUKO", "Weil Sie zu mir gekommen sind. Alle anderen melden so etwas.", "s17"),
      l(
        "s17",
        "SYSTEM",
        "Layard denkt an den Stempel auf Walters Peilung. Er sagt nichts davon.",
        undefined,
        { requires: ["sheetBearing"] },
      ),
    ],
    { npcId: "setsuko", onEnd: (api) => api.setFlag("metSetsuko") },
  ),

  setsukoSamstagHub: tree(
    "setsukoSamstagHub",
    [
      l("h1", "SETSUKO", "Heute Abend, habe ich gesagt. Bis dahin male ich.", undefined, {
        end: undefined,
        choices: [
          {
            text: "Gefährlich leben, aber nicht rücksichtslos. Was heißt das?",
            next: "h2",
            action: (a) => {
              a.setFlag("setsukoToldGefahrUnterschied");
              a.setFlag("setsukoToldRuestung");
            },
          },
          { text: "Wissen Sie, wie es den Leuten danach geht?", next: "h4" },
          { text: "Bis heute Abend.", endsDialog: true },
        ],
      }),
      l(
        "h2",
        "SETSUKO",
        "Gefährlich ist, wenn ich etwas riskiere. Rücksichtslos ist, wenn ich es mit anderen mache und sie wissen nichts davon.",
        "h3",
      ),
      l(
        "h3",
        "SETSUKO",
        "Also sagt man, was man empfindet. Laut. Zu einem Menschen, der Nein sagen kann. Ohne das Nein gilt es nicht.",
        "h1",
        { subtext: "Sie malt weiter. Nach zwei Punkten hält sie kurz an." },
      ),
      l("h4", "SETSUKO", "Listen führen die anderen. Wir führen keine.", "h1", {
        subtext: "Zum ersten Mal klingt sie nicht begeistert.",
      }),
    ],
    { npcId: "setsuko" },
  ),
};
