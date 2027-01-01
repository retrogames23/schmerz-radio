import type { SceneId } from "./types";

/** Kleine Bewegungen im Raum. Orte und Größen in % des Szenenbilds. */
export type RoomEffect =
  | {
      /** Lichtschein: atmet sanft, flackert selten oder zieht wie Wolken. */
      kind: "glow";
      x: number;
      y: number;
      w: number;
      h: number;
      color: "warm" | "cool" | "amber" | "daylight";
      tempo: "calm" | "flicker" | "clouds";
      /** Versatz in Sekunden, damit benachbarte Lichter nicht im Takt gehen. */
      delay?: number;
    }
  | {
      /** Dampf oder Rauch; x/y ist die Stelle, an der er aufsteigt. */
      kind: "steam";
      x: number;
      y: number;
      w: number;
      h: number;
      smoke?: boolean;
    }
  | { kind: "dust"; x: number; y: number; w: number; h: number }
  | { kind: "cursor"; x: number; y: number; color: string }
  | { kind: "instruments" };

export const ROOM_LIFE: Partial<Record<SceneId, readonly RoomEffect[]>> = {
  // Walter: Messgeräte, Röhren, Aschenbecher
  apt1103: [
    { kind: "glow", x: 16, y: 25, w: 32, h: 44, color: "warm", tempo: "flicker" },
    { kind: "glow", x: 19.6, y: 9, w: 3, h: 9, color: "amber", tempo: "calm" },
    { kind: "glow", x: 21.6, y: 9.2, w: 3, h: 9, color: "amber", tempo: "calm", delay: -4 },
    { kind: "glow", x: 24.3, y: 10, w: 3, h: 9, color: "amber", tempo: "calm", delay: -7 },
    { kind: "instruments" },
    { kind: "steam", x: 17, y: 67.5, w: 3, h: 20, smoke: true },
  ],
  aptMira4601: [
    { kind: "glow", x: 45, y: 3, w: 44, h: 26, color: "cool", tempo: "flicker" },
    { kind: "glow", x: 73, y: 56, w: 22, h: 36, color: "amber", tempo: "calm" },
    { kind: "cursor", x: 71.6, y: 58.7, color: "#ffc48a" },
  ],
  room1532: [
    { kind: "glow", x: 41, y: 2, w: 40, h: 34, color: "warm", tempo: "calm" },
    { kind: "glow", x: 35.4, y: 43, w: 14, h: 24, color: "warm", tempo: "flicker" },
    { kind: "steam", x: 38.2, y: 48.5, w: 3.4, h: 14 },
    { kind: "cursor", x: 25.7, y: 56.7, color: "#e8b46c" },
  ],
  libraryE71: [
    { kind: "glow", x: 31.5, y: 32, w: 30, h: 60, color: "daylight", tempo: "clouds" },
    { kind: "dust", x: 24, y: 40, w: 18, h: 34 },
  ],
  apt1104: [
    { kind: "glow", x: 38, y: 24, w: 46, h: 48, color: "daylight", tempo: "clouds" },
    { kind: "glow", x: 53.2, y: 39, w: 9, h: 14, color: "warm", tempo: "flicker" },
    { kind: "steam", x: 89.7, y: 71, w: 4, h: 16 },
  ],
  apt2612: [
    { kind: "glow", x: 37, y: 26, w: 46, h: 66, color: "warm", tempo: "flicker" },
    { kind: "dust", x: 28, y: 34, w: 20, h: 26 },
    { kind: "cursor", x: 62.6, y: 38.7, color: "#ffe2b0" },
  ],
  apt1102: [
    { kind: "glow", x: 51.7, y: 9, w: 44, h: 34, color: "warm", tempo: "calm" },
    { kind: "glow", x: 42, y: 39, w: 18, h: 30, color: "warm", tempo: "flicker" },
    { kind: "steam", x: 52.8, y: 67, w: 2.6, h: 12 },
  ],
  apt2613: [
    { kind: "glow", x: 60.5, y: 9, w: 34, h: 24, color: "cool", tempo: "flicker" },
    { kind: "glow", x: 67.5, y: 54, w: 24, h: 40, color: "warm", tempo: "calm" },
  ],
};
