import {
  AI_MODEL_FALLBACK,
  AI_MODEL_MAIN,
  OPENROUTER_CHAT_URL,
  modelRequestFields,
  openRouterHeaders,
} from "@/lib/aiModel";

export interface CharacterChatData {
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: Array<{ function?: { name?: string; arguments?: string } }>;
    };
  }>;
}

export type CharacterChatResult =
  { ok: true; data: CharacterChatData } | { ok: false; status: number };

const MAIN_TIMEOUT_MS = 20_000;
const FALLBACK_TIMEOUT_MS = 30_000;

/** Schlüssel ungültig, Guthaben leer oder gesperrt: Da hilft kein anderes Modell. */
const ACCOUNT_ERRORS = new Set([401, 402, 403]);

async function ask(
  apiKey: string,
  model: string,
  timeoutMs: number,
  body: Record<string, unknown>,
): Promise<CharacterChatResult> {
  try {
    const resp = await fetch(OPENROUTER_CHAT_URL, {
      method: "POST",
      headers: openRouterHeaders(apiKey),
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({ ...body, ...modelRequestFields(model), stream: false }),
    });
    if (!resp.ok) return { ok: false, status: resp.status };
    const data = (await resp.json()) as CharacterChatData;
    const msg = data.choices?.[0]?.message;
    if (!msg?.content?.trim() && !msg?.tool_calls?.length) return { ok: false, status: 502 };
    return { ok: true, data };
  } catch {
    return { ok: false, status: 502 };
  }
}

/**
 * Antwort einer Figur (Bewohner, FastWeb). Fällt das Haupt-Modell aus,
 * hängt es oder antwortet es leer, übernimmt das Ersatz-Modell diesen Zug.
 */
export async function askCharacter(
  apiKey: string,
  body: Record<string, unknown>,
): Promise<CharacterChatResult> {
  const first = await ask(apiKey, AI_MODEL_MAIN, MAIN_TIMEOUT_MS, body);
  if (first.ok || ACCOUNT_ERRORS.has(first.status)) return first;
  console.warn(`[character-chat] ${AI_MODEL_MAIN} ${first.status} → ${AI_MODEL_FALLBACK}`);
  return ask(apiKey, AI_MODEL_FALLBACK, FALLBACK_TIMEOUT_MS, body);
}
