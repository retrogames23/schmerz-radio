import wegBg from "@/assets/scene-garten-weg.jpg";
import sonntagBg from "@/assets/scene-garten-sonntag.jpg";
import laubeBg from "@/assets/scene-garten-laube.jpg";
import { gardenGate, gardenKorr } from "../dialogs/garten";
import { sundayDoor } from "../dialogs/sonntag";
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

const talk = (id: string, label: string, dialog: string, at: Box): Hotspot => ({
  id,
  ...box(at),
  label,
  kind: "talk",
  onUse: (api) => api.startDialog(dialog),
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
      "Die Linie 28 hält hier nur, wenn jemand drückt. Ein aufgeweichter Weg, nasses Laub, drei Tore. Kein Rauch, kein Mensch.",
    hotspots: [
      look("gardenBlocks", "Wohnblocks im Dunst", [58.5, 28, 32, 10], () => [
        "E67 und E71, von hinten. So hat Layard sein Haus noch nie gesehen.",
        "Er zählt die Fenster bis zu seinem. Es ist erstaunlich klein.",
      ]),
      look("gardenTree", "Apfelbaum", [28, 12, 26, 36], () => [
        "Ein alter Apfelbaum. Oben hängen noch welche, da kommt man nur mit der Leiter hin.",
        "In den Gärten links und rechts verfault das Obst im Gras. Unter diesem Baum liegt keins.",
      ]),
      look("gardenPath", "Weg zum Haltepunkt", [38, 78, 32, 22], () => [
        "Hinter ihm liegt die Straße, auf der anderen Seite steht das Schild der Linie 28.",
        "Zurück geht es mit dem Bus, über die Karte oben in der Leiste.",
      ]),
      gate("9", [10, 51, 13, 40]),
      gate("24", [45, 48, 10, 17]),
      gate("17", [73.5, 49, 14, 42]),
    ],
  },

  gartenLaube: {
    id: "gartenLaube",
    background: laubeBg,
    title: "Parzelle 24",
    intro:
      "Ein Raum aus alten Brettern, so aufgeräumt wie eine Schaltzentrale. Am Regal hängen kleine Anhänger. Es riecht nach Äpfeln und Ofen.",
    hotspots: [
      look("hutStove", "Ofen", [15, 13, 11, 72], () => [
        "Ein Kanonenofen, älter als der Garten. Jede Fuge ist neu verschmiert.",
        "Tagsüber hält er ihn klein, damit man den Rauch nicht sieht.",
      ]),
      look("hutShelf", "Regal", [30, 16, 46, 15], () => [
        "Werkzeug, Schrauben, Haferflocken. Die Anhänger hängen an Kupferdraht, jeder mit drei Windungen. Auf dem ganz rechts steht: HAAR. So nennt man den dünnsten Draht.",
        "Dahinter steckt ein angefangener Brief: „Ich bin umgezogen und darf nicht schreiben, wohin. Es geht mir gut.“ Unterschrieben ist er mit einem einzigen Wort: haar.",
      ]),
      look("hutWindow", "Fenster", [79, 5, 12, 54], (api) => [
        "Auf dem Fensterbrett liegen sechs Äpfel, keiner berührt den anderen.",
        api.hasFlag("gardenWolny")
          ? "In den Rahmen ist mit Bleistift ein Datum geschrieben: 14. Februar 1995. Layard weiß jetzt, was an dem Tag war."
          : "In den Rahmen ist mit Bleistift ein Datum geschrieben: 14. Februar 1995. Sonst nichts.",
      ]),
      look("hutApples", "Äpfel auf Zeitungspapier", [67.5, 71, 10.5, 20], () => [
        "In Reihen, nach Größe. Wer so Äpfel sortiert, hat auch schon Kabel sortiert.",
      ]),
      look("hutBed", "Bett", [78, 72, 22, 28], () => [
        "Ein schmales Bett, eine graue Decke. Ein Platz für einen, und er schläft ganz am Rand.",
      ]),
      {
        id: "korr",
        ...box([49, 31, 17.5, 60]),
        label: "Korr",
        kind: "talk",
        onUse: gardenKorr,
      },
      {
        id: "hutExit",
        ...box([0, 2, 10, 96]),
        label: "Hinaus auf den Weg",
        kind: "exit",
        exitDir: "left",
        onUse: (api) => api.goTo("gartenWeg"),
      },
    ],
  },

  /** Ende 5. Von hier führt nur das Gespräch am Ofen weiter. */
  gartenSonntag: {
    id: "gartenSonntag",
    background: sonntagBg,
    title: "Parzelle 24, Sonntag",
    intro:
      "9. November, kurz nach vier. Draußen ist es unter null. Drinnen riecht es nach Kaffee, Äpfeln und warmer Wolle.",
    hotspots: [
      look("sunWindow", "Fenster", [79, 5, 12, 54], () => [
        "Es wird dunkel. Weit hinten gehen in E67 die Lichter an, eins nach dem anderen.",
        "In 2611 bleibt es heute dunkel.",
      ]),
      look("sunStools", "Freie Hocker", [38, 71, 23, 25], () => [
        "Sie sind für Leute, die noch nicht wissen, ob sie kommen.",
      ]),
      look("sunTable", "Tisch", [33, 52, 24, 17], () => [
        "Brot von Setsuko, Apfelstücke auf einem Teller. Kein Becher passt zum anderen, jeder hat seinen mitgebracht.",
      ]),
      {
        id: "sunDoor",
        ...box([0, 2, 10, 96]),
        label: "Tür zum Garten",
        kind: "look",
        onUse: sundayDoor,
      },
      talk("sunKorr", "Korr", "sonntagKorr", [47, 23, 10.5, 28]),
      talk("sunKora", "Kora Lindt", "sonntagKora", [37.5, 35, 9.5, 17]),
      talk("sunPhilippe", "Philippe", "sonntagPhilippe", [62, 22, 9.5, 25]),
      talk("sunSetsuko", "Setsuko Arai", "sonntagSetsuko", [57, 36, 10, 46]),
      talk("sunNeighbor", "Der Nachbar aus 2615", "sonntagEnde", [22, 36, 13, 47]),
    ],
  },
};
