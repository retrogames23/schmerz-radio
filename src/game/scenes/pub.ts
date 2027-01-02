import pubBg from "@/assets/scene-pub.jpg";
import pubToiletBg from "@/assets/scene-pub-toilet.jpg";
import pubVestibuleBg from "@/assets/scene-pub-vestibule.jpg";
import type { Scene } from "../types";

/**
 * Kneipe „Zum stillen Funk" — Multiplayer-Knotenpunkt.
 * Das eigentliche Bar-Geschehen (Sitze, Chat, Bram) liegt im
 * <PubOverlay/>, das immer aktiv ist, wenn `scene === "pub"`.
 * Die Szene selbst hat nur die Tür zur Toilette und den Ausgang
 * zurück in den Verbindungsgang.
 */
export const pubScenes: Record<string, Scene> = {
  pubVestibule: {
    id: "pubVestibule",
    background: pubVestibuleBg,
    title: "Vorraum „Zum stillen Funk“",
    intro:
      "Ein schmaler Betonkasten. Über der Tür ein Schild, drunter ein Schloss. Rechts in die Wand gebolzt: eine Lautsprecher-Maske aus Bronze, Kupferkabel quellen darunter hervor wie Bart. Etwas öltropft.",
    hotspots: [
      {
        id: "marvSpeak",
        x: 63,
        y: 20.1,
        w: 22,
        h: 40.7,
        label: "MARV-9 ansprechen",
        kind: "talk",
        onUse: (api) => {
          api.setFlag("metMarv");
          // Fester Dialog zuerst; das freie Gespräch liegt als Knopf darin.
          api.startDialog("marvDoor");
        },
      },
      {
        id: "pubDoor",
        x: 32,
        y: 22,
        w: 22,
        h: 65,
        label: "Tür zur Kneipe",
        kind: "use",
        onUse: (api) => {
          if (api.hasFlag("marvUnlocked")) {
            api.goTo("pub");
          } else {
            api.showText([
              "MARV-9 (aus dem Lautsprecher, müde):",
              "„… nicht jetzt, Layard. Wir kennen uns kaum. Sag etwas. Oder geh.“",
              "Der Magnetriegel bleibt zu. Die bronzene Maske rechts daneben wartet.",
            ]);
          }
        },
      },
      {
        id: "leaveVestibule",
        x: 0,
        y: 0,
        w: 8,
        h: 100,
        label: "Zurück nach draußen",
        kind: "exit",
        exitDir: "left",
        onUse: (api) => api.goTo("passage"),
      },
    ],
  },
  pub: {
    id: "pub",
    background: pubBg,
    title: "Kneipe „Zum stillen Funk“",
    intro:
      "Niedrige Decke, Nikotinglanz auf den Wänden. Fünf Hocker an einer Theke, dahinter Bram. Hinten links: eine Tür mit dem von Hand gemalten Wort »Pissoir«.",
    hotspots: [
      // Direkt im Bild anklickbare Barhocker. Lösen über ein
      // CustomEvent das eigentliche Hinsetzen im PubOverlay aus.
      ...[
        { i: 0, x: 48.6, y: 60, w: 6.7, h: 4.7 },
        { i: 1, x: 49.8, y: 64.7, w: 7.2, h: 2.8 },
        { i: 2, x: 52, y: 67.5, w: 8, h: 3.8 },
        { i: 3, x: 54.4, y: 71.3, w: 9.4, h: 5 },
        { i: 4, x: 58.2, y: 76.3, w: 10.8, h: 7 },
      ].map((s) => ({
        id: `stool${s.i + 1}`,
        x: s.x,
        y: s.y,
        w: s.w,
        h: s.h,
        label: `Hocker ${s.i + 1}: setzen`,
        kind: "use" as const,
        onUse: () => {
          window.dispatchEvent(
            new CustomEvent("pub:takeSeat", { detail: { index: s.i } }),
          );
        },
      })),
      {
        id: "bram",
        x: 72,
        y: 29,
        w: 18.5,
        h: 31,
        label: "Bram ansprechen",
        kind: "talk",
        onUse: () => {
          window.dispatchEvent(new CustomEvent("pub:bram"));
        },
      },
      {
        id: "toToilet",
        x: 34.6,
        y: 37,
        w: 8.7,
        h: 33.5,
        label: "Tür: Toilette",
        kind: "exit",
        exitDir: "left",
        onUse: (api) => api.goTo("pubToilet"),
      },
      {
        id: "leavePub",
        wayOut: true,
        x: 16.1,
        y: 27.7,
        w: 12,
        h: 50,
        label: "Hinaus in den Gang",
        kind: "exit",
        exitDir: "right",
        onUse: (api) => api.goTo("passage"),
      },
    ],
  },
  pubToilet: {
    id: "pubToilet",
    background: pubToiletBg,
    title: "Toilette — „Zum stillen Funk“",
    intro:
      "Eine Wand voller Schichten: Stift auf Stift, Satz auf Satz. Hier hat jeder seine Spur hinterlassen.",
    hotspots: [
      // Die Kritzeleien und das Eingabefeld liegen im <ToiletWallOverlay/>.
      {
        id: "condomAutomat",
        x: 27.5,
        y: 22.5,
        w: 11.5,
        h: 40,
        label: "Kondomautomat",
        kind: "use",
        onUse: (api) => api.openCondomAutomat(),
      },
      {
        id: "leaveToilet",
        x: 84.5,
        y: 20,
        w: 11.5,
        h: 80,
        label: "Zurück in die Kneipe",
        kind: "exit",
        exitDir: "right",
        onUse: (api) => api.goTo("pub"),
      },
    ],
  },
};