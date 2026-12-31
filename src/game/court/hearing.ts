/**
 * Fremde Verfahren, die Layard sich ansehen kann, ohne dass sie auf ihn warten.
 *
 * Ein Verfahren ist eine Liste aus Sprecher und Text. Die Zeitpunkte ergeben
 * sich aus der Lesezeit. Alle beginnen mit der Gebäudeuhr (`clock.ts`); wer
 * später kommt, steigt mittendrin ein.
 */
export interface Hearing {
  id: string;
  room: string;
  /** Was auf dem Zettel neben der Tür steht. */
  notice: string;
  lines: HearingLine[];
  /** Danach ist der Saal leer. */
  endsAt: number;
}

export interface HearingLine {
  at: number;
  /** Ohne Sprecher: Man sieht etwas, niemand redet. */
  speaker?: string;
  text: string;
}

export type Raw = [speaker: string | null, text: string, pauseMs?: number];

/** Lesezeit einer Zeile, bis die nächste kommt. */
export const readingTime = (text: string) => 2600 + text.length * 52;

export function hearing(id: string, room: string, notice: string, raw: Raw[]): Hearing {
  let at = 0;
  const lines = raw.map(([speaker, text, pause = 0]) => {
    const line: HearingLine = { at, text, ...(speaker ? { speaker } : {}) };
    at += readingTime(text) + pause;
    return line;
  });
  return { id, room, notice, lines, endsAt: at };
}

/** Index der Zeile, die gerade dran ist. -1: Die Sitzung ist beendet. */
export function lineAt(h: Hearing, ms: number): number {
  if (ms >= h.endsAt) return -1;
  let i = 0;
  while (i + 1 < h.lines.length && h.lines[i + 1].at <= ms) i++;
  return i;
}
