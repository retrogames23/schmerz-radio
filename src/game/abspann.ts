import { miraMood } from "./miraState";
import { meldungStand } from "./dialogs/meldung";
import type { StoryFlag } from "./types";

/**
 * Der Abspann nach Akt III: ein einziger Abend, Dienstag, 17. März 1998.
 * Er geht von Wohnung zu Wohnung und endet bei Layard. Es kommt nur vor, wem
 * er begegnet ist, und je nach Ende ist es ein anderer Abend.
 */

/** 1 vollständig · 2 ohne Vorgang · 3 als Zeuge · 4 nicht weiterverfolgt · 5 Besuch */
export type EndingNo = 1 | 2 | 3 | 4 | 5;

/** Schlüssel eines Bildes. Welche Datei dahinter steckt, sagt Abspann.tsx. */
export type AbspannImage =
  | "haeuser"
  | "insa"
  | "okwu"
  | "philippe"
  | "philippeTuer"
  | "helka"
  | "bodo"
  | "runde"
  | "mira"
  | "gero"
  | "vera"
  | "torben"
  | "kora"
  | "setsuko"
  | "walter"
  | "hanne"
  | "herbert"
  | "mikael"
  | "ralf"
  | "elsner"
  | "layardSchreibmaschine"
  | "layardRadio"
  | "brot"
  | "ennis"
  | "garten"
  | "studio";

export interface AbspannPanel {
  id: string;
  /** Ohne Bild steht der Text auf Schwarz. */
  image?: AbspannImage;
  lines: string[];
  /** Fällt zuerst weg, wenn das Lied nicht für alle reicht (1 = zuerst). */
  optional?: number;
}

/** Länge des Abspannlieds „Almost Freedom“. */
export const SONG_MS = 166_800;
/** So lange bleibt am Schluss der Titel stehen, bevor das Lied aus ist. */
const TITLE_MS = 9_000;

const readingTime = (p: AbspannPanel) => 2800 + p.lines.join(" ").length * 42;
const sum = (ps: AbspannPanel[]) => ps.reduce((n, p) => n + readingTime(p), 0);

/** Helka, wenn Layard an der Meldung von 1989 gerührt hat. Passt zum Foto: Hand an der Tür. */
const HELKA_MELDUNG = {
  schild: [
    "Helka Vint nimmt das Blechschild einmal in der Woche ab und putzt es.",
    "Danach hängt sie es wieder an die Tür.",
  ],
  besuch: [
    "In Helka Vints Flur stehen jetzt zwei Stühle.",
    "Verziehen hat Ennis Korr ihr nicht. Aber manchmal klopft er.",
  ],
  schweigen: [
    "Helka Vint hat ein Brot vor die Tür von 2614 gelegt und ist schnell wieder hineingegangen.",
    "Ennis wird fragen, von wem es ist. Layard weiß es. Er weiß auch, wofür.",
  ],
};

export function abspannPanels(end: EndingNo, has: (f: StoryFlag) => boolean): AbspannPanel[] {
  const on = end === 4;
  const court = end === 1 || end === 3;
  const visit = end === 5;
  const mood = miraMood(has);
  const stand = meldungStand(has);
  const all: (AbspannPanel | false)[] = [
    {
      id: "abend",
      image: "haeuser",
      lines: [
        "Ein Dienstagabend im März 1998.",
        on ? "Auf 104,6 ist alles wie immer." : "Auf 104,6 ist nur noch Rauschen.",
      ],
    },
    {
      id: "insa",
      image: "insa",
      lines: on
        ? [
            "In der Leitstelle hat Insa Bauerfeind Spätdienst.",
            "Heute haben schon drei wegen eines Klopfens angerufen. Sie legt für jeden einen eigenen Vorgang an.",
          ]
        : [
            "In der Leitstelle hat Insa Bauerfeind Spätdienst.",
            "Seit Wochen hat niemand mehr wegen eines Klopfens angerufen. Dafür gibt es kein Formular.",
          ],
    },
    has("metOkwu") && {
      id: "okwu",
      image: "okwu",
      lines: on
        ? [
            "Dr. Okwu führt jetzt eine Liste. Sie hat schon ein zweites Blatt gebraucht.",
            "Sie schreibt gut leserlich. Irgendjemand wird es einmal lesen müssen.",
          ]
        : visit
          ? [
              "Dr. Okwu hat auf ihrer Liste eine Spalte ergänzt. Sie heißt „Besuch“.",
              "Bei elf Namen steht schon etwas darin.",
            ]
          : [
            "Bei Dr. Okwu war heute einer der Patienten vom November. Ihm fehlt nichts.",
            "Er wollte nur Bescheid sagen, dass er geweint hat.",
          ],
    },
    on
      ? {
          id: "philippe",
          image: "philippeTuer",
          lines: [
            "Die Tür von 2613 ist zu. Layard hat sich vorgenommen zu fragen, wie es Philippe geht.",
            "Morgen vielleicht.",
          ],
        }
      : {
          id: "philippe",
          image: "philippe",
          lines: [
            "Philippe hat zwei Tassen hingestellt. Der Nachbar aus 2615 ist seit Februar zurück.",
            visit
              ? "Er sagt, der Kaffee sei zu stark. Philippe hat noch nie so gern nachgeschenkt."
              : "Er sagt, der Kaffee sei gut. Es klingt auswendig gelernt. Philippe schenkt ihm nach.",
          ],
        },
    has("metHelka") && {
      id: "helka",
      image: "helka",
      optional: 5,
      lines: stand
        ? [
            ...HELKA_MELDUNG[stand],
            ...(has("eilpostDelivered")
              ? ["Am Donnerstag war sie auf dem Amt, im guten Mantel. Zwanzig Minuten lang."]
              : []),
          ]
        : has("eilpostDelivered")
        ? [
            "Am Donnerstag hat Helka Vint ihren guten Mantel angezogen.",
            "Auf dem Amt hat sie zwanzig Minuten gesessen, dann ist sie wieder gegangen.",
          ]
        : [
            "Helka Vint hat ihre Tür heute eine Handbreit weiter aufgemacht als sonst.",
            "Es war niemand da. Sie hat trotzdem kurz gewartet.",
          ],
    },
    has("metBodo") && {
      id: "bodo",
      image: "bodo",
      lines: has("bodo2615Told")
        ? [
            "Bodo Marschke liest. Seinen Gang hat er schon hinter sich. Er klopft jetzt jeden Abend an alle Türen.",
            on
              ? "In 2615 macht niemand auf. Er klopft trotzdem."
              : "In 2615 macht ihm seit Februar wieder jemand auf.",
          ]
        : [
            "Bodo Marschke liest. Lotti schläft.",
            on
              ? "Er müsste einmal aufs Dach und nachsehen. Bei dem Wetter nicht."
              : "Vom Dach hat er eine Halterung abgeschraubt, die in keinem Plan steht. Sie liegt jetzt im Keller. Man weiß ja nie.",
          ],
    },
    has("metRpgGroup") && {
      id: "runde",
      image: "runde",
      optional: 3,
      lines: [
        "Im Gemeinschaftsraum würfelt Tjark hinter dem Schirm und sagt, es sei nichts.",
        "Ein Stuhl ist frei. Sie lassen ihn stehen.",
      ],
    },
    {
      id: "mira",
      image: "mira",
      lines: on
        ? [
            "Mira hat aufgehört zu messen. Es zeigt ja nichts an.",
            mood === "belogen"
              ? "Sie schreibt auf, wie oft sie nachts wach wird. Wenn jemand fragt, sagt sie, es sei niemand."
              : mood === "geholfen"
                ? "Sie schreibt auf, wie oft sie nachts wach wird. Das zweite Heft ist fast voll. Das dritte hat ihr Layard gebracht."
                : "Sie schreibt jetzt auf, wie oft sie nachts wach wird. Das zweite Heft ist fast voll.",
          ]
        : mood === "belogen"
          ? [
              "Mira schläft wieder, meistens. Ihr Rechner fragt jetzt nach einem Passwort.",
              "Es lautet „niemand“. Layard könnte darauf kommen. Er hat es nicht versucht.",
            ]
          : mood === "gestanden"
            ? [
                "Mira schläft wieder, meistens. Manchmal klopft Layard, und sie ruft: „Ist offen.“",
                "An ihrem Rechner hängt ein Zettel: „Fragen.“",
              ]
            : mood === "geholfen" && !has("act3QuietDone")
              ? [
                  "Mira hat eine Antwort auf ihre Eingabe. Der Begriff sei „in Abstimmung“.",
                  "Sie hat den Brief eingerahmt. Er hängt neben der Tür, da, wo früher ein Aushang war.",
                ]
              : [
            "Mira schläft wieder, meistens. Heute ist sie wach, weil das Buch gut ist.",
            has("act3QuietDone")
              ? "Der Tag der Stille war dann an einem Donnerstag. Auf der Vier wussten sie schon, wie es geht."
              : "Der Tag der Stille war dann an einem Donnerstag. Gemerkt haben es vier Leute.",
          ],
    },
    ...studioPanels(end, has),
    (end === 2 || end === 3 || visit) &&
      has("act3MetKora") && {
        id: "kora",
        image: "kora",
        lines: visit
          ? [
              "Kora Lindt hat die Bänder gelöscht, alle bis auf das vierte.",
              "Darauf ist jetzt ein Sonntagnachmittag. Man hört Becher, und jemand lacht zu laut.",
            ]
          : end === 2
            ? [
                "Kora Lindt hat die Bänder gelöscht, alle vier.",
                "Es hat genauso lange gedauert wie das Aufnehmen.",
              ]
            : [
                "Kora Lindt schläft noch immer nicht gut.",
                "Sie sagt es jetzt, wenn jemand fragt. Das ist neu.",
              ],
      },
    has("metSetsuko") && {
      id: "setsuko",
      image: "setsuko",
      lines: court
        ? [
            "Setsuko Arai zahlt in Raten.",
            "Auf jeden Überweisungsschein malt sie einen roten Punkt. Die Bank nimmt sie trotzdem.",
          ]
        : on
          ? [
              "Setsuko Arai ist abends jetzt oft nicht zu Hause.",
              "Kurz vor acht geht sie los. Sie hat immer ein Brot dabei.",
            ]
          : visit
            ? [
                "Setsuko Arai bringt sonntags das Brot mit. Sie fragt jeden, ob er eine Scheibe möchte.",
                "Manche sagen Nein. Das freut sie am meisten.",
              ]
            : [
              "Setsuko Arai hat Dr. Okwu nach den Namen auf der Liste gefragt.",
              "Dr. Okwu darf sie ihr nicht sagen. Setsuko fragt jede Woche wieder.",
            ],
    },
    has("metWalter") &&
      (court && has("sheetBearing")
        ? {
            id: "walter",
            image: "walter",
            lines: [
              "Walter Grewe hat seine Geräte nicht zurückbekommen. Er baut einen neuen Empfänger.",
              "Aus Teilen, die niemand gesondert führt.",
            ],
          }
        : {
            id: "walter",
            image: "walter",
            lines: on
              ? [
                  "Walter Grewe hat den Peilrahmen noch einmal gedreht. Derselbe Pegel wie im Herbst.",
                  "Er nennt es weiter eine Messung und keinen Beweis.",
                ]
              : [
                  "Walter Grewe hat den Peilrahmen gedreht, einmal ganz herum. Auf 104,6 ist nichts.",
                  "Er schreibt es auf. Nichts ist auch ein Messwert.",
                ],
          }),
    has("metHanne") && {
      id: "hanne",
      image: "hanne",
      lines:
        court && has("sheetOrder")
          ? [
              "Hanne Brodersen weiß jetzt, wofür das Geld war.",
              "Beim nächsten Mal fragt sie vorher, sagt sie. Sie glaubt es selbst nicht.",
            ]
          : [
              "Hanne Brodersen hat Brot gebacken, zu viel für eine Person.",
              "Um diese Zeit klopft manchmal noch jemand.",
            ],
    },
    has("metHerbert") && {
      id: "herbert",
      image: "herbert",
      optional: 2,
      lines: [
        "Herbert Aumann hat schon geschlossen. Heute ist ein alter Fahrplan zurückgekommen, nach Jahren.",
        "Den Zug gibt es nicht mehr. Er prüft trotzdem die Anschlüsse.",
      ],
    },
    has("metMikael") && {
      id: "mikael",
      image: "mikael",
      optional: 1,
      lines: ["Mikael Stegmann macht um halb zehn die Lampe aus.", "Dann macht er sie wieder an."],
    },
    has("elsnerCalled") && {
      id: "elsner",
      image: "elsner",
      lines: [
        "In Sektor 14 klingelt ein Telefon. Konrad Elsner lässt es klingeln.",
        "Ein Gerät hat er behalten. Es steht auf der Fensterbank und ist nicht eingeschaltet.",
      ],
    },
    has("metRalf") && {
      id: "ralf",
      image: "ralf",
      optional: 4,
      lines: [
        "Hinter dem Rollo raucht Ralf. Die alten Ordner über E67 stehen wieder auf dem Tisch.",
        "Einen davon hat er heute jemandem mitgegeben.",
      ],
    },
    (visit || has("gardenKorrTalked")) && {
      id: "ennis",
      image: "ennis",
      lines: [
        "Ennis Korr fährt mit der Linie 28. Sonntags immer, und heute auch.",
        "Auf dem Hinweg ist Brot in der Dose. Auf dem Rückweg sind es Äpfel.",
      ],
    },
    visit && {
      id: "garten",
      image: "garten",
      lines: [
        "Torben Heise hat Parzelle 24 vergeben, an Herrn Korr, „vorläufig“.",
        "Auf der Warteliste steht Korr jetzt ganz unten. Das sind elf Jahre.",
      ],
    },
    {
      id: "layard",
      image: end === 1 || on ? "layardRadio" : "layardSchreibmaschine",
      lines: LAYARD[end],
    },
  ];

  let panels = all.filter((p): p is AbspannPanel => p !== false);
  // Das Lied gibt die Länge vor. Reicht es nicht, bleiben Nebenfiguren weg.
  while (sum(panels) > SONG_MS - TITLE_MS) {
    const drop = panels
      .filter((p) => p.optional !== undefined)
      .sort((a, b) => a.optional! - b.optional!)[0];
    if (!drop) break;
    panels = panels.filter((p) => p !== drop);
  }
  return panels;
}

/** Die fünf aus 4603. Namen kennt Layard nur, wenn er dort war oder das Urteil gehört hat. */
function studioPanels(end: EndingNo, has: (f: StoryFlag) => boolean): AbspannPanel[] {
  if (end === 4)
    return [
      {
        id: "brot",
        image: "brot",
        lines: [
          "Auf Korridor 46 liegt vor einer versiegelten Tür ein frisches Brot.",
          "Morgen früh ist es weg.",
        ],
      },
    ];
  if (end === 1 && !has("act3TrialOver"))
    return [
      {
        id: "studio",
        image: "studio",
        lines: [
          "4603 ist frisch gestrichen und noch nicht wieder vergeben.",
          "Wer dort war, steht in einer Akte. Layard hat sie nicht angefordert.",
        ],
      },
    ];
  const free = end === 2 || end === 5;
  return [
    {
      id: "gero",
      image: "gero",
      lines: free
        ? [
            "Gero Malchow geht manchmal noch an 4603 vorbei.",
            "Er findet, die Farbe taugt nichts. Und das Licht im Korridor auch nicht.",
          ]
        : [
            "Gero Malchow wechselt in E67 die Leuchtröhren.",
            "Er hat noch hundertvierzig Stunden. Es wird langsam heller.",
          ],
    },
    {
      id: "vera",
      image: "vera",
      lines: free
        ? [
            "Vera Kesten schreibt jetzt Briefe, mit ihrem Namen darunter.",
            "Bisher hat einer geantwortet.",
          ]
        : [
            "Vera Kesten sortiert in der Poststelle Briefe.",
            "Manchmal liegt einer dabei, der keinen Absender hat. Den stellt sie zuerst zu.",
          ],
    },
    {
      id: "torben",
      image: "torben",
      lines: free
        ? [
            "Torben Heise hat das Siegel ordentlich ausgetragen.",
            "Eingetragen war es nie. Er hat eine Weile überlegt, wo man das vermerkt.",
          ]
        : [
            "Torben Heise arbeitet jetzt in einem anderen Gebäude. Siegel führt er dort nicht.",
            "Er hat gefragt, ob er wenigstens einen Stempel haben darf. Er hat sich zweimal bedankt.",
          ],
    },
  ];
}

const LAYARD: Record<EndingNo, string[]> = {
  5: [
    "In Layards Schreibmaschine steckt ein Blatt mit einem Satz: „Wie geht es Ihnen?“",
    "Er steht auf, geht auf den Korridor und klopft an die nächste Tür. Dann wartet er, bis jemand antwortet.",
  ],
  1: [
    "Layard hat den heutigen Vorgang abgeschlossen. Er ist vollständig.",
    "Er schaltet das Radio ein und hört dem Rauschen zu. Nach einer Weile merkt er, dass er wartet.",
  ],
  2: [
    "Layard hat ein Blatt in die Schreibmaschine gespannt, zum ersten Mal seit Jahren.",
    "Er schreibt einen Satz. Der Satz ist nicht gut. Er lässt ihn stehen.",
  ],
  3: [
    "Layard hat ein Blatt in die Schreibmaschine gespannt. Datum, Uhrzeit, Ort.",
    "Er streicht alles durch und fängt noch einmal an. Diesmal mit dem Brot.",
  ],
  4: [
    "Layard sitzt vor dem Radio. Es klopft, immer gleich schnell, ohne Pause.",
    "Erst nach einer Weile merkt er, dass es sein eigener Finger ist, auf der Tischplatte.",
  ],
};

/**
 * Standzeit je Tafel. Sind es wenige, stehen sie länger, damit das Lied nicht
 * weit hinter dem letzten Bild herläuft, höchstens aber gut anderthalbmal.
 */
export function abspannHolds(panels: AbspannPanel[]): number[] {
  const stretch = Math.min(1.6, Math.max(1, (SONG_MS - TITLE_MS) / sum(panels)));
  return panels.map((p) => Math.round(readingTime(p) * stretch));
}

export const ABSPANN_UI_TEXT = {
  /** Der orange Datumsstempel der Kompaktkamera auf jedem Foto. */
  stamp: "17  3 '98",
  title: "SCHMERZ-RADIO",
  song: "Musik: „Almost Freedom“",
  thanks: "Danke fürs Zuhören.",
  skip: "Überspringen ⏵⏵",
} as const;
