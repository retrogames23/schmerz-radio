import { AI_MODEL_LIGHT, OPENROUTER_CHAT_URL, openRouterHeaders } from "@/lib/aiModel";
import { parseMasterTurn } from "../llmAdventure";
import { holdingsText, ledgerMarkers, type LedgerHero } from "./ledger";

const PROMPT = `Du führst Buch über den Besitz der Helden in einem Rollenspiel. Du bekommst ihren Besitz VOR der Runde, die angekündigten Aktionen, die Szene und die Notizen des Spielleiters. Welcher Besitz hat sich in dieser Szene geändert?
- Es zählt nur, was laut Szene wirklich geschehen ist. Eine angekündigte Aktion allein zählt nicht; misslingt sie oder steht ihr Ausgang noch offen, buche nichts.
- Gibt oder stiehlt ein Held einem anderen etwas, sind das IMMER zwei Buchungen: minus beim einen, plus beim anderen.
- Weg ist auch, was geworfen, verschossen, verbraucht, zerbrochen, zurückgelassen oder abgenommen wurde und am Ende der Szene nicht wieder beim Helden ist.
- Dazu kommt, was ein Held am Ende der Szene an sich genommen hat, auch wenn er es nur in der Hand hält.
- Nichts buchen, wenn etwas nur erwähnt, benutzt, gezogen, kurz fallen gelassen und wieder aufgehoben oder angeboten wird.
- Für Dinge aus dem Besitz nimm genau den Namen aus der Liste. Abziehen kannst du höchstens, was der Held hat.
- Die Notizen des Spielleiters können unvollständig oder falsch sein; die Szene entscheidet. Belohnungen und Funde, die er notiert und die zur Szene passen, übernimmst du.
Antworte nur mit JSON. Dinge mit "sache" und "anzahl", Münzen mit "geld":
{"buchungen":[{"held":"Name","sache":"Fackel","anzahl":-1},{"held":"Name","geld":"+2 Silbertaler"}]}
Hat sich nichts geändert: {"buchungen":[]}.`;

const OWN_MARKER_RE_G = /[ \t]*\[(?:ITEM\s*[+-]|GELD)\s*:[^\]]*\]/gi;

/**
 * Gleicht nach jedem Zug die Heldenbögen mit der Erzählung ab: Ein zweiter
 * Aufruf liest die Szene und entscheidet, wer was bekommen oder verloren hat.
 * Bleibt eine brauchbare Antwort aus, gelten die Marker des Meisters.
 */
export async function settleLedger(
  apiKey: string,
  reply: string,
  actions: string,
  heroes: LedgerHero[],
): Promise<string> {
  const story = parseMasterTurn(reply)
    .lines.map((l) => l.text)
    .join("\n");
  const notes = (reply.match(OWN_MARKER_RE_G) ?? []).map((m) => m.trim());
  try {
    const resp = await fetch(OPENROUTER_CHAT_URL, {
      method: "POST",
      headers: openRouterHeaders(apiKey),
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model: AI_MODEL_LIGHT,
        reasoning_effort: "none",
        messages: [
          { role: "system", content: PROMPT },
          {
            role: "user",
            content: `BESITZ VORHER:\n${holdingsText(heroes)}\n\nAKTIONEN:\n${actions}\n\nSZENE:\n${story}\n\nNOTIZEN DES SPIELLEITERS:\n${notes.join("\n") || "keine"}`,
          },
        ],
        temperature: 0,
        max_tokens: 500,
        stream: false,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const marks = ledgerMarkers(data.choices?.[0]?.message?.content ?? "", heroes);
      if (marks) return [reply.replace(OWN_MARKER_RE_G, "").trimEnd(), ...marks].join("\n");
    }
    console.warn("dsa group ledger without usable answer", resp.status);
  } catch (e) {
    console.warn("dsa group ledger failed", e);
  }
  return reply;
}
