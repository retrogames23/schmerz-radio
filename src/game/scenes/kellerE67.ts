import { clickDistributor } from "../dialogs/raetselAkt2";
import kellerBg from "@/assets/scene-keller-e67.jpg";
import { searchHeating } from "../dialogs/suche";
import type { Scene } from "../types";

/**
 * Keller E67 — Heizungszentrale unter der Lobby.
 *
 * Zweiter Weg an Miras Terminal: Wer Strang 46 hochdreht, treibt Mira
 * aus ihrer Wohnung. Hinunter geht es nur im Aufzug mit Bodos Vierkant-
 * schlüssel (und den gibt es erst nach der Thermoskanne).
 */
export const kellerE67Scenes: Record<string, Scene> = {
  kellerE67: {
    id: "kellerE67",
    background: kellerBg,
    title: "Keller E67 — Heizungszentrale",
    intro:
      "Betonboden, Holzpaletten, eine Leuchte im Drahtkorb. Quer durch den Raum ein Blechkasten in verwaschenem Giftgrün über altem Orange, an den Kanten Rost, oben ein gepanzerter Schlauch. Darunter sieben Steigstränge mit geriffelten Alu-Drehknöpfen. Es riecht nach heißem Staub.",
    hotspots: [
      {
        id: "heatingControl",
        x: 34,
        y: 30,
        w: 46,
        h: 42,
        label: "Heizungssteuerung — Steigstränge",
        kind: "use",
        onUse: (api) => {
          if (searchHeating(api)) return;
          if (api.hasFlag("act2Started")) {
            api.showText(
              api.hasFlag("heatingStrang46Raised")
                ? [
                    "Regler vier steht wieder auf null. Layard war das nicht.",
                    "Am Knopf ist ein Strich mit Filzstift: bis hierhin.",
                  ]
                : ["Sieben Regler, alle auf ihrem Strich. Layard lässt die Finger davon."],
            );
            return;
          }
          if (api.hasFlag("heatingStrang46Raised")) {
            api.startDialog("strang46");
            return;
          }
          if (api.hasFlag("miraConfrontedTrespass")) {
            api.showText([
              "Noch einmal? Mira weiß inzwischen, wer hier unten dreht.",
              "Layard nimmt die Hand wieder weg.",
            ]);
            return;
          }
          if (!api.hasFlag("knowsStrang46")) {
            api.showText([
              "Sieben Drehknöpfe, sieben Steigstränge. Die Beschriftung ist",
              "handgeschriebenes Klebeband, dreimal überklebt und nicht zu lesen.",
              "Welcher Strang welchen Korridor versorgt, steht hier nicht —",
              "Layard dreht nicht auf Verdacht an fremder Betriebstechnik.",
            ]);
            return;
          }
          api.setFlag("heatingStrang46Raised");
          api.clearFlag("miraHeatLowered");
          api.setFlag("miraFlatOpen");
          api.showText([
            "Vierter Knopf von links, Strang 46.",
            "Layard dreht ihn bis zum Anschlag. Der Schlauch über dem Kasten",
            "beginnt zu zittern; irgendwo weit oben füllt sich ein Rohr.",
            "[ Steigstrang 46 steht auf Maximum. In Korridor 46 wird es warm. ]",
          ]);
        },
      },
      {
        id: "wartungsblatt",
        x: 7.5,
        y: 34,
        w: 8,
        h: 14,
        label: "Wartungsblatt",
        kind: "look",
        onUse: (api) => {
          const known = api.hasFlag("knowsStrang46");
          if (!known) api.setFlag("knowsStrang46");
          api.showText([
            "Ein Blatt, an vier Ecken an die Wand geklebt, wellig von der Feuchtigkeit.",
            "Spalten: Datum, Strang, Handzeichen. Die letzten Einträge sind Jahre alt.",
            "„Strang 46 — Korridor 46, Steigleitung A bis D. Regler vier.“",
            ...(known
              ? []
              : ["[ Layard weiß jetzt, welcher Regler zu Korridor 46 gehört. ]"]),
            "Weiter unten, 1991: dasselbe Handzeichen immer wieder — I. K., Sektor-",
            // Mira hat den Strang am Morgen selbst abgedreht und es eingetragen.
            ...(api.hasFlag("act2Started") && api.hasFlag("heatingStrang46Raised")
              ? [
                  "Elektriker E67-3804. Dann sechs Jahre nichts, und darunter, frisch:",
                  "„7. 11. 97, Strang 46, M. K.“",
                ]
              : ["Elektriker E67-3804. Danach hört die Spalte einfach auf."]),
          ]);
        },
      },
      {
        id: "rohrpostKeller",
        x: 20,
        y: 34,
        w: 12,
        h: 16,
        label: "Rohrpost-Verteiler",
        kind: "use",
        onUse: clickDistributor,
      },
      {
        id: "kellerLaundry",
        x: 10,
        y: 18,
        w: 24,
        h: 12,
        label: "Wäscheleinen",
        kind: "look",
        onUse: (api) =>
          api.showText([
            "Zwei Leinen, drei Kleidungsstücke, alle steif vor Staub.",
            "Sie hängen hier so lange, dass niemand mehr behaupten würde,",
            "sie gehörten ihm.",
          ]),
      },
      {
        id: "kellerExit",
        x: 0,
        y: 55,
        w: 9,
        h: 45,
        label: "Treppe hoch → Lobby",
        kind: "exit",
        onUse: (api) => api.goTo("floor1Lobby"),
      },
    ],
  },
};
