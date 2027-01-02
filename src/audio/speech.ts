/**
 * Sprachausgabe: spielt gespeicherte Aufnahmen ab. Fehlt eine, spricht die
 * Stimme des Browsers. Das Spiel selbst erzeugt nie eine Aufnahme.
 */
import { getLang, LOCALES } from "@/i18n";
import { getCachedAudio, setCachedAudio } from "./ttsCache";
import {
  PROFILES,
  spokenText,
  voiceKey,
  VOICE_BUCKET,
  type Speaker,
  type VoiceProfile,
} from "./voices";

/** Currently playing audio element — cancelled before each new line. */
let currentAudio: HTMLAudioElement | null = null;
/** AbortController for in-flight TTS fetch — aborted on stop. */
let currentFetch: AbortController | null = null;
/** Resolves the promise returned by speak() when playback is stopped externally. */
let currentSpeechFinalizer: (() => void) | null = null;

/**
 * Bevorzugte Browser-Stimmen je Sprache für den Erzähler (SYSTEM), wenn
 * der ElevenLabs-Fallback greift. Wir nehmen bewusst weibliche, möglichst
 * "natural"/"neural" Stimmen, weil die deutlich weniger roboterhaft
 * klingen als die männlichen Default-Stimmen vieler OS.
 *
 * Reihenfolge = Priorität. Der erste Treffer (case-insensitive Substring)
 * gewinnt. Fallback ist die System-Default-Stimme der Sprache.
 */
const NARRATOR_VOICE_HINTS: Record<string, string[]> = {
  de: [
    // macOS / iOS — Premium/Enhanced sind die "natural"-Varianten
    "Anna (Premium)",
    "Anna (Enhanced)",
    "Petra (Premium)",
    "Petra (Enhanced)",
    "Helena (Premium)",
    "Helena (Enhanced)",
    // Windows / Edge "Online (Natural)"-Stimmen
    "Katja Online (Natural)",
    "Hedda Online (Natural)",
    "Amala Online (Natural)",
    // Google Chrome
    "Google Deutsch",
    // Plain-Varianten als letzter Ausweg
    "Anna",
    "Petra",
    "Helena",
    "Katja",
    "Hedda",
    "Amala",
    "Marlene",
    "Vicki",
    "Claudia",
    "Sabine",
    "Stefanie",
  ],
  en: [
    "Serena (Premium)",
    "Serena (Enhanced)",
    "Kate (Premium)",
    "Kate (Enhanced)",
    "Sonia Online (Natural)",
    "Libby Online (Natural)",
    "Google UK English Female",
    "Serena",
    "Kate",
    "Martha",
    "Sonia",
    "Libby",
    "Hazel",
  ],
};

/** Beste Stimme für einen Sprachcode wie `en-GB`, sonst null. */
export function narratorVoice<V extends Pick<SpeechSynthesisVoice, "lang" | "name">>(
  all: readonly V[],
  locale: string,
): V | null {
  const code = (v: V) => v.lang.toLowerCase().replace("_", "-");
  const lang = locale.slice(0, 2).toLowerCase();
  const voices = all.filter((v) => code(v).startsWith(`${lang}-`));
  // Eine Stimme aus dem richtigen Land geht vor: Die Texte sind britisch.
  const local = voices.filter((v) => code(v) === locale.toLowerCase());
  for (const list of [local, voices])
    for (const hint of NARRATOR_VOICE_HINTS[lang] ?? []) {
      const match = list.find((v) => v.name.toLowerCase().includes(hint.toLowerCase()));
      if (match) return match;
    }
  return local[0] ?? voices[0] ?? null;
}

/** Stimme des Browsers, solange eine Zeile noch keine Aufnahme hat. */
function browserFallback(text: string, volume: number, narrator: boolean): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve();
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const lang = getLang();
  u.lang = LOCALES[lang];
  u.volume = volume;

  // Für den Erzähler eine möglichst natürliche Stimme wählen.
  // Andere Sprecher behalten die System-Default — die TTS-Stimmen sind
  // ohnehin der Normalfall, der Browser-Fallback nur ein Notnagel.
  if (narrator) {
    const voice = narratorVoice(synth.getVoices(), LOCALES[lang]);
    if (voice) {
      u.voice = voice;
      // Etwas langsamer + etwas tiefer, damit die Stimme erzählerischer
      // wirkt und weniger nach Navi-Ansage klingt.
      u.rate = 0.92;
      u.pitch = 0.95;
    }
  }

  return new Promise((resolve) => {
    let settled = false;
    const finalize = () => {
      if (settled) return;
      settled = true;
      if (currentSpeechFinalizer === finalize) currentSpeechFinalizer = null;
      resolve();
    };
    currentSpeechFinalizer = finalize;
    u.onend = () => finalize();
    u.onerror = () => finalize();
    synth.speak(u);
  });
}

/**
 * Gespeicherte Aufnahme einer Zeile oder null, wenn sie noch nicht vertont
 * ist. Hier wird nie etwas erzeugt: Neue Aufnahmen entstehen nur auf der
 * Seite /vertonung (docs/vertonung.md).
 */
const missing = new Set<string>();
export async function recordedLine(
  profile: VoiceProfile,
  spoken: string,
  signal: AbortSignal,
): Promise<Blob | null> {
  const key = voiceKey(profile, spoken);
  if (missing.has(key)) return null;
  const cached = await getCachedAudio(key);
  if (cached) return cached;
  const base = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  if (!base) return null;
  const resp = await fetch(`${base}/storage/v1/object/public/${VOICE_BUCKET}/${key}.mp3`, {
    signal,
  });
  if (!resp.ok) {
    if (resp.status === 400 || resp.status === 404) missing.add(key);
    return null;
  }
  const blob = await resp.blob();
  void setCachedAudio(key, blob);
  return blob;
}

export const speak = (speaker: Speaker, text: string, volume = 1) =>
  say(PROFILES[speaker], text, volume, { narrator: speaker === "SYSTEM" });

/**
 * Spricht eine Zeile und endet mit ihr. Fehlt die Aufnahme, spricht die
 * Stimme des Browsers. `onStart` meldet, wann etwas zu hören ist.
 */
export async function say(
  profile: VoiceProfile,
  text: string,
  volume = 1,
  { narrator = false, onStart }: { narrator?: boolean; onStart?: () => void } = {},
) {
  if (typeof window === "undefined") return;

  // Cancel any line currently playing or in-flight.
  stopSpeech();

  const spoken = spokenText(text, getLang() !== "en");
  if (!spoken) return;

  const ac = new AbortController();
  currentFetch = ac;

  try {
    const blob = await recordedLine(profile, spoken, ac.signal);
    if (ac.signal.aborted) return;
    onStart?.();
    if (!blob) {
      await browserFallback(spoken, volume, narrator);
      return;
    }
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.volume = Math.max(0, Math.min(1, volume));
    currentAudio = audio;
    await new Promise<void>((resolve) => {
      let settled = false;
      const finalize = () => {
        if (settled) return;
        settled = true;
        URL.revokeObjectURL(url);
        if (currentAudio === audio) currentAudio = null;
        if (currentSpeechFinalizer === finalize) currentSpeechFinalizer = null;
        resolve();
      };
      currentSpeechFinalizer = finalize;
      audio.onended = finalize;
      audio.onerror = finalize;
      void audio.play().catch((err) => {
        console.warn("Audio playback failed:", err);
        finalize();
      });
    });
  } catch (err) {
    if (ac.signal.aborted || (err as Error).name === "AbortError") return;
    console.warn("Aufnahme nicht ladbar, Browser-Stimme spricht:", err);
    onStart?.();
    await browserFallback(spoken, volume, narrator);
  } finally {
    if (currentFetch === ac) currentFetch = null;
  }
}

/**
 * Was gerade zu hören ist, für die Mundbewegung der Figuren. `progress`
 * (0 … 1) gibt es nur bei einer Tonspur, nicht bei der Browser-Stimme.
 */
export function getSpeechState(): {
  phase: "idle" | "loading" | "playing";
  progress: number | null;
} {
  if (currentAudio) {
    const { currentTime, duration, paused } = currentAudio;
    if (paused || !currentTime || !Number.isFinite(duration))
      return { phase: "loading", progress: null };
    return { phase: "playing", progress: currentTime / duration };
  }
  if (typeof window !== "undefined" && window.speechSynthesis?.speaking)
    return { phase: "playing", progress: null };
  return { phase: currentFetch ? "loading" : "idle", progress: null };
}

export function stopSpeech() {
  if (currentFetch) {
    currentFetch.abort();
    currentFetch = null;
  }
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = "";
    currentAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  if (currentSpeechFinalizer) {
    const finalize = currentSpeechFinalizer;
    currentSpeechFinalizer = null;
    finalize();
  }
}

/**
 * Vorab die Browser-Stimmenliste initialisieren. Auf Chrome/Edge wird
 * `getVoices()` erst nach dem `voiceschanged`-Event befüllt; ohne Warm-up
 * würde der allererste Fallback noch keine passende Stimme finden und
 * auf den globalen Default zurückfallen (oft eine Roboter-Stimme).
 */
export function preloadVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  // Initial-Aufruf triggert das Laden auf Chrome/Edge.
  window.speechSynthesis.getVoices();
  // Manche Browser feuern `voiceschanged` einmalig nach dem ersten
  // Aufruf; ein No-op-Listener reicht, um die Liste warmzuhalten.
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}
