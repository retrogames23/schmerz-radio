import outsideBg from "@/assets/scene-gericht-aussen.jpg";
import hallBg from "@/assets/scene-gericht-halle.jpg";
import corridorBg from "@/assets/scene-gericht-flur.jpg";
import corridorHanneBg from "@/assets/scene-gericht-flur-hanne.jpg";
import mainBg from "@/assets/scene-gericht-saal.jpg";
import mainEmptyBg from "@/assets/scene-gericht-saal-leer.jpg";
import smallBg from "@/assets/scene-gericht-klein.jpg";
import smallEmptyBg from "@/assets/scene-gericht-klein-leer.jpg";
import { courtTime, wallClock } from "../court/clock";
import { ABSENT, lineAt, type Hearing } from "../court/hearings";
import { hanneWaits, leaveCourt, trialDoor, witnessBench } from "../dialogs/gericht";
import type { GameApi, Hotspot, Scene, SceneId } from "../types";

// Klickflächen nach den Bildaufträgen geschätzt, beim Einbau der Bilder anpassen.

/** Welches fremde Verfahren in diesem Raum läuft. */
export const hearingIn = (scene: SceneId): Hearing | undefined =>
  scene === "courtSmall" ? ABSENT : undefined;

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

/** Türen, hinter denen heute nichts Öffentliches stattfindet. */
const closed = (room: string, at: Box, notice: string) =>
  spot(`court${room}`, `Saal ${room}`, "use", at, (api) =>
    api.showText([`Saal ${room}. Auf dem Zettel steht: „${notice}“`, "Die Tür ist abgeschlossen."]),
  );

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

const trialRunning = (api: GameApi) => !api.hasFlag("act3TrialOver");

export const gerichtScenes: Record<string, Scene> = {
  courtExterior: {
    id: "courtExterior",
    background: outsideBg,
    title: "Mandatsgericht Sektor 28",
    intro: "Dienstag, 13. Januar 1998. Es ist kalt, und es ist noch nicht ganz hell.",
    hotspots: [
      spot("courtEntrance", "Eingang", "exit", [40, 45, 20, 38], (api) => api.goTo("courtHall"), {
        exitDir: "up",
      }),
      look("courtShowcase", "Schaukasten", [28, 50, 9, 20], () => [
        "Ein leerer Schaukasten. Auf dem Filz sieht man noch, wo die Zettel hingen.",
      ]),
      look("courtBike", "Fahrrad", [68, 58, 13, 20], () => [
        "Ein Fahrrad im Ständer, zweimal angeschlossen. Vor einem Gericht.",
      ]),
      spot("courtBus", "Haltestelle", "exit", [0, 55, 12, 40], leaveCourt, { exitDir: "left" }),
    ],
  },

  courtHall: {
    id: "courtHall",
    background: hallBg,
    title: "Mandatsgericht — Eingangshalle",
    intro: "Drinnen ist es warm und riecht nach nassen Mänteln.",
    hotspots: [
      spot("courtGate", "Schleuse", "talk", [4, 25, 26, 65], (api) =>
        api.hasFlag("act3GateDone")
          ? api.showText(["„Sie waren schon“, sagt der Wachtmeister. „Aber gern noch mal.“"])
          : api.startDialog("gerichtSchleuse"),
      ),
      spot("courtReception", "Empfang", "talk", [68, 25, 30, 55], (api) =>
        api.startDialog(api.hasFlag("act3GateDone") ? "gerichtEmpfang" : "gerichtSchleuse"),
      ),
      spot(
        "courtStairs",
        "Treppe zum ersten Stock",
        "exit",
        [38, 38, 24, 38],
        (api) =>
          api.hasFlag("act3GateDone")
            ? api.goTo("courtCorridor")
            : api.startDialog("gerichtSchleuse"),
        { exitDir: "up" },
      ),
      look("courtClock", "Wanduhr", [45, 14, 10, 16], () => [
        `Eine runde Uhr ohne Ziffern. ${wallClock(courtTime())}, wenn man es ihr glaubt.`,
      ]),
      spot("courtExit", "Ausgang", "exit", [32, 88, 36, 12], leaveCourt, { exitDir: "down" }),
    ],
  },

  courtCorridor: {
    id: "courtCorridor",
    background: (api) => (hanneWaits(api) ? corridorHanneBg : corridorBg),
    title: "Mandatsgericht — erster Stock",
    intro: "Sieben Türen. Hinter manchen wird geredet, immer nur einer zur Zeit.",
    hotspots: [
      closed("101", [2, 28, 9, 62], "Familiensache. Nicht öffentlich."),
      spot("court102", "Saal 102", "use", [14, 32, 7, 48], absentDoor),
      closed("103", [29, 33, 9, 42], "Heute keine Sitzung."),
      closed("104", [45, 33, 9, 42], "Beratungszimmer. Bitte nicht klopfen."),
      spot("court105", "Saal 105", "use", [61, 33, 9, 42], trialDoor),
      closed("106", [79, 32, 7, 48], "Heute keine Sitzung."),
      closed("107", [89, 28, 9, 62], "Verlegt nach Zimmer 12, Erdgeschoss."),
      spot(
        "courtHanne",
        "Hanne Brodersen",
        "talk",
        [38.5, 46, 6, 32],
        (api) => api.startDialog("gerichtHanne"),
        { visible: hanneWaits },
      ),
      spot("courtBench", "Bank neben Saal 105", "use", [54.5, 56, 6, 20], witnessBench),
      spot(
        "courtDown",
        "Treppe zur Halle",
        "exit",
        [30, 88, 40, 12],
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
      spot("courtMainOut", "Tür", "exit", [93.5, 20, 6.5, 66], (api) => api.goTo("courtCorridor"), {
        exitDir: "right",
      }),
    ],
  },

  courtSmall: {
    id: "courtSmall",
    background: () => (over(ABSENT) ? smallEmptyBg : smallBg),
    title: "Saal 102",
    hotspots: [
      look("courtSmallBench", "Richtertisch", [36, 38, 28, 18], () =>
        over(ABSENT)
          ? ["Auf dem Tisch liegt ein Zettel: „10. 2., 10 Uhr.“ Zweimal unterstrichen."]
          : ["Vier Leute und eine sehr dünne Akte."],
      ),
      look("courtSmallChair", "Leerer Stuhl", [74, 46, 10, 24], () =>
        over(ABSENT)
          ? ["Der Stuhl des Angeklagten, an den Tisch gerückt."]
          : ["Der Stuhl des Angeklagten. Alle sehen ihn an, als könnte er etwas dafür."],
      ),
      look("courtSmallWindow", "Fenster", [2, 20, 14, 40], () => [
        "Draußen fährt ein Bus vor. Niemand steigt aus.",
      ]),
      spot("courtSmallOut", "Tür", "exit", [88, 25, 11, 60], (api) => api.goTo("courtCorridor"), {
        exitDir: "right",
      }),
    ],
  },
};
