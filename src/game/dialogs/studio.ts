import type { DialogChoice, DialogLine, DialogTree, GameApi, StoryFlag } from "../types";
import { evidenceGiven, evidenceResult } from "./bericht";
import { l, tree as plainTree } from "./zeilen";

/**
 * Akt III, Etappe 3: das Studio in 4603 (docs/AKT_III_PLAN.md, Abschnitt 5 und 6).
 *
 * Drei Menschen lassen sich überzeugen, jeder durch eine Sache: Kora durch den
 * Takt des Nachbarn auf ihrem eigenen Bandplan, Torben durch sein Siegel, Setsuko durch ihren eigenen Satz. Gero
 * und Vera bleiben dabei. Falsche Antworten kosten nichts, und Layard kann
 * jederzeit gehen und wiederkommen.
 *
 * Danach entscheidet Entscheidung A: Sind die Beweise abgegeben, klopft es.
 * Sind sie es nicht, bleibt Layard das Wandtelefon (Ende 3) oder nicht (Ende 2).
 */

const CONVINCED: StoryFlag[] = ["act3KoraConvinced", "act3TorbenConvinced", "act3SetsukoConvinced"];

/** Alles, was der Abend setzt. „Ab Freitagabend neu spielen“ räumt es ab. */
export const STUDIO_FLAGS: StoryFlag[] = [
  "act3StudioEntered",
  "act3GroupWarned",
  "act3GroupMeasured",
  "act3MetKora",
  "act3KoraAskedRate",
  "act3MetTorben",
  "act3MetGero",
  "act3MetVera",
  ...CONVINCED,
  "act3Called",
  "act3Knock",
  "act3SwitchedOff",
  "act3Arrested",
  "act3ElsnerLine",
  "act3Broadcast",
  "act3SundayOver",
];

export const allConvinced = (api: GameApi): boolean => CONVINCED.every((f) => api.hasFlag(f));

/** Ende 5: Es ist Sonntag, und Layard sitzt in der Laube. */
export const gardenSunday = (api: GameApi): boolean =>
  api.hasFlag("act3Broadcast") && !api.hasFlag("act3SundayOver");

/** Ende 2, 3 oder 5 ist erreicht, in 4603 ist niemand mehr. */
export const studioOver = (api: GameApi): boolean =>
  api.hasFlag("act3SwitchedOff") || api.hasFlag("act3Arrested");

/** Tür 4603, sobald Setsuko ihm öffnen will. */
export function studioDoor(api: GameApi) {
  if (api.hasFlag("act3Broadcast"))
    return api.showText([
      "Tür 4603. Dahinter läuft nichts mehr.",
      "Auf 104,6 hat zuletzt jemand seinen Namen gesagt. Es war seiner.",
    ]);
  if (api.hasFlag("act3SwitchedOff"))
    return api.showText([
      "Tür 4603. Dahinter läuft nichts mehr. Jemand schraubt, jemand kehrt.",
      "Layard war nicht hier.",
    ]);
  if (api.hasFlag("act3Arrested"))
    return api.showText([
      "Tür 4603. Ein neues Siegel, größer als das alte. Stempel, Unterschrift, Datum.",
      "Diesmal ist auch die Vorgangsnummer ausgefüllt.",
    ]);
  if (api.hasFlag("act3StudioEntered")) return api.goTo("studio4603");
  api.startDialog("studioTuer");
}

/**
 * Wen Layard auch anspricht: Was ansteht, geht vor. So bleibt der Abend auch
 * dann spielbar, wenn jemand einen Dialog mittendrin schließt.
 */
export function studioTalk(api: GameApi, dialog: string) {
  if (api.hasFlag("act3Called") || api.hasFlag("act3Knock")) dialog = "studioKlopfen";
  else if (allConvinced(api)) dialog = "studioAbstimmung";
  api.startDialog(dialog);
}

export function studioPhone(api: GameApi) {
  if (api.hasFlag("act3Called") || api.hasFlag("act3Knock"))
    return api.startDialog("studioKlopfen");
  if (evidenceGiven(api))
    return api.showText([
      "Layard nimmt ab. Ein Freizeichen, sauber wie im Amt.",
      "Er müsste nur wählen. Aber was man dort wissen wollte, liegt seit gestern dort.",
      "Er hängt wieder ein.",
    ]);
  api.startDialog("studioTelefon");
}

/** Koras vier Bänder, alle aus derselben Nacht. Sekunden je Atemzug-Hälfte. */
const TAPES = [
  { name: "Band 1", since: "19. September", seconds: 2 },
  { name: "Band 2", since: "3. Oktober", seconds: 3 },
  { name: "Band 3", since: "17. Oktober", seconds: 4 },
  { name: "Band 4", since: "31. Oktober", seconds: 5 },
];
/** So oft hat der Nachbar geklopft, einmal je Ein und einmal je Aus. */
const KNOCKS = 12;

/** Die Zahl steht im Bericht von Philippe und im Blatt in der Schublade in 1536. */
const knowsKnocks = (api: GameApi) =>
  api.hasFlag("act3KnockCounted") || api.hasItem("paramedicsReport");

/** Bandplan auf der Pappe hinter Kora. */
export function studioPlan(api: GameApi) {
  api.showText([
    "Mit Bleistift auf der Pappe: „Bandplan, in Sekunden. Alles aus derselben Nacht.“",
    ...TAPES.map((t) => `${t.name}, ab ${t.since}: ein ${t.seconds}, aus ${t.seconds}.`),
    "Darunter: „Jedes Mal langsamer. Dann schlafen sie leichter ein.“",
    ...(knowsKnocks(api) && !api.hasFlag("act3KoraConvinced")
      ? [
          "Layard hält das Blatt der Sanitäter in Gedanken daneben: zwölf Schläge in der Minute, einer beim Einatmen, einer beim Ausatmen.",
        ]
      : []),
  ]);
}

/** Bericht der Sanitäter auf den Bandplan oder auf Kora gezogen. `true`: abgefangen. */
export function combineStudio(api: GameApi, item: string, target: string): boolean {
  if (item !== "paramedicsReport") return false;
  if (target === "plan4603") studioPlan(api);
  else if (target === "kora4603") studioTalk(api, "studioKora");
  else return false;
  return true;
}

/** In 4603 reden mehrere durcheinander, da gibt es keinen freien Chat. */
const tree: typeof plainTree = (id, lines, rest = {}) =>
  plainTree(id, lines, { npcId: null, ...rest });

/** Man stellt sich nur einmal vor. Ist der Dritte überzeugt, wird abgestimmt. */
const met = (flag?: StoryFlag) => (api: GameApi) => {
  if (flag) api.setFlag(flag);
  if (allConvinced(api)) api.startDialog("studioAbstimmung");
};

const ask = (choices: DialogChoice[]): Partial<DialogLine> => ({ end: undefined, choices });
const askedRate = (api: GameApi) => api.setFlag("act3KoraAskedRate");
const askFn = (choicesFn: (api: GameApi) => DialogChoice[]): Partial<DialogLine> => ({
  end: undefined,
  choicesFn,
});

/** Auf welches Band hat er geantwortet? Falsch raten kostet nichts. */
const whichTape = ask([
  ...TAPES.map((t) => ({
    text: `Auf ${t.name}: ein ${t.seconds}, aus ${t.seconds}.`,
    next: 60 / t.seconds === KNOCKS ? "n5e" : "n5d",
  })),
  { text: "[ Erst noch einmal nachsehen. ]", endsDialog: true },
]);

export const studioDialogs: Record<string, DialogTree> = {
  studioTuer: tree("studioTuer", [
    l(
      "t1",
      "SYSTEM",
      "Tür 4603. Heute Abend macht ihm Setsuko auf. Bis dahin kann er noch jemanden besuchen.",
      undefined,
      ask([
        {
          text: "[ Warten, bis es Abend ist, und hineingehen. ]",
          action: (a) => {
            a.setFlag("act3StudioEntered");
            a.goTo("studio4603");
          },
          nextDialog: "studioAnkunft",
        },
        { text: "[ Noch nicht. ]", endsDialog: true },
      ]),
    ),
  ]),

  studioAnkunft: tree(
    "studioAnkunft",
    [
      l(
        "a1",
        "SYSTEM",
        "Kurz nach acht. Am Türrahmen klebt das Siegel, das Feld für die Vorgangsnummer ist leer. Die Tür geht auf, bevor Layard sie berührt.",
        "a2",
      ),
      l("a2", "SETSUKO", "Kommen Sie, schnell. Und leise, nebenan schläft jemand schlecht.", "a3"),
      l(
        "a3",
        "SYSTEM",
        "Ein Zimmer, so groß wie seines. Eierpappe an den Wänden, zwei Bandmaschinen, ein Verstärker, so hoch wie ein Mensch. Fünf Becher, ein angeschnittenes Brot. Es ist sehr warm.",
        "a4",
      ),
      l("a4", "GERO", "Wer ist das?", "a5"),
      l("a5", "SETSUKO", "Herr Worag, aus dem Haus. Er hat uns gefunden, und er ist allein.", "a6"),
      l("a6", "TORBEN", "Guten Abend. Danke, dass Sie nicht geklopft haben.", "a7"),
      l(
        "a7",
        "TORBEN",
        "Seit gestern Abend läuft eine Anfrage durch die Häuser. Ihr Name steht oben rechts. Entschuldigen Sie, dass ich das weiß.",
        "a8",
        {
          requires: ["act3GroupWarned"],
          subtext: "Hinter seinem Stuhl stehen Kartons. Sie sind schon gepackt.",
        },
      ),
      l(
        "a8",
        "TORBEN",
        "Im Umlauf steht eine Nachmessung, Mitte Januar. Nordwest, bis zu fünfhundert Meter. Das sind wir.",
        "a9",
        { requires: ["act3GroupMeasured"] },
      ),
      l("a9", "GERO", "Da hat einer sauber gemessen.", "a10", {
        requires: ["act3GroupMeasured"],
        subtext: "Es klingt fast wie ein Lob.",
      }),
      l("a10", "VERA", "Dann soll er sagen, was er will.", "a11"),
      l("a11", "LAYARD", "Dass Sie abschalten.", "a12"),
      l(
        "a12",
        "SYSTEM",
        "Keiner lacht. Gero dreht an einem Regler, der nicht gedreht werden muss.",
        "a13",
      ),
      l("a13", "KORA", "Nehmen Sie sich erst mal Brot.", "a14"),
      l(
        "a14",
        "SETSUKO",
        "Reden Sie mit jedem einzeln. Alle zusammen haben wir immer recht.",
        undefined,
        { subtext: "Sie sagt es leise, und sie sagt „wir“." },
      ),
    ],
    {
      onStart: (api) => {
        const known = evidenceResult(api);
        if (known === "person") api.setFlag("act3GroupWarned");
        if (known === "place") api.setFlag("act3GroupMeasured");
      },
    },
  ),

  /* ── Drei, die sich überzeugen lassen ─────────────────────────── */

  studioKora: tree(
    "studioKora",
    [
      l("kd", "KORA", "Ein, aus. Ich höre es jetzt die ganze Zeit.", "k0", {
        requires: ["act3KoraConvinced"],
        end: true,
        subtext: "Sie sieht auf die Spule, die nicht mehr läuft.",
      }),
      l(
        "k0",
        "KORA",
        "Lindt, Kora Lindt. Ich stelle die Bänder zusammen. Früher habe ich das für den Schulfunk gemacht. Vogelstimmen, zweite Klasse.",
        "k1",
        { hiddenWhen: ["act3MetKora"] },
      ),
      l(
        "k1",
        "KORA",
        "Das hier ist schwerer. Es muss klingen, als wäre jemand da.",
        undefined,
        askFn((a) => [
          ...(a.hasFlag("act3VisitedNeighbor")
            ? [
                !a.hasFlag("act3KoraAskedRate")
                  ? { text: "In 2615 hat jemand geantwortet.", next: "n1" }
                  : knowsKnocks(a)
                    ? { text: "Der Mann aus 2615: Ich habe die Zahl.", next: "n5b" }
                    : { text: "Noch einmal zu dem Mann aus 2615.", next: "n5" },
              ]
            : [{ text: "In 2615 ist einer zusammengebrochen.", next: "v1" }]),
          { text: "Woher kommt der Takt auf den Bändern?", next: "k2" },
          { text: "Es tut den Leuten weh.", next: "k4" },
          { text: "[ Sie weiterarbeiten lassen. ]", endsDialog: true },
        ]),
      ),
      l(
        "k2",
        "KORA",
        "Von mir. Ich konnte nicht schlafen und habe mich eine Nacht lang aufgenommen. Gero hat alles weggeschnitten, was Stimme war. Geblieben ist der Atem.",
        "k3",
      ),
      l(
        "k3",
        "KORA",
        "Wenn einer nachts wach liegt, dachte ich, ist dann wenigstens noch jemand wach.",
        "k1",
      ),
      l(
        "k4",
        "KORA",
        "Mir auch, am Anfang. Danach ist es, als hätte jemand ein Fenster aufgemacht. Kennen Sie das nicht?",
        "k5",
      ),
      l("k5", "LAYARD", "Ich höre es jeden Abend. Es ist das Einzige, was durchkommt.", "k5b"),
      // Akt I, am Radio: „Wer auch immer dieses Gefühl sendet, er sollte diese Person treffen.“
      l(
        "k5b",
        "SYSTEM",
        "Am Donnerstag wollte er den Menschen treffen, der da sendet. Er hatte jemanden erwartet, der um etwas sehr Großes trauert.",
        "k6",
      ),
      l("k6", "SYSTEM", "Sie nickt, als wäre das ein Argument. Für sie ist es eines.", "k1"),

      // Ohne Besuch in 1536 fehlt Layard das, was Kora überzeugt.
      l("v1", "KORA", "Das habe ich gehört. Haben Sie mit ihm gesprochen?", "v2"),
      l("v2", "LAYARD", "Nein. Er liegt drüben in E71. Dr. Okwu in 1532 weiß, in welchem Zimmer.", "v3"),
      l("v3", "KORA", "Dann wissen Sie auch nicht, was er gehört hat.", "k1", {
        subtext: "Es ist kein Vorwurf. Sie würde es gern wissen.",
      }),

      l("n1", "KORA", "Was heißt geantwortet?", "n2"),
      l(
        "n2",
        "LAYARD",
        "Er hat an die Wand geklopft, tagelang, immer gleich schnell. Er dachte, da atmet jemand. Er wollte ihn wissen lassen, dass er ihn hört.",
        "n3",
      ),
      l("n3", "KORA", "Und wer ist hingegangen?", "n4"),
      l("n4", "LAYARD", "Niemand. Nach vier Tagen die Sanitäter.", "n5"),
      l(
        "n5",
        "KORA",
        "Wie schnell hat er geklopft?",
        undefined,
        askFn((a) => [
          ...(knowsKnocks(a)
            ? [{ text: "Die Sanitäter haben mitgezählt.", action: askedRate, next: "n5b" }]
            : []),
          {
            text: "Gleichmäßig. Genauer weiß ich es nicht.",
            action: askedRate,
            next: "n5a",
          },
        ]),
      ),
      l(
        "n5a",
        "KORA",
        "Gleichmäßig klopft die Heizung auch. Ich will nicht, dass es die Heizung war. — Jemand muss doch mitgezählt haben.",
        "k1",
      ),
      l(
        "n5b",
        "LAYARD",
        "Zwölf Schläge in der Minute. Einer beim Einatmen, einer beim Ausatmen.",
        "n5c",
      ),
      l("n5c", "KORA", "Ich habe vier Bänder. Auf welches?", undefined, {
        ...whichTape,
        subtext: "Der Bandplan hängt hinter ihr an der Wand.",
      }),
      l(
        "n5d",
        "SYSTEM",
        "Sie legt es ein, er klopft dazu. Nach dem dritten Schlag sind sie auseinander.",
        undefined,
        whichTape,
      ),
      l("n5e", "KORA", "Das vierte. Das läuft seit einer Woche.", "n6", {
        subtext: "Sie rechnet nach. Es stimmt auch beim zweiten Mal.",
      }),
      l("n6", "SYSTEM", "Layard klopft es ihr vor, mit zwei Fingern auf die Tischkante.", "n7"),
      l(
        "n7",
        "SYSTEM",
        "Nach einer Weile merkt er, dass sie im selben Takt atmet. Dann merkt sie es auch.",
        "n8",
      ),
      l("n8", "KORA", "Ich wollte, dass jemand da ist. Und dann war keiner da.", "n9"),
      l("n9", "KORA", "Wo liegt er?", "n10"),
      l("n10", "LAYARD", "Drüben in E71, Zimmer 1536. Besuch ist erlaubt.", undefined, {
        end: undefined,
        choices: [
          {
            text: "[ Sie einen Moment in Ruhe lassen. ]",
            action: (a) => a.setFlag("act3KoraConvinced"),
            next: "n11",
          },
        ],
      }),
      l("n11", "SYSTEM", "Sie legt die Hand auf die Spule. Das Band schleift, dann steht es."),
    ],
    { onEnd: met("act3MetKora") },
  ),

  studioTorben: tree(
    "studioTorben",
    [
      l("td", "TORBEN", "Vorgang anlegen, Befund eintragen, aufheben. Drei Schritte.", "t0", {
        requires: ["act3TorbenConvinced"],
        end: true,
        subtext: "Er zählt sie an den Fingern ab, schon zum zweiten Mal.",
      }),
      l("t0", "TORBEN", "Heise, Liegenschaften. Danke, dass Sie sich die Zeit nehmen.", "t1", {
        hiddenWhen: ["act3MetTorben"],
      }),
      l(
        "t2",
        "TORBEN",
        "Kora und ich haben im selben Chor gesungen. Den gibt es nicht mehr, es fehlte ein Raum. Ich verwalte vierzig leere Wohnungen, Herr Worag, und ich durfte keine aufschließen.",
        "t3",
      ),
      l(
        "t3",
        "TORBEN",
        "Diese habe ich aufgeschlossen. Es war ganz leicht. Danach musste ich mich setzen.",
        "t1",
      ),
      l(
        "t4",
        "TORBEN",
        "Ich gehe jede Woche zum Hausmeister und frage. Es hat sich nie jemand beschwert. Ich weiß nicht, ob mich das beruhigt.",
        "t4b",
        { hiddenWhen: ["bodo2615Told"] },
      ),
      // Nach dem Gespräch über 2615 (bodo2615.ts).
      l(
        "t4b",
        "TORBEN",
        "Ich gehe jede Woche zum Hausmeister und frage. Gestern hat sich zum ersten Mal jemand beschwert. Er selbst.",
        "t1",
        { requires: ["bodo2615Told"] },
      ),
      l(
        "t1",
        "SYSTEM",
        "Er rückt den Kugelschreiber in der Brusttasche gerade.",
        undefined,
        ask([
          { text: "Auf Ihrem Siegel fehlt die Vorgangsnummer.", next: "s1" },
          { text: "Wie sind Sie hierhergeraten?", next: "t2" },
          { text: "Hat sich nie jemand beschwert?", next: "t4" },
          { text: "[ Ihn sitzen lassen. ]", endsDialog: true },
        ]),
      ),
      l("s1", "TORBEN", "Ja.", "s2", {
        subtext: "Er sagt es sofort, wie jemand, der seit Wochen auf die Frage wartet.",
      }),
      l(
        "s2",
        "TORBEN",
        "Ich konnte keine eintragen. Eine Nummer ohne Vorgang wäre gelogen. Ein leeres Feld ist nur unvollständig.",
        "s3",
      ),
      l(
        "s3",
        "LAYARD",
        "Irgendwann schlägt es jemand nach. Dann gibt es das Siegel nicht, aber Ihre Unterschrift.",
        "s4",
      ),
      l(
        "s4",
        "TORBEN",
        "Montags liegt die Liste aller Siegel auf meinem Tisch. Ich lese sie jedes Mal bis zum Ende. Als könnte es von allein hineingekommen sein.",
        undefined,
        ask([
          { text: "Sie können es selbst aufheben. Befund: kein Schwamm.", next: "s5" },
          { text: "Dann tragen Sie doch irgendeine Nummer ein.", next: "s4b" },
        ]),
      ),
      l("s4b", "TORBEN", "Irgendeine.", "s4c", {
        subtext: "Er wiederholt es wie ein Wort aus einer Sprache, die er nicht gelernt hat.",
      }),
      l("s4c", "LAYARD", "Oder Sie heben es auf. Befund: kein Schwamm.", "s5"),
      l("s5", "TORBEN", "Das stimmt ja sogar.", "s6"),
      l(
        "s6",
        "TORBEN",
        "Dafür müsste die Wohnung leer sein. Geräumt und gestrichen. Dann könnte ich sie freigeben, mit Nummer und Datum.",
        undefined,
        ask([
          {
            text: "Dann machen Sie das.",
            action: (a) => a.setFlag("act3TorbenConvinced"),
            next: "s7",
          },
        ]),
      ),
      l("s7", "TORBEN", "Danke. Wirklich. Danke."),
    ],
    { onEnd: met("act3MetTorben") },
  ),

  studioSetsuko: tree(
    "studioSetsuko",
    [
      l("sd", "SETSUKO", "Ich habe die Schleifen gebunden. An jedes einzelne.", "u1", {
        requires: ["act3SetsukoConvinced"],
        end: true,
        subtext: "Sie sieht nicht auf.",
      }),
      l(
        "u1",
        "SETSUKO",
        "Na? So viel Gefühl in einem Zimmer, und keiner musste dafür einen Vordruck ausfüllen!",
        undefined,
        askFn((a) => [
          ...(a.hasFlag("setsukoToldRuestung")
            ? [{ text: "„Zu einem Menschen, der Nein sagen kann.“ Das ist von Ihnen.", next: "w1" }]
            : []),
          { text: "Warum steht nicht dabei, was das Radio macht?", next: "u2" },
          { text: "Wer hat hier das Sagen?", next: "u4" },
          { text: "[ Sich weiter umsehen. ]", endsDialog: true },
        ]),
      ),
      l("u2", "SETSUKO", "Dann nimmt es ja keiner mit! Ein Geschenk erklärt man nicht.", "u3"),
      l(
        "u3",
        "SETSUKO",
        "Gefährlich leben, Herr Worag. Nicht rücksichtslos, das ist etwas anderes. Man sagt, was man empfindet, laut, zu einem Menschen, der Nein sagen kann.",
        undefined,
        ask([
          {
            text: "Der Nein sagen kann.",
            action: (a) => a.setFlag("setsukoToldRuestung"),
            next: "w1",
          },
          {
            text: "[ Es sich merken. ]",
            action: (a) => a.setFlag("setsukoToldRuestung"),
            next: "u1",
          },
        ]),
      ),
      l(
        "u4",
        "SETSUKO",
        "Niemand! Das ist ja das Schöne. — Also Gero. Und Vera, wenn Gero schläft.",
        "u1",
      ),
      l("w1", "SETSUKO", "Ja. Ohne das Nein gilt es nicht.", "w2"),
      l(
        "w2",
        "LAYARD",
        "An den Radios hing ein Zettel. „Für schlaflose Nächte.“ Wozu hätte da einer Nein sagen sollen?",
        "w3",
      ),
      l("w3", "SYSTEM", "Sie sieht auf ihre Hände. Unter den Nägeln ist Rot.", "w4"),
      l(
        "w4",
        "SETSUKO",
        "Ich stelle mich vor die Leute, und sie können gehen. Manche gehen. Das ist der ganze Witz daran, dass sie gehen können.",
        "w5",
      ),
      l("w5", "LAYARD", "Von denen auf der Liste konnte keiner gehen.", "w6", {
        requires: ["act3OkwuList"],
      }),
      l("w6", "SETSUKO", "Und Hanne habe ich gesagt, es wären Werkzeuge.", "w7", {
        requires: ["act3HanneTold"],
      }),
      l(
        "w7",
        "SETSUKO",
        "Dann war es gar nicht gefährlich. Dann war es nur rücksichtslos.",
        undefined,
        ask([
          {
            text: "[ Ihr nicht widersprechen. ]",
            action: (a) => a.setFlag("act3SetsukoConvinced"),
            next: "w8",
          },
        ]),
      ),
      l("w8", "SYSTEM", "Zum ersten Mal, seit er sie kennt, sagt sie danach nichts."),
    ],
    { onEnd: met() },
  ),

  /* ── Zwei, die sich nicht überzeugen lassen ───────────────────── */

  studioGero: tree(
    "studioGero",
    [
      l(
        "g1",
        "GERO",
        "Malchow. Zwanzig Jahre Sendetechnik. Dann haben sie den Sender zugemacht und mir eine Uhr geschenkt.",
        "g2",
        { hiddenWhen: ["act3MetGero"] },
      ),
      l(
        "g2",
        "SYSTEM",
        "Er stellt sich so, dass Layard nicht an den Verstärker kommt.",
        undefined,
        askFn((a) => [
          { text: "Was senden Sie genau?", next: "g3" },
          ...(a.hasFlag("act3OkwuList")
            ? [{ text: "Einunddreißig Leute seit September. Vorher zwei.", next: "g6" }]
            : []),
          { text: "Was passiert, wenn man den Stecker zieht?", next: "g9" },
          { text: "[ Ihn in Ruhe lassen. ]", endsDialog: true },
        ]),
      ),
      l(
        "g3",
        "GERO",
        "Das kleine Gerät da oben macht die Pulse, die Bänder geben den Takt vor, und ich sorge dafür, dass es ankommt. Gemessen habe ich es auch. Da ist nichts drin, was einen Menschen umwirft.",
        "g4",
      ),
      l("g4", "LAYARD", "Elsner sagt: leise, und nur eine halbe Stunde.", "g5", {
        requires: ["elsnerCalled"],
      }),
      l(
        "g5",
        "GERO",
        "Den Zettel habe ich gelesen. Eine halbe Stunde. Das ist eine Meinung, keine Angabe.",
        "g2",
        { requires: ["elsnerCalled"] },
      ),
      l(
        "g6",
        "GERO",
        "Vorher hat sie keiner gezählt. Die liegen seit Jahren hinter ihren Türen, Herr Worag. Jetzt findet man sie.",
        "g7",
      ),
      l("g7", "LAYARD", "Nach vier Tagen.", "g8"),
      l("g8", "GERO", "Früher nach Wochen. Fragen Sie Heise, der räumt die Wohnungen.", "g2", {
        subtext: "Torben sieht auf seine Schuhe.",
      }),
      l(
        "g9",
        "GERO",
        "Dann wird es kalt hier drin. Und draußen merkt es niemand, darauf wette ich mit Ihnen. Das ist ja das Elend.",
        "g2",
      ),
    ],
    { onEnd: met("act3MetGero") },
  ),

  studioVera: tree(
    "studioVera",
    [
      l("v1", "VERA", "Kesten. Ich schreibe.", "v1b", { hiddenWhen: ["act3MetVera"] }),
      l(
        "v1b",
        "SYSTEM",
        "Neben ihr liegt ein getippter Bogen. Das e sitzt überall ein wenig zu hoch. Layard kennt dieses e, es lag in Fach vier unter einem Radio.",
        "v2",
        { requires: ["fachVierOpened"], hiddenWhen: ["act3MetVera"] },
      ),
      l(
        "v2",
        "SYSTEM",
        "In der Schreibmaschine steckt ein Blatt. Es ist noch leer.",
        undefined,
        askFn((a) => [
          { text: "Was schreiben Sie, wenn auf dem Sender keiner spricht?", next: "v3" },
          { text: "Die Leute brechen zusammen.", next: "v5" },
          ...(a.hasFlag("act3VisitedNeighbor")
            ? [{ text: "Einer sitzt auf der Bettkante, und ihm fehlt nichts mehr.", next: "v8" }]
            : []),
          { text: "[ Sie schreiben lassen. ]", endsDialog: true },
        ]),
      ),
      l(
        "v3",
        "VERA",
        "Die Zettel. „Für schlaflose Nächte.“ Hundertzwanzigmal, jeden einzeln getippt.",
        "v4",
      ),
      l(
        "v4",
        "VERA",
        "Und das, was wir sagen, wenn uns einer fragt, wozu. Es hat bis heute keiner gefragt.",
        "v2",
      ),
      l(
        "v5",
        "VERA",
        "Ihr nennt es Anfall, wir nennen es Leben. Wann hat in Ihrem Korridor zuletzt jemand geweint? So, dass es einer gehört hat?",
        "v6",
      ),
      l("v6", "SYSTEM", "Layard denkt länger nach, als er wollte.", "v7"),
      l("v7", "VERA", "Eben.", "v2"),
      l("v8", "VERA", "Dann hat er mehr als vorher.", "v9"),
      l("v9", "SYSTEM", "Sie sagt es, ohne zu blinzeln. Kora hat es gehört.", "v2"),
    ],
    { onEnd: met("act3MetVera") },
  ),

  /* ── Abstimmung, Telefon, Klopfen ─────────────────────────────── */

  studioAbstimmung: tree("studioAbstimmung", [
    l("b1", "KORA", "Ich möchte, dass wir abstimmen.", "b2"),
    l("b2", "VERA", "Wir stimmen nicht ab. Das machen die da draußen.", "b3"),
    l("b3", "TORBEN", "Ich würde gern abstimmen. Entschuldigung.", "b4"),
    l("b4", "SETSUKO", "Wer will, dass es aufhört?", "b5"),
    l(
      "b5",
      "SYSTEM",
      "Drei Hände. Torbens ist die erste. Er sieht sie an, als gehörte sie jemand anderem.",
      "b6",
    ),
    l("b6", "GERO", "Drei zu zwei. So haben sie mir damals auch den Sender zugemacht.", "b7"),
    l(
      "b7",
      "VERA",
      "Und morgen sitzen wieder alle hinter ihren Türen und sagen „danke, gut“.",
      "b8",
    ),
    l("b8", "LAYARD", "Ich auch.", "b9"),
    l("b9", "SYSTEM", "Danach ist eine Weile nur der Verstärker zu hören.", "b10"),
    l(
      "b10",
      "SETSUKO",
      "Und Sie, Herr Worag? Was schreiben Sie auf?",
      undefined,
      askFn((a) =>
        evidenceGiven(a)
          ? [
              { text: "Ich habe schon etwas aufgeschrieben.", nextDialog: "studioKlopfen" },
              { text: "[ Nichts sagen. ]", nextDialog: "studioKlopfen" },
            ]
          : [
              { text: "Nichts.", nextDialog: "studioAus" },
              ...(a.hasFlag("gardenInvited")
                ? [{ text: "[ Auf das leere Blatt zeigen. ]", nextDialog: "studioBlatt" }]
                : []),
              { text: "[ Zum Wandtelefon gehen. ]", nextDialog: "studioTelefon" },
            ],
      ),
    ),
  ]),

  studioTelefon: tree("studioTelefon", [
    l(
      "p1",
      "SYSTEM",
      "Ein Wandtelefon mit Tasten. Die Nummer der Leitstelle klebt darauf, wie auf jedem Apparat im Haus. Wer sie wählt, kann es nicht zurücknehmen.",
      undefined,
      ask([
        {
          text: "[ Die Leitstelle anrufen und den Sender melden. ]",
          action: (a) => a.setFlag("act3Called"),
          next: "p2",
        },
        { text: "[ Den Hörer hängen lassen. ]", endsDialog: true },
      ]),
    ),
    l(
      "p2",
      "LAYARD",
      "Worag, E67. Der Sender auf 104,6 steht in Wohnung 4603. — Ja. Ich warte so lange.",
      "p3",
      { subtext: "Hinter ihm hört das Gespräch auf." },
    ),
    l("p3", "VERA", "Er ruft an. Er steht in unserem Zimmer und ruft an.", "p4"),
    l("p4", "GERO", "Lass ihn. Jetzt wissen wir wenigstens, wer er ist.", "p5"),
    l(
      "p5",
      "SYSTEM",
      "Niemand nimmt ihm den Hörer weg. Setsuko schneidet Brot, sechs Scheiben. Eine schiebt sie ihm hin.",
      undefined,
      ask([{ text: "[ Warten. ]", nextDialog: "studioKlopfen" }]),
    ),
  ]),

  // Ende 2. Wer den Dialog schließt, überspringt nur den Rest davon.
  studioAus: tree(
    "studioAus",
    [
      l("x1", "SYSTEM", "Es gibt keinen Vordruck, auf dem „nichts“ steht. Er hat gesucht.", "x2"),
      l("x2", "GERO", "Ich schalte das nicht aus. Ich habe es gebaut.", "x3"),
      l("x3", "KORA", "Nein. Das mache ich.", "x4"),
      l(
        "x4",
        "SYSTEM",
        "Sie kniet sich hinter den Verstärker. Es ist ein gewöhnlicher Stecker. Sie braucht beide Hände.",
        "x5",
      ),
      l("x5", "SYSTEM", "Die Röhren glühen noch eine Weile nach. Dann hört man den Regen.", "x6"),
      l(
        "x6",
        "SYSTEM",
        "Hinter der Wand knarrt ein Bett. Jemand dreht sich um und schläft weiter.",
        "x7",
      ),
      l("x7", "TORBEN", "Am Montag trage ich eine Nummer ein. Und dann hebe ich sie auf.", "x8"),
      l(
        "x8",
        "SYSTEM",
        "Gero schraubt schon. Zwei Röhren wickelt er in ein Tuch und steckt sie ein. Er sieht Layard dabei an.",
        "x9",
      ),
      l("x9", "VERA", "Sie wissen, dass das nichts ändert.", "x10"),
      l("x10", "LAYARD", "Ja.", "x11"),
      l("x11", "SETSUKO", "Gehen Sie nach Hause, Herr Worag. Sie waren nicht hier."),
    ],
    {
      onEnd: (api) => {
        api.setFlag("act3SwitchedOff");
        api.goTo("apartment");
        api.startCutscene("act3Ending2");
      },
    },
  ),

  // Ende 3.
  studioKlopfen: tree(
    "studioKlopfen",
    [
      l("d1", "SYSTEM", "Es klopft. Zweimal, höflich.", "d2"),
      l("d2", "SETSUKO", "Von uns klopft keiner.", "d3"),
      l(
        "d3",
        "SYSTEM",
        "Zwei Leute in grauen Dienstmänteln. Der Ältere hält seine Kennkarte hoch und wartet, bis alle sie gelesen haben.",
        "d4",
      ),
      l(
        "d4",
        "BEAMTER",
        "Guten Abend. Ordnungsdienst, Sektor 28. Lassen Sie bitte alles, wie es ist, und legen Sie die Hände auf den Tisch. Danke.",
        "d5",
      ),
      l("d5", "BEAMTIN", "Fünf Personen und ein Rechercheur. Stimmt das so?", "d6"),
      l("d6", "LAYARD", "Ja.", "d7"),
      l(
        "d7",
        "SYSTEM",
        "Auf ihrem Klemmbrett liegt ein Durchschlag. Layard erkennt seine eigene Schrift. Setsuko hat sie auch gesehen.",
        "d8",
        { hiddenWhen: ["act3Called"] },
      ),
      l("d8", "SETSUKO", "Seit wann?", "d9", { hiddenWhen: ["act3Called"] }),
      l("d9", "LAYARD", "Seit gestern.", "d10", { hiddenWhen: ["act3Called"] }),
      l("d10", "SETSUKO", "Alle anderen melden so etwas, habe ich gesagt.", "d11", {
        subtext: "Sie sagt es nicht laut. Es ist auch keine Frage.",
      }),
      l("d11", "KORA", "Ich wollte es gerade selbst ausmachen.", "d12", {
        requires: ["act3KoraConvinced"],
      }),
      l("d12", "BEAMTIN", "Das nehme ich gern so auf.", "d13", {
        requires: ["act3KoraConvinced"],
      }),
      l(
        "d13",
        "SYSTEM",
        "Ein Elektriker klemmt die Antenne ab. Die Bänder kommen in Kartons, auf jeden Karton ein Siegel. Alle haben eine Vorgangsnummer.",
        "d14",
      ),
      l(
        "d14",
        "TORBEN",
        "Sie müssen an der Ecke anfangen, sonst reißt es. — Entschuldigung.",
        "d15",
        {
          subtext: "Er hat den Mantel schon an.",
        },
      ),
      l("d15", "GERO", "Ich unterschreibe nichts.", "d16"),
      l("d16", "BEAMTER", "Dann vermerken wir das. Würden Sie bitte vorgehen?", "d17"),
      l("d17", "VERA", "Danke, gut.", "d18", {
        subtext: "Im Vorbeigehen, zu Layard. Er hatte nichts gefragt.",
      }),
      l("d18", "BEAMTIN", "Ihr Durchschlag, Herr Worag. Sie hören von uns.", "d19"),
      l(
        "d19",
        "SYSTEM",
        "Sicherstellungsprotokoll, Blatt 3 von 3. Die anderen beiden bekommt er nicht.",
      ),
    ],
    {
      onStart: (api) => api.setFlag("act3Knock"),
      onEnd: (api) => {
        api.setFlag("act3Arrested");
        api.goTo("apartment");
        api.startCutscene("act3Ending3");
      },
    },
  ),
};
