import { startEilpost } from "./meldung";
import type { DialogChoice, DialogLine, DialogTree, GameApi } from "../types";
import { l, tree } from "./zeilen";

/**
 * Drei Rätsel für Akt II.
 *
 * 1. Eingangsstempel (Pflicht): Frau Sasse nimmt den Bericht nur an, wenn er
 *    eingegangen ist. Eingegangen ist, was die Rohrpost gebracht hat. Also
 *    schickt Layard sich die Mappe in der Kantine selbst.
 * 2. Die Kasse (freiwillig): Kasse → Setsuko → Fach vier → Lieferschein.
 * 3. Eilpost (freiwillig): Rohrpostbüchse im Keller → Kantine → Helka.
 */

const say =
  (speaker: DialogLine["speaker"]) =>
  (id: string, text: string, next?: string, extra?: Partial<DialogLine>) =>
    l(id, speaker, text, next, extra);
const system = say("SYSTEM");
const layard = say("LAYARD");
const brust = say("BRUST");
const kroll = say("KROLL");
const setsuko = say("SETSUKO");
const helka = say("HELKA");
const sasse = say("SASSE");

/* ── 1. Eingangsstempel ─────────────────────────────────────────── */

/** Hat Layard eine Mappe, auf der noch der Eingangsstempel fehlt? */
export const stampMissing = (api: GameApi): boolean =>
  api.hasItem("erhebungsmappe") && !api.hasFlag("reportFiled") && !api.hasFlag("reportReceived");

/** Einstieg in Zimmer 5011, solange der Bericht nicht abgegeben ist. */
export const reportEntry = (api: GameApi): string =>
  api.hasFlag("reportReceived") ? "mStamped" : api.hasFlag("reportStampAsked") ? "mStill" : "mNo1";

/** Sasses Zeilen dazu, eingehängt in `reportLines`. */
export const stampLines: DialogLine[] = [
  {
    ...sasse("mNo1", "Die Mappe zu 28/1194. — Der Eingangsstempel fehlt.", "mNo2"),
    subtext: "Sie fasst die Mappe nicht an.",
  },
  layard("mNo2", "Sie geht ja gerade erst ein.", "mNo3"),
  sasse(
    "mNo3",
    "Sie wird gebracht. Eingegangen ist, was die Rohrpost gebracht hat. Das hat seine Ordnung: Ein Rohr kann man nicht überreden.",
    "mNo4",
  ),
  layard("mNo4", "Dann schicke ich sie Ihnen per Rohrpost.", "mNo5"),
  sasse("mNo5", "Hier oben kommt keine mehr an. Seit 1989 gibt es stattdessen mich.", undefined, {
    end: undefined,
    choices: [
      {
        text: "Und wo bekomme ich dann den Stempel?",
        next: "mNo6",
        action: (a) => a.setFlag("reportStampAsked"),
      },
    ],
  }),
  sasse(
    "mNo6",
    "Bei jeder Stelle, an der noch ein Rohr hängt. Welche das ist, hat mich nie jemand gefragt. Der Stempel gilt überall.",
  ),
  sasse("mStill", "Ohne Eingangsstempel ist das eine Mappe, Herr Worag. Noch kein Bericht. Suchen Sie sich eine Stelle, an der noch ein Rohr hängt."),
  {
    ...sasse(
      "mStamped",
      "Eingang 7. November, Kantine 3602, laufende Nummer eins. — Na sehen Sie.",
      "m0",
    ),
    subtext: "Jetzt zieht sie die Mappe zu sich heran.",
  },
];

/** Brusts Einträge im Verteiler. */
export const brustStampChoice: DialogChoice = {
  text: "Ich brauche einen Eingangsstempel.",
  nextDialog: "brustStempel",
  requires: ["tookReportFolder"],
  hiddenWhen: ["reportReceived", "reportFiled", "act3Started"],
};

function receiveReport(api: GameApi) {
  api.setFlag("reportReceived");
  api.removeItem("erhebungsmappe");
  api.addItem({
    id: "erhebungsmappe",
    name: "Mappe 28/1194 (eingegangen)",
    description:
      "Eine graue Dienstmappe. „Rechercheauftrag 28/1194, Erhebungsbericht, fällig 07.11.1997“. Oben rechts Brusts Stempel: „EINGANG 07. NOV. 1997, Kantine 3602, lfd. Nr. 1“. Darin liegt, was Layard herausgefunden und aufgeschrieben hat.",
  });
}

/* ── 2. Die Kasse spricht Japanisch ─────────────────────────────── */

/** Kasse im Konbini. `true`: abgefangen. */
export function clickRegister(api: GameApi): boolean {
  if (api.hasFlag("kasseTranslated") && !api.hasFlag("fachVierOpened")) {
    api.startDialog("krollFachVier");
    return true;
  }
  if (api.hasFlag("act2Started") && !api.hasFlag("act3Started") && !api.hasFlag("kasseNoted")) {
    api.startDialog("kasseHoeren");
    return true;
  }
  return false;
}

export const krollFachVierChoice: DialogChoice = {
  text: "Ich weiß, was die Kasse sagt.",
  nextDialog: "krollFachVier",
  requires: ["kasseTranslated"],
  hiddenWhen: ["fachVierOpened"],
};

export const setsukoKasseChoice = (api: GameApi): DialogChoice[] =>
  api.hasItem("kasseNotiz")
    ? [{ text: "Können Sie mir einen Satz übersetzen?", nextDialog: "setsukoKasse" }]
    : [];

/* ── 3. Eilpost ─────────────────────────────────────────────────── */

/** Verteiler im Keller. */
export function clickDistributor(api: GameApi) {
  if (api.hasFlag("eilpostSent")) {
    api.showText([
      "Sechzehn Klappen, vier davon mit Blech zugeschraubt. Hinter der 26 ist das Rohr leer.",
      "Auf dem Zettel steht immer noch: „geht nicht mehr hoch. seit 94.“ Layard nimmt ihn ab.",
    ]);
    return;
  }
  api.startDialog("kellerRohrpost");
}

/** Klappen, an denen Layard die Büchse ansaugen lassen kann. */
const FLAPS = [
  { no: 16, next: "f16" },
  { no: 26, next: "f26" },
  { no: 36, next: "f36" },
  { no: 46, next: "f46" },
];

/* ── Kantine: die Rohrpost dort bedient beide Rätsel ────────────── */

/** Rohrpost in der Kantine. `true`: abgefangen. */
export function clickCanteenTube(api: GameApi): boolean {
  if (api.hasFlag("eilpostSent") && !api.hasFlag("eilpostFetched")) {
    api.setFlag("eilpostFetched");
    api.addItem({
      id: "eilpostBuechse",
      name: "Rohrpostbüchse „EILT“",
      description:
        "Messing, stumpf geworden, vom Filzring sind drei Krümel übrig. Auf dem Deckel mit Tinte: „Helka Vint, 2610. EILT.“ Darunter Vermerke in vier verschiedenen Farben. Verschlossen.",
    });
    api.showText([
      "Im Auffangkorb liegt die Büchse aus dem Keller. Drei Jahre im Rohr, und dann in einer halben Minute oben.",
      "Layard zieht das Kondom ab, bevor Brust fragt, unter welcher Nummer man so etwas führt.",
      "Auf dem Deckel steht: „Helka Vint, 2610. EILT.“",
      "[ Rohrpostbüchse eingesteckt. ]",
    ]);
    return true;
  }
  if (stampMissing(api)) {
    api.startDialog("rohrpostMappe");
    return true;
  }
  return false;
}

/** Gegenstand auf Hotspot. `true`: abgefangen. */
export function combineAct2(api: GameApi, item: string, target: string): boolean {
  if (item === "erhebungsmappe" && stampMissing(api)) {
    if (target === "cafeteriaPneumaticTube") api.startDialog("rohrpostMappe");
    else if (target === "brustSpot") api.startDialog("brustStempel");
    else return false;
    return true;
  }
  if (item === "condom" && target === "rohrpostKeller" && !api.hasFlag("eilpostSent")) {
    if (api.hasFlag("eilpostSeen")) api.startDialog("kellerRohrpostDicht");
    else clickDistributor(api);
    return true;
  }
  if (item === "eilpostBuechse" && target === "door2610Helka") {
    // Beim ersten Klopfen stellt man sich erst vor.
    const known = api.hasFlag("metHelka");
    api.setFlag("metHelka");
    if (known) startEilpost(api);
    else api.startDialog("helkaAtDoor");
    return true;
  }
  if (item === "kasseNotiz" && target === "setsuko") {
    api.startDialog("setsukoKasse");
    return true;
  }
  return false;
}

/* ── Dialoge ────────────────────────────────────────────────────── */

const flapChoices = (): Partial<DialogLine> => ({
  end: undefined,
  choices: [
    ...FLAPS.map((f) => ({
      text: `[ Klappe ${f.no} öffnen. ]`,
      next: f.next,
      ...(f.no === 36
        ? {
            action: (a: GameApi) => {
              a.setFlag("eilpostSent");
              a.removeItem("condom");
            },
          }
        : {}),
    })),
    { text: "[ Erst nachdenken. ]", endsDialog: true },
  ],
});

export const raetselAkt2Dialogs: Record<string, DialogTree> = {
  brustStempel: tree("brustStempel", [
    brust(
      "s1",
      "Den Stempel bekommt, was eingegangen ist. Die Mappe da haben Sie getragen.",
      "s2",
      {
        subtext: "Er hat den Stempel vor sich stehen. Er sieht aus wie neu.",
      },
    ),
    layard("s2", "Und wenn ich sie Ihnen gebe?", "s3"),
    brust("s3", "Dann ist sie übergeben.", "s4"),
    layard("s4", "Wenn ich sie auf den Tresen lege und weggehe?", "s5"),
    brust("s5", "Dann ist sie eine Fundsache.", "s6"),
    layard("s6", "Wann haben Sie zuletzt etwas gestempelt?", "s7"),
    brust(
      "s7",
      "Eingegangen ist, was im Auffangkorb liegt. Woher es kommt, prüfe ich nicht. Dafür bin ich nicht zuständig.",
      undefined,
      { subtext: "Er sieht dabei zum Rohr hinauf. Vielleicht sieht er auch nur zum Rohr hinauf." },
    ),
  ]),

  rohrpostMappe: tree(
    "rohrpostMappe",
    [
      system(
        "p1",
        "Die Mappe passt gerollt in eine Hülse. Auf der Hülse ist ein Feld für den Empfänger, und an der Wand hängt die Liste der Stationen.",
        undefined,
        {
          end: undefined,
          choicesFn: (api) => [
            { text: "An 5011, Frau Sasse.", next: "p5011" },
            { text: "An E70-K, Ausgabestelle.", next: "pE70" },
            { text: "An Kantine 3602.", next: "p3602", action: receiveReport },
            ...(api.hasItem("quittungForged4317") && !api.hasFlag("sentForgedQuittung")
              ? [
                  {
                    text: "[ Erst die Quittung 4317-K verschicken. ]",
                    action: (a: GameApi) => a.openPneumaticTube(),
                    endsDialog: true,
                  },
                ]
              : []),
            { text: "[ Die Mappe behalten. ]", endsDialog: true },
          ],
        },
      ),
      system(
        "p5011",
        "Die Zeile für 5011 ist durchgestrichen. Daneben steht, in sauberer Schrift: „siehe Fr. Sasse“.",
        "p1",
      ),
      system(
        "pE70",
        "In E70-K nehmen sie alles an. Zurückgegeben haben sie noch nie etwas. Layard behält die Hülse in der Hand.",
        "p1",
      ),
      system(
        "p3602",
        "Kantine 3602 ist hier. Layard schreibt es trotzdem auf die Hülse, schiebt sie ins Rohr und tritt einen Schritt zur Seite, damit er nicht im Weg ist, wenn sie kommt.",
        "p2",
      ),
      system(
        "p2",
        "Man hört sie durch die Decke wandern, über die Küche, nach links, eine Weile gar nicht. Dann klackt es, und im Auffangkorb liegt die Mappe 28/1194.",
        "p3",
      ),
      brust("p3", "Eingang.", "p4", { subtext: "Er sagt es, wie andere Leute „Schnee“ sagen." }),
      brust("p4", "Absender?", "p5"),
      layard("p5", "Worag, 2611.", "p6"),
      brust("p6", "Empfänger?", "p7"),
      layard("p7", "Kantine 3602.", "p8"),
      brust(
        "p8",
        "Das sind wir. — Das ist nicht für uns. Können Sie das mitnehmen, wenn Sie dort sowieso hinmüssen?",
        "p9",
      ),
      system(
        "p9",
        "Er haucht den Stempel an, zweimal, und setzt ihn so gerade, wie Layard noch nie einen gesehen hat.",
        "p10",
      ),
      layard("p10", "Laufende Nummer eins. Für heute?", "p11"),
      brust("p11", "Für dieses Jahr.", "p12"),
      system("p12", "[ Die Mappe 28/1194 trägt jetzt einen Eingangsstempel. ]"),
    ],
    { npcId: null },
  ),

  kasseHoeren: tree(
    "kasseHoeren",
    [
      system(
        "h1",
        "Eine helle Frauenstimme, sehr höflich, mitten in Krolls Satz hinein. Sie sagt etwas, macht eine Pause und sagt dasselbe noch einmal.",
        "h2",
      ),
      kroll("h2", "Das hat sie neu. Seit drei Wochen. Früher hat sie nur gegrüßt.", "h3", {
        subtext: "Er schlägt zweimal mit der flachen Hand aufs Gehäuse. Sie ist still.",
      }),
      layard("h3", "Klang das nicht nach einer Frage?", "h4"),
      kroll(
        "h4",
        "Die fragt nichts. Die ist bloß höflich. Unhöflich kann der Techniker sie nicht einstellen, das hab ich ihn gefragt.",
        undefined,
        {
          end: undefined,
          choices: [
            {
              text: "[ Warten, bis sie es wieder sagt, und mitschreiben. ]",
              next: "h5",
              action: (a) => {
                a.setFlag("kasseNoted");
                a.addItem({
                  id: "kasseNotiz",
                  name: "Was die Kasse sagt",
                  description:
                    "Ein Kassenbon, auf der Rückseite in Layards Schrift, nach Gehör: „JONBAN NO TANA GA IPPAI DESS“. Er weiß nicht, wo ein Wort aufhört. Jemand mit Japanisch wüsste es.",
                });
              },
            },
            { text: "[ Es dabei belassen. ]", endsDialog: true },
          ],
        },
      ),
      system(
        "h5",
        "Er braucht drei Anläufe. Auf der Rückseite eines Bons steht jetzt: „JONBAN NO TANA GA IPPAI DESS“.",
        "h6",
      ),
      kroll("h6", "Und? Was heißt das?", "h7"),
      layard("h7", "Keine Ahnung. Aber jetzt weiß ich es schriftlich.", "h8"),
      system("h8", "[ Notiz eingesteckt. Man müsste jemanden fragen, der Japanisch kann. ]"),
    ],
    { npcId: null },
  ),

  setsukoKasse: tree("setsukoKasse", [
    system(
      "s1",
      "Layard reicht ihr den Bon. Sie liest ihn laut, zweimal, und lacht, dass ein Farbglas klirrt.",
      "s2",
    ),
    setsuko("s2", "Wer hat Ihnen das diktiert?", "s3"),
    layard("s3", "Eine Kasse.", "s4"),
    setsuko(
      "s4",
      "Yonban no tana ga ippai desu. So eine wohlerzogene Kasse! „Fach vier ist voll.“",
      "s5",
    ),
    layard("s5", "Mehr nicht?", "s6"),
    setsuko(
      "s6",
      "Mehr nicht. Das ist doch viel! Bei Ihnen sagt mir nie ein Gerät, was ihm fehlt. — Seit wann sagt sie das?",
      "s7",
    ),
    layard("s7", "Seit drei Wochen.", "s8"),
    setsuko("s8", "Dann hat es keiner abgeholt.", undefined, {
      subtext: "Es ist ihr leiser geraten als alles andere heute.",
      end: undefined,
      choices: [
        {
          text: "Was hat keiner abgeholt?",
          next: "s9",
          action: (a) => {
            a.setFlag("kasseTranslated");
            a.removeItem("kasseNotiz");
          },
        },
      ],
    }),
    setsuko(
      "s9",
      "Was in einem Fach eben liegt! Fragen Sie den Mann mit der Kasse, nicht mich. Ich male Punkte.",
      "s10",
    ),
    system("s10", "Sie hat den Bon behalten. Sie malt keinen Punkt, bis Layard an der Tür ist."),
  ]),

  krollFachVier: tree("krollFachVier", [
    layard("f1", "Sie sagt: „Fach vier ist voll.“", "f2"),
    kroll("f2", "Fach vier ist das Abholfach. Das benutzt seit Jahren keiner.", "f3"),
    layard("f3", "Vielleicht sagt sie es deshalb so höflich.", "f4"),
    system(
      "f4",
      "Kroll bückt sich, zieht die Klappe unter der Kasse auf und holt ein kleines braunes Radio heraus. Kein Typenschild. Um das Gehäuse ist eine Schleife gebunden, sehr ordentlich.",
      "f5",
    ),
    kroll(
      "f5",
      "Noch so eins. Im Postfachraum lagen schon welche. — Drei Wochen haue ich auf die Kasse, und die hat recht.",
      "f6",
    ),
    system(
      "f6",
      "Unter dem Radio liegt ein Blatt, mit der Maschine geschrieben, das e sitzt überall ein wenig zu hoch: „Lieferschein. Stück 71 von 120. Empfänger: wer nicht schläft. Berechnet wird nichts.“",
      undefined,
      {
        end: undefined,
        choices: [
          {
            text: "Darf ich das Blatt behalten?",
            next: "f7",
            action: (a) => {
              a.setFlag("fachVierOpened");
              a.addItem({
                id: "lieferschein",
                name: "Lieferschein, Stück 71 von 120",
                description:
                  "Aus Fach vier im Konbini E67, unter einem braunen Radio ohne Typenschild. Mit der Maschine geschrieben, das e sitzt zu hoch: „Lieferschein. Stück 71 von 120. Empfänger: wer nicht schläft. Berechnet wird nichts.“",
              });
            },
          },
        ],
      },
    ),
    kroll("f7", "Nehmen Sie. Einen Lieferschein ohne Betrag kann ich sowieso nicht buchen.", "f8"),
    system("f8", "Er schiebt die Klappe zu. Die Kasse sagt etwas Kurzes.", "f9"),
    kroll("f9", "Und das?", "f10"),
    layard("f10", "Ich glaube, sie hat sich bedankt.", "f11"),
    system(
      "f11",
      "Kroll hebt die Hand, überlegt es sich und legt sie flach auf das Gehäuse. Ohne zu schlagen.",
      "f12",
    ),
    system("f12", "[ Lieferschein eingesteckt. ]"),
  ]),

  kellerRohrpost: tree(
    "kellerRohrpost",
    [
      system(
        "r1",
        "Ein Verteilerblock aus Messing, sechzehn Klappen, jede mit einem Nummernschild. Vier davon sind mit Blech zugeschraubt. Auf der 26 klebt ein Zettel: „geht nicht mehr hoch. seit 94.“",
        undefined,
        {
          end: undefined,
          choices: [
            {
              text: "[ Hinter die 26 sehen. ]",
              next: "r2",
              action: (a) => a.setFlag("eilpostSeen"),
            },
            { text: "[ Es lassen. ]", endsDialog: true },
          ],
        },
      ),
      system(
        "r2",
        "Einen Unterarm tief steckt eine Büchse im Rohr. Layard kann sie mit zwei Fingern drehen, aber nicht herausziehen. Auf dem Boden steht mit Tinte: „EILT.“",
        "r3",
      ),
      system(
        "r3",
        "Um die Büchse lief einmal ein Filzring, der das Rohr abdichtet. Davon sind drei Krümel übrig. Die Luft zieht einfach an ihr vorbei.",
        "r4",
      ),
      system(
        "r4",
        "Es müsste etwas Dünnes sein, das sich darüberziehen lässt und dicht hält.",
        undefined,
        {
          end: undefined,
          choicesFn: (api) =>
            api.hasItem("condom")
              ? [
                  {
                    text: "[ Das Kondom aus der Kneipe nehmen. ]",
                    nextDialog: "kellerRohrpostDicht",
                  },
                  { text: "[ Später. ]", endsDialog: true },
                ]
              : [{ text: "[ So etwas hat er nicht dabei. ]", endsDialog: true }],
        },
      ),
    ],
    { npcId: null },
  ),

  kellerRohrpostDicht: tree(
    "kellerRohrpostDicht",
    [
      system(
        "d1",
        "Volkseigener Betrieb für Hygieneartikel. Es sitzt beim zweiten Versuch. Layard ist froh, dass Bodo nicht danebensteht.",
        "d2",
      ),
      system(
        "d2",
        "Die Büchse zittert. Sie will nach oben. Jetzt braucht sie nur noch eine Station, an der sie auch herauskommt.",
        undefined,
        flapChoices(),
      ),
      system(
        "f16",
        "Es saugt kurz und pfeift dann. Korridor 16 hat die Rohrpost gegen einen Getränkeautomaten getauscht.",
        "d2",
      ),
      system(
        "f26",
        "Die Büchse steigt, stößt nach ein paar Metern an etwas Hartes und kommt wieder herunter. In seinem eigenen Korridor hat Layard noch nie ein Rohr gesehen, nur eine verputzte Stelle.",
        "d2",
      ),
      system(
        "f46",
        "Sie steigt lange. Dann kommt sie genauso schnell zurück. In Korridor 46 macht ihr niemand auf.",
        "d2",
      ),
      system(
        "f36",
        "Es faucht, und die Büchse ist weg. Er hört sie steigen, erst laut, dann leise. Drei Etagen weiter oben klackt es in einem Auffangkorb.",
        "f36b",
      ),
      system(
        "f36b",
        "Drei Jahre lang hat der Zettel recht gehabt. [ Die Büchse ist oben in der Kantine angekommen. ]",
      ),
    ],
    { npcId: null },
  ),

  helkaEilpost: tree(
    "helkaEilpost",
    [
      layard("e1", "Frau Vint. Sie haben Post. Sie hat sich etwas verspätet.", "e2"),
      system(
        "e2",
        "Er reicht die Büchse durch den Spalt. Sie liest nicht, was auf dem Deckel steht. Sie sieht nur die Schrift an.",
        "e3",
      ),
      helka("e3", "Karsten.", "e4"),
      helka("e4", "Wir waren dreißig Jahre verlobt. 1991 ist er gestorben.", "e5", {
        hiddenWhen: ["helkaHeideggerDone"],
      }),
      system(
        "e5",
        "Unter der Anschrift haben sich die Vermerke gesammelt, jeder in einer anderen Farbe: „Februar 91. EILT.“ „Empfängerin im Dienst.“ „Wiedervorlage 92.“ „Wiedervorlage 93.“ „Eilt noch?“",
        "e6",
      ),
      system(
        "e6",
        "Darin liegt ein halbes Blatt. Sie liest es vor, wie man eine Anschrift vorliest.",
        "e7",
      ),
      helka(
        "e7",
        "„Helka. Ich habe auf dem Amt gefragt. Es dauert zwanzig Minuten, und man braucht dafür keine Familie, nur zwei Zeugen. Donnerstags ist am wenigsten los.“",
        "e8",
      ),
      // Übersprungene Zeilen laufen über `next` weiter, es bleibt genau eine.
      { ...helka("e8", "Heute ist Donnerstag.", "e8b"), hiddenWhen: ["act2Started"] },
      {
        ...helka("e8b", "Gestern war Donnerstag.", "e8c"),
        requires: ["act2Started"],
        hiddenWhen: ["act3Started"],
      },
      { ...helka("e8c", "Vorgestern war Donnerstag.", "e9"), requires: ["act3Started"] },
      layard("e9", "Was hätten Sie geantwortet?", "e10"),
      helka("e10", "Dass ich erst nachsehen muss, ob ich Dienst habe.", "e11", {
        subtext: "Sie sagt es sofort. Dann hört sie, was sie gesagt hat.",
      }),
      system(
        "e11",
        "Sie faltet das Blatt nicht zusammen. Die Büchse stellt sie auf das Tischchen im Flur, neben das Buch, mit der Schrift nach vorn.",
        "e12",
      ),
      helka(
        "e12",
        "Eilt, schreibt er. Der Mann hat für eine Tasse Tee eine Stunde gebraucht.",
        "e13",
      ),
      system(
        "e13",
        "Zum ersten Mal steht die Tür weiter offen als eine Handbreit. Es fällt ihr nicht auf, und Layard sagt es ihr nicht.",
      ),
    ],
    {
      onStart: (api) => {
        api.setFlag("eilpostDelivered");
        api.removeItem("eilpostBuechse");
      },
    },
  ),
};
