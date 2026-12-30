/**
 * Zentrale Modell-Wahl. Alles läuft über OpenRouter (OPENROUTER_API_KEY).
 *
 * Stand Dez 2026, verglichen mit den echten Prompts des Spiels:
 * - DeepSeek V4.1 Flash spielt Bewohner und Spielleiter. Es blieb in
 *   allen Versuchen in der Rolle und kostet etwa so viel wie Luna.
 * - GPT-6 Luna erledigt, was Spieler nicht als Figur erleben
 *   (Gedächtnis, Zusammenfassungen, Auskunft, MARVs Bewertung), und
 *   springt ein, wenn DeepSeek ausfällt.
 */

/** Figuren: Bewohner, FastWeb. */
export const AI_MODEL_MAIN = "deepseek/deepseek-v4.1-flash-1214";

/** Hintergrund-Aufgaben: zusammenfassen, bewerten, nachschlagen. */
export const AI_MODEL_LIGHT = "openai/gpt-6-luna";

/** Ersatz für genau einen Zug, wenn das Haupt-Modell ausfällt. */
export const AI_MODEL_FALLBACK = AI_MODEL_LIGHT;

/**
 * DSA-Meister, für alle Spieler*innen gleich. Gratis und Unterstützung
 * unterscheiden sich nur über Runden-/Abenteuerlimits, nicht über das Modell.
 */
export const AI_MODEL_DSA_MASTER = AI_MODEL_MAIN;
export const AI_MODEL_DSA_FALLBACK = AI_MODEL_FALLBACK;

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
export const OPENROUTER_CHAT_URL = `${OPENROUTER_BASE_URL}/chat/completions`;

/**
 * Dasselbe Modell gibt es bei vielen Anbietern. Erlaubt sind nur solche,
 * die Eingaben weder speichern noch fürs Training nutzen, keine stark
 * verkleinerten Fassungen (fp4) und keine teuren Schnellspuren.
 * Preise in $ je Million Tokens.
 */
const PROVIDER_RULES = {
  zdr: true,
  data_collection: "deny",
  quantizations: ["fp8", "unknown"],
  max_price: { prompt: 0.2, completion: 0.8 },
} as const;

/** Felder, die zu jedem Aufruf eines Figuren-Modells gehören. */
export function modelRequestFields(model: string) {
  return {
    model,
    // Ohne "none" denken beide Modelle lange nach; Luna lehnt sonst Tools ab.
    reasoning_effort: "none" as const,
    provider: PROVIDER_RULES,
  };
}

/** App-Identifikation für OpenRouter-Ranking-Header (optional aber empfohlen). */
const OPENROUTER_APP_URL = "https://schmerz-radio.com";
const OPENROUTER_APP_TITLE = "Schmerz-Radio";

export function openRouterHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "HTTP-Referer": OPENROUTER_APP_URL,
    "X-Title": OPENROUTER_APP_TITLE,
  };
}

/** Ein einziges Meister-Modell für alle; Parameter bleiben für Aufrufer kompatibel. */
export function resolveDsaMasterModel(_requested?: unknown, _donor?: boolean): string {
  return AI_MODEL_DSA_MASTER;
}

/**
 * Pro-Modell-Limits für DSA-Meister-Calls.
 */
export interface ModelLimits {
  maxTokens: number;
  /** So viele Nachrichten sieht der Meister wörtlich; Älteres wird zusammengefasst. */
  historyWindow: number;
  maxToolRounds: number;
  useTools: boolean;
}

const DEFAULT_LIMITS: ModelLimits = {
  maxTokens: 800,
  historyWindow: 40,
  maxToolRounds: 4,
  useTools: true,
};

const MODEL_LIMITS_MAP: Record<string, Partial<ModelLimits>> = {
  [AI_MODEL_DSA_FALLBACK]: { maxTokens: 700, maxToolRounds: 2 },
};

export function getModelLimits(model: string): ModelLimits {
  return { ...DEFAULT_LIMITS, ...(MODEL_LIMITS_MAP[model] ?? {}) };
}
