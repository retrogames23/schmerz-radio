import studioBg from "@/assets/scene-studio-4603.jpg";
import knockBg from "@/assets/scene-studio-4603-dienst.jpg";
import { studioPhone, studioPlan, studioTalk } from "../dialogs/studio";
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

export const studio4603Scenes: Record<string, Scene> = {
  studio4603: {
    id: "studio4603",
    background: (api) => (before(api) ? studioBg : knockBg),
    title: "Wohnung 4603",
    intro:
      "Es ist warm und riecht nach Staub und Brot. Aus keinem Lautsprecher kommt ein Ton. Was hier läuft, hört man nur woanders.",
    hotspots: [
      thing("amp4603", "Verstärker", [39, 33, 9.2, 42], () => [
        "Ein Industrieverstärker, so hoch wie ein Mensch. Zwei Röhren glühen. Das Kabel führt neben dem Heizungsrohr in die Decke.",
        "Obenauf steht ein kleines graues Gerät mit offenem Deckel. Dieselbe Schaltung wie in Layards Radio. Alles andere ist nur dazu da, dass man sie im ganzen Sektor empfängt.",
        "Die Zeiger stehen still. Layard hat es sich lauter vorgestellt.",
      ]),
      thing("tapes4603", "Bandmaschinen", [53, 43, 6.5, 13], (api) => [
        api.hasFlag("act3KoraConvinced")
          ? "Eine Maschine steht. Auf der anderen läuft das Band weiter."
          : "Zwei Bandmaschinen. Läuft eine leer, übernimmt die andere. Es gibt keine Lücke.",
        "Auf den Spulen steht nur ein Datum. Das älteste ist der 19. September.",
      ]),
      thing("typewriter4603", "Schreibmaschine", [75.5, 51, 7, 13], () => [
        "Eine mechanische Schreibmaschine. Das kleine e sitzt etwas zu hoch.",
        "Daneben ein Stapel abgeschnittener Zettel, alle mit demselben Satz: „Für schlaflose Nächte.“",
      ]),
      thing("bread4603", "Brot und Becher", [50.5, 75, 21, 18], (api) => [
        "Ein angeschnittenes Graubrot und fünf Becher, keiner wie der andere.",
        ...(api.hasFlag("act3Shopped") ? ["Kroll hatte recht: keine Butter."] : []),
      ]),
      {
        id: "plan4603",
        ...box([60, 25, 6.5, 15]),
        label: "Bandplan",
        kind: "look",
        visible: before,
        onUse: studioPlan,
      },
      person("torben4603", "Torben Heise", "studioTorben", [21, 43, 10, 43]),
      person("gero4603", "Gero Malchow", "studioGero", [30, 31, 10.5, 47]),
      person("kora4603", "Kora Lindt", "studioKora", [59.5, 41, 7.8, 37]),
      person("vera4603", "Vera Kesten", "studioVera", [69.5, 32, 7.3, 47]),
      thing("mixer4603", "Mischpult", [66.4, 49, 4, 9], (api) => [
        "Ein kleines Mischpult, die Regler mit Klebeband markiert. Darunter klemmt ein Zettel: „Leise. Halbe Stunde. Dann essen.“",
        api.hasFlag("elsnerCalled")
          ? "Das kann nur von Konrad Elsner sein. Ein Zettel für hundertzwanzig Stück, und er liegt hier."
          : "Die Schrift ist eine andere als auf den Bändern.",
      ]),
      person("setsuko4603", "Setsuko Arai", "studioSetsuko", [82, 51, 9.5, 40]),
      {
        id: "phone4603",
        ...box([18.8, 37, 4, 16]),
        label: "Wandtelefon",
        kind: "use",
        visible: before,
        onUse: studioPhone,
      },
      {
        id: "leave4603",
        ...box([4, 9, 13.5, 89]),
        label: "Zurück in den Korridor",
        kind: "exit",
        visible: before,
        onUse: (api) => api.goTo("corridor46"),
      },
      {
        id: "officers4603",
        ...box([24, 32, 18, 63]),
        label: "Ordnungsdienst",
        kind: "talk",
        visible: (api) => !before(api),
        onUse: (api) => api.startDialog("studioKlopfen"),
      },
    ],
  },
};
