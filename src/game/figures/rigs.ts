import { miraIsHome } from "../miraState";
import type { GameApi, SceneId } from "../types";
import { bodoIsAway, philippeWaitsInCorridor36 } from "../scenes/_shared";

/**
 * Lebendige Figuren: Markierungspunkte in Bildpixeln des Szenenbilds.
 *
 * Die Figuren sind fest in die Hintergründe gemalt. Statt neuer Bilder
 * wird das vorhandene Bild an diesen Stellen leicht verformt (Lider, Mund,
 * Kinn, Kopf, Schultern), siehe `LivingFigure.tsx`. Für eine weitere Figur
 * braucht es nur einen Eintrag hier. Freigestellte Figuren (Philippe, Mira)
 * bekommen ihren Rig über `NpcSprite.rig` in der Szene.
 */
type Point = readonly [x: number, y: number];

export interface FigureEye {
  /** Augenwinkel links und rechts im Bild. */
  left: Point;
  right: Point;
  /** Abstand der Lidränder von der Linie zwischen den Augenwinkeln. */
  upper: number;
  lower: number;
}

export interface FigureRig {
  /** Sprecher in den Dialogen; bei dessen Zeilen bewegt sich der Mund. */
  speaker: string;
  /** Größe des Szenenbilds, auf das sich alle Angaben beziehen. */
  image: Point;
  /** Größe des Gesichts im Bild, 1 = Sachbearbeiterin in Zimmer 5011. */
  scale: number;
  /** Weite von Atem und Kopfbewegung in Bildpixeln, 1 = wie in Zimmer 5011. */
  move: number;
  /** Die Brauen liegen dicht über den Augen: Lidhaut von unterhalb nehmen. */
  deepEyes?: boolean;
  /** Freigestelltes Bild mit durchsichtigem Rand. */
  cutout?: boolean;
  /** Nur zeigen, wenn die Figur gerade im Bild ist. */
  visible?: (api: GameApi) => boolean;
  /** Bildausschnitt, der neu gezeichnet wird. */
  area: { x: number; y: number; w: number; h: number };
  /** Fehlt, wenn die Augen im Bild nicht zu sehen oder geschlossen sind. */
  eyes?: readonly [FigureEye, FigureEye];
  /** Mundwinkel und wie tief die Lippenlinie dazwischen durchhängt. */
  mouth?: {
    left: Point;
    right: Point;
    sag: number;
    /** Mund ist offen gemalt: Die Linie ist die Unterkante der Zahnreihe. */
    teeth?: boolean;
  };
  /** Unterkante des Kinns und Stelle am Hals, ab der nichts mehr mitgeht. */
  chin: number;
  throat: number;
  /** Kopf als Ellipse; er dreht sich um `neck`. */
  head: { center: Point; radius: Point };
  neck: Point;
  /** Oberkörper als Ellipse; ab `still` (Hände, Tisch) bewegt sich nichts. */
  body: { center: Point; radius: Point; still: number };
}

/** Philippe als Freisteller (npc-philippe.png). */
export const PHILIPPE_RIG: FigureRig = {
  speaker: "PHILIPPE",
  image: [404, 1280],
  scale: 0.9,
  move: 2,
  deepEyes: true,
  cutout: true,
  area: { x: 0, y: 0, w: 404, h: 1280 },
  eyes: [
    { left: [156.5, 107.5], right: [178, 106], upper: 4.4, lower: 5.4 },
    { left: [202.5, 104.5], right: [225, 106], upper: 6, lower: 6 },
  ],
  mouth: { left: [173, 163.5], right: [211, 161.5], sag: -1.6 },
  chin: 195,
  throat: 214,
  head: { center: [215, 102], radius: [84, 108] },
  neck: [232, 208],
  body: { center: [205, 400], radius: [260, 330], still: 640 },
};

/** Mira als Freisteller (npc-mira.png). */
export const MIRA_RIG: FigureRig = {
  speaker: "MIRA",
  image: [512, 896],
  scale: 0.68,
  move: 1.3,
  cutout: true,
  area: { x: 0, y: 0, w: 512, h: 896 },
  eyes: [
    { left: [221.5, 106], right: [238, 110], upper: 3.8, lower: 3.4 },
    { left: [253, 111.5], right: [268.5, 114.5], upper: 3.8, lower: 3.6 },
  ],
  mouth: { left: [228.5, 141.5], right: [251, 145.5], sag: -1.2 },
  chin: 163,
  throat: 178,
  head: { center: [233, 100], radius: [68, 76] },
  neck: [230, 174],
  body: { center: [235, 290], radius: [150, 190], still: 450 },
};

/** Derselbe Freisteller, verkleinert in ein Szenenbild gemalt. */
function painted(
  rig: FigureRig,
  k: number,
  [dx, dy]: Point,
  image: Point,
  area: FigureRig["area"],
): FigureRig {
  const at = ([x, y]: Point): Point => [dx + k * x, dy + k * y];
  const eye = (e: FigureEye): FigureEye => ({
    left: at(e.left),
    right: at(e.right),
    upper: k * e.upper,
    lower: k * e.lower,
  });
  return {
    ...rig,
    cutout: false,
    image,
    area,
    scale: k * rig.scale,
    move: k * rig.scale,
    eyes: rig.eyes && [eye(rig.eyes[0]), eye(rig.eyes[1])],
    mouth: rig.mouth && {
      left: at(rig.mouth.left),
      right: at(rig.mouth.right),
      sag: k * rig.mouth.sag,
    },
    chin: dy + k * rig.chin,
    throat: dy + k * rig.throat,
    head: { center: at(rig.head.center), radius: [k * rig.head.radius[0], k * rig.head.radius[1]] },
    neck: at(rig.neck),
    body: {
      center: at(rig.body.center),
      radius: [k * rig.body.radius[0], k * rig.body.radius[1]],
      still: dy + k * rig.body.still,
    },
  };
}

export const FIGURE_RIGS: Partial<Record<SceneId, FigureRig>> = {
  zvsRoom5011: {
    speaker: "SASSE",
    scale: 1,
    move: 1,
    image: [1536, 864],
    area: { x: 610, y: 165, w: 390, h: 395 },
    eyes: [
      { left: [784, 277.2], right: [808.5, 281.5], upper: 5.2, lower: 5 },
      { left: [831, 283], right: [858, 286], upper: 5.4, lower: 5.4 },
    ],
    mouth: { left: [796, 319.5], right: [835, 325.5], sag: 3.6 },
    chin: 352,
    throat: 372,
    head: { center: [818, 274], radius: [80, 98] },
    neck: [813, 374],
    body: { center: [805, 465], radius: [185, 150], still: 540 },
  },
  apt2613: {
    ...painted(PHILIPPE_RIG, 0.7, [897, 168], [1376, 768], { x: 900, y: 150, w: 280, h: 480 }),
    move: 1.1,
  },
  corridor36: {
    speaker: "PHILIPPE",
    visible: philippeWaitsInCorridor36,
    image: [1584, 672],
    scale: 0.28,
    move: 0.75,
    deepEyes: true,
    area: { x: 1040, y: 226, w: 130, h: 200 },
    eyes: [
      { left: [1091.5, 268.2], right: [1098.5, 268], upper: 1.5, lower: 1.5 },
      { left: [1106.5, 268], right: [1114, 268], upper: 1.6, lower: 1.6 },
    ],
    mouth: { left: [1097.5, 286.5], right: [1109.5, 286], sag: -0.4 },
    chin: 293.5,
    throat: 300,
    head: { center: [1107, 268], radius: [21, 28] },
    neck: [1110, 298],
    body: { center: [1107, 345], radius: [55, 75], still: 405 },
  },
  // Mira liest: Augen gesenkt, Gesicht im Profil. Sie atmet und bewegt den Kopf.
  aptMira4601: {
    speaker: "MIRA",
    visible: (api) => miraIsHome(api.hasFlag),
    image: [1376, 768],
    scale: 0.7,
    move: 1,
    area: { x: 215, y: 285, w: 270, h: 330 },
    chin: 418,
    throat: 432,
    head: { center: [390, 362], radius: [62, 68] },
    neck: [368, 425],
    body: { center: [330, 480], radius: [115, 110], still: 540 },
  },
  libraryE71: {
    speaker: "HERBERT",
    image: [1376, 768],
    scale: 0.5,
    move: 0.9,
    area: { x: 725, y: 60, w: 320, h: 480 },
    eyes: [
      { left: [831.5, 167.5], right: [844.5, 167.5], upper: 2.2, lower: 2.4 },
      { left: [868, 165.5], right: [880.5, 165], upper: 2.4, lower: 2.2 },
    ],
    mouth: { left: [842, 204.7], right: [880.4, 201.8], sag: 1.5 },
    chin: 229,
    throat: 240,
    head: { center: [868, 157], radius: [57, 78] },
    neck: [875, 235],
    body: { center: [885, 370], radius: [135, 150], still: 430 },
  },
  room1532: {
    speaker: "OKWU",
    image: [1376, 768],
    scale: 0.55,
    move: 0.9,
    area: { x: 515, y: 125, w: 285, h: 440 },
    eyes: [
      { left: [627.5, 221], right: [641.5, 221], upper: 2.8, lower: 2.8 },
      { left: [663.5, 222], right: [676.5, 224], upper: 2.6, lower: 2.6 },
    ],
    mouth: { left: [633.5, 251], right: [668.6, 251.6], sag: 7, teeth: true },
    chin: 282,
    throat: 294,
    head: { center: [640, 215], radius: [62, 72] },
    neck: [650, 288],
    body: { center: [660, 400], radius: [120, 140], still: 510 },
  },
  apt1104: {
    speaker: "HANNE",
    image: [1920, 1088],
    scale: 0.62,
    move: 1.25,
    area: { x: 1040, y: 95, w: 350, h: 520 },
    eyes: [
      { left: [1192, 191.5], right: [1206.5, 195.5], upper: 3.2, lower: 3 },
      { left: [1230.5, 199], right: [1246, 203.5], upper: 3.2, lower: 3 },
    ],
    mouth: { left: [1195.7, 237.5], right: [1224.7, 245], sag: 2, teeth: true },
    chin: 271,
    throat: 284,
    head: { center: [1224, 195], radius: [64, 80] },
    neck: [1228, 278],
    body: { center: [1215, 420], radius: [155, 165], still: 500 },
  },
  apt1102: {
    speaker: "SETSUKO",
    image: [1536, 864],
    scale: 0.48,
    move: 0.9,
    area: { x: 780, y: 135, w: 320, h: 430 },
    eyes: [
      { left: [892.5, 214.5], right: [904.5, 215], upper: 2.6, lower: 3.2 },
      { left: [920, 213], right: [933, 211], upper: 2.8, lower: 3.4 },
    ],
    mouth: { left: [902.8, 241.6], right: [928.8, 239.9], sag: 1.7 },
    chin: 262,
    throat: 273,
    head: { center: [921, 213], radius: [57, 60] },
    neck: [920, 269],
    body: { center: [940, 400], radius: [130, 145], still: 510 },
  },
  // Bodo liest: Der Blick ist gesenkt, die Lider bleiben, wie sie sind.
  apt2612: {
    speaker: "BODO",
    visible: (api) => !bodoIsAway(api),
    image: [1376, 768],
    scale: 0.55,
    move: 0.9,
    area: { x: 195, y: 195, w: 290, h: 310 },
    mouth: { left: [336.5, 323], right: [368.5, 324], sag: -6.7 },
    chin: 343,
    throat: 354,
    head: { center: [337, 278], radius: [54, 67] },
    neck: [325, 345],
    body: { center: [330, 375], radius: [115, 100], still: 440 },
  },
  // Walter steht mit dem Rücken zum Betrachter: nur Atem und Kopf.
  apt1103: {
    speaker: "WALTER",
    image: [1376, 768],
    scale: 0.7,
    move: 1.1,
    area: { x: 325, y: 60, w: 300, h: 510 },
    chin: 224,
    throat: 238,
    head: { center: [425, 152], radius: [66, 76] },
    neck: [430, 215],
    body: { center: [470, 372], radius: [125, 170], still: 520 },
  },
};

/** Tiere: atmen nur. Lotti schläft auf dem Hocker, mit und ohne Bodo. */
export const PET_RIGS: Partial<Record<SceneId, FigureRig>> = {
  apt2612: {
    speaker: "",
    image: [1376, 768],
    scale: 0.5,
    move: 0.9,
    area: { x: 605, y: 440, w: 200, h: 125 },
    chin: 505,
    throat: 510,
    head: { center: [646, 505], radius: [1, 1] },
    neck: [660, 505],
    body: { center: [705, 510], radius: [58, 50], still: 545 },
  },
};
