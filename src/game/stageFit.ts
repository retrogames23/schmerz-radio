/**
 * Wie ein Szenenbild auf der Bühne liegt und wo seine Klickzonen landen.
 * Zonen sind in Prozent des Bildes angegeben. Auf breiten Handys und
 * schmalen Tablets ist ein Teil des Bildes nicht zu sehen; eine Zone, die
 * dort liegt, wäre sonst unerreichbar.
 */
export type Rect = { left: number; top: number; width: number; height: number };
export type Box = { x: number; y: number; w: number; h: number };

/** Höchstens so viel verschwindet je Bildkante. Der Rest wird Rand. */
export const MAX_CROP = 0.05;
/** So breit und hoch (in % des Bildes) bleibt eine angeschnittene Zone mindestens. */
const MIN_W = 7;
const MIN_H = 11;
/** Fingerbreite: So weit daneben darf man auf dem Touchscreen tippen (CSS-Pixel). */
export const TAP_SLOP = 24;

export function fitImage(
  stage: { w: number; h: number },
  image: { w: number; h: number },
  fit: "cover" | "contain" = "cover",
): Rect {
  const contain = Math.min(stage.w / image.w, stage.h / image.h);
  const cover = Math.max(stage.w / image.w, stage.h / image.h);
  const scale = fit === "contain" ? contain : Math.min(cover, contain / (1 - 2 * MAX_CROP));
  const width = image.w * scale;
  const height = image.h * scale;
  return { left: (stage.w - width) / 2, top: (stage.h - height) / 2, width, height };
}

/** Der sichtbare Teil des Bildes, in Prozent des Bildes. */
export function visiblePart(stage: { w: number; h: number }, rect: Rect): Box {
  const x = Math.max(0, (-rect.left / rect.width) * 100);
  const y = Math.max(0, (-rect.top / rect.height) * 100);
  return { x, y, w: 100 - 2 * x, h: 100 - 2 * y };
}

function keepSpan(pos: number, size: number, from: number, to: number, min: number) {
  let a = Math.max(pos, from);
  let b = Math.min(pos + size, to);
  const want = Math.min(size, min);
  if (b - a < want) {
    if (pos + size / 2 > (from + to) / 2) {
      b = Math.min(Math.max(b, from + want), to);
      a = b - want;
    } else {
      a = Math.max(Math.min(a, to - want), from);
      b = a + want;
    }
  }
  return [a, b - a] as const;
}

/** Schneidet eine Zone auf den sichtbaren Teil zu und schiebt sie notfalls hinein. */
export function keepInView<T extends Box>(box: T, view: Box): T {
  const [x, w] = keepSpan(box.x, box.w, view.x, view.x + view.w, MIN_W);
  const [y, h] = keepSpan(box.y, box.h, view.y, view.y + view.h, MIN_H);
  if (x === box.x && y === box.y && w === box.w && h === box.h) return box;
  return { ...box, x, y, w, h };
}

/** Abstand eines Punktes zu einem Rechteck; 0, wenn er darin liegt. */
export function distanceTo(r: Rect, x: number, y: number): number {
  const dx = Math.max(r.left - x, 0, x - (r.left + r.width));
  const dy = Math.max(r.top - y, 0, y - (r.top + r.height));
  return Math.hypot(dx, dy);
}
