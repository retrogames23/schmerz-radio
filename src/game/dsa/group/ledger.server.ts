import { AI_MODEL_LIGHT, OPENROUTER_CHAT_URL, openRouterHeaders } from "@/lib/aiModel";
import { parseMasterTurn } from "../llmAdventure";
import type { DsaLang } from "../names";
import { LEDGER_PROMPT_EN } from "../world/en/prompts";
import { holdingsText, ledgerMarkers, type LedgerHero } from "./ledger";

const PROMPT = `Du führst Buch über den Besitz der Helden in einem Rollenspiel. Du bekommst die VORIGE Szene, den aktuellen Besitz, die Aktionen dieser Runde, die NEUE Szene und die Notizen des Spielleiters. Welche Dinge und Münzen haben in der NEUEN Szene den Besitzer gewechselt?
- Die vorige Szene ist schon verbucht. Sie zeigt dir nur, worum es geht, etwa wer wen bestiehlt.
- Es zählt, was laut neuer Szene wirklich geschehen ist. Eine angekündigte Aktion allein zählt nicht; misslingt sie oder steht ihr Ausgang noch offen, buche nichts.
- Jede Buchung sagt, VON wem etwas kommt und AN wen es geht. Beides ist der Name eines Helden oder "niemand" (Umgebung, Fremde, verbraucht, verloren).
- Gibt oder stiehlt ein Held einem anderen etwas: von = wer es danach nicht mehr hat, an = wer es danach hat. Ein Dieb ist immer "an".
- Geworfen, verschossen, verbraucht, zerbrochen, zurückgelassen oder abgenommen: an "niemand".
- Gefunden, erbeutet, aufgehoben, aufgelesen oder wieder eingesammelt: von "niemand". Nimmt ein Held laut Aktion etwas an sich und die Szene zeigt, dass er danach greift oder sich danach bückt, ohne dass ihn jemand hindert, hat er es.
- Der aktuelle Besitz stimmt: Was dort nicht steht, hat der Held vor dieser Runde nicht. Liest er es jetzt wieder auf, kommt es also dazu. Lässt er etwas aus seinem Besitz fallen und hebt es in derselben Szene wieder auf, buche nichts.
- Nichts buchen, wenn etwas nur erwähnt, benutzt, gezogen, gezeigt oder angeboten wird.
- Für Dinge aus dem Besitz nimm genau den Namen aus der Liste. Münzen heißen Dukaten, Silbertaler, Heller oder Kreuzer.
- Die Notizen des Spielleiters können unvollständig oder falsch sein; die Szene entscheidet. Belohnungen und Funde, die er notiert und die zur Szene passen, übernimmst du.
Antworte nur mit JSON. "grund" ist ein kurzer Satz, wer was danach hat:
{"buchungen":[{"grund":"Nala hat Bero einen Silbertaler gestohlen","von":"Bero","an":"Nala","sache":"Silbertaler","anzahl":1}]}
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
  /** Letzter Meisterzug davor: Er sagt, worum es bei einer Probe geht. */
  previous: string,
  heroes: LedgerHero[],
  lang: DsaLang = "de",
): Promise<string> {
  const plain = (text: string) =>
    parseMasterTurn(text)
      .lines.map((l) => l.text)
      .join("\n");
  const notes = (reply.match(OWN_MARKER_RE_G) ?? []).map((m) => m.trim());
  try {
    const resp = await fetch(OPENROUTER_CHAT_URL, {
      method: "POST",
      headers: openRouterHeaders(apiKey),
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        model: AI_MODEL_LIGHT,
        reasoning_effort: "low",
        messages: [
          { role: "system", content: lang === "en" ? LEDGER_PROMPT_EN : PROMPT },
          {
            role: "user",
            content: lang === "en"
              ? `PREVIOUS SCENE:\n${plain(previous) || "none"}\n\nWHAT THEY OWN NOW:\n${holdingsText(heroes, lang)}\n\nACTIONS:\n${actions}\n\nNEW SCENE:\n${plain(reply)}\n\nNOTES OF THE GAMEMASTER:\n${notes.join("\n") || "none"}`
              : `VORIGE SZENE:\n${plain(previous) || "keine"}\n\nAKTUELLER BESITZ:\n${holdingsText(heroes)}\n\nAKTIONEN:\n${actions}\n\nNEUE SZENE:\n${plain(reply)}\n\nNOTIZEN DES SPIELLEITERS:\n${notes.join("\n") || "keine"}`,
          },
        ],
        temperature: 0,
        max_tokens: 1200,
        stream: false,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const marks = ledgerMarkers(data.choices?.[0]?.message?.content ?? "", heroes, lang);
      if (marks) return [reply.replace(OWN_MARKER_RE_G, "").trimEnd(), ...marks].join("\n");
    }
    console.warn("dsa group ledger without usable answer", resp.status);
  } catch (e) {
    console.warn("dsa group ledger failed", e);
  }
  return reply;
}
