import type { DialogTree, StoryFlag } from "../types";

/**
 * Ein Verteiler ist eine Zeile mit Auswahl, zu der mehrere Antworten
 * zurückführen („Was wollen Sie wissen?“). Zeilen mit nur einem Vorgänger
 * gehören zu einer Szene und werden bei jedem Durchlauf neu erzählt.
 */
export function isDialogHub(tree: DialogTree, id: string): boolean {
  const line = tree.lines[id];
  if (!line?.choices && !line?.choicesFn) return false;
  const all = Object.values(tree.lines);
  const viaNext = all.filter((x) => x.id !== id && x.next === id).length;
  const viaChoice = all.some((x) => x.id !== id && x.choices?.some((c) => c.next === id));
  return viaNext + (viaChoice ? 1 : 0) >= 2;
}

/** Folgt `next` bis zur ersten Zeile, deren Bedingungen erfüllt sind. */
export function visibleLineId(
  tree: DialogTree,
  start: string,
  has: (f: StoryFlag) => boolean,
): string | null {
  const seen = new Set<string>();
  let id: string | undefined = start;
  while (id && !seen.has(id)) {
    seen.add(id);
    const line: DialogTree["lines"][string] | undefined = tree.lines[id];
    if (!line) return null;
    if ((line.requires ?? []).every(has) && !line.hiddenWhen?.some(has)) return id;
    id = line.next;
  }
  return null;
}
