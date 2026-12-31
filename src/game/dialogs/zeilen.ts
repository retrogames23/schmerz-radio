import type { DialogLine, DialogTree } from "../types";

/** Eine Zeile. `next` fehlt: Der Dialog endet hier. */
export const l = (
  id: string,
  speaker: DialogLine["speaker"],
  text: string,
  next?: string,
  extra: Partial<DialogLine> = {},
): DialogLine => ({ id, speaker, text, ...(next ? { next } : { end: true }), ...extra });

/** Ein Dialog aus seinen Zeilen, die erste ist der Anfang. */
export const tree = (
  id: string,
  lines: DialogLine[],
  rest: Partial<DialogTree> = {},
): DialogTree => ({
  id,
  start: lines[0].id,
  lines: Object.fromEntries(lines.map((x) => [x.id, x])),
  ...rest,
});
