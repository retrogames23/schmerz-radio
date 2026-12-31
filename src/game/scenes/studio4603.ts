import studioBg from "@/assets/scene-studio-4603.jpg";
import knockBg from "@/assets/scene-studio-4603-dienst.jpg";
import { studioPhone, studioTalk } from "../dialogs/studio";
import type { GameApi, Hotspot, Scene } from "../types";

/** Sobald es geklopft hat, zeigt das Bild die Tür, und nur sie zählt noch. */
const before = (api: GameApi) => !api.hasFlag("act3Knock");

type Box = [x: number, y: number, w: number, h: number];
const box = ([x, y, w, h]: Box) => ({ x, y, w, h });

const person = (id: string, label: string, dialog: string, at: Box): Hotspot => ({
  id,
  ...box(at),
  label,
  kind: "talk",
  visible: before,
  onUse: (api) => studioTalk(api, dialog),
});

const thing = (id: string, label: string, at: Box, text: (api: GameApi) => string[]): Hotspot => ({
  id,
  ...box(at),
  label,
  kind: "look",
  visible: before,
  onUse: (api) => api.showText(text(api)),
});

// Klickflächen nach dem Bildauftrag geschätzt, beim Einbau des Bildes anpassen.
export const studio4603Scenes: Record<string, Scene> = {
  studio4603: {
    id: "studio4603",
    background: (api) => (before(api) ? studioBg : knockBg),
    title: "Wohnung 4603",
    intro:
      "Es ist warm und riecht nach Staub und Brot. Aus keinem Lautsprecher kommt ein Ton. Was hier läuft, hört man nur woanders.",
    hotspots: [
      thing("boxes4603", "Kartons", [18, 34, 11, 22], (api) => [
        "Kartons, jeder so groß wie ein Schuhkarton. Die meisten sind leer.",
        api.hasFlag("elsnerOrderTold")
          ? "Hundertzwanzig müssen es gewesen sein. In einem liegt noch ein Zettel in einer fremden Schrift: „Leise. Halbe Stunde. Dann essen.“"
          : "In einem liegt noch ein Zettel: „Leise. Halbe Stunde. Dann essen.“",
      ]),
      thing("amp4603", "Verstärker", [40, 16, 12, 52], () => [
        "Ein Industrieverstärker in einem Stahlgestell. Zwei Röhren glühen. Das Kabel führt neben dem Heizungsrohr in die Decke.",
        "Die Zeiger stehen still. Layard hat es sich lauter vorgestellt.",
      ]),
      thing("tapes4603", "Bandmaschinen", [54, 34, 22, 20], (api) => [
        api.hasFlag("act3KoraConvinced")
          ? "Eine Maschine steht. Auf der anderen läuft das Band weiter."
          : "Zwei Bandmaschinen. Läuft eine leer, übernimmt die andere. Es gibt keine Lücke.",
        "Auf den Spulen steht nur ein Datum. Das älteste ist der 19. September.",
      ]),
      thing("typewriter4603", "Schreibmaschine", [82, 48, 11, 12], () => [
        "Eine mechanische Schreibmaschine. Das kleine e sitzt etwas zu hoch.",
        "Daneben ein Stapel abgeschnittener Zettel, alle mit demselben Satz: „Für schlaflose Nächte.“",
      ]),
      thing("bread4603", "Brot und Becher", [38, 74, 20, 14], (api) => [
        "Ein angeschnittenes Graubrot und fünf Becher, keiner wie der andere.",
        ...(api.hasFlag("act3Shopped") ? ["Kroll hatte recht: keine Butter."] : []),
      ]),
      person("torben4603", "Torben Heise", "studioTorben", [8, 40, 11, 48]),
      person("gero4603", "Gero Malchow", "studioGero", [30, 22, 11, 58]),
      person("kora4603", "Kora Lindt", "studioKora", [57, 36, 12, 44]),
      person("vera4603", "Vera Kesten", "studioVera", [86, 28, 11, 62]),
      person("setsuko4603", "Setsuko Arai", "studioSetsuko", [68, 54, 14, 42]),
      {
        id: "phone4603",
        ...box([13, 26, 5, 14]),
        label: "Wandtelefon",
        kind: "use",
        visible: before,
        onUse: studioPhone,
      },
      {
        id: "leave4603",
        ...box([0, 8, 8, 84]),
        label: "Zurück in den Korridor",
        kind: "exit",
        visible: before,
        onUse: (api) => api.goTo("corridor46"),
      },
      {
        id: "officers4603",
        ...box([25, 10, 50, 85]),
        label: "Ordnungsdienst",
        kind: "talk",
        visible: (api) => !before(api),
        onUse: (api) => api.startDialog("studioKlopfen"),
      },
    ],
  },
};
