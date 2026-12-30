import type { SceneId } from "../types";

/**
 * Lebendige Figuren: Markierungspunkte in Bildpixeln des Szenenbilds.
 *
 * Die Figuren sind fest in die Hintergründe gemalt. Statt neuer Bilder
 * wird das vorhandene Bild an diesen Stellen leicht verformt (Lider, Mund,
 * Kinn, Kopf, Schultern), siehe `LivingFigure.tsx`. Für eine weitere Figur
 * braucht es nur einen Eintrag hier.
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
  /** Bildausschnitt, der neu gezeichnet wird. */
  area: { x: number; y: number; w: number; h: number };
  eyes: readonly [FigureEye, FigureEye];
  /** Mundwinkel und wie tief die Lippenlinie dazwischen durchhängt. */
  mouth: { left: Point; right: Point; sag: number };
  /** Unterkante des Kinns und Stelle am Hals, ab der nichts mehr mitgeht. */
  chin: number;
  throat: number;
  /** Kopf als Ellipse; er dreht sich um `neck`. */
  head: { center: Point; radius: Point };
  neck: Point;
  /** Oberkörper als Ellipse; ab `still` (Hände, Tisch) bewegt sich nichts. */
  body: { center: Point; radius: Point; still: number };
}

export const FIGURE_RIGS: Partial<Record<SceneId, FigureRig>> = {
  zvsRoom5011: {
    speaker: "SASSE",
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
};
