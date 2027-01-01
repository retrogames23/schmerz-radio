import wegBg from "@/assets/scene-garten-weg.jpg";
import laubeBg from "@/assets/scene-garten-laube.jpg";
import { gardenGate, gardenKorr } from "../dialogs/garten";
import type { GameApi, Hotspot, Scene } from "../types";

/** Die Kleingartenanlage (docs/GARTEN_PLAN.md, Abschnitt 5 und 6). */

type Box = [x: number, y: number, w: number, h: number];
const box = ([x, y, w, h]: Box) => ({ x, y, w, h });

const look = (id: string, label: string, at: Box, text: (api: GameApi) => string[]): Hotspot => ({
  id,
  ...box(at),
  label,
  kind: "look",
  onUse: (api) => api.showText(text(api)),
});

const gate = (no: "9" | "17" | "24", at: Box): Hotspot => ({
  id: `gate${no}`,
  ...box(at),
  label: `Tor ${no}`,
  kind: "use",
  onUse: (api) => gardenGate(api, no),
});

export const gartenScenes: Record<string, Scene> = {
  gartenWeg: {
    id: "gartenWeg",
    background: wegBg,
    title: "Kleingartenanlage 28",
    intro:
      "Die Linie 28 hält hier nur, wenn jemand drückt. Ein Kiesweg, nasses Laub, drei Tore. Kein Rauch, kein Mensch.",
    hotspots: [
      look("gardenBlocks", "Wohnblocks im Dunst", [20, 8, 60, 18], () => [
        "E67 und E71, von hinten. So hat Layard sein Haus noch nie gesehen.",
        "Er zählt die Fenster bis zu seinem. Es ist erstaunlich klein.",
      ]),
      look("gardenPath", "Haltepunkt Linie 28", [30, 84, 40, 16], () => [
        "Hinter ihm wartet die Straße, auf der anderen Seite steht ein Schild der Linie 28.",
        "Zurück geht es mit dem Bus, über die Karte oben in der Leiste.",
      ]),
      gate("9", [2, 38, 24, 44]),
      gate("24", [40, 34, 20, 34]),
      gate("17", [74, 38, 24, 44]),
    ],
  },

  gartenLaube: {
    id: "gartenLaube",
    background: laubeBg,
    title: "Parzelle 24",
    intro:
      "Ein Raum aus alten Brettern, so aufgeräumt wie eine Schaltzentrale. An allem hängt ein Schild. Es riecht nach Äpfeln und Ofen.",
    hotspots: [
      look("hutStove", "Ofen", [3, 30, 18, 50], () => [
        "Ein Kanonenofen. Am Griff ein Schild: „HEISS. Auch wenn er nicht so aussieht.“",
        "Tagsüber hält er ihn klein, damit man den Rauch nicht sieht.",
      ]),
      look("hutShelf", "Regal", [24, 15, 18, 32], () => [
        "Zangen, Klemmen, Einweckgläser. Auf einer Rolle mit sehr dünnem Kupferdraht steht: HAAR.",
        "Dahinter steckt ein angefangener Brief: „Ich bin umgezogen und darf nicht schreiben, wohin. Es geht mir gut.“ Unterschrieben ist er nur mit einem Wort: haar.",
      ]),
      look("hutWindow", "Fenster", [66, 15, 16, 32], (api) => [
        "Auf dem Fensterbrett liegen Äpfel, keiner berührt den anderen. Dahinter kahle Zweige, ganz hinten E67.",
        api.hasFlag("gardenWolny")
          ? "Das Fenster ist zu. Jemand hat den Griff mit einem Schild versehen: „Bitte.“"
          : "Am Fenstergriff hängt ein Schild: „Bitte.“ Mehr steht nicht darauf.",
      ]),
      look("hutBed", "Bett", [82, 50, 18, 34], () => [
        "Die Decke ist so glatt gezogen wie in einem Amt.",
        "Auf dem Kopfkissen liegt der Umschlag von Ennis. Er hat ihn nicht weggeräumt, er hat ihn hingelegt.",
      ]),
      {
        id: "korr",
        ...box([43, 25, 20, 45]),
        label: "Korr",
        kind: "talk",
        onUse: gardenKorr,
      },
      {
        id: "hutExit",
        ...box([25, 88, 50, 12]),
        label: "Hinaus auf den Weg",
        kind: "exit",
        exitDir: "down",
        onUse: (api) => api.goTo("gartenWeg"),
      },
    ],
  },
};
