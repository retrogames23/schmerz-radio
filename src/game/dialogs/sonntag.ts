import { miraLiedTo } from "../miraState";
import type { DialogChoice, DialogLine, DialogTree, GameApi } from "../types";
import { meldungNight, meldungStand } from "./meldung";
import { l, tree } from "./zeilen";

/**
 * Ende 5 (docs/GARTEN_PLAN.md, Abschnitt 7 und 8): Layard schreibt in 4603 drei
 * Sätze auf das leere Blatt, liest sie auf 104,6 vor, und am Sonntag um vier
 * ist in Parzelle 24 geheizt.
 */

/** Was Layard sendet. Auf dem Blatt und im Mikrofon derselbe Wortlaut. */
const SHEET = {
  who: "Ich heiße Layard Worag und wohne in 2611.",
  what: "Ich höre das hier jeden Abend. Ich habe nie gefragt, wer es noch hört.",
  next: "Morgen um vier ist in den Kleingärten geheizt, Parzelle 24. Sie müssen nichts erzählen.",
  elsner: "Und jetzt machen Sie das Radio aus und essen Sie etwas.",
};

const ask = (choices: DialogChoice[]): Partial<DialogLine> => ({ end: undefined, choices });

const first = ask([
  { text: "„Achtung, eine Mitteilung an alle Bewohner.“", next: "w1a" },
  { text: `„${SHEET.who}“`, next: "r1" },
  { text: "„Wir sind viele.“", next: "w1b" },
]);
const second = ask([
  { text: `„${SHEET.what}“`, next: "r2" },
  { text: "„Sie empfinden zu wenig.“", next: "w2a" },
  { text: "„Es besteht kein Grund zur Beunruhigung.“", next: "w2b" },
]);
const third = ask([
  { text: "„Danach wird es Ihnen besser gehen.“", next: "w3a" },
  { text: "„Es ist immer jemand für Sie da.“", next: "w3b" },
  { text: `„${SHEET.next}“`, next: "r3" },
]);

/** Helka am Sonntag, je nachdem, was aus der Meldung von 1989 geworden ist. */
const HELKA_SUNDAY = {
  schild: "Helka Vint ist nicht dabei. Eingeladen hat sie keiner.",
  besuch:
    "Helka Vint ist im guten Mantel gekommen und hineingegangen. Korr hat ihr einen Hocker hingerückt, gleich hinter der Tür. Gesagt hat er nichts.",
  schweigen:
    "Helka Vint hat ihren guten Mantel an. Sie geht nicht wieder. Sie geht nur auch nicht hinein. Layard ist der Einzige hier draußen, der weiß, warum.",
  egal: "Helka Vint hat ihren guten Mantel an. Sie geht nicht wieder. Sie geht nur auch nicht hinein.",
};

/** Wer am Sonntag noch gekommen ist. Nur, wen Layard kennt. */
export function sundayDoor(api: GameApi) {
  api.showText([
    "Drinnen sind noch Hocker frei. Vor der Tür stehen trotzdem welche, die erst einmal nur schauen.",
    "Zwei Fremde, eine Frau und ein junger Mann, jeder mit einem Radio unter dem Arm. Sie sagen nicht, woher sie kommen. Es fragt auch keiner.",
    ...(api.hasFlag("metHelka") ? [HELKA_SUNDAY[meldungStand(api.hasFlag) ?? "egal"]] : []),
    ...(api.hasFlag("metBodo")
      ? ["Bodo hat Bretter mitgebracht. „Für eine Bank“, sagt er. „Die waren übrig.“"]
      : []),
    ...(api.hasFlag("bodo2615Told")
      ? [
          "Dann geht er hinein und setzt sich neben den Nachbarn aus 2615. „Marschke“, sagt er. „2612.“",
        ]
      : []),
    ...(api.hasFlag("act3BagDelivered") && !miraLiedTo(api.hasFlag)
      ? ["Mira sitzt auf der Schwelle. Sie hat ihr Heft dabei und schreibt nichts hinein."]
      : []),
    ...(api.hasFlag("metWalter")
      ? ["Walter Grewe zeigt den Fremden, wo an ihren Radios der Schalter ist."]
      : []),
  ]);
}

export const sonntagDialogs: Record<string, DialogTree> = {
  // Wer das Blatt schließt, kann in 4603 jeden ansprechen und neu beginnen.
  studioBlatt: tree("studioBlatt", [
    l("h1", "SYSTEM", "Alle sehen zur Schreibmaschine. Das Blatt darin ist immer noch leer.", "h2"),
    l("h2", "VERA", "Das ist für den Tag, an dem uns einer fragt, wozu wir das machen.", "h3"),
    l("h3", "LAYARD", "Ich frage.", "h4"),
    l("h4", "VERA", "Dann setzen Sie sich. Sie schreiben, ich streiche.", "h5"),
    l(
      "h5",
      "SYSTEM",
      "Layard setzt sich. Seit Jahren hat er keinen Satz geschrieben, der nicht in eine Akte gehörte. Wie fängt man an?",
      undefined,
      first,
    ),
    l("w1a", "VERA", "So redet der Aushang im Aufzug. Wer spricht denn da?", undefined, {
      ...first,
      subtext: "Ein Strich mit dem Bleistift, quer durch.",
    }),
    l("w1b", "TORBEN", "Wir sind sechs. Entschuldigung.", undefined, {
      ...first,
      subtext: "Vera streicht es durch.",
    }),
    l("r1", "VERA", "Das ist kein schöner Satz.", "r1b"),
    l("r1b", "SYSTEM", "Sie lässt ihn stehen. Und dann?", undefined, second),
    l("w2a", "VERA", "Woher wissen Sie das? Kennen Sie die Leute?", undefined, {
      ...second,
      subtext: "Der Bleistift ist schneller als er.",
    }),
    l("w2b", "GERO", "Das haben sie mir gesagt, als sie den Sender zugemacht haben.", undefined, {
      ...second,
      subtext: "Diesmal streicht Gero.",
    }),
    l("r2", "SYSTEM", "Vera liest es zweimal. Dann legt sie den Bleistift hin.", "r2b"),
    l("r2b", "KORA", "Und was sollen sie jetzt tun?", undefined, third),
    l("w3a", "KORA", "Das wissen wir nicht. Das habe ich heute erst gelernt.", undefined, third),
    l(
      "w3b",
      "KORA",
      "Das haben meine Bänder auch gesagt. Und dann war keiner da.",
      undefined,
      third,
    ),
    l("r3", "TORBEN", "Parzelle 24. Die liegt bei mir. Nachfolge in Bearbeitung.", "r3b"),
    l("r3b", "TORBEN", "Ich kann etwas sehr lange bearbeiten.", undefined, {
      end: undefined,
      subtext: "Es klingt wie ein Versprechen.",
      choicesFn: (a) => [
        ...(a.hasFlag("elsnerCalled")
          ? [
              {
                text: `[ Elsners Rat dazuschreiben. ] „${SHEET.elsner}“`,
                action: (x: GameApi) => x.setFlag("act3ElsnerLine"),
                nextDialog: "studioSendung",
              },
            ]
          : []),
        {
          text: "[ Das Blatt aus der Maschine ziehen. ]",
          action: (x: GameApi) => x.clearFlag("act3ElsnerLine"),
          nextDialog: "studioSendung",
        },
      ],
    }),
  ]),

  studioSendung: tree(
    "studioSendung",
    [
      l("s1", "GERO", "Vorlesen müssen Sie das schon selbst.", "s2"),
      l(
        "s2",
        "SYSTEM",
        "Er holt ein Mikrofon aus dem Schrank. Es ist in ein Geschirrtuch gewickelt.",
        "s3",
      ),
      l("s3", "VERA", "Du hast gesagt, wir haben keins.", "s4"),
      l("s4", "GERO", "Es hatte ja auch keiner etwas zu sagen.", "s5"),
      l(
        "s5",
        "SYSTEM",
        "Kora hält das letzte Band an. Seit dem 19. September hat auf 104,6 niemand gesprochen. Gero nickt ihm zu.",
        "s6",
      ),
      l("s6", "LAYARD", SHEET.who, "s7"),
      l("s7", "LAYARD", SHEET.what, "s8"),
      l("s8", "LAYARD", SHEET.next, "s9"),
      l("s9", "LAYARD", SHEET.elsner, "s10", { requires: ["act3ElsnerLine"] }),
      l("s10", "SYSTEM", "Er weiß nicht, wie man aufhört. Also sagt er „danke“.", "s11"),
      l("s11", "KORA", "So. Und jetzt ich.", "s12"),
      l(
        "s12",
        "SYSTEM",
        "Sie kniet sich hinter den Verstärker. Es ist ein gewöhnlicher Stecker. Sie braucht beide Hände.",
        "s13",
      ),
      l("s13", "VERA", "Da kommt keiner.", "s14"),
      l("s14", "LAYARD", "Kann sein.", "s15"),
      l("s15", "SETSUKO", "Ich bringe Brot mit.", "s16"),
      l("s16", "KORA", "Und ich hole jemanden ab."),
    ],
    {
      onEnd: (api) => {
        meldungNight(api);
        api.setFlag("act3SwitchedOff");
        api.setFlag("act3Broadcast");
        api.goTo("gartenSonntag");
      },
    },
  ),

  sonntagKorr: tree("sonntagKorr", [
    l("k1", "KORR", "Ich habe zwei Hocker zu viel hingestellt.", "k2"),
    l("k2", "LAYARD", "Vielleicht kommt noch jemand.", "k3"),
    l("k3", "KORR", "Darum sind es ja zwei zu viel.", undefined, {
      subtext: "Er sieht öfter zur Tür als zum Ofen.",
    }),
  ]),
  sonntagKora: tree("sonntagKora", [
    l("k1", "KORA", "Ich habe ihm gesagt, wer ich bin. Und was auf den Bändern war.", "k2"),
    l("k2", "LAYARD", "Und er?", "k3"),
    l("k3", "KORA", "Er hat gefragt, ob es weit ist."),
  ]),
  sonntagSetsuko: tree("sonntagSetsuko", [
    l("k1", "SETSUKO", "Ich zeige heute nichts, Herr Worag! Ich sitze nur da.", "k2"),
    l("k2", "SETSUKO", "Es ist furchtbar gefährlich.", undefined, { subtext: "Sie strahlt." }),
  ]),
  sonntagPhilippe: tree("sonntagPhilippe", [
    l("k1", "PHILIPPE", "Wand an Wand. Und ich habe ihm nie einen Kaffee gebracht.", "k2"),
    l("k2", "LAYARD", "Ich habe auch nicht geklopft.", "k3"),
    l("k3", "PHILIPPE", "Nein. — Möchten Sie einen? Er ist noch heiß."),
  ]),

  // Der Schluss. Wer ihn schließt, überspringt nur den Rest davon.
  sonntagEnde: tree(
    "sonntagEnde",
    [
      l("e1", "SYSTEM", "Draußen geht das Tor. Danach hört man keine Schritte.", "e2"),
      l(
        "e2",
        "SYSTEM",
        "Korr hat den Kopf gehoben. Er pfeift, ganz leise, und hört mitten in der Melodie auf. Da, wo er immer aufhört.",
        "e3",
      ),
      l("e3", "SYSTEM", "Am Tor pfeift jemand die zweite Hälfte.", "e4"),
      l("e4", "SYSTEM", "Layard hatte ihm heute früh nur Ort und Uhrzeit gesagt.", "e5", {
        hiddenWhen: ["gardenEnnisTold"],
      }),
      l(
        "e5",
        "SYSTEM",
        "Ennis kommt herein und lässt die Tür offen. Er stellt eine Brotdose auf den Tisch, zwischen die Becher.",
        "e5b",
      ),
      l("e5b", "SYSTEM", "Hinter der Tür sitzt Helka Vint. Ennis nickt ihr zu. Mehr nicht.", "e6", {
        requires: ["meldungHelkaWent"],
      }),
      l("e6", "SYSTEM", "Keiner von beiden sagt etwas. Sie haben ja gerade geredet.", "e7"),
      l("e7", "SYSTEM", "Layard zieht einen Hocker an den Ofen.", "e8"),
      l("e8", "LAYARD", "Wie geht es Ihnen?", "e9"),
      l("e9", "SYSTEM", "Der Nachbar denkt länger nach als sonst.", "e10"),
      l("e10", "NACHBAR", "Mir ist kalt.", "e11"),
      l("e11", "SYSTEM", "Korr freut sich so sehr, dass er vergisst, die Tür zuzumachen."),
    ],
    {
      onEnd: (api) => {
        api.setFlag("act3SundayOver");
        api.goTo("apartment");
        api.startCutscene("act3Ending5");
      },
    },
  ),
};
