import type { DialogChoice, DialogLine, DialogTree, GameApi, StoryFlag } from "../types";
import { noteClue, searching } from "./suche";
import { l, tree as plainTree } from "./zeilen";

/**
 * Akt III, freiwillig: „eine etage. eine stunde.“ (Zettel in Miras Zimmer).
 *
 * Mira will wissen, ob die Wand brummt oder sie selbst. Dafür muss auf
 * Korridor 46 alles aus sein, und fragen muss ein Nachbar, nicht die Wartung.
 * Die Dinge wandern von Tür zu Tür: Einkaufsnetz 4602 → 4604, Sicherungen
 * 4604 → 4605, und zuletzt geht die Frau aus 4602 selbst nach 4605. Was
 * danach noch läuft, steht hinter 4603 und zählt als Spur.
 */

/** Alles, was die Stunde setzt. „Zurück zum Freitagabend“ räumt es ab. */
export const QUIET_FLAGS: StoryFlag[] = [
  "act3QuietOffered",
  "act3QuietAsked",
  "act3QuietMet4602",
  "act3QuietMet4605",
  "act3QuietNetWanted",
  "act3QuietNetTaken",
  "act3QuietFridge",
  "act3QuietChess",
  "act3QuietTv",
  "act3QuietDone",
];

/** Steht die Stunde Stille gerade an? Abends in 4603 ist es dafür zu spät. */
export const quietOpen = (api: GameApi): boolean =>
  searching(api) &&
  api.hasFlag("act3BagDelivered") &&
  !api.hasFlag("act3StudioEntered") &&
  !api.hasFlag("act3QuietDone");

/** Ist Layard unterwegs, um die Nachbarn zu fragen? */
const asking = (api: GameApi): boolean => quietOpen(api) && api.hasFlag("act3QuietAsked");

/** Was auf dem Korridor noch läuft, solange Layard die Nachbarn fragt. */
export const stillRunning = (api: GameApi): string[] =>
  !asking(api) || api.hasFlag("act3QuietTv")
    ? []
    : [
        "in 4602 der Fernseher",
        ...(api.hasFlag("act3QuietFridge") ? [] : ["in 4604 der Kühlschrank"]),
        // Der Ventilator geht erst aus, wenn die beiden Könige da sind.
        "in 4605 der Ventilator",
      ];

/** Lässt Mira ihn in ihre Wohnung? */
export const miraFlatAccess = (api: GameApi): boolean =>
  api.hasFlag("miraTrustEarned") ||
  // Belege abgeliefert: Mira hat ihr Terminal freigegeben.
  api.hasFlag("miraTerminalUnlocked") ||
  api.hasFlag("miraFlatOpen") ||
  (api.hasFlag("phoneBroken") && !api.hasFlag("phoneRepaired"));

/** Mira selbst: ihre Bitte und die Stunde. `true`: abgefangen. */
export function quietMira(api: GameApi): boolean {
  if (!quietOpen(api)) return false;
  if (!api.hasFlag("act3QuietAsked")) {
    api.startDialog("stilleMira");
    return true;
  }
  if (api.hasFlag("act3QuietTv")) {
    api.startDialog("stilleStunde");
    return true;
  }
  return false;
}

/** Tür 4601. `true`: abgefangen. */
export function quietMiraDoor(api: GameApi): boolean {
  if (quietMira(api)) return true;
  if (!asking(api) || miraFlatAccess(api)) return false;
  api.showText([
    "Durch die Tür: „Es läuft noch was. Ich höre es doch.“",
    "4602 der Fernseher, 4604 der Kühlschrank, 4605 der Ventilator.",
  ]);
  return true;
}

/** Strang 46 läuft auf Anschlag: Akt I, bis jemand ihn abdreht. */
export const strang46Hot = (api: GameApi): boolean =>
  api.hasFlag("heatingStrang46Raised") && !api.hasFlag("act2Started");

export function door4602(api: GameApi) {
  if (api.hasFlag("act3QuietTv"))
    return api.showText([
      "Tür 4602. Kein Licht unter der Tür, kein Fernseher.",
      "Sie ist nicht zu Hause. Das kommt vor, wenn jemand ausgeht.",
    ]);
  if (asking(api)) return api.startDialog("stille4602");
  api.showText([
    "Tür 4602. Verschlossen. Hinter der Tür: ein Fernseher, Ton ganz leise, keine Stimme.",
  ]);
}

export function door4604(api: GameApi) {
  if (api.hasFlag("act3QuietFridge"))
    return api.showText([
      "Tür 4604. Roald pfeift. Sonst ist nichts zu hören.",
      "Die Butter hängt jetzt am Fenster, bei vier Grad.",
    ]);
  if (asking(api)) return api.startDialog("stille4604");
  if (strang46Hot(api))
    return api.showText([
      "Tür 4604. Dahinter läuft ein Kühlschrank auf voller Kraft, und jemand pfeift dazu.",
      "„Sommer!“, ruft eine Männerstimme. „Ich hab’s immer gesagt: Er kommt noch!“",
    ]);
  api.showText([
    "Tür 4604. Auf dem Schild steht nur „Roald“.",
    "Dahinter läuft ein Kühlschrank. Er klingt wie ein kleines Boot.",
  ]);
}

export function door4605(api: GameApi) {
  if (api.hasFlag("act3QuietTv"))
    return api.showText([
      "Tür 4605. Drei Stimmen. „Das Salz steht im Schach.“",
      "Layard klopft nicht. Sie haben zu tun.",
    ]);
  if (asking(api)) return api.startDialog("stille4605");
  if (strang46Hot(api))
    return api.showText([
      "Tür 4605. Der Ventilator läuft auf der höchsten Stufe.",
      "„Mein Springer schwitzt.“ — „Das ist ein Turm.“",
    ]);
  api.showText([
    "Tür 4605. Dahinter surrt ein Ventilator, im November.",
    "Zwei Stimmen: „B vier.“ — „Da steht schon meiner.“",
  ]);
}

/** Gegenstand auf eine Tür gezogen. `true`: abgefangen. */
export function combineQuiet(api: GameApi, item: string, target: string): boolean {
  if (!asking(api)) return false;
  if (item === "einkaufsnetz" && target === "door4604") {
    api.startDialog("stilleNetz");
    return true;
  }
  if (item === "sicherungen" && target === "door4605") {
    api.startDialog(api.hasFlag("act3QuietMet4605") ? "stilleSchach" : "stille4605");
    return true;
  }
  return false;
}

/** Hinter den Türen gibt es keinen freien Chat. */
const tree: typeof plainTree = (id, lines, rest = {}) =>
  plainTree(id, lines, { npcId: null, ...rest });

const say =
  (speaker: DialogLine["speaker"]) =>
  (id: string, text: string, next?: string, extra?: Partial<DialogLine>) =>
    l(id, speaker, text, next, extra);
const system = say("SYSTEM");
const layard = say("LAYARD");
const mira = say("MIRA");
const roald = say("ROALD");
const uschi = say("USCHI");
const harald = say("HARALD");
const frau = say("NACHBARIN");

const ask = (choicesFn: (api: GameApi) => DialogChoice[]): Partial<DialogLine> => ({
  end: undefined,
  choicesFn,
});

/** Miras Bitte hört Layard nur einmal ganz. */
const firstTime: Partial<DialogLine> = { hiddenWhen: ["act3QuietOffered"] };

/** Wo Layard in der stillen Stunde horchen kann. */
const listen = ask(() => [
  { text: "[ An Miras Wand horchen. ]", next: "h7" },
  { text: "[ Am Aufzug horchen. ]", next: "h8" },
  { text: "[ An Tür 4603 horchen. ]", next: "h9" },
]);

export const stilleDialogs: Record<string, DialogTree> = {
  stilleMira: tree(
    "stilleMira",
    [
      mira("q1", "Warte mal. Du bist doch einer, der Leute fragt.", "q2", firstTime),
      mira(
        "q2",
        "Ich bräuchte eine Stunde, in der auf der ganzen Etage nichts läuft. Dann wüsste ich, ob es die Wand ist oder ich.",
        "q3",
        {
          ...firstTime,
          choices: [
            { text: "Dann bitte sie doch, alles auszumachen.", next: "q4" },
            { text: "Dafür gibt es bestimmt einen Vordruck.", next: "q3" },
          ],
        },
      ),
      mira("q3", "Gibt es. Sechs Wochen, und danach hängt hier ein Aushang.", "q4", firstTime),
      mira(
        "q4",
        "Ich bin die Wartung. Wenn ich klopfe, ist es eine Anordnung. Dann machen sie es aus, weil sie müssen. Das zählt nicht.",
        "q5",
        firstTime,
      ),
      layard("q5", "Und wenn ich klopfe?", "q6", firstTime),
      mira("q6", "Dann will ein Nachbar etwas. Das hatten wir hier lange nicht.", "q6b", firstTime),
      system(
        "q6b",
        "In ihrem Zimmer hängt es an der Wand: „eine etage. eine stunde.“ Bisher war es ein Zettel.",
        "q0",
        { ...firstTime, requires: ["miraAtHomeMet"] },
      ),
      { ...mira("q0", "Und? Fragst du sie?", "q7"), requires: ["act3QuietOffered"] },
      mira(
        "q7",
        "4602, der Fernseher. 4604, Roalds Kühlschrank. 4605, der Ventilator. Das Flurlicht und meinen Kram mache ich.",
        undefined,
        ask((a) => [
          {
            text: "Ich frage sie.",
            action: (x) => x.setFlag("act3QuietAsked"),
            next: "q8",
          },
          ...(miraFlatAccess(a)
            ? [
                {
                  text: "[ Erst einmal zu ihr hineingehen. ]",
                  endsDialog: true,
                  action: (x: GameApi) => x.goTo("aptMira4601"),
                },
              ]
            : []),
          { text: "Heute nicht.", endsDialog: true },
        ]),
      ),
      mira("q8", "Sag nicht, dass es von mir kommt. Sag einfach: eine Stunde."),
    ],
    { onEnd: (api) => api.setFlag("act3QuietOffered") },
  ),

  /* ── 4602: der Fernseher ──────────────────────────────────────── */

  stille4602: tree(
    "stille4602",
    [
      system(
        "f1",
        "Die Tür geht so weit auf, wie die Kette reicht. Dahinter blaues Licht. Innen an der Klinke hängt ein Einkaufsnetz.",
        "f2",
        { hiddenWhen: ["act3QuietMet4602"] },
      ),
      layard("f2", "Könnten Sie den Fernseher ausmachen? Nur eine Stunde.", "f3", {
        hiddenWhen: ["act3QuietMet4602"],
      }),
      frau("f3", "Ich sehe gar nicht hin. Er läuft nur.", "f4", {
        hiddenWhen: ["act3QuietMet4602"],
      }),
      frau(
        "f4",
        "Wenn er aus ist, ist niemand mehr da. Den Ton brauche ich nicht. Es muss sich nur etwas bewegen.",
        undefined,
        ask((a) => [
          ...(a.hasFlag("act3QuietNetWanted") && !a.hasFlag("act3QuietNetTaken")
            ? [{ text: "Leihen Sie mir Ihr Einkaufsnetz?", next: "f5" }]
            : []),
          ...(a.hasFlag("act3QuietChess")
            ? [{ text: "In 4605 wird Schach gespielt. Es fehlen zwei Könige.", next: "f7" }]
            : []),
          { text: "[ Sie nicht weiter stören. ]", endsDialog: true },
        ]),
      ),
      frau(
        "f5",
        "Das? Nehmen Sie es ruhig. Ich gehe ja nicht hinaus.",
        undefined,
        ask(() => [
          {
            text: "[ Das Netz nehmen. ]",
            endsDialog: true,
            action: (a) => {
              a.setFlag("act3QuietNetTaken");
              a.addItem({
                id: "einkaufsnetz",
                name: "Einkaufsnetz",
                description:
                  "Ein grünes Einkaufsnetz aus der Wohnung 4602. Leer passt es in eine Hand. Es war lange nicht mehr einkaufen.",
              });
            },
          },
        ]),
      ),
      frau("f7", "Zwei Könige.", "f8", { subtext: "Sie überlegt es sich wirklich." }),
      frau("f8", "Ich habe Salz und Pfeffer. Einer hell, einer dunkel.", "f9"),
      frau(
        "f9",
        "Aber aus der Hand gebe ich sie nicht. Die waren zur Hochzeit. — Wie weit ist das denn?",
        undefined,
        ask(() => [
          {
            text: "Schräg gegenüber. Ich gehe mit.",
            action: (a) => a.setFlag("act3QuietTv"),
            next: "f10",
          },
        ]),
      ),
      system(
        "f10",
        "Sie schaltet den Fernseher aus und wartet, bis auch der kleine Punkt in der Mitte weg ist. Für die paar Schritte zieht sie einen Mantel an.",
        "f11",
      ),
      system(
        "f11",
        "Hinter 4605 geht der Ventilator aus. Harald sagt „Schach“, obwohl noch niemand gezogen hat.",
      ),
    ],
    { onEnd: (api) => api.setFlag("act3QuietMet4602") },
  ),

  /* ── 4604: der Kühlschrank ────────────────────────────────────── */

  stille4604: tree(
    "stille4604",
    [
      roald("r1", "Herein, herein! Ach, Sie wollen gar nicht herein. Auch gut. Roald!", "r2", {
        hiddenWhen: ["act3QuietNetWanted"],
        subtext: "Er grüßt so laut, dass es bis zum Aufzug reicht.",
      }),
      layard("r2", "Können Sie Ihren Kühlschrank ausmachen? Eine Stunde lang.", "r3", {
        hiddenWhen: ["act3QuietNetWanted"],
      }),
      roald("r3", "Der läuft seit 1961. Ich weiß nicht, ob er das kann, aus sein.", "r4", {
        hiddenWhen: ["act3QuietNetWanted"],
      }),
      roald(
        "r4",
        "Da liegen Butter und Fisch drin. Draußen sind vier Grad, da halten die sich genauso. Ich müsste sie nur ans Fenster hängen können. In einem Netz. So einem Einkaufsnetz, wissen Sie noch?",
        undefined,
        ask((a) => [
          ...(a.hasItem("einkaufsnetz")
            ? [{ text: "[ Ihm das Einkaufsnetz geben. ]", nextDialog: "stilleNetz" }]
            : []),
          { text: "Nehmen Sie doch eine Tüte.", next: "r5" },
          { text: "Ich höre mich um.", endsDialog: true },
        ]),
      ),
      roald("r5", "Die knistert im Wind. Und dann ist es ja wieder nicht still.", "r4"),
    ],
    { onEnd: (api) => api.setFlag("act3QuietNetWanted") },
  ),

  stilleNetz: tree(
    "stilleNetz",
    [
      roald("n1", "Ein Netz! Dass es die noch gibt.", "n2"),
      system(
        "n2",
        "Butter, Fisch, eine halbe Zitrone. Er hängt alles vors Fenster und zieht den Stecker. Das kleine Boot legt an.",
        "n3",
      ),
      roald(
        "n3",
        "Hören Sie das? Ich auch nicht! — Moment. Mit leeren Händen geht hier keiner.",
        "n4",
      ),
      roald(
        "n4",
        "Sicherungen. Alle durchgebrannt. Mein Bruder war hier Elektriker, der hat keine einzige weggeworfen. Jede davon hat mal auf jemanden aufgepasst, hat er gesagt.",
        "n5",
      ),
      layard("n5", "Die kann ich nicht annehmen.", "n6"),
      roald("n6", "Doch. Bei mir stehen sie nur herum. Lassen Sie sie woanders herumstehen."),
    ],
    {
      onEnd: (api) => {
        if (api.hasFlag("act3QuietFridge")) return;
        api.setFlag("act3QuietFridge");
        api.removeItem("einkaufsnetz");
        api.addItem({
          id: "sicherungen",
          name: "Kiste mit Sicherungen",
          description:
            "Eine Zigarrenkiste voll alter Schraubsicherungen aus Porzellan, alle durchgebrannt. Die eine Hälfte weiß, die andere braun, große und kleine. Unten breit, oben ein Köpfchen: Sie stehen von allein.",
        });
      },
    },
  ),

  /* ── 4605: der Ventilator ─────────────────────────────────────── */

  stille4605: tree(
    "stille4605",
    [
      uschi("u1", "Ja.", "u2", {
        hiddenWhen: ["act3QuietMet4605"],
        subtext: "Sie sagt es, bevor er etwas gefragt hat.",
      }),
      layard("u2", "Können Sie den Ventilator ausmachen? Eine Stunde.", "u3", {
        hiddenWhen: ["act3QuietMet4605"],
      }),
      uschi(
        "u3",
        "Im November, ich weiß. Aber es ist so warm hier oben. Und die Heizung ist kalt, die habe ich angefasst.",
        "u4",
        { hiddenWhen: ["act3QuietMet4605"] },
      ),
      system(
        "u4",
        "Hinter ihr sitzt ein Mann vor einem Schachbrett. Es steht nichts darauf. Er denkt nach.",
        "u5",
        { hiddenWhen: ["act3QuietMet4605"] },
      ),
      harald("u5", "Die Figuren hat jemand mitgenommen. Wir müssen uns alles merken.", "u5b", {
        hiddenWhen: ["act3QuietMet4605", "act3QuietChess"],
      }),
      {
        ...harald("u5b", "Zwei Könige. Dann machen wir ihn aus.", "u6"),
        requires: ["act3QuietChess"],
      },
      uschi(
        "u6",
        "Dafür braucht man einen kühlen Kopf. Mit Figuren ginge es auch ohne Ventilator.",
        "u6b",
        { hiddenWhen: ["act3QuietChess"] },
      ),
      harald("u6b", "Ihr Turm steht falsch.", undefined, {
        ...ask((a) => [
          ...(a.hasItem("sicherungen")
            ? [
                {
                  text: "[ Eine Sicherung auf das Brett stellen. ]",
                  nextDialog: "stilleSchach",
                },
              ]
            : []),
          ...(a.hasFlag("act3QuietChess") ? [] : [{ text: "Nehmen Sie doch Knöpfe.", next: "u7" }]),
          { text: "[ Die beiden weiterspielen lassen. ]", endsDialog: true },
        ]),
        subtext: "„Der steht da seit Dienstag“, sagt sie.",
      }),
      harald("u7", "Knöpfe fallen nicht um. Und einer muss am Ende umfallen.", "u6b"),
    ],
    { onEnd: (api) => api.setFlag("act3QuietMet4605") },
  ),

  stilleSchach: tree(
    "stilleSchach",
    [
      system(
        "s1",
        "Layard stellt eine Sicherung auf das Brett. Sie bleibt stehen. Er stellt die nächste daneben.",
        "s2",
      ),
      harald("s2", "Die kleinen sind die Bauern.", "s3"),
      uschi("s3", "Weiß und Braun. Das ist ja schöner als vorher!", "s4"),
      harald("s4", "Nur die Könige fehlen. Die hier sehen alle gleich wichtig aus.", "s5"),
      uschi("s5", "Ohne König kann keiner verlieren. Dann hört es nie auf.", "s6"),
      harald("s6", "Zwei Könige, einer hell, einer dunkel. Dann machen wir den Ventilator aus."),
    ],
    {
      onEnd: (api) => {
        api.removeItem("sicherungen");
        api.setFlag("act3QuietChess");
      },
    },
  ),

  /* ── Die Stunde ───────────────────────────────────────────────── */

  stilleStunde: tree(
    "stilleStunde",
    [
      mira(
        "h1",
        "Roalds Kühlschrank ist aus. Und die Frau aus 4602 ist an mir vorbeigegangen. Im Mantel. Ich habe sie noch nie gesehen.",
        "h2",
      ),
      layard("h2", "Sie spielt Schach. Eine Stunde, habe ich gesagt.", "h3"),
      system(
        "h3",
        "Mira zieht drinnen drei Stecker. Dann öffnet sie den Kasten im Flur. Die Röhren gehen aus, eine nach der anderen, bis ganz nach hinten.",
        "h4",
      ),
      system(
        "h4",
        "Zuerst ist es schlimm. Man hört den Regen, dann die eigenen Schuhe. Dann lacht in 4605 jemand.",
        "h5",
      ),
      mira("h5", "Wir sterben nicht.", "h6", {
        subtext: "Sie flüstert es, als hätte sie es vorher nicht sicher gewusst.",
      }),
      system(
        "h6",
        "Nach einer Weile ist alles still, was still sein kann. Etwas bleibt übrig.",
        undefined,
        listen,
      ),
      system(
        "h7",
        "Miras Wand brummt. Aber nur die eine, und zum Zimmer hin wird es schwächer. Von hier kommt es nicht.",
        undefined,
        listen,
      ),
      system(
        "h8",
        "Der Aufzug steht. So still war es hier vermutlich zuletzt bei der Einweihung.",
        undefined,
        listen,
      ),
      system(
        "h9",
        "Das Türblatt ist warm. Dahinter brummt es, tief und gleichmäßig, und etwas dreht sich. Wenn es stehen bleibt, läuft daneben etwas anderes an.",
        "h10",
      ),
      mira("h10", "Der Hausschwamm hat Strom.", "h11"),
      layard("h11", "Meldest du es?", "h12"),
      mira("h12", "Nicht am Samstag. Ich wollte wissen, ob ich es bin. Ich bin es nicht.", "h13"),
      system(
        "h13",
        "Irgendwann macht sie das Licht wieder an. Niemand hat auf die Uhr gesehen. Es war länger als eine Stunde.",
      ),
    ],
    {
      onEnd: (api) => {
        api.setFlag("act3QuietDone");
        const note = noteClue(api, "act3ClueQuiet");
        if (note.length) api.showText(note);
      },
    },
  ),
};
