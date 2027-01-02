import outsideBg from "@/assets/scene-gericht-aussen.jpg";
import hallBg from "@/assets/scene-gericht-halle.jpg";
import corridorBg from "@/assets/scene-gericht-flur.jpg";
import corridorHanneBg from "@/assets/scene-gericht-flur-hanne.jpg";
import mainBg from "@/assets/scene-gericht-saal.jpg";
import mainEmptyBg from "@/assets/scene-gericht-saal-leer.jpg";
import smallBg from "@/assets/scene-gericht-klein.jpg";
import smallEmptyBg from "@/assets/scene-gericht-klein-leer.jpg";
import blueEmptyBg from "@/assets/scene-gericht-blau-leer.jpg";
import whiteEmptyBg from "@/assets/scene-gericht-weiss-leer.jpg";
import waterBg from "@/assets/scene-gericht-101.jpg";
import pubBg from "@/assets/scene-gericht-103.jpg";
import crashBg from "@/assets/scene-gericht-104.jpg";
import bakerBg from "@/assets/scene-gericht-106.jpg";
import shopBg from "@/assets/scene-gericht-107.jpg";
import { courtTime, wallClock } from "../court/clock";
import { ABSENT, BAKER, CRASH, lineAt, PUB, SHOP, WATER, type Hearing } from "../court/hearings";
import { hanneWaits, leaveCourt, trialDoor, witnessBench } from "../dialogs/gericht";
import type { GameApi, Hotspot, Scene, SceneId } from "../types";

/** Welches fremde Verfahren in diesem Raum läuft. */
const HEARING_IN: Partial<Record<SceneId, Hearing>> = {
  court101: WATER,
  courtSmall: ABSENT,
  court103: PUB,
  court104: CRASH,
  court106: BAKER,
  court107: SHOP,
};
export const hearingIn = (scene: SceneId): Hearing | undefined => HEARING_IN[scene];

const over = (h: Hearing, ms = courtTime()) => lineAt(h, ms) < 0;

/** Ändert sich nur, wenn ein Saal ein anderes Bild braucht. */
export function courtPhase(scene: SceneId, ms: number): string {
  const h = hearingIn(scene);
  return h && over(h, ms) ? "over" : "";
}

type Box = [x: number, y: number, w: number, h: number];
const spot = (
  id: string,
  label: string,
  kind: Hotspot["kind"],
  [x, y, w, h]: Box,
  onUse: (api: GameApi) => void,
  rest: Partial<Hotspot> = {},
): Hotspot => ({ id, label, kind, x, y, w, h, onUse, ...rest });

const look = (id: string, label: string, at: Box, text: (api: GameApi) => string[]) =>
  spot(id, label, "look", at, (api) => api.showText(text(api)));

/** Tür zu einem Saal, in dem ein fremdes Verfahren läuft. */
const roomDoor = (room: string, at: Box) =>
  spot(`court${room}`, `Saal ${room}`, "use", at, (api) => api.goTo(`court${room}` as SceneId));

function waterDoor(api: GameApi) {
  if (over(WATER) && !api.hasFlag("act3NeighboursSeen")) {
    api.setFlag("act3NeighboursSeen");
    return api.showText([
      "Saal 101 ist aus. Auf der Treppe steht Herr Grabow und sieht auf die Uhr. Vier Stufen über ihm steht Frau Tiedemann.",
      "„Mit Terpentin“, sagt sie. „Vielleicht kann man es noch rühren.“",
      "Er antwortet nicht. Aber er geht auch nicht weiter.",
    ]);
  }
  api.goTo("court101");
}

function absentDoor(api: GameApi) {
  if (!over(ABSENT)) return api.goTo("courtSmall");
  if (!api.hasFlag("act3LateSeen")) {
    api.setFlag("act3LateSeen");
    return api.showText([
      "Vor Saal 102 steht ein Mann in einer Bäckerjacke, Mehl an den Ärmeln, außer Atem.",
      "Er liest den Zettel an der Tür. „Sitzung beendet. Neuer Termin 10. Februar, 10 Uhr.“ Er liest ihn zweimal.",
      "„Um zehn“, sagt er zu niemandem. „Um zehn ist gut.“",
    ]);
  }
  api.goTo("courtSmall");
}

interface Looks {
  bench: Box;
  left: Box;
  right: Box;
  door: Box;
  /** Je zwei Texte: solange verhandelt wird und danach. */
  benchText: [string, string];
  leftText: [string, string];
  rightText: [string, string];
  names: [left: string, right: string];
}

/** Ein Saal zum Zusehen. Nach dem Verfahren ist er leer. */
function sideRoom(id: SceneId, h: Hearing, busy: string, empty: string, l: Looks): Scene {
  const text = (t: [string, string]) => () => [over(h) ? t[1] : t[0]];
  return {
    id,
    background: () => (over(h) ? empty : busy),
    title: `Saal ${h.room}`,
    intro: h.notice,
    hotspots: [
      look(`${id}Bench`, "Richtertisch", l.bench, text(l.benchText)),
      look(`${id}Left`, l.names[0], l.left, text(l.leftText)),
      look(`${id}Right`, l.names[1], l.right, text(l.rightText)),
      spot(`${id}Out`, "Zurück auf den Flur", "exit", l.door, (api) => api.goTo("courtCorridor"), {
        exitDir: "right",
      }),
    ],
  };
}

/** Klickflächen je Raum: Saal 101 und 104, Saal 103 und 106, Saal 107. */
const BLUE = {
  bench: [38, 41, 24, 31] as Box,
  left: [14, 45, 21, 43] as Box,
  right: [63, 44, 22, 44] as Box,
  door: [85.5, 21.5, 9.5, 60] as Box,
};
const WHITE = {
  bench: [37, 40, 26.5, 31] as Box,
  left: [6.5, 42, 28, 46] as Box,
  right: [64, 43, 20, 44] as Box,
  door: [85, 21, 8.5, 58] as Box,
};
const SMALL = {
  bench: [30.5, 41, 39, 33] as Box,
  left: [12.5, 45, 23, 43] as Box,
  right: [65, 46, 16, 42] as Box,
  door: [81.3, 20, 8.2, 40.5] as Box,
};

const trialRunning = (api: GameApi) => !api.hasFlag("act3TrialOver");

export const gerichtScenes: Record<string, Scene> = {
  courtExterior: {
    id: "courtExterior",
    background: outsideBg,
    title: "Mandatsgericht Sektor 28",
    intro: "Dienstag, 13. Januar 1998. Es ist kalt, und es ist noch nicht ganz hell.",
    hotspots: [
      spot("courtEntrance", "Eingang", "exit", [42, 57, 16.5, 25], (api) => api.goTo("courtHall"), {
        exitDir: "up",
      }),
      look("courtShowcase", "Schaukasten", [14, 64.5, 8.2, 18], () => [
        "Ein leerer Schaukasten. Auf dem Filz sieht man noch, wo die Zettel hingen.",
      ]),
      look("courtBike", "Fahrrad", [80, 71, 8, 13], () => [
        "Ein Fahrrad im Ständer, zweimal angeschlossen. Vor einem Gericht.",
      ]),
      spot("courtBus", "Zur Haltestelle", "exit", [0, 90, 100, 10], leaveCourt, {
        wayOut: true,
        exitDir: "down",
      }),
    ],
  },

  courtHall: {
    id: "courtHall",
    background: hallBg,
    title: "Mandatsgericht — Eingangshalle",
    intro: "Drinnen ist es warm und riecht nach nassen Mänteln.",
    hotspots: [
      spot("courtGate", "Schleuse", "talk", [6.4, 19.5, 32, 74], (api) =>
        api.hasFlag("act3GateDone")
          ? api.showText(["„Sie waren schon“, sagt der Wachtmeister. „Aber gern noch mal.“"])
          : api.startDialog("gerichtSchleuse"),
      ),
      spot("courtReception", "Empfang", "talk", [69, 10, 31, 85], (api) =>
        api.startDialog(api.hasFlag("act3GateDone") ? "gerichtEmpfang" : "gerichtSchleuse"),
      ),
      spot(
        "courtStairs",
        "Treppe zum ersten Stock",
        "exit",
        [39, 38, 18.5, 33],
        (api) =>
          api.hasFlag("act3GateDone")
            ? api.goTo("courtCorridor")
            : api.startDialog("gerichtSchleuse"),
        { exitDir: "up" },
      ),
      look("courtClock", "Wanduhr", [54, 12.5, 6, 10.5], () => [
        "Eine runde Uhr ohne Ziffern. Sie ist auf zehn vor zwei stehen geblieben.",
        `Die Pförtnerin hat eine eigene am Handgelenk. ${wallClock(courtTime())}.`,
      ]),
      spot("courtExit", "Ausgang", "exit", [0, 15, 6.2, 78], leaveCourt, { exitDir: "left", wayOut: true }),
    ],
  },

  courtCorridor: {
    id: "courtCorridor",
    background: (api) => (hanneWaits(api) ? corridorHanneBg : corridorBg),
    title: "Mandatsgericht — erster Stock",
    intro: "Sieben Türen. Hinter manchen wird geredet, immer nur einer zur Zeit.",
    hotspots: [
      spot("court101", "Saal 101", "use", [3, 22.5, 8, 65], waterDoor),
      spot("court102", "Saal 102", "use", [15, 30, 4.8, 45], absentDoor),
      roomDoor("103", [26, 37, 8, 30]),
      roomDoor("104", [46, 37, 8, 30]),
      spot("court105", "Saal 105", "use", [66, 37, 8, 30], trialDoor),
      roomDoor("106", [80.3, 29.5, 4.8, 45]),
      roomDoor("107", [89.2, 22.5, 7.8, 65]),
      spot(
        "courtHanne",
        "Hanne Brodersen",
        "talk",
        [39, 47.5, 6, 21.5],
        (api) => api.startDialog("gerichtHanne"),
        { visible: hanneWaits },
      ),
      spot("courtBench", "Bank neben Saal 105", "use", [54.3, 54, 11.5, 14], witnessBench),
      spot(
        "courtDown",
        "Treppe zur Halle",
        "exit",
        [25, 90, 50, 10],
        (api) => api.goTo("courtHall"),
        {
          exitDir: "down",
        },
      ),
    ],
  },

  courtMain: {
    id: "courtMain",
    background: (api) => (trialRunning(api) ? mainBg : mainEmptyBg),
    title: "Saal 105",
    hotspots: [
      spot(
        "courtLastRow",
        "Stuhl in der letzten Reihe",
        "use",
        [0, 88, 100, 12],
        (api) => api.startDialog(api.hasFlag("act3Testified") ? "prozessUrteil" : "prozessAufruf"),
        { visible: trialRunning },
      ),
      look("courtBenchJudges", "Richtertisch", [32.5, 37, 35, 26], (api) =>
        trialRunning(api)
          ? ["Die Vorsitzende hat eine Brille auf und eine in der Hand. Beide werden gebraucht."]
          : ["Drei leere Stühle. In der Karaffe ist noch Wasser."],
      ),
      look("courtFive", "Tisch auf der linken Seite", [4.5, 42, 29.5, 45], (api) =>
        trialRunning(api)
          ? [
              api.hasFlag("act3Arrested")
                ? "Gero hat die Arme verschränkt. Vera sitzt sehr gerade. Torben sieht auf den Tisch."
                : "Einer hat die Arme verschränkt. Eine sitzt sehr gerade. Einer sieht auf den Tisch.",
              "Reden darf hier nur, wer gefragt wird.",
            ]
          : ["Fünf leere Stühle. Sie stehen noch genau so da, wie die fünf aufgestanden sind."],
      ),
      look("courtTypewriter", "Schreibmaschine", [66, 41, 15, 33], () => [
        "Eine elektrische Maschine. Sie schreibt auf, was gesagt wird, und sonst nichts.",
      ]),
      spot("courtMainOut", "Zurück auf den Flur", "exit", [93.5, 20, 6.5, 66], (api) => api.goTo("courtCorridor"), {
        exitDir: "right",
      }),
    ],
  },

  courtSmall: {
    id: "courtSmall",
    background: () => (over(ABSENT) ? smallEmptyBg : smallBg),
    title: "Saal 102",
    intro: ABSENT.notice,
    hotspots: [
      look("courtSmallBench", "Richtertisch", [31, 43, 38, 31], () =>
        over(ABSENT)
          ? ["Auf dem Tisch liegt ein Zettel: „10. 2., 10 Uhr.“ Zweimal unterstrichen."]
          : ["Vier Leute und eine sehr dünne Akte."],
      ),
      look("courtSmallChair", "Leerer Stuhl", [76.5, 61, 11, 28], () =>
        over(ABSENT)
          ? ["Der Stuhl des Angeklagten, an den Tisch gerückt."]
          : ["Der Stuhl des Angeklagten. Alle sehen ihn an, als könnte er etwas dafür."],
      ),
      look("courtSmallWindow", "Fenster", [7, 9, 12, 46], () => [
        "Draußen fährt ein Bus vor. Niemand steigt aus.",
      ]),
      spot(
        "courtSmallOut",
        "Zurück auf den Flur",
        "exit",
        [81.3, 20, 8.2, 40.5],
        (api) => api.goTo("courtCorridor"),
        {
          exitDir: "right",
        },
      ),
    ],
  },

  court101: sideRoom("court101", WATER, waterBg, blueEmptyBg, {
    ...BLUE,
    names: ["Linker Tisch", "Rechter Tisch"],
    benchText: [
      "Der Richter hat die neun Briefe nebeneinandergelegt. Sie sehen alle gleich aus.",
      "Eine Frau mit einem Rollwagen sammelt die Akten ein. Die von eben braucht zwei Hände.",
    ],
    leftText: [
      "Herr Grabow hat für das Gericht eine Krawatte umgebunden. Der Knoten sitzt ein wenig schief.",
      "Unter dem Tisch liegt ein Bonbonpapier, sehr klein gefaltet.",
    ],
    rightText: [
      "Frau Tiedemann hat den Mantel anbehalten. Lange wollte sie hier nicht bleiben.",
      "Der Stuhl steht so, dass man von ihm aus den anderen Tisch nicht sieht.",
    ],
  }),
  court103: sideRoom("court103", PUB, pubBg, whiteEmptyBg, {
    ...WHITE,
    names: ["Die Zeugen", "Rechter Tisch"],
    benchText: [
      "Die Richterin schreibt wenig auf. Sie sieht aus, als würde sie sich das meiste merken.",
      "Auf dem Richtertisch liegt noch der Zettel vom Staatsanwalt. „Gute Besserung“ hat jemand darunter geschrieben.",
    ],
    leftText: [
      "Vier Männer, die in ihrem Leben noch nie etwas gesehen haben.",
      "Vier leere Stühle. Beim Hinausgehen hat jeder seinen herangeschoben.",
    ],
    rightText: [
      "Die Nase von Herrn Brehme ist gut verheilt, nur nicht gerade.",
      "Unter dem Tisch liegt ein einzelnes Pfefferminz.",
    ],
  }),
  court104: sideRoom("court104", CRASH, crashBg, blueEmptyBg, {
    ...BLUE,
    left: [19.5, 33, 18, 27],
    names: ["Tafel", "Rechter Tisch"],
    benchText: [
      "Der Richter stützt den Kopf in die Hand. Von hier aus sieht es fast nach Aufmerksamkeit aus.",
      "Ein vergessenes Blatt mit lauter Kreisen. Die letzten haben Räder bekommen.",
    ],
    leftText: [
      "Zwei Linien, ein Pfeil und ein sehr kleines Auto. Die Zahlen stehen ganz unten, so klein, dass nur der Gutachter sie lesen kann.",
      "Jemand hat die Tafel sehr gründlich abgewischt. Man ahnt, wer.",
    ],
    rightText: [
      "Frau Reimann hört zu. Herr Vogt wartet, bis es vorbei ist.",
      "Unter dem Stuhl liegt eine einzelne Zigarette.",
    ],
  }),
  court106: sideRoom("court106", BAKER, bakerBg, whiteEmptyBg, {
    ...WHITE,
    names: ["Linker Tisch", "Rechter Tisch"],
    benchText: [
      "Die Richterin hat nur einen kleinen Zettel vor sich. Den Rest hat sie im Kopf.",
      "Der Tisch ist leer. Hier ging es um neunzehn Jahre, und es hat keine sieben Minuten gedauert.",
    ],
    leftText: [
      "Der Ordner von Frau Kolb hat elf Trennblätter.",
      "Hier roch es eben noch nach Brot.",
    ],
    rightText: [
      "Herr Szymanski hält die Augen offen. Man sieht, dass er dafür etwas tun muss.",
      "Der Stuhl ist noch warm.",
    ],
  }),
  court107: sideRoom("court107", SHOP, shopBg, smallEmptyBg, {
    ...SMALL,
    names: ["Linker Tisch", "Rechter Tisch"],
    benchText: [
      "Der Richter spricht leiser als nötig. Der Saal ist klein.",
      "Die Akte ist zu. Sie hat sechs Seiten.",
    ],
    leftText: [
      "Die Staatsanwältin ist jung. Ihre Robe hat noch die Falten vom Zusammenlegen.",
      "Ein Bleistift, an beiden Enden angespitzt.",
    ],
    rightText: [
      "Frau Petersen sitzt sehr aufrecht, als müsste sie gleich aufstehen und jemandem helfen.",
      "Der Stuhl steht wieder genau so da wie vorher. Sie hat ihn selbst zurückgestellt.",
    ],
  }),
};
