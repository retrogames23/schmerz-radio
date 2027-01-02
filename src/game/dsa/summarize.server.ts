import { AI_MODEL_LIGHT, OPENROUTER_CHAT_URL, openRouterHeaders } from "@/lib/aiModel";
import type { StoredTurn } from "./llmAdventure";
import type { DsaLang } from "./names";
import { SUMMARY_PROMPT_EN } from "./world/en/prompts";

/**
 * Fasst die ältere Hälfte des wörtlichen Verlaufs zusammen, sobald er
 * länger als `trigger` ist. `folded` sagt, wie viele Nachrichten jetzt in
 * der Zusammenfassung stecken. Fällt das Modell aus, bleibt alles, wie es
 * ist (`folded` 0), und der nächste Zug versucht es erneut.
 */
export async function summarizeOlderHalf(
  apiKey: string,
  prevSummary: string,
  messages: StoredTurn[],
  trigger: number,
  lang: DsaLang = "de",
): Promise<{ summary: string; folded: number }> {
  const unchanged = { summary: prevSummary, folded: 0 };
  if (messages.length <= trigger) return unchanged;
  const cutoff = Math.floor(messages.length / 2);
  const transcript = messages
    .slice(0, cutoff)
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n");
  try {
    const resp = await fetch(OPENROUTER_CHAT_URL, {
      method: "POST",
      headers: openRouterHeaders(apiKey),
      body: JSON.stringify({
        model: AI_MODEL_LIGHT,
        reasoning_effort: "none",
        messages: [
          {
            role: "system",
            content: lang === "en" ? SUMMARY_PROMPT_EN :
              "Du fasst einen DSA-Spielabend in 4–8 Stichpunkten auf Deutsch zusammen. Der ERSTE Stichpunkt ist immer der AKTUELLE SCHAUPLATZ (genauer Ort, wer anwesend ist, was gerade unmittelbar geschieht) — er darf bei späteren Zusammenfassungen nur aktualisiert, nie weggelassen werden. Danach: Setting, wichtige NPCs, getroffene Entscheidungen, gefundene/erlittene Dinge, offene Fäden. Kein Geschwafel, keine Sprecherkürzel.",
          },
          {
            role: "user",
            content: lang === "en"
              ? `SUMMARY SO FAR:\n${prevSummary || "(none yet)"}\n\nNEW EVENTS:\n${transcript}`
              : `BISHERIGE ZUSAMMENFASSUNG:\n${prevSummary || "(noch keine)"}\n\nNEUE EREIGNISSE:\n${transcript}`,
          },
        ],
        temperature: 0.3,
        max_tokens: 350,
        stream: false,
      }),
    });
    if (!resp.ok) return unchanged;
    const data = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const summary = data.choices?.[0]?.message?.content?.trim();
    return summary ? { summary, folded: cutoff } : unchanged;
  } catch {
    return unchanged;
  }
}
