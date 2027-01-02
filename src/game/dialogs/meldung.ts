import type { DialogLine, DialogTree, GameApi, StoryFlag } from "../types";
import { l, tree } from "./zeilen";

/**
 * Die Meldung (docs/HELKA_PLAN.md): Helka hat 1989 Korr gemeldet, den Vater von
 * Ennis. Layard kennt als Einziger beide Seiten. Freiwillig: Kein Rätsel und
 * kein Ende fragt einen dieser Merker ab, und die Hilfe schweigt dazu.
 */

/** Was erst der Samstag setzt. „Ab Freitagabend neu spielen“ räumt es ab. */
const SATURDAY_FLAGS: StoryFlag[] = [
  "meldungHelkaWent",
  "meldungHelkaTried",
  "meldungStimmen",
  "meldungSchildSeen",
  "meldungHelkaSaturday",
  "meldungEnnisSaturday",
];

/** Für Spielstände ohne gemerkten Freitag. */
export function clearMeldungSaturday(api: GameApi) {
  if (api.hasFlag("meldungEnnisToldSaturday")) {
    api.clearFlag("meldungEnnisToldSaturday");
    api.clearFlag("meldungEnnisTold");
  }
  SATURDAY_FLAGS.forEach((f) => api.clearFlag(f));
}

const saturday = (api: GameApi) => api.hasFlag("act3Started");

/** Kann Layard die Meldung und den Vater von Ennis zusammenbringen? */
export const kenntMeldung = (api: GameApi): boolean =>
  api.hasFlag("act2Started") && api.hasFlag("helkaToldWire") && api.hasFlag("gardenSign");

/** Hängt das Blechschild an Helkas Tür? */
export const schildHaengt = (api: GameApi): boolean =>
  saturday(api) && api.hasFlag("meldungEnnisTold");

type Has = (f: StoryFlag) => boolean;

/** Traut sich Helka hinüber? Nur, wenn Layard ihr nähergekommen ist. */
const close = (has: Has) => has("helkaHeideggerDone") || has("eilpostDelivered");

/**
 * Wie es ausgegangen ist, wenn der Samstag vorbei ist. `null`: Layard hat mit
 * keinem darüber geredet.
 */
export function meldungStand(has: Has): "schild" | "besuch" | "schweigen" | null {
  if (has("meldungEnnisTold")) return "schild";
  if (has("meldungHelkaWent")) return "besuch";
  if (has("meldungHelkaAsked") && !has("meldungHelkaTried") && close(has)) return "besuch";
  return has("meldungGuessed") || has("meldungHelkaKnows") ? "schweigen" : null;
}

/** Über Nacht, einmal: Geht Helka hinüber, oder bleibt sie vor der Tür stehen? */
export function meldungNight(api: GameApi) {
  if (!api.hasFlag("meldungHelkaAsked") || api.hasFlag("meldungEnnisTold")) return;
  if (api.hasFlag("meldungHelkaWent") || api.hasFlag("meldungHelkaTried")) return;
  if (close(api.hasFlag)) api.setFlag("meldungHelkaWent");
  else api.setFlag("meldungHelkaTried");
}

/** Samstag, einmal: Helka ist drüben. `true`: abgefangen. */
function voices(api: GameApi, text: string[]): boolean {
  if (!saturday(api) || !api.hasFlag("meldungHelkaWent") || api.hasFlag("meldungStimmen")) {
    return false;
  }
  api.setFlag("meldungStimmen");
  api.showText(text);
  return true;
}

const OPEN_DOOR = [
  "Die Tür von 2610 steht offen, zum ersten Mal ganz. Im Flur brennt Licht. Helka ist nicht da.",
  "Aus 2614 kommen zwei Stimmen. Dazwischen lange Pausen.",
];

/** Karstens Brief, je nachdem, ob Helka heute noch aufmacht. */
export function startEilpost(api: GameApi) {
  if (voices(api, OPEN_DOOR)) return;
  api.startDialog(schildHaengt(api) ? "helkaEilpostSchlitz" : "helkaEilpost");
}

/** Tür 2610. `true`: abgefangen. */
export function meldungDoor2610(api: GameApi): boolean {
  if (voices(api, OPEN_DOOR)) return true;
  if (api.hasItem("eilpostBuechse")) return false;
  if (schildHaengt(api)) {
    if (api.hasFlag("meldungSchildSeen")) {
      api.showText([
        "Das Blechschild hängt noch an der Klinke. MELDET.",
        "Layard klopft. Drinnen wird ein Stuhl gerückt. Die Tür bleibt zu.",
      ]);
    } else {
      api.setFlag("meldungSchildSeen");
      api.startDialog("helkaSchild");
    }
    return true;
  }
  if (!api.hasFlag("helkaToldWire")) {
    // Ältere Spielstände kennen das Gespräch noch ohne den Draht.
    if (!api.hasFlag("act2Started") || !api.hasFlag("talkedHelka3")) return false;
    api.startDialog("helkaNachtrag");
    return true;
  }
  if (saturday(api) && !api.hasFlag("meldungHelkaSaturday")) {
    const id = api.hasFlag("meldungHelkaWent")
      ? "helkaNachBesuch"
      : api.hasFlag("meldungHelkaTried")
        ? "helkaGezoegert"
        : api.hasFlag("meldungHelkaKnows") && !api.hasFlag("meldungHelkaAsked")
          ? "helkaSamstag"
          : null;
    if (id) {
      api.setFlag("meldungHelkaSaturday");
      api.startDialog(id);
      return true;
    }
  }
  if (!kenntMeldung(api) || api.hasFlag("meldungHelkaKnows")) return false;
  api.startDialog("helkaDraht");
  return true;
}

/**
 * Tür 2614, Nachspiel der Meldung. Jedes davon kommt einmal und gibt die Tür
 * danach frei, damit der Brief an den Vater nie daran hängt.
 */
export function meldungNachspiel2614(api: GameApi): boolean {
  if (
    voices(api, [
      "Hinter 2614 reden zwei. Die eine Stimme ist Ennis. Die andere kennt Layard nur aus einem Türspalt.",
      "Dazwischen lange Pausen. Layard klopft nicht.",
    ])
  ) {
    return true;
  }
  if (!saturday(api) || api.hasFlag("meldungEnnisSaturday")) return false;
  const id = api.hasFlag("meldungHelkaWent")
    ? "ennisNachBesuch"
    : api.hasFlag("meldungEnnisTold")
      ? "ennisNachMeldung"
      : api.hasFlag("meldungEnnisAsked")
        ? "ennisFragt"
        : null;
  if (!id) return false;
  api.setFlag("meldungEnnisSaturday");
  api.startDialog(id);
  return true;
}

/** Tür 2614: Layard kann es Ennis sagen. Nur, wo dieser sonst nichts zu sagen hat. */
export function meldungAngebot2614(api: GameApi): boolean {
  if (!kenntMeldung(api) || api.hasFlag("meldungEnnisTold") || api.hasFlag("meldungHelkaWent")) {
    return false;
  }
  api.startDialog("ennisMeldung");
  return true;
}

const heidegger = (api: GameApi) =>
  api.hasFlag("helkaHeideggerDone") ? "helkaHeideggerShort" : "helkaHeidegger";

const tellEnnis = (api: GameApi) => {
  api.setFlag("meldungEnnisTold");
  if (saturday(api)) api.setFlag("meldungEnnisToldSaturday");
};

const ask = {
  text: "„Sagen Sie es ihm selbst.“",
  action: (a: GameApi) => a.setFlag("meldungHelkaAsked"),
};

/** „Von wem?“ und was darauf folgt, für beide Gespräche mit Ennis. */
const fromWhom: DialogLine[] = [
  l("v1", "ENNIS", "Von wem?", undefined, {
    end: undefined,
    choices: [
      { text: "„Von Helka Vint.“", next: "v2", action: tellEnnis },
      {
        text: "„Das kann ich Ihnen nicht sagen.“",
        next: "n1",
        action: (a) => a.setFlag("meldungEnnisAsked"),
      },
    ],
  }),
  l("v2", "ENNIS", "Die grüßt mich jeden Morgen.", "v3"),
  l("v3", "SYSTEM", "Drinnen läuft ein Wasserhahn. Ennis geht nicht hin.", "v4"),
  l("v4", "ENNIS", "War es deswegen?", "v5"),
  l(
    "v5",
    "LAYARD",
    "Das weiß ich nicht. Versetzt wurde er wegen des Flugblatts. Ob die Meldung mitgezählt hat, kann Ihnen wohl keiner sagen.",
    "v6",
  ),
  l("v6", "ENNIS", "Danke, Herr Worag. Glaube ich.", undefined, {
    subtext: "Die Tür geht zu. Sie knallt nicht. Das ist neu.",
  }),
  l("n1", "ENNIS", "Können oder wollen?", "n2"),
  l("n2", "SYSTEM", "Layard antwortet nicht. Ennis sieht den Gang hinunter, von Tür zu Tür.", "n3"),
  l("n3", "ENNIS", "Also einer von hier."),
];

export const meldungDialogs: Record<string, DialogTree> = {
  helkaNachtrag: tree(
    "helkaNachtrag",
    [
      l(
        "t1",
        "HELKA",
        "Ich muss mich berichtigen, Herr Worag. Der Bewohner, den ich 1989 gemeldet habe. Der mit dem Kabel aus dem Fenster.",
        "t2",
      ),
      l(
        "t2",
        "HELKA",
        "Ich habe gesagt, er wohnt noch hier. Das stimmt nicht. Er hat noch zwei Jahre hier gewohnt, auf diesem Gang. Dann wurde er versetzt.",
        "t3",
      ),
      l(
        "t3",
        "HELKA",
        "Das Kabel war sehr ordentlich angebunden. Kupferdraht, drei Windungen. Ich habe noch gedacht: So jemand macht nichts Verbotenes.",
        "t4",
      ),
      l("t4", "HELKA", "Gemeldet habe ich ihn trotzdem."),
    ],
    { onEnd: (a) => a.setFlag("helkaToldWire") },
  ),

  helkaDraht: tree("helkaDraht", [
    l("d0", "HELKA", "Haben Sie noch einmal geraten, Herr Worag?", "d1", {
      requires: ["meldungGuessed"],
    }),
    l(
      "d1",
      "SYSTEM",
      "Der Türspalt ist eine Handbreit offen. Helka wartet, dass Layard etwas sagt.",
      undefined,
      {
        end: undefined,
        choices: [
          {
            text: "Das Kabel von 1989. Drei Windungen. War das Ende nach innen gebogen?",
            hiddenWhen: ["meldungGuessed"],
            next: "d2",
          },
          {
            text: "Ich habe nicht geraten. Es war Korr. Der Vater von Ennis.",
            requires: ["meldungGuessed"],
            next: "k1",
            action: (a) => a.setFlag("meldungHelkaKnows"),
          },
          { text: "[ Von etwas anderem reden. ]", nextDialog: heidegger },
          { text: "[ Gehen. ]", endsDialog: true },
        ],
      },
    ),
    l("d2", "SYSTEM", "Sie denkt nach. Man sieht, dass sie das Kabel noch vor sich hat.", "d3"),
    l("d3", "HELKA", "Ja. Nach innen. — Woher wissen Sie das?", undefined, {
      end: undefined,
      choices: [
        {
          text: "„Korr hat alles so festgebunden. Der Vater von Ennis.“",
          next: "k1",
          action: (a) => a.setFlag("meldungHelkaKnows"),
        },
        {
          text: "„Das habe ich geraten.“",
          next: "g1",
          action: (a) => a.setFlag("meldungGuessed"),
        },
      ],
    }),
    l("g1", "HELKA", "Sie raten gut, Herr Worag.", undefined, {
      subtext: "Sie sieht ihn lange an. Dann schließt sie die Tür, sehr leise.",
    }),

    l("k1", "HELKA", "Ich grüße den Sohn jeden Morgen. Ich dachte, das gleicht es aus.", "k2"),
    l("k2", "LAYARD", "Versetzt wurde sein Vater wegen eines Flugblatts.", "k3"),
    l(
      "k3",
      "HELKA",
      "Das steht auf dem Bescheid. Ich habe einundvierzig Jahre in der Verwaltung gearbeitet, Herr Worag. Ich weiß, was auf einem Bescheid steht und was daneben liegt.",
      "k4",
    ),
    l("k4", "HELKA", "Was erwarten Sie jetzt von mir?", undefined, {
      end: undefined,
      choices: [
        { ...ask, next: "a1" },
        {
          text: "„Ich werde es ihm sagen.“",
          next: "i1",
          action: (a) => a.setFlag("meldungWillTell"),
        },
        { text: "„Nichts.“", next: "o1" },
      ],
    }),
    l("a1", "HELKA", "Selbst.", "a2"),
    l("a2", "HELKA", "Es sind drei Türen. Ich bin die Strecke lange nicht gegangen.", undefined, {
      subtext: "Sie sagt nicht Ja. Sie sagt auch nicht Nein.",
    }),
    l(
      "i1",
      "HELKA",
      "Dann sagen Sie ihm bitte auch das Datum. 12. April 1989. Ungefähre Angaben kränken.",
    ),
    l("o1", "HELKA", "Das ist das Schlimmste, was Sie sagen konnten.", undefined, {
      subtext: "Sie geht hinein. Die Tür lässt sie offen stehen, eine Handbreit.",
    }),
  ]),

  // Samstag: Sie haben darüber geredet, und nichts ist passiert.
  helkaSamstag: tree("helkaSamstag", [
    l(
      "s1",
      "HELKA",
      "Er hat mich heute Morgen gegrüßt. Sie haben es ihm also nicht gesagt.",
      "s2",
      {
        requires: ["meldungWillTell"],
      },
    ),
    l(
      "s2",
      "HELKA",
      "Sie haben nichts von mir erwartet. Ich schon, habe ich heute Nacht gemerkt.",
      "s3",
      {
        hiddenWhen: ["meldungWillTell"],
      },
    ),
    l("s3", "SYSTEM", "Sie sieht an Layard vorbei, zur Tür 2614.", undefined, {
      end: undefined,
      choices: [
        { ...ask, next: "s4" },
        { text: "[ Nichts dazu sagen. ]", next: "s5" },
      ],
    }),
    l("s4", "HELKA", "Morgen ist Sonntag. Da hat man keinen Dienst und keine Ausrede."),
    l("s5", "HELKA", "Ja. So habe ich das auch immer gemacht."),
  ]),

  helkaNachBesuch: tree("helkaNachBesuch", [
    l(
      "b1",
      "SYSTEM",
      "Die Tür steht offen. Helka sitzt auf dem Stuhl im Flur und hat noch die Schuhe an.",
      "b2",
    ),
    l("b2", "HELKA", "Ich war drüben.", "b3"),
    l("b3", "LAYARD", "Und?", "b4"),
    l("b4", "HELKA", "Er hat gefragt, ob es mir leidtut. Ich habe gesagt, seit wann.", "b5"),
    l("b5", "HELKA", "Er hat mir nicht verziehen. Ich hätte ihm das auch nicht geglaubt."),
  ]),

  helkaGezoegert: tree("helkaGezoegert", [
    l("z1", "HELKA", "Ich war vor seiner Tür.", "z2"),
    l(
      "z2",
      "HELKA",
      "Ich habe zweimal die Hand gehoben, Herr Worag. Dann habe ich nachgesehen, ob es dafür eine Sprechzeit gibt.",
      undefined,
      {
        end: undefined,
        choices: [
          { text: "„Dann sage ich es ihm.“", next: "z3" },
          { text: "„Dann lassen Sie es.“", next: "z4" },
        ],
      },
    ),
    l("z3", "HELKA", "12. April 1989. Vergessen Sie das Datum nicht."),
    l("z4", "HELKA", "Das kann ich. Das habe ich gelernt."),
  ]),

  // Ennis weiß es von Layard. Helka macht nicht mehr auf.
  helkaSchild: tree("helkaSchild", [
    l(
      "c1",
      "SYSTEM",
      "An der Klinke von 2610 hängt ein Blechschild. Ein einziges Wort, Buchstabe für Buchstabe eingeschlagen: MELDET.",
      "c1b",
      { hiddenWhen: ["meldungEnnisToldSaturday"] },
    ),
    l(
      "c1b",
      "SYSTEM",
      "Ennis war schneller als Layard. An der Klinke von 2610 hängt schon ein Blechschild. Ein einziges Wort, Buchstabe für Buchstabe eingeschlagen: MELDET.",
      "c2",
      { requires: ["meldungEnnisToldSaturday"] },
    ),
    l("c2", "SYSTEM", "Kupferdraht, drei Windungen. Das Ende ist nach innen gebogen.", "c3"),
    l("c3", "LAYARD", "Frau Vint?", "c4"),
    l("c4", "HELKA", "Ich mache heute nicht auf, Herr Worag.", "c5", {
      subtext: "Die Stimme kommt von dicht hinter der Tür.",
    }),
    l("c5", "LAYARD", "Soll ich das Schild abnehmen?", "c6"),
    l("c6", "HELKA", "Nein. Es ist sachlich richtig."),
  ]),

  helkaEilpostSchlitz: tree(
    "helkaEilpostSchlitz",
    [
      l("p1", "LAYARD", "Frau Vint. Sie haben Post. Sie hat sich etwas verspätet.", "p2"),
      l(
        "p2",
        "SYSTEM",
        "Die Tür bleibt zu, das Blechschild hängt davor. Die Büchse passt nicht durch den Briefschlitz. Layard schraubt sie auf und schiebt das halbe Blatt hinein. Jemand zieht es ihm aus den Fingern.",
        "p3",
      ),
      l("p3", "HELKA", "Karsten.", "p4"),
      l(
        "p4",
        "HELKA",
        "„Helka. Ich habe auf dem Amt gefragt. Es dauert zwanzig Minuten, und man braucht dafür keine Familie, nur zwei Zeugen. Donnerstags ist am wenigsten los.“",
        "p5",
      ),
      l("p5", "LAYARD", "Was hätten Sie geantwortet?", "p6"),
      l("p6", "HELKA", "Dass ich erst nachsehen muss, ob ich Dienst habe.", "p7"),
      l(
        "p7",
        "SYSTEM",
        "Lange nichts. Dann geht die Tür auf, gerade weit genug für eine Hand.",
        "p8",
      ),
      l("p8", "HELKA", "Die Büchse bitte auch.", undefined, {
        subtext: "Das Schild schlägt gegen das Holz, als sie wieder zumacht.",
      }),
    ],
    {
      onStart: (a) => {
        a.setFlag("eilpostDelivered");
        a.removeItem("eilpostBuechse");
      },
    },
  ),

  ennisMeldung: tree("ennisMeldung", [
    l(
      "m0",
      "SYSTEM",
      "Tür 2614. Drinnen bewegt sich jemand. Ennis weiß nicht, dass sein Vater 1989 schon einmal gemeldet worden ist. Layard weiß sogar, von wem.",
      undefined,
      {
        end: undefined,
        choices: [
          {
            text: "[ Klopfen und es ihm sagen. ]",
            hiddenWhen: ["meldungEnnisAsked"],
            next: "m1",
          },
          {
            text: "[ Klopfen. Er wartet noch auf einen Namen. ]",
            requires: ["meldungEnnisAsked"],
            next: "v1",
          },
          { text: "[ Es lassen. ]", endsDialog: true },
        ],
      },
    ),
    l(
      "m1",
      "LAYARD",
      "Ihr Vater ist einmal gemeldet worden. 1989, zwei Jahre vor dem Flugblatt.",
      "v1",
    ),
    ...fromWhom,
  ]),

  ennisFragt: tree("ennisFragt", [
    l(
      "f1",
      "ENNIS",
      "Ich habe die ganze Schicht an den Türen auf diesem Gang gerechnet. Ich komme nicht drauf.",
      "v1",
    ),
    ...fromWhom,
  ]),

  ennisNachMeldung: tree("ennisNachMeldung", [
    l("e1", "ENNIS", "Ich habe ihr etwas an die Tür gehängt.", "e2"),
    l("e2", "LAYARD", "Ein Schild.", "e3"),
    l("e3", "ENNIS", "Mein Vater hat immer gesagt: Man schreibt dran, was drin ist.", "e4"),
    l("e4", "ENNIS", "Das Ende habe ich nach innen gebogen. Damit sich keiner sticht.", undefined, {
      subtext: "Er sieht nicht aus, als ginge es ihm besser.",
    }),
  ]),

  ennisNachBesuch: tree("ennisNachBesuch", [
    l("h1", "ENNIS", "Die Vint war hier. Sie hat meinen Vater gemeldet, 1989.", "h2"),
    l("h2", "ENNIS", "Sie hat das Datum gewusst. Und die Uhrzeit.", "h3"),
    l("h3", "LAYARD", "Und was haben Sie gesagt?", "h4"),
    l(
      "h4",
      "ENNIS",
      "Erst nichts. Sie ist trotzdem stehen geblieben. Da habe ich ihr einen Stuhl geholt.",
    ),
  ]),
};
