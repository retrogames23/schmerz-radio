/**
 * Welche Antworten im Gespräch schon einmal gewählt wurden. Reine Anzeige:
 * Sie erscheinen abgedunkelt, bleiben aber wählbar. Hängt am Spielstand.
 */
const asked = new Set<string>();
const key = (dialogId: string, text: string) => `${dialogId}|${text}`;

export const markAsked = (dialogId: string, text: string): void =>
  void asked.add(key(dialogId, text));
export const wasAsked = (dialogId: string, text: string): boolean => asked.has(key(dialogId, text));
export const askedList = (): string[] => [...asked];

export function restoreAsked(list: unknown): void {
  asked.clear();
  if (Array.isArray(list)) for (const k of list) if (typeof k === "string") asked.add(k);
}
