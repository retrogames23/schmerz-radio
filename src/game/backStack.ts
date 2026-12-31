/**
 * Zurück-Taste des Handys (und des Browsers): schließt das oberste Fenster,
 * statt das Spiel zu verlassen. Jedes offene Fenster legt seine
 * Schließen-Aktion auf den Stapel; `CloseButton` tut das von selbst.
 */
export interface BackEntry {
  close: () => void;
}

export function createBackStack() {
  const entries: BackEntry[] = [];
  return {
    add(entry: BackEntry): () => void {
      entries.push(entry);
      return () => {
        const i = entries.indexOf(entry);
        if (i >= 0) entries.splice(i, 1);
      };
    },
    /** Schließt das oberste Fenster. Liefert false, wenn keins offen ist. */
    closeTop(): boolean {
      const top = entries.at(-1);
      top?.close();
      return !!top;
    },
  };
}

export const backStack = createBackStack();
