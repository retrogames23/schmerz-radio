import type { DialogLine, DialogTree, StoryFlag } from "../types";

/**
 * Akt II — der Morgen nach einer gewöhnlichen Nacht.
 *
 * Figuren, die Layard schon aus Akt I (abends) kennt, bekommen beim ersten Gespräch in Akt II genau
 * eine beiläufige Morgenzeile, danach läuft ihr gewohnter Dialog weiter.
 * Niemand weiß etwas über den Auftrag; höchstens fällt die Mappe auf.
 */
interface Greeting {
  speaker: DialogLine["speaker"];
  text: string;
  subtext?: string;
  flag: StoryFlag;
  /** Wird gesetzt, sobald Layard die Figur vor dem Samstag gesprochen hat (Name aus Akt I). */
  known: StoryFlag;
  trees: string[];
  /** Zusätzliche Flags, die gesetzt sein müssen, damit die Zeile erscheint. */
  requires?: StoryFlag[];
  /** Flags, bei denen die Zeile übersprungen wird. */
  hiddenWhen?: StoryFlag[];
  /** Zeile für den Samstag (Akt III) statt für den Freitag. */
  saturday?: true;
  /**
   * Zeile für den Freitagabend, nach dem abgegebenen Bericht. Teilt sich den
   * Merker mit der Morgenzeile: Wer morgens gegrüßt hat, grüßt nicht noch einmal.
   */
  evening?: true;
}

const GREETINGS: Greeting[] = [
  {
    speaker: "PHILIPPE",
    text: "Morgen, Worag. — So früh? Dienstlich heute? Dann sag ich nichts. Ich hab Sie nicht gesehen.",
    subtext: "Er grinst halb. Die Frage meint er nicht ernst, das Schweigen schon.",
    flag: "philippeAct2Greeted",
    known: "philippeKnownAct1",
    trees: [
      "philippeSmalltalk",
      "philippeNachher",
      "philippeAfter",
      "philippeAfterEarly",
      "philippeAfterBeforeProtocol",
      "philippeInLobby",
      "philippeInCorridor36",
      "philippeInCorridor46",
      "philippeInCorridor56",
    ],
  },
  {
    speaker: "BODO",
    text: "Morgen. Ich war schon unten, Kontrollgang. Seit Sonntag ohne meine Kanne, der Tee hier schmeckt nach heißer Leitung. — Sie sehen aus, als hätten Sie heute einen Termin.",
    subtext:
      "Er sagt es ohne Neugier. Hausmeister registrieren Veränderungen, sie bewerten sie nicht.",
    flag: "bodoAct2Greeted",
    known: "bodoKnownAct1",
    // Bodo ließ seine Kanne am Sonntag in 5610 stehen. Erst mit der Rückgabe
    // (`gaveBodoThermos`) übernimmt die zweite Variante unten.
    hiddenWhen: ["gaveBodoThermos", "bodo2615Told"],
    trees: ["bodoSmalltalk"],
  },
  {
    speaker: "BODO",
    text: "Morgen. Ich war schon unten, Kontrollgang. Kanne wieder da, Tee wieder warm. — Sie sehen aus, als hätten Sie heute einen Termin.",
    subtext:
      "Er sagt es ohne Neugier. Hausmeister registrieren Veränderungen, sie bewerten sie nicht.",
    flag: "bodoAct2Greeted",
    known: "bodoKnownAct1",
    requires: ["gaveBodoThermos"],
    hiddenWhen: ["bodo2615Told"],
    trees: ["bodoSmalltalk"],
  },
  {
    // Nach dem Gespräch über 2615 (dialogs/bodo2615.ts).
    speaker: "BODO",
    text: "Morgen. Kontrollgang. Ich habe heute an jede Tür geklopft. Alle da, bis auf 2615. Frau Vint macht nicht auf, aber sie hat zurückgeklopft.",
    flag: "bodoAct2Greeted",
    known: "bodoKnownAct1",
    requires: ["bodo2615Told"],
    trees: ["bodoSmalltalk"],
  },
  {
    speaker: "HELKA",
    text: "Ach, Sie. Am Vormittag. Das ist neu. Die meisten Leute auf diesem Gang kenne ich nur am Geräusch ihrer Tür am Abend.",
    flag: "helkaAct2Greeted",
    known: "helkaKnownAct1",
    trees: ["helkaSmalltalk", "helkaSmalltalk2", "helkaHeidegger", "helkaHeideggerShort", "helkaNachtrag", "helkaDraht"],
  },
  {
    speaker: "ENNIS",
    text: "Morgen, Herr Worag. Gut geschlafen? Ich nie. Aber man fragt ja.",
    flag: "ennisAct2Greeted",
    known: "ennisKnownAct1",
    hiddenWhen: ["bodo2615Told"],
    trees: ["ennisSmalltalk", "ennisAfterFlyer", "ennisSchild"],
  },
  {
    speaker: "ENNIS",
    text: "Morgen, Herr Worag. Der Hausmeister war eben da. Er hat geklopft. Ich habe gefragt, was er will, und er hat gesagt: nichts.",
    subtext: "Er scheint noch darüber nachzudenken.",
    flag: "ennisAct2Greeted",
    known: "ennisKnownAct1",
    requires: ["bodo2615Told"],
    trees: ["ennisSmalltalk", "ennisAfterFlyer", "ennisSchild"],
  },
  {
    speaker: "KOWALK",
    text: "Frühstücksausgabe. Brei oder Brei mit Zucker, der Zucker ist alle. — Sie wieder. Mit Aktenmappe, sieh an.",
    flag: "kowalkAct2Greeted",
    known: "kowalkKnownAct1",
    trees: ["cafeteriaKowalk"],
  },
  {
    speaker: "BRUST",
    text: "Morgenschicht. Wer um diese Zeit kommt, will entweder Brei oder ein Formular. Sie sehen nach Formular aus.",
    flag: "brustAct2Greeted",
    known: "brustKnownAct1",
    trees: ["cafeteriaBrust"],
  },
  {
    speaker: "KROLL",
    text: "Morgen. Regelverkauf läuft seit sechs. Falls Sie was brauchen, die Kasse zählt wieder.",
    subtext: "Er sieht übernächtigt aus. Seine Schicht hat gestern Abend angefangen.",
    flag: "krollAct2Greeted",
    known: "krollKnownAct1",
    trees: ["krollKonbini"],
  },
  {
    speaker: "RECEPTION",
    text: "Guten Morgen. Sie waren gestern Abend schon hier, nicht wahr? Vormittags ist Sprechzeit, es wird voller.",
    flag: "receptionAct2Greeted",
    known: "receptionKnownAct1",
    trees: ["reception", "receptionAkt2"],
  },
  {
    speaker: "OKWU",
    text: "Herr Worag. Vormittagssprechstunde. Ich habe drei Leute vor Ihnen gehabt und zwei nach Ihnen. Setzen Sie sich, wenn Sie wollen.",
    flag: "okwuAct2Greeted",
    known: "okwuKnownAct1",
    trees: ["okwuRecherche", "okwuWieder", "okwu2", "okwu3", "okwuSpaeter"],
  },
  {
    speaker: "MIKAEL",
    text: "Sie schon wieder. Um diese Zeit bin ich wenigstens offiziell im Dienst. Das macht es nicht besser.",
    flag: "mikaelAct2Greeted",
    known: "mikaelKnownAct1",
    trees: ["mikaelRecherche", "mikaelReject", "mikaelResonanzAkte"],
  },
  {
    speaker: "DETLEF",
    text: "Morgen. Wir sind nicht über Nacht hiergeblieben, falls du das denkst. Nur fast.",
    flag: "detlefAct2Greeted",
    known: "detlefKnownAct1",
    trees: ["e71NerdDetlef"],
  },
  {
    speaker: "SIGI",
    text: "Oh, der Besuch von gestern Abend. Kaffee? Nein, wir haben keinen. Ich wollte nur höflich sein.",
    flag: "sigiAct2Greeted",
    known: "sigiKnownAct1",
    trees: ["e71NerdSigi"],
  },
  {
    speaker: "RUVEN",
    text: "Morgen. Die Kiste hat die Nacht durchgerechnet. Ergebnis: nichts. Aber gründlich.",
    flag: "ruvenAct2Greeted",
    known: "ruvenKnownAct1",
    trees: ["e71NerdRuven"],
  },
  {
    speaker: "MINDEN",
    text: "Guten Morgen. Regelverkauf seit sechs. Sie waren gestern Abend da, ich erinnere mich. Abends kommen wenige.",
    subtext: "Sie sagt es leise, wie alles.",
    flag: "mindenAct2Greeted",
    known: "mindenKnownAct1",
    trees: ["mindenKonbini"],
  },
  // ── Freitagabend, nach dem Bericht ──
  {
    speaker: "PHILIPPE",
    text: "Abend, Worag. — Lang geworden, was? Ich frag nicht. Ich hab nur die Tür gehört, heute früh.",
    flag: "philippeAct2Greeted",
    known: "philippeKnownAct1",
    trees: [
      "philippeSmalltalk",
      "philippeNachher",
      "philippeAfter",
      "philippeAfterEarly",
      "philippeAfterBeforeProtocol",
      "philippeInLobby",
      "philippeInCorridor36",
      "philippeInCorridor46",
      "philippeInCorridor56",
    ],
    evening: true,
  },
  {
    speaker: "BODO",
    text: "Abend. Der Kontrollgang ist durch. Alles zu, alles aus, was aus gehört. — Sie sehen aus, als hätten Sie Ihren Termin hinter sich.",
    flag: "bodoAct2Greeted",
    known: "bodoKnownAct1",
    hiddenWhen: ["bodo2615Told"],
    trees: ["bodoSmalltalk"],
    evening: true,
  },
  {
    speaker: "BODO",
    text: "Abend. Ich habe heute an jede Tür geklopft, zweimal. Alle da, bis auf 2615. Frau Vint macht nicht auf, aber sie hat zurückgeklopft.",
    flag: "bodoAct2Greeted",
    known: "bodoKnownAct1",
    requires: ["bodo2615Told"],
    trees: ["bodoSmalltalk"],
    evening: true,
  },
  {
    speaker: "HELKA",
    text: "Ach, Sie. Ihre Tür ist heute früh gegangen und erst jetzt wieder. Man hört so etwas, ob man will oder nicht.",
    flag: "helkaAct2Greeted",
    known: "helkaKnownAct1",
    trees: ["helkaSmalltalk", "helkaSmalltalk2", "helkaHeidegger", "helkaHeideggerShort", "helkaNachtrag", "helkaDraht"],
    evening: true,
  },
  {
    speaker: "ENNIS",
    text: "Abend, Herr Worag. Ich muss gleich zur Schicht. Aber einen Moment habe ich.",
    flag: "ennisAct2Greeted",
    known: "ennisKnownAct1",
    trees: ["ennisSmalltalk", "ennisAfterFlyer", "ennisSchild"],
    evening: true,
  },
  {
    speaker: "KOWALK",
    text: "Freitags ist ab Mittag zu, Worag. Ich räume nur noch auf. Mit Aktenmappe waren Sie auch schon frischer.",
    flag: "kowalkAct2Greeted",
    known: "kowalkKnownAct1",
    trees: ["cafeteriaKowalk"],
    evening: true,
  },
  {
    speaker: "BRUST",
    text: "Um diese Zeit kommt niemand mehr wegen eines Formulars. Ich bleibe trotzdem, bis der Stempel trocken ist.",
    flag: "brustAct2Greeted",
    known: "brustKnownAct1",
    trees: ["cafeteriaBrust"],
    evening: true,
  },
  {
    speaker: "RECEPTION",
    text: "Guten Abend. Sie waren gestern um diese Zeit schon hier, nicht wahr? Die Sprechzeit ist vorbei. Es ist ruhiger so.",
    flag: "receptionAct2Greeted",
    known: "receptionKnownAct1",
    trees: ["reception", "receptionAkt2"],
    evening: true,
  },
  {
    speaker: "OKWU",
    text: "Herr Worag. Der letzte Termin ist gerade gegangen. Setzen Sie sich, wenn Sie wollen.",
    flag: "okwuAct2Greeted",
    known: "okwuKnownAct1",
    trees: ["okwuRecherche", "okwuWieder", "okwu2", "okwu3", "okwuSpaeter"],
    evening: true,
  },
  {
    speaker: "MIKAEL",
    text: "Sie schon wieder. Ich bin seit zwei Stunden nicht mehr im Dienst. Das merkt hier nur niemand, ich auch nicht.",
    flag: "mikaelAct2Greeted",
    known: "mikaelKnownAct1",
    trees: ["mikaelRecherche", "mikaelReject", "mikaelResonanzAkte"],
    evening: true,
  },
  {
    speaker: "DETLEF",
    text: "Freitagabend, und du kommst ausgerechnet zu uns. Respekt.",
    flag: "detlefAct2Greeted",
    known: "detlefKnownAct1",
    trees: ["e71NerdDetlef"],
    evening: true,
  },
  {
    speaker: "SIGI",
    text: "Oh, der Besuch von gestern Abend. Kaffee? Nein, wir haben immer noch keinen.",
    flag: "sigiAct2Greeted",
    known: "sigiKnownAct1",
    trees: ["e71NerdSigi"],
    evening: true,
  },
  {
    speaker: "RUVEN",
    text: "Die Kiste rechnet seit gestern. Ergebnis bisher: nichts. Aber gründlich.",
    flag: "ruvenAct2Greeted",
    known: "ruvenKnownAct1",
    trees: ["e71NerdRuven"],
    evening: true,
  },
  {
    speaker: "KOWALK",
    text: "Samstags ist zu, Worag. Ich zähle nur den Bestand. Reden können wir trotzdem.",
    flag: "kowalkAct3Greeted",
    known: "kowalkKnownAct1",
    trees: ["cafeteriaKowalk"],
    saturday: true,
  },
  {
    speaker: "BRUST",
    text: "Samstag. Kein Ausgabetag. Ich prüfe, ob die Aushänge noch hängen. Bisher: ja.",
    flag: "brustAct3Greeted",
    known: "brustKnownAct1",
    trees: ["cafeteriaBrust"],
    saturday: true,
  },
  {
    speaker: "KROLL",
    text: "Tag. Samstags bis neunzehn Uhr, wie immer. Der Münzzähler kennt kein Wochenende.",
    flag: "krollAct3Greeted",
    known: "krollKnownAct1",
    trees: ["krollKonbini"],
    saturday: true,
  },
  {
    speaker: "MINDEN",
    text: "Guten Tag. Am Wochenende kommen mehr. Die meisten kaufen nichts. Sie stehen nur kurz im Licht.",
    flag: "mindenAct3Greeted",
    known: "mindenKnownAct1",
    trees: ["mindenKonbini"],
    saturday: true,
  },
  {
    speaker: "HERBERT",
    text: "Sie auch samstags? Geöffnet ist erst morgen um zehn. Aber ich stelle gerade die Rückgaben ein, und dabei redet es sich gut.",
    flag: "herbertAct3Greeted",
    known: "herbertKnownAct1",
    trees: ["herbertTalk"],
    saturday: true,
  },
  {
    speaker: "RECEPTION",
    text: "Guten Tag. Samstags ist keine Sprechzeit, nur Besuchszeit. Haben Sie Blumen dabei? Nein? Die meisten haben welche.",
    flag: "receptionAct3Greeted",
    known: "receptionKnownAct1",
    trees: ["reception", "receptionAkt2"],
    saturday: true,
  },
  {
    speaker: "MIKAEL",
    text: "Samstag. Heute bin ich nicht im Dienst. Es kommt trotzdem etwas herein.",
    flag: "mikaelAct3Greeted",
    known: "mikaelKnownAct1",
    trees: ["mikaelReject", "mikaelResonanzAkte"],
    saturday: true,
  },
  {
    speaker: "DETLEF",
    text: "Samstag. Da dürfen wir hier sitzen, so lange wir wollen. Unter der Woche machen wir das auch, nur ohne zu dürfen.",
    flag: "detlefAct3Greeted",
    known: "detlefKnownAct1",
    trees: ["e71NerdDetlef"],
    saturday: true,
  },
  {
    speaker: "SIGI",
    text: "Schon wieder Besuch. Kaffee haben wir immer noch keinen. Aber Salzstangen.",
    flag: "sigiAct3Greeted",
    known: "sigiKnownAct1",
    trees: ["e71NerdSigi"],
    saturday: true,
  },
  {
    speaker: "RUVEN",
    text: "Nicht gegen den Tisch kommen. Die Kiste rechnet seit gestern an einem einzigen Bild.",
    flag: "ruvenAct3Greeted",
    known: "ruvenKnownAct1",
    trees: ["e71NerdRuven"],
    saturday: true,
  },
  {
    speaker: "RALF",
    text: "Auch am Samstag. Da kommen hier sonst nur die Tauben.",
    flag: "ralfAct3Greeted",
    known: "metRalf",
    trees: ["ralfTalk", "ralfDeep"],
    saturday: true,
  },
];

/** Merker der Samstagszeilen. Beim Neubeginn ab Freitagabend fallen sie weg. */
export const SATURDAY_GREETED: StoryFlag[] = GREETINGS.filter((g) => g.saturday).map((g) => g.flag);

const GREETING_LINE_PREFIX = "__act2Morning";

/** Hängt die Akt-II-Morgenzeile vor die genannten Dialogbäume. */
export function withAct2Greetings(dialogs: Record<string, DialogTree>): Record<string, DialogTree> {
  const out = { ...dialogs };
  for (let gi = 0; gi < GREETINGS.length; gi++) {
    const g = GREETINGS[gi];
    for (const treeId of g.trees) {
      const tree = out[treeId];
      if (!tree) continue;
      const originalEnd = tree.onEnd;
      // Eigene Zeilen-ID je Eintrag und Baum: zwei Varianten derselben
      // Figur (Bodo: Kanne noch nicht zurück / Kanne zurück) hängen so als
      // Kette im selben Baum — die unsichtbare Variante wird per
      // requires/hiddenWhen übersprungen.
      const lineId = `${GREETING_LINE_PREFIX}_${gi}_${treeId}`;
      out[treeId] = {
        ...tree,
        start: lineId,
        lines: {
          ...tree.lines,
          [lineId]: {
            id: lineId,
            speaker: g.speaker,
            text: g.text,
            subtext: g.subtext,
            requires: [g.saturday ? "act3Started" : "act2Started", g.known, ...(g.evening ? ["reportFiled" as const] : []), ...(g.requires ?? [])],
            // Die Morgenzeilen gehören zum Freitag, und nur bis zum Abend.
            hiddenWhen: [
              g.flag,
              ...(g.saturday ? [] : ["act3Started" as const]),
              ...(g.saturday || g.evening ? [] : ["reportFiled" as const]),
              ...(g.hiddenWhen ?? []),
            ],
            next: tree.start,
          },
        },
        onEnd: (api) => {
          if (g.saturday) {
            if (api.hasFlag("act3Started")) api.setFlag(g.flag);
          } else {
            if (api.hasFlag("act2Started")) api.setFlag(g.flag);
            // Wer sich erst am Freitag vorstellt, ist am Samstag auch kein Fremder mehr.
            if (!api.hasFlag("act3Started")) api.setFlag(g.known);
          }
          originalEnd?.(api);
        },
      };
    }
  }
  return out;
}
