import type { DialogChoice, DialogTree, GameApi, StoryFlag } from "../types";
import { kenntMeldung, meldungAngebot2614, meldungNachspiel2614 } from "./meldung";
import { l, tree } from "./zeilen";

/**
 * Der Garten (docs/GARTEN_PLAN.md): die Hinweise auf den Vater von Ennis, der
 * Brief an ihn und der Besuch in der Laube. Freiwillig. Nichts hier meldet dem Spieler, dass
 * er etwas Wichtiges gefunden hat, und die Hilfe schweigt dazu.
 */

/** Was der Samstag setzt. „Ab Freitagabend neu spielen“ räumt es ab. */
export const GARDEN_SATURDAY_FLAGS: StoryFlag[] = [
  "gardenLetter",
  "gardenMet",
  "gardenKorrTalked",
  "gardenNumb",
  "gardenWolny",
  "gardenInvited",
  "gardenEnnisTold",
  "gardenMeldung",
  "gardenAntenne",
];

/** Samstag bei Tag: Layard ist unterwegs und noch nicht in 4603. */
const gardenDay = (api: GameApi): boolean =>
  api.hasFlag("act3LeftHome") &&
  !api.hasFlag("act3StudioEntered") &&
  !api.hasFlag("act3SummonsReceived") &&
  !api.hasFlag("act3Ending4Seen");

/** Darf Layard mit der Linie 28 zu den Kleingärten fahren? */
export const gardenReachable = (api: GameApi): boolean =>
  gardenDay(api) && (api.hasItem("briefAnVater") || api.hasFlag("gardenMet"));

/** Tür 2614, alles rund um den Vater. `true`: abgefangen. */
export function gardenDoor2614(api: GameApi): boolean {
  if (!api.hasFlag("act2Started") || !api.hasFlag("ennisCracked")) return false;
  if (!api.hasFlag("gardenSign")) {
    if (!api.hasFlag("gardenNote")) return false;
    api.startDialog("ennisSchild");
    return true;
  }
  const home = !api.hasFlag("act3Started") || gardenDay(api);
  if (home && meldungNachspiel2614(api)) return true;
  if (gardenDay(api) && api.hasFlag("gardenList") && !api.hasFlag("gardenLetter")) {
    api.startDialog("ennisBrief");
    return true;
  }
  if (gardenDay(api) && api.hasFlag("gardenInvited") && !api.hasFlag("gardenEnnisTold")) {
    api.startDialog("ennisMorgen");
    return true;
  }
  if (home && meldungAngebot2614(api)) return true;
  if (api.hasFlag("gardenEnnisTold")) {
    api.showText(["Layard klopft nicht. Drinnen pfeift Ennis. Diesmal fängt er vorn an."]);
    return true;
  }
  if (api.hasFlag("gardenInvited")) {
    api.showText(["Layard klopft. Nichts rührt sich. Ennis ist wohl schon zur Schicht."]);
    return true;
  }
  if (api.hasFlag("gardenMet")) {
    api.showText([
      "Layard hebt die Hand und lässt sie wieder sinken.",
      "Was soll er sagen? Er hat drüben noch nicht zu Ende geredet.",
    ]);
    return true;
  }
  api.showText(
    api.hasFlag("gardenLetter")
      ? [
          "Ennis öffnet einen Spalt. Er sieht auf Layards Manteltasche, dann wieder hoch.",
          "„Noch nicht“, sagt Layard. Ennis nickt und macht die Tür zu. Leise, diesmal.",
        ]
      : [
          "Ennis öffnet einen Spalt, nickt und macht wieder zu.",
          "Hinter der Tür pfeift er leise. Eine halbe Melodie, der Anfang fehlt.",
        ],
  );
  return true;
}

/** Die drei Tore. Wer den Brief am falschen durchschiebt, behält ihn. */
export function gardenGate(api: GameApi, gate: "9" | "17" | "24") {
  if (gate === "24" && api.hasFlag("gardenMet")) return enterHut(api);
  api.startDialog(`tor${gate}`);
}

function enterHut(api: GameApi) {
  api.goTo("gartenLaube");
  if (!api.hasFlag("gardenKorrTalked")) api.startDialog("korrAnkunft");
}

/** Korr ansprechen. Wer das erste Gespräch abgebrochen hat, beginnt von vorn. */
export const gardenKorr = (api: GameApi) =>
  api.startDialog(api.hasFlag("gardenKorrTalked") ? "korr" : "korrAnkunft");

/** Brief auf ein Tor gezogen. `true`: abgefangen. */
export function combineGarden(api: GameApi, item: string, target: string): boolean {
  if (item !== "briefAnVater") return false;
  if (target === "gate24") api.startDialog("torAuf");
  else if (target === "gate9" || target === "gate17") api.startDialog("torZu");
  else return false;
  return true;
}

const gateLine = (text: string, opens: boolean): DialogTree["lines"][string] =>
  l("t1", "SYSTEM", text, undefined, {
    end: undefined,
    choicesFn: (a) => [
      { text: "[ Rufen. ]", next: "t2" },
      ...(a.hasItem("briefAnVater")
        ? [
            {
              text: "[ Den Umschlag durch das Tor schieben. ]",
              nextDialog: opens ? "torAuf" : "torZu",
            },
          ]
        : []),
      { text: "[ Weitergehen. ]", endsDialog: true },
    ],
  });
const gateCall = l("t2", "SYSTEM", "„Hallo?“ Eine Krähe fliegt auf. Sonst antwortet niemand.");

/** Was Korr gefragt werden kann. */
function korrChoices(a: GameApi): DialogChoice[] {
  const numb = a.hasFlag("gardenNumb");
  const wolny = a.hasFlag("gardenWolny");
  return [
    { text: "Wie sind Sie hierhergekommen?", next: "h1" },
    ...(numb ? [] : [{ text: "Warum haben Sie sich nie bei Ennis gemeldet?", next: "g1" }]),
    ...(numb && !wolny
      ? [
          { text: "Was hilft dagegen?", next: "m1" },
          { text: "Und wann war es Ihnen nicht mehr gleich?", next: "w1" },
        ]
      : []),
    ...(wolny && !a.hasFlag("gardenInvited")
      ? [
          a.hasFlag("act3VisitedNeighbor")
            ? { text: "In E71 sitzt einer, dem geht es wie Ihnen damals.", next: "n1" }
            : {
                text: "Bei uns im Haus brechen Leute zusammen. Sie hören nachts ein Radio.",
                next: "r1",
              },
        ]
      : []),
    ...(kenntMeldung(a) && !a.hasFlag("gardenMeldung")
      ? [{ text: "Wissen Sie, wer Sie 1989 gemeldet hat?", next: "v1" }]
      : []),
    ...(a.hasFlag("helkaToldWire") && a.hasFlag("gardenMeldung") && !a.hasFlag("gardenAntenne")
      ? [{ text: "Wozu war das Kabel im Lichtschacht?", next: "t1" }]
      : []),
    { text: "[ Aufstehen. ]", next: a.hasFlag("gardenInvited") ? "z2" : "z1" },
  ];
}

export const gartenDialogs: Record<string, DialogTree> = {
  ennisSchild: tree("ennisSchild", [
    l(
      "s1",
      "ENNIS",
      "Worag. Kommen Sie rein oder gehen Sie weg, aber stehen Sie nicht in der Tür.",
      undefined,
      {
        end: undefined,
        choices: [
          { text: "Wann genau wurde Ihr Vater versetzt?", next: "x1" },
          { text: "Ihr Vater stand in der Zeitung. Mit einem Satz.", next: "s2" },
          { text: "[ Wieder gehen. ]", endsDialog: true },
        ],
      },
    ),
    l("x1", "ENNIS", "Das steht in der Akte. Fragen Sie die Akte.", "x2"),
    l("x2", "SYSTEM", "Die Tür geht zu. So fragt ein Amt, und Ämter hat er genug gehabt."),

    l("s2", "ENNIS", "Sie waren an meinem Rechner.", "s3"),
    l("s3", "LAYARD", "Das Wort dafür hatte ich von Ihnen.", "s4"),
    l("s4", "ENNIS", "Ja.", "s5", {
      subtext: "Er sieht aus, als hätte er das schon wieder vergessen wollen.",
    }),
    l(
      "s5",
      "ENNIS",
      "„1991, Korr, Fernmeldetechniker, E67 nach E81.“ Ein Name, ein Beruf, zwei Häuser. So schreibt man auf, wo ein Schrank hingekommen ist.",
      undefined,
      {
        end: undefined,
        choices: [
          { text: "Was fehlt in dem Satz?", next: "s6" },
          { text: "Bei Versetzungen ist das so üblich.", next: "x3" },
        ],
      },
    ),
    l("x3", "ENNIS", "Ja. Üblich.", "x4"),
    l("x4", "SYSTEM", "Die Tür geht zu. Layard hätte gern etwas anderes gesagt."),

    l(
      "s6",
      "ENNIS",
      "Dass er gepfiffen hat. Immer dasselbe, und immer nur die erste Hälfte. Die zweite musste ich machen.",
      "s7",
    ),
    l(
      "s7",
      "SYSTEM",
      "Er greift in die Jacke und hält Layard ein kleines Blechschild hin. Mit der Hand eingeschlagen: ENNIS, BROT.",
      "s8",
    ),
    l(
      "s8",
      "ENNIS",
      "Das hing an meiner Brotdose. Er hat an alles ein Schild gebunden. Werkzeug, Kabel, die Kaffeemühle.",
      "s9",
    ),
    l(
      "s9",
      "SYSTEM",
      "Das Schild hängt an Kupferdraht. Drei Windungen, sauber nebeneinander. Das Ende ist nach innen gebogen.",
      "s10",
    ),
    l(
      "s10",
      "ENNIS",
      "„Damit sich keiner sticht.“ Das hat er jedes Mal dazugesagt. Bei jedem Schild.",
      "s11",
    ),
    l("s11", "ENNIS", "Mehr habe ich nicht. Ein Schild und einen Satz.", undefined, {
      end: undefined,
      choices: [
        {
          text: "[ Ihm das Schild zurückgeben. ]",
          action: (a) => a.setFlag("gardenSign"),
          endsDialog: true,
        },
      ],
    }),
  ]),

  ennisBrief: tree("ennisBrief", [
    l("b1", "ENNIS", "Samstag, und Sie haben den Mantel an.", "b2"),
    l("b2", "LAYARD", "Ich fahre hinaus. Falls Sie etwas mitzugeben haben.", "b3"),
    l(
      "b3",
      "SYSTEM",
      "Ennis fragt nicht, für wen. Seine Hand liegt schon auf der Jackentasche.",
      "b4",
    ),
    l("b4", "ENNIS", "Wohin?", undefined, {
      end: undefined,
      choices: [
        { text: "Nach E81.", next: "x1" },
        { text: "Zum Verwertungshof.", next: "x2" },
        { text: "Zu den Kleingärten.", next: "b5" },
        { text: "Das weiß ich noch nicht.", next: "x3" },
      ],
    }),
    l("x1", "ENNIS", "Nach E81 fährt kein Bus. Da wollte ich schon hin.", "x9"),
    l("x2", "ENNIS", "Mein Vater hat in seinem Leben nichts weggeworfen. Dort nicht.", "x9"),
    l("x3", "ENNIS", "Dann kommen Sie wieder, wenn Sie es wissen.", "x9"),
    l(
      "x9",
      "SYSTEM",
      "Er nimmt die Hand von der Jacke. Die Tür bleibt einen Spalt offen, bis Layard an der Treppe ist.",
    ),

    l("b5", "ENNIS", "Er hatte nie einen Garten.", "b6"),
    l("b6", "ENNIS", "Er wollte immer einen.", "b7", {
      subtext: "Das sagt er erst nach einer Weile.",
    }),
    l("b7", "LAYARD", "Vielleicht ist dort niemand.", "b8"),
    l("b8", "ENNIS", "Dann bringen Sie ihn wieder mit. Den Brief, meine ich.", "b9"),
    l(
      "b9",
      "SYSTEM",
      "Der Umschlag hat keine Adresse. Ennis bindet das Blechschild von der Brotdose daran fest. Drei Windungen.",
      undefined,
      {
        end: undefined,
        choices: [
          {
            text: "[ Den Umschlag einstecken. ]",
            endsDialog: true,
            action: (a) => {
              a.setFlag("gardenLetter");
              a.addItem({
                id: "briefAnVater",
                name: "Brief an den Vater",
                description:
                  "Ein zugeklebter Umschlag ohne Adresse, in der Mitte geknickt. Daran hängt an Kupferdraht ein kleines Blechschild: ENNIS, BROT. Layard macht ihn nicht auf.",
              });
            },
          },
        ],
      },
    ),
  ]),

  ennisMorgen: tree("ennisMorgen", [
    l("m1", "SYSTEM", "Die Tür geht auf, bevor Layard geklopft hat.", "m2"),
    l("m2", "LAYARD", "Er ist angekommen.", "m3"),
    l("m3", "ENNIS", "Der Brief.", "m4"),
    l("m4", "LAYARD", "Der auch.", "m5"),
    l(
      "m5",
      "SYSTEM",
      "Ennis hält sich am Türrahmen fest. Er sieht aus, als hätte man ihm etwas Schweres abgenommen und noch nicht gesagt, wohin damit.",
      "m6",
    ),
    l("m6", "LAYARD", "Morgen um vier. Kleingärten, Parzelle 24.", "m7"),
    l("m7", "ENNIS", "Sonntags habe ich frei.", undefined, {
      end: undefined,
      choices: [
        { text: "[ Gehen. ]", action: (a) => a.setFlag("gardenEnnisTold"), endsDialog: true },
      ],
    }),
  ]),

  tor9: tree("tor9", [
    gateLine(
      "Parzelle 9. Ein Tor aus Maschendraht, davor eine Kette. Das Blechschild hängt an grünem Blumendraht, die Enden stehen ab.",
      false,
    ),
    gateCall,
  ]),
  tor17: tree("tor17", [
    gateLine(
      "Parzelle 17. Bretter, ein Vorhängeschloss, sauber geölt. Das Blechschild hängt an Paketschnur, mit einer Schleife.",
      false,
    ),
    gateCall,
  ]),
  tor24: tree("tor24", [
    gateLine(
      "Parzelle 24. Grüne Latten, oft gestrichen und wieder verblasst. Das Blechschild hängt an Kupferdraht. Layard fährt mit dem Daumen über das Ende und sticht sich nicht.",
      true,
    ),
    gateCall,
  ]),

  torZu: tree("torZu", [
    l(
      "z1",
      "SYSTEM",
      "Layard schiebt den Umschlag halb durch und hält ihn fest. Er zählt bis hundert.",
      "z2",
    ),
    l("z2", "SYSTEM", "Nichts rührt sich. Er zieht ihn wieder heraus."),
  ]),
  torAuf: tree("torAuf", [
    l(
      "o1",
      "SYSTEM",
      "Layard schiebt den Umschlag durch die Latten. Das kleine Schild schlägt zweimal gegen das Holz.",
      "o2",
    ),
    l(
      "o2",
      "SYSTEM",
      "Eine Weile ist es still. Dann knirscht drinnen der Kies, und jemand nimmt ihm den Umschlag aus der Hand. Ganz vorsichtig.",
      "o3",
    ),
    l("o3", "KORR", "Die Brotdose.", "o4", {
      subtext: "Man hört, dass er schon länger mit niemandem gesprochen hat.",
    }),
    l("o4", "SYSTEM", "Der Riegel geht auf.", undefined, {
      end: undefined,
      choices: [
        {
          text: "[ Hineingehen. ]",
          action: (a) => {
            a.removeItem("briefAnVater");
            a.setFlag("gardenMet");
            a.goTo("gartenLaube");
          },
          nextDialog: "korrAnkunft",
        },
      ],
    }),
  ]),

  korrAnkunft: tree(
    "korrAnkunft",
    [
      l(
        "a1",
        "SYSTEM",
        "Er liest den Brief im Stehen. Dann setzt er sich hin und liest ihn noch einmal.",
        "a2",
      ),
      l("a2", "KORR", "Weiß er, dass ich hier bin?", "a3"),
      l("a3", "LAYARD", "Nein. Ich habe ihm gesagt, vielleicht ist hier niemand.", "a4"),
      l("a4", "KORR", "Das war anständig.", "a5"),
      l("a5", "LAYARD", "Worag. Ich wohne drei Türen neben ihm.", "a6"),
      l("a6", "KORR", "Korr. — Pfeift er noch?", "a7"),
      l("a7", "LAYARD", "Die zweite Hälfte.", "a8"),
      l(
        "a8",
        "SYSTEM",
        "Korr nickt. Er steckt den Brief unter den Pullover. Das kleine Schild behält er in der Hand.",
      ),
    ],
    { onEnd: (a) => a.setFlag("gardenKorrTalked") },
  ),

  korr: tree("korr", [
    l("k0", "KORR", "Setzen Sie sich. Der vordere Hocker wackelt nicht.", undefined, {
      end: undefined,
      choicesFn: korrChoices,
    }),

    l("v1", "KORR", "Die Vint. Sie stand am Fenster, als ich das Kabel angebunden habe.", "v2"),
    l("v2", "KORR", "Danach hat sie mir zwei Jahre lang die Aufzugtür aufgehalten.", "v3"),
    l("v3", "LAYARD", "Warum haben Sie nie etwas gesagt?", "v4"),
    l("v4", "KORR", "Sie hätte damit aufgehört.", "v5"),
    l("v5", "LAYARD", "Ennis hat ihr ein Schild an die Tür gehängt. Darauf steht: MELDET.", "v6", {
      requires: ["meldungSchildSeen"],
    }),
    l("v6", "KORR", "Hat er das Ende nach innen gebogen?", "v7", {
      requires: ["meldungSchildSeen"],
    }),
    l("v7", "LAYARD", "Ja.", "v8", { requires: ["meldungSchildSeen"] }),
    l("v8", "KORR", "Dann beruhigt er sich wieder.", "v9", { requires: ["meldungSchildSeen"] }),
    l("v9", "SYSTEM", "Korr dreht einen Apfel in der Hand und sucht die Druckstelle.", undefined, {
      end: undefined,
      choices: [
        { text: "[ Es dabei lassen. ]", action: (x) => x.setFlag("gardenMeldung"), next: "k0" },
      ],
    }),

    l("t1", "KORR", "Eine Antenne. Abends kam etwas herein, von weit weg. Immer dasselbe Lied.", "t2"),
    l("t2", "KORR", "Bis zur Mitte kam es gut. Dann war es weg. Das Ende habe ich nie gehört.", "t3"),
    l("t3", "LAYARD", "Ennis pfeift es.", "t4"),
    l("t4", "KORR", "Ennis hat sich eins ausgedacht. Meins war bestimmt schlechter.", undefined, {
      end: undefined,
      choices: [{ text: "[ Nicken. ]", action: (x) => x.setFlag("gardenAntenne"), next: "k0" }],
    }),

    l("h1", "KORR", "Gemeldet bin ich in E81. Hier bin ich nur.", "h2"),
    l(
      "h2",
      "KORR",
      "Der Garten gehörte Frau Wolny, vom selben Flur. Sie ist im September gestorben. Den Schlüssel hatte ich noch vom Gießen.",
      "h3",
    ),
    l(
      "h3",
      "KORR",
      "Abends sieht man von hier die Fenster von E67. Wenn seins dunkel ist, hat er Nachtschicht.",
      "h4",
    ),
    l("h4", "SYSTEM", "Es ist fast immer dunkel.", "k0"),

    l(
      "g1",
      "KORR",
      "Die ersten Jahre, weil es mir gleich war. Das ist keine Ausrede. Es war so.",
      "g2",
    ),
    l(
      "g2",
      "KORR",
      "Ich wusste, dass ich einen Sohn habe. Ich wusste auch, wie viele Stufen das Treppenhaus hat.",
      "g3",
    ),
    l(
      "g3",
      "SYSTEM",
      "Layard kennt solche Sätze. Er hat sie bisher nur nie von jemand anderem gehört.",
      "g4",
    ),
    l(
      "g4",
      "KORR",
      "Und später, weil es mir nicht mehr gleich war. Wer sich nicht abmeldet, bringt seinen Sohn in ein Formular.",
      undefined,
      {
        end: undefined,
        choices: [
          { text: "[ Nichts dazu sagen. ]", action: (a) => a.setFlag("gardenNumb"), next: "k0" },
        ],
      },
    ),

    l(
      "m1",
      "SYSTEM",
      "Korr sieht ihn freundlich an, nimmt einen Apfel vom Fensterbrett und legt ihn vor Layard auf den Tisch.",
      "m2",
    ),
    l(
      "m2",
      "SYSTEM",
      "Mehr kommt nicht. Offenbar war das die falsche Frage, aber der Apfel ist gut.",
      "k0",
    ),

    l(
      "w1",
      "KORR",
      "Im vierten Winter. Frau Wolny kam jeden Tag um vier. Ich hatte sie nicht darum gebeten.",
      "w2",
    ),
    l(
      "w2",
      "KORR",
      "Sie hat nie gefragt, wie es mir geht. Sie hat erzählt, was ihre Bohnen machen. Dann ist sie wieder gegangen.",
      "w3",
    ),
    l("w3", "LAYARD", "Und das hat geholfen?", "w4"),
    l("w4", "KORR", "Drei Jahre lang nicht.", "w5"),
    l(
      "w5",
      "KORR",
      "Dann hat sie einmal das Fenster aufgelassen, und ich habe gesagt: Machen Sie zu, mir ist kalt.",
      "w6",
    ),
    l("w6", "KORR", "Da hat sie sich so gefreut, dass sie vergessen hat, es zuzumachen.", "w7"),
    l("w7", "SYSTEM", "Er lacht nicht. Aber man sieht, wo das Lachen hingehört.", "w8"),
    l("w8", "KORR", "Ob es an ihr lag, weiß ich nicht. Ich bin Fernmelder, kein Arzt.", undefined, {
      end: undefined,
      choices: [
        {
          text: "[ Zum Fenster sehen. Es ist zu. ]",
          action: (a) => a.setFlag("gardenWolny"),
          next: "k0",
        },
      ],
    }),

    l(
      "n1",
      "LAYARD",
      "Er hat ein Radio gehört, auf dem jemand atmet. Er hat an die Wand geklopft, damit der andere weiß, dass er ihn hört. Vier Tage lang.",
      "n2",
    ),
    l("n2", "KORR", "Atmen kann so ein Ding. Antworten kann es nicht.", "n3"),
    l("n3", "KORR", "Waren Sie bei ihm?", "n4"),
    l("n4", "LAYARD", "Einmal.", "n5"),
    l("n5", "KORR", "Einmal ist nachsehen. Ab zweimal ist es Besuch.", "e1"),

    l("r1", "KORR", "Und was sagt das Radio?", "r2"),
    l("r2", "LAYARD", "Nichts. Pulse, dann Pausen.", "r3"),
    l(
      "r3",
      "KORR",
      "Dann wartet man in den Pausen, dass einer etwas sagt. Und er sagt nichts.",
      "e1",
    ),

    l(
      "e1",
      "SYSTEM",
      "Er legt ein Scheit nach und zählt die Hocker. Dann zählt er sie noch einmal, mit dem Bett.",
      "e2",
    ),
    l(
      "e2",
      "KORR",
      "Morgen ist Sonntag. Um vier heize ich ein. Hier passen zehn Leute hinein, wenn keiner die Ellbogen ausstellt.",
      "e3",
    ),
    l("e3", "LAYARD", "Sie sind hier nicht gemeldet. Wenn das jemand aufschreibt …", "e4"),
    l("e4", "KORR", "Dann war wenigstens jemand da.", "e5"),
    l("e5", "KORR", "Sagen Sie es, wem Sie wollen. Und Ennis sagen Sie es zuerst.", undefined, {
      end: undefined,
      choices: [
        { text: "„Morgen um vier.“", action: (a) => a.setFlag("gardenInvited"), endsDialog: true },
      ],
    }),

    l("z1", "KORR", "Das Tor bitte zuziehen. Nicht abschließen."),
    l("z2", "KORR", "Morgen um vier. Bringen Sie einen Becher mit, ich habe nur zwei."),
  ]),

  zvsTafel: tree("zvsTafel", [
    l(
      "t1",
      "SYSTEM",
      "Eine schwarze Tafel mit eingeschobenen Buchstabenleisten. Zimmer 1001 bis 1094: Zuteilung. 3000er: Bestand und Instandhaltung. 5000er: Eingaben, Hinweise, Vorsprache. Die erste Ziffer ist hier die Abteilung, nicht das Stockwerk.",
      "t2",
    ),
    l(
      "t2",
      "SYSTEM",
      "Zimmer 5011 steht ganz unten in der Reihe. Daneben, in anderer Schrift: „Aufnahme“.",
      "t2b",
      { requires: ["zvsSentTo5011"] },
    ),
    l(
      "t2b",
      "SYSTEM",
      "Bei mehreren Zeilen fehlt die Leiste. Der Rest ist eingeschoben, aber verrutscht, sodass die Nummern nicht mehr zu den Bezeichnungen passen.",
      "t3",
      { hiddenWhen: ["zvsSentTo5011"] },
    ),
    l(
      "t3",
      "SYSTEM",
      "Unten klemmt ein Blatt am Rahmen: „Kleingartenanlage 28, Belegung“. Auf dem dunklen Holz sieht man es kaum.",
      undefined,
      {
        end: undefined,
        choices: [
          { text: "[ Das Blatt lesen. ]", next: "g1", action: (a) => a.setFlag("gardenList") },
          { text: "[ Weitergehen. ]", endsDialog: true },
        ],
      },
    ),
    l(
      "g1",
      "SYSTEM",
      "Vierundzwanzig Parzellen, vierundzwanzig Zeilen. Bei dreien ist die letzte Spalte ausgefüllt:",
      "g2",
    ),
    l("g2", "SYSTEM", "Parzelle 9, J. Thoma, Gebäude E12. Gekündigt zum 31. Oktober.", "g3"),
    l(
      "g3",
      "SYSTEM",
      "Parzelle 17, R. Behnke, Gebäude E70. Ruht seit dem 20. September, Krankheit.",
      "g4",
    ),
    l(
      "g4",
      "SYSTEM",
      "Parzelle 24, M. Wolny, Gebäude E81. Verstorben am 20. September. Nachfolge in Bearbeitung.",
      "g5",
    ),
    l(
      "g5",
      "SYSTEM",
      "Darunter: „Warteliste derzeit elf Jahre. Von Rückfragen bitte absehen, danke. Heise, Liegenschaften.“",
    ),
  ]),
};
