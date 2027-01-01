import type { DialogTree, GameApi, StoryFlag } from "../types";
import { l, tree } from "./zeilen";

/**
 * Der Garten (docs/GARTEN_PLAN.md), Etappe 1: die Hinweise auf den Vater von
 * Ennis und der Brief an ihn. Freiwillig. Nichts hier meldet dem Spieler, dass
 * er etwas Wichtiges gefunden hat, und die Hilfe schweigt dazu.
 */

/** Was der Samstag setzt. „Zurück zum Freitagabend“ räumt es ab. */
export const GARDEN_SATURDAY_FLAGS: StoryFlag[] = ["gardenLetter"];

/** Samstag bei Tag: Layard ist unterwegs und noch nicht in 4603. */
const gardenDay = (api: GameApi): boolean =>
  api.hasFlag("act3LeftHome") &&
  !api.hasFlag("act3StudioEntered") &&
  !api.hasFlag("act3SummonsReceived") &&
  !api.hasFlag("act3Ending4Seen");

/** Darf Layard mit der Linie 28 zu den Kleingärten fahren? */
export const gardenReachable = (api: GameApi): boolean =>
  gardenDay(api) && api.hasItem("briefAnVater");

/** Tür 2614, alles rund um den Vater. `true`: abgefangen. */
export function gardenDoor2614(api: GameApi): boolean {
  if (!api.hasFlag("act2Started") || !api.hasFlag("ennisCracked")) return false;
  if (!api.hasFlag("gardenSign")) {
    if (!api.hasFlag("gardenNote")) return false;
    api.startDialog("ennisSchild");
    return true;
  }
  if (gardenDay(api) && api.hasFlag("gardenList") && !api.hasFlag("gardenLetter")) {
    api.startDialog("ennisBrief");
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
    l("b8", "ENNIS", "Dann bringen Sie ihn wieder mit. Den Brief, meine ich.", undefined, {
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
                "Ein Umschlag ohne Adresse, in der Mitte geknickt. Ennis hat ihn zwei Tage in der Jacke getragen. Zugeklebt. Layard macht ihn nicht auf.",
            });
          },
        },
      ],
    }),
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
