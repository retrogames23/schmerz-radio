export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

const MAX_TURNS = 40;
const MAX_LENGTH = 2000;

/**
 * Der jüngste Teil eines Gesprächs in gültiger Form. Ein langes Gespräch wird
 * vorn gekürzt, nicht abgelehnt: Die Figur vergisst dann den Anfang.
 */
export function recentHistory(raw: unknown): ChatTurn[] {
  if (!Array.isArray(raw)) return [];
  const turns: ChatTurn[] = [];
  for (const m of raw.slice(-MAX_TURNS)) {
    const { role, content } = (m ?? {}) as { role?: unknown; content?: unknown };
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") continue;
    const text = content.trim().slice(0, MAX_LENGTH);
    if (text) turns.push({ role, content: text });
  }
  return turns;
}
