/** Einstellungen des Programms Preferences. „Save“ merkt sie dauerhaft, „Use“ bis zum nächsten Laden. */
export interface Prefs {
  /** Vier Farben, je drei Werte von 0 bis 15. */
  colors: number[][];
  /** 16 × 16 Bildpunkte, 0 = durchsichtig. */
  pointer: string[];
  pointerColors: number[][];
  text: 60 | 80;
  interlace: boolean;
  cli: boolean;
  /** Doppelklick in Millisekunden. */
  doubleClick: number;
  mouseSpeed: 1 | 2 | 4;
  keyDelay: number;
  keySpeed: number;
  shiftX: number;
  shiftY: number;
  baud: number;
  printer: string;
  port: "Parallel" | "Serial";
  handshake: string;
  /** Verstellte Uhr, in Millisekunden. */
  clock: number;
}
const POINTER = [
  "1100000000000000",
  "1211000000000000",
  "0122110000000000",
  "0122221100000000",
  "0012222211000000",
  "0012222111000000",
  "0001222100000000",
  "0001221210000000",
  "0000121121000000",
  "0000110012100000",
  "0000000001210000",
  "0000000000100000",
  "0000000000000000",
  "0000000000000000",
  "0000000000000000",
  "0000000000000000",
];
export const DEFAULT_PREFS: Prefs = {
  colors: [
    [0, 5, 10],
    [15, 15, 15],
    [0, 0, 2],
    [15, 8, 0],
  ],
  pointer: POINTER,
  pointerColors: [
    [0, 0, 0],
    [13, 2, 2],
    [14, 12, 12],
  ],
  text: 80,
  interlace: false,
  cli: true,
  doubleClick: 500,
  mouseSpeed: 2,
  keyDelay: 2,
  keySpeed: 3,
  shiftX: 0,
  shiftY: 0,
  baud: 2400,
  printer: "Epson",
  port: "Parallel",
  handshake: "RTS/CTS",
  clock: 0,
};
export const css = (c: number[]) => `rgb(${c.map((v) => v * 17).join(",")})`;

const KEY = "schmerz-radio.amiga-prefs.v1";
export function loadPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Prefs> | null;
    // Halbe oder fremde Daten verwerfen, statt den Schirm unlesbar zu machen.
    if (p && p.colors?.length === 4 && p.pointer?.length === 16 && p.pointerColors?.length === 3)
      return { ...DEFAULT_PREFS, ...p };
  } catch {
    /* kein Speicher: Werkseinstellung */
  }
  return DEFAULT_PREFS;
}
export function savePrefs(p: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* gilt dann nur für diese Sitzung */
  }
}

/** Mauszeiger als CSS-Cursor in der Größe der Workbench-Pixel. */
export function pointerCss(p: Prefs, sx: number, sy: number): string {
  const rects = p.pointer
    .flatMap((r, y) =>
      [...r].map((v, x) =>
        v === "0"
          ? ""
          : `<rect x='${x}' y='${y}' width='1' height='1' fill='${css(p.pointerColors[+v])}'/>`,
      ),
    )
    .join("");
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${16 * sx}' height='${16 * sy}' viewBox='0 0 16 16' preserveAspectRatio='none' shape-rendering='crispEdges'>${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0, default`;
}

/** Tag und Stunde kommen aus der Geschichte, Minuten und Sekunden laufen mit. */
export function amigaNow(day: number, hour: number, offset = 0): Date {
  const real = new Date();
  const d = new Date(1997, 10, day, hour, real.getMinutes(), real.getSeconds());
  return new Date(d.getTime() + offset);
}
