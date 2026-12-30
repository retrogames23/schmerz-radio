/** Mundstellung: 0 geschlossen … 1 weit offen; `round` von -1 (breit) bis 1 (spitz). */
export interface MouthShape {
  open: number;
  round: number;
}

const CLOSED: MouthShape = { open: 0, round: 0 };

/** Grobe Mundform und Dauer (relativ) je Buchstabe. */
function shapeOf(ch: string): [open: number, round: number, length: number] {
  if ("aä".includes(ch)) return [1, -0.2, 1.3];
  if ("e".includes(ch)) return [0.5, -0.5, 1];
  if ("iy".includes(ch)) return [0.38, -0.8, 1];
  if ("oö".includes(ch)) return [0.72, 0.8, 1.2];
  if ("uü".includes(ch)) return [0.4, 1, 1.2];
  if ("mbp".includes(ch)) return [0, 0, 0.9];
  if ("fvw".includes(ch)) return [0.1, -0.1, 0.8];
  if (/[a-zß0-9]/.test(ch)) return [0.26, -0.1, 0.6];
  if (".!?…".includes(ch)) return [0, 0, 5];
  if (",;:—–".includes(ch)) return [0, 0, 3];
  return [0.08, 0, 0.5];
}

export interface MouthTrack {
  /** Geschätzte Sprechdauer ohne Tonspur, in ms. */
  durationMs: number;
  /** Mundform an einer Stelle der Zeile, 0 … 1. */
  at: (progress: number) => MouthShape;
}

/** Durchschnittliche Dauer einer Längeneinheit: gut 14 Zeichen je Sekunde. */
const UNIT_MS = 74;

/**
 * Leitet aus dem Text ab, wie sich der Mund bewegt. Das ist keine echte
 * Lautanalyse; bei der Größe der Gesichter im Bild reicht der Rhythmus.
 */
export function mouthTrack(text: string): MouthTrack {
  const spoken = text
    .replace(/\[[^\]]*\]/g, "")
    .toLowerCase()
    .trim();
  if (!/[a-zäöüß0-9]/.test(spoken)) return { durationMs: 0, at: () => CLOSED };
  const keys: { end: number; open: number; round: number }[] = [];
  let total = 0;
  for (const ch of spoken) {
    const [open, round, length] = shapeOf(ch);
    total += length;
    keys.push({ end: total, open, round });
  }
  return {
    durationMs: total * UNIT_MS,
    at(progress) {
      if (!(progress >= 0 && progress < 1)) return CLOSED;
      const pos = progress * total;
      let lo = 0;
      let hi = keys.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (keys[mid].end > pos) hi = mid;
        else lo = mid + 1;
      }
      return keys[lo];
    },
  };
}
