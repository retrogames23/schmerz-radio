import { AI_MODEL_LIGHT, OPENROUTER_CHAT_URL, openRouterHeaders } from "@/lib/aiModel";
import { carriedNames, lossAnswer, lostInStory, type HeroGear } from "./gear";

const PROMPT = `Du prüfst eine Szene aus einem Rollenspiel. Der Held wurde gerade besiegt und gefangen genommen oder ausgeraubt. Du bekommst die Szene und eine nummerierte Liste seiner Sachen. Welche davon hat er laut Szene JETZT NICHT MEHR bei sich?
- Verloren ist auch, was ein anderer in der Hand hält, einsteckt, trägt oder durchwühlt, und was dem Helden abgerissen oder weggenommen wurde.
- Umschreibungen zählen: „dein Schwert" ist das Langschwert, „der Schild" der Rundschild, „der Beutel" mit Münzen das Geld.
- Heißt es, dass ihm alles genommen wurde, gehört jede Nummer dazu, außer was die Szene ausdrücklich bei ihm lässt.
- Nicht verloren ist, was die Szene nicht erwähnt, was nur beschädigt ist oder was seinen Gefährten gehört.
Antworte nur mit JSON: {"weg":[Nummern]}. Fehlt nichts: {"weg":[]}.`;

/**
 * Fragt nach, was der Held laut Erzählung verloren hat, wenn der Meister nach
 * Gefangennahme oder Raub nichts gestrichen hat. Bleibt die Antwort aus,
 * entscheidet die Wortliste.
 */
export async function askWhatIsLost(apiKey: string, story: string, gear: HeroGear): Promise<string[]> {
  const names = carriedNames(gear);
  if (names.length === 0) return [];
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
            content: `SACHEN:\n${names.map((n, i) => `${i + 1}. ${n}`).join("\n")}\n\nSZENE:\n${story}`,
          },
        ],
        temperature: 0,
        max_tokens: 120,
        stream: false,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const lost = lossAnswer(data.choices?.[0]?.message?.content ?? "", names);
      if (lost) return lost;
    }
    console.warn("dsa loss check without usable answer", resp.status);
  } catch (e) {
    console.warn("dsa loss check failed", e);
  }
  return lostInStory(story, gear);
}
