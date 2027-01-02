import { AI_MODEL_LIGHT, OPENROUTER_CHAT_URL, openRouterHeaders } from "@/lib/aiModel";
import { carriedNames, isPurse, lossAnswer, lostInStory, type HeroGear } from "./gear";
import { parseMasterTurn } from "./llmAdventure";
import type { DsaLang } from "./names";
import { LOSS_PROMPT_EN } from "./world/en/prompts";

const PROMPT = `Du prüfst eine Szene aus einem Rollenspiel. Der Held wurde gerade besiegt und gefangen genommen oder ausgeraubt. Du bekommst die Szene und eine nummerierte Liste seiner Sachen. Welche davon hat er laut Szene JETZT NICHT MEHR bei sich?
- Verloren ist auch, was ein anderer in der Hand hält, einsteckt, trägt oder durchwühlt, und was dem Helden abgerissen oder weggenommen wurde.
- Umschreibungen zählen: „dein Schwert" ist das Langschwert, „der Schild" der Rundschild, „der Beutel" mit Münzen das Geld.
- Wird ihm etwas in der Szene gerade erst abgenommen, zählt es schon als verloren.
- Widerspricht sich die Szene, gilt der Verlust.
- Heißt es, dass ihm alles genommen wurde, gehört jede Nummer dazu, außer was die Szene ausdrücklich bei ihm lässt.
- Nicht verloren ist, was die Szene nicht erwähnt, was sie ausdrücklich bei ihm oder griffbereit neben ihm lässt, was die Räuber übersehen haben, was nur beschädigt ist oder was seinen Gefährten gehört.
Antworte nur mit JSON: {"weg":[Nummern]}. Fehlt nichts: {"weg":[]}.`;

/**
 * Gleicht nach Gefangennahme oder Raub die Streichungen mit der Erzählung ab:
 * Ein zweiter Aufruf liest die Szene und entscheidet allein, was weg ist.
 * Bleibt die Antwort aus, gilt, was der Meister gestrichen hat, ergänzt um die
 * Wortliste. Liefert die Antwort mit berichtigten Markern.
 */
export async function settleLosses(apiKey: string, reply: string, gear: HeroGear, lang: DsaLang = "de"): Promise<string> {
  const parsed = parseMasterTurn(reply);
  const story = parsed.lines.map((l) => l.text).join("\n");
  const asked = await askWhatIsLost(apiKey, story, carriedNames(gear, lang), lang);
  const mark = (names: string[]) => names.map((n) => `\n[ITEM-: ${n}]`).join("");
  if (asked) {
    let out = reply.replace(/[ \t]*\[ITEM\s*-\s*:[^\]]*\]/gi, "");
    // Ist der ganze Geldbeutel weg, gibt es nichts zusätzlich abzuziehen.
    if (asked.some(isPurse)) out = out.replace(/[ \t]*\[GELD:\s*[-−–][^\]]*\]/gi, "");
    return out.trimEnd() + mark(asked);
  }
  // Hat der Meister selbst gestrichen, fehlt höchstens noch das Geld.
  const missing = lostInStory(story, gear, lang).filter((n) =>
    isPurse(n) ? parsed.moneyDelta === 0 : parsed.itemsRemoved.length === 0,
  );
  return reply + mark(missing);
}

/** null, wenn keine brauchbare Antwort kam. */
async function askWhatIsLost(apiKey: string, story: string, names: string[], lang: DsaLang): Promise<string[] | null> {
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
          { role: "system", content: lang === "en" ? LOSS_PROMPT_EN : PROMPT },
          {
            role: "user",
            content: `${lang === "en" ? "BELONGINGS" : "SACHEN"}:\n${names.map((n, i) => `${i + 1}. ${n}`).join("\n")}\n\n${lang === "en" ? "SCENE" : "SZENE"}:\n${story}`,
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
  return null;
}
