/**
 * Stimmen und Schlüssel der vertonten Zeilen. Diese Datei nutzen Spiel,
 * Server und die Seite /vertonung gemeinsam: Aus Stimme, Einstellungen und
 * gesprochenem Text entsteht der Dateiname der Aufnahme. Ändert sich davon
 * etwas, ist die Zeile neu und muss einmal neu vertont werden.
 */
import { speakable } from "./germanNumbers";

export type Speaker =
  | "LAYARD"
  | "INSA"
  | "PHILIPPE"
  | "SANITÄTER"
  | "SYSTEM"
  | "RADIO"
  | "MIKAEL"
  | "RECEPTION"
  | "MIRA"
  | "BODO"
  | "HELKA"
  | "ENNIS"
  | "STEGMANN"
  | "PALLASCH"
  | "OKWU"
  | "NACHBAR"
  | "NACHBARIN"
  | "ROALD"
  | "USCHI"
  | "HARALD"
  | "GERO"
  | "VERA"
  | "KORA"
  | "TORBEN"
  | "BEAMTER"
  | "BEAMTIN"
  | "WACHTMEISTER"
  | "PFÖRTNERIN"
  | "VORSITZENDE"
  | "BEISITZER"
  | "TJARK"
  | "BREM"
  | "YELVA"
  | "KOWALK"
  | "BRUST"
  | "VOSSBECK"
  | "BRAM"
  | "MARV"
  | "DETLEF"
  | "SIGI"
  | "RUVEN"
  | "RALF"
  | "HERBERT"
  | "SETSUKO"
  | "WALTER"
  | "HANNE"
  | "ELSNER"
  | "KORR"
  | "ZVSEMPFANG"
  | "SASSE"
  | "KROLL"
  | "MINDEN"
  | "MANN MIT AKTENTASCHE"
  | "FRAU MIT AKTENMAPPE"
  | "BOTE"
  | "HANDWERKER"
  | "ÄLTERER MANN"
  | "FRAU MIT REGENSCHIRM";

export interface VoiceProfile {
  /** ElevenLabs voice ID. */
  voiceId: string;
  /** Speech speed (0.7–1.2). */
  speed: number;
  /** Optional per-character voice settings override (sent to server). */
  settings?: {
    stability?: number;
    similarity_boost?: number;
    style?: number;
    use_speaker_boost?: boolean;
  };
}

/**
 * Character → ElevenLabs voice mapping.
 * Picked for warm/cinematic narrative tone.
 */
export const PROFILES: Record<Speaker, VoiceProfile> = {
  // ── ElevenLabs eleven_v3 Voice-Settings ───────────────────────────
  // v3 nutzt drei "Stability-Modi":
  //   stability 0.0 = Creative (sehr expressiv, kann driften)
  //   stability 0.5 = Natural   (ausgewogen — Default)
  //   stability 1.0 = Robust    (sehr konsistent, weniger Emotion)
  // Für deutsche Erzähltexte funktioniert "Natural" am besten.
  // similarity_boost und style sind in v3 weniger entscheidend, wir
  // setzen sie aber konservativ, damit die Stimmen nicht abdriften.
  LAYARD: {
    voiceId: "onwK4e9ZLuTAKqWW03F9", // Daniel — tief, kontemplativ
    speed: 0.92,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  INSA: {
    voiceId: "FGY2WhTYpPnrIDTdsKH5", // Laura
    speed: 0.96,
    // v3 hält Laura auch bei "Natural"-Stability im Deutschen — der
    // alte v2-Trick mit stability 0.85 war ein Workaround für v2.
    settings: { stability: 0.5, similarity_boost: 0.85, style: 0.15, use_speaker_boost: true },
  },
  MIKAEL: {
    voiceId: "nPczCjzI2devNBz1zQrb", // Brian — autoritär, ruhig
    speed: 0.85,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  PHILIPPE: {
    voiceId: "IKne3meq5aSn9XLyUdCD", // Charlie — jünger, freundlich
    speed: 1.05,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
  },
  SANITÄTER: {
    // Eric — sachlicher, mittlerer Männerton. Klar abgegrenzt vom
    // Erzähler (Callum). v3 "Natural" + leichter Stil.
    voiceId: "cjVigY5qzO86Huf0OWal",
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  RADIO: {
    voiceId: "XrExE9yKIg1WjnnlVkGX", // Matilda — mystisch, weich
    speed: 0.92,
    settings: { stability: 0.5, similarity_boost: 0.85, style: 0.3, use_speaker_boost: true },
  },
  SYSTEM: {
    // Bill — warmer, älterer Erzähler. Klingt im Deutschen deutlich
    // organischer als Callum (der auf kurzen Beschreibungen schnell
    // roboterhaft wirkt). Niedrigere Stability + höherer Style-Wert
    // geben der Lesung mehr Atem und Phrasierung.
    voiceId: "pqHfZKP75CvOlQylNhV4",
    speed: 0.9,
    settings: { stability: 0.35, similarity_boost: 0.85, style: 0.45, use_speaker_boost: true },
  },
  RECEPTION: {
    voiceId: "Xb7hH8MSUJpSbSDYk0k2", // Alice — klar
    speed: 1.1,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true },
  },
  MIRA: {
    voiceId: "XB0fDUnXU5powFXDhCwa", // Charlotte — jung, neugierig
    speed: 1.08,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
  },
  BODO: {
    voiceId: "JBFqnCBsd6RMkjVDRZzb", // George — älter, knurrig
    speed: 0.88,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  HELKA: {
    voiceId: "pFZP5JQG7iQjIQuC4Bku", // Lily — ruhig, älter klingend
    speed: 0.92,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  ENNIS: {
    voiceId: "TX3LPaxmHKxFdv7VOQHJ", // Liam — junger Mann, leicht nervös
    speed: 1.0,
    settings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
  },
  STEGMANN: {
    voiceId: "iP95p4xoKVk53GoZ742B", // Chris — sachlich, nüchtern
    speed: 1.0,
    settings: { stability: 0.55, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true },
  },
  PALLASCH: {
    voiceId: "iP95p4xoKVk53GoZ742B", // Chris — sachlich, nüchtern
    speed: 1.0,
    settings: { stability: 0.55, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true },
  },
  OKWU: {
    voiceId: "EXAVITQu4vr4xnSDxMaL", // Sarah — warm, mittlere Frauenstimme, Anfang 50
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.85, style: 0.2, use_speaker_boost: true },
  },
  // Nachbar aus 2615 (Akt III). Vorläufig wie Mikael, noch nicht gehört.
  NACHBAR: {
    voiceId: "nPczCjzI2devNBz1zQrb", // Brian — autoritär, ruhig
    speed: 0.85,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  // Die Nachbarn auf Korridor 46 (Akt III). Alle vorläufig, noch nicht gehört.
  NACHBARIN: { voiceId: "pFZP5JQG7iQjIQuC4Bku", speed: 0.92 }, // Lily
  ROALD: { voiceId: "JBFqnCBsd6RMkjVDRZzb", speed: 1.05 }, // George
  USCHI: { voiceId: "Xb7hH8MSUJpSbSDYk0k2", speed: 0.97 }, // Alice
  HARALD: { voiceId: "pqHfZKP75CvOlQylNhV4", speed: 0.9 }, // Bill
  // Das Studio in 4603 (Akt III). Alle vorläufig, noch nicht gehört.
  GERO: {
    voiceId: "iP95p4xoKVk53GoZ742B", // Chris
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  VERA: {
    voiceId: "XB0fDUnXU5powFXDhCwa", // Charlotte
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  KORA: {
    voiceId: "EXAVITQu4vr4xnSDxMaL", // Sarah
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  TORBEN: {
    voiceId: "TX3LPaxmHKxFdv7VOQHJ", // Liam
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  BEAMTER: {
    voiceId: "nPczCjzI2devNBz1zQrb", // Brian
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  BEAMTIN: {
    voiceId: "Xb7hH8MSUJpSbSDYk0k2", // Alice
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  // Gericht (Akt III): vorläufig, noch nicht angehört.
  WACHTMEISTER: {
    voiceId: "JBFqnCBsd6RMkjVDRZzb", // George
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  PFÖRTNERIN: {
    voiceId: "XrExE9yKIg1WjnnlVkGX", // Matilda
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  VORSITZENDE: {
    voiceId: "Xb7hH8MSUJpSbSDYk0k2", // Alice
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  BEISITZER: {
    voiceId: "nPczCjzI2devNBz1zQrb", // Brian
    speed: 1.0,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  // DSA-Runde im Gemeinschaftsraum — drei Jugendliche.
  TJARK: {
    // Liam — junger Mann, leicht förmlich (Spielleiter-Ton).
    voiceId: "TX3LPaxmHKxFdv7VOQHJ",
    speed: 0.98,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  BREM: {
    // Charlie — jünger, schneller, schnoddrig.
    voiceId: "IKne3meq5aSn9XLyUdCD",
    speed: 1.1,
    settings: { stability: 0.4, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true },
  },
  YELVA: {
    // Charlotte — junge Frau, ruhig, intelligent.
    voiceId: "XB0fDUnXU5powFXDhCwa",
    speed: 1.0,
    settings: { stability: 0.55, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  // Kantine 3602 — zwei Mitarbeiter:innen.
  KOWALK: {
    // Sarah — reife, warme Frauenstimme; pragmatisch, leicht müde.
    voiceId: "EXAVITQu4vr4xnSDxMaL",
    speed: 0.95,
    settings: { stability: 0.55, similarity_boost: 0.85, style: 0.2, use_speaker_boost: true },
  },
  BRUST: {
    // Callum — schmal, korrekt, etwas nervös. Bewusst anders als
    // Layards Daniel — höher und gespannter.
    voiceId: "N2lVS1w4EtoT3dr4eOWO",
    speed: 1.05,
    settings: { stability: 0.45, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
  },
  VOSSBECK: {
    // Tief, trocken, formal — der amtierende Bürokratiemeister. Gleiche
    // Voice-ID wie Stegmann (monotone Verwaltungsstimme), aber etwas
    // langsamer und stabiler — Vossbeck ist nicht nervös, sondern abschlie\u00dfend.
    voiceId: "JBFqnCBsd6RMkjVDRZzb",
    speed: 0.92,
    settings: { stability: 0.7, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true },
  },
  BRAM: {
    // Bram, der Wirt der Kneipe „Zum stillen Funk“ — abgewetzt, trocken,
    // ehemaliger Sektorenwart. Tiefe, leicht raue Männerstimme.
    voiceId: "JBFqnCBsd6RMkjVDRZzb",
    speed: 0.95,
    settings: { stability: 0.6, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
  },
  MARV: {
    // MARV-9, mechanischer Türsteher — alte Lautsprecher-Maske, leicht
    // verzerrt-blecherne Männerstimme. Wir nehmen Daniel (LAYARDs Voice)
    // als Basis, aber LANGSAMER und mit hoher Stability für müde,
    // melancholisch-trockene Lesung. Der „blecherne“ Effekt entsteht im
    // Browser zusätzlich durch den Audio-Filter (siehe playMarvFilter).
    voiceId: "onwK4e9ZLuTAKqWW03F9",
    speed: 0.82,
    settings: { stability: 0.75, similarity_boost: 0.7, style: 0.1, use_speaker_boost: true },
  },
  // ── E71-Nerds (Gemeinschaftsraum 1530) ──
  DETLEF: {
    // Detlef am Amiga — leicht nasal, fokussiert.
    voiceId: "IKne3meq5aSn9XLyUdCD", // Charlie
    speed: 0.98,
    settings: { stability: 0.5, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
  },
  SIGI: {
    // Sigi auf dem Sofa — entspannt, breiter.
    voiceId: "nPczCjzI2devNBz1zQrb", // Brian
    speed: 0.94,
    settings: { stability: 0.55, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  RUVEN: {
    // Ruven am Regal — jünger, schnell.
    voiceId: "TX3LPaxmHKxFdv7VOQHJ", // Liam
    speed: 1.0,
    settings: { stability: 0.45, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
  },
  RALF: {
    // Ralf hinter der Rollade — langsam, trocken, sehr ruhig.
    voiceId: "nPczCjzI2devNBz1zQrb", // Brian
    speed: 0.86,
    settings: { stability: 0.6, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true },
  },
  HERBERT: {
    // Herbert, Bibliothekar, 61 — warm, ruhig, gebildet.
    voiceId: "nPczCjzI2devNBz1zQrb", // Brian
    speed: 0.92,
    settings: { stability: 0.65, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  SETSUKO: {
    // Setsuko Arai, Künstlerin, 1102 — schnell, hell, überschwänglich.
    voiceId: "XB0fDUnXU5powFXDhCwa", // Charlotte
    speed: 1.05,
    settings: { stability: 0.35, similarity_boost: 0.75, style: 0.55, use_speaker_boost: true },
  },
  WALTER: {
    // Walter Grewe, Tüftler, 56 — rau, schnell, begeistert.
    voiceId: "onwK4e9ZLuTAKqWW03F9", // Daniel
    speed: 1.0,
    settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true },
  },
  HANNE: {
    // Hanne Brodersen, 1104 — warm, schnell, spöttisch.
    voiceId: "XB0fDUnXU5powFXDhCwa", // Charlotte
    speed: 1.02,
    settings: { stability: 0.45, similarity_boost: 0.8, style: 0.4, use_speaker_boost: true },
  },
  ELSNER: {
    // Konrad Elsner, Sektor 14, nur am Telefon — alt, rau, trocken.
    voiceId: "N2lVS1w4EtoT3dr4eOWO", // Callum
    speed: 0.88,
    settings: { stability: 0.6, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
  KORR: {
    // Der Vater von Ennis, Parzelle 24. Ruhig, warm, spricht wenig.
    voiceId: "nPczCjzI2devNBz1zQrb", // Brian
    speed: 0.9,
    settings: { stability: 0.6, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true },
  },
  ZVSEMPFANG: {
    // Empfang der Zentralverwaltungsstelle — knapp, geübt, unbeteiligt.
    voiceId: "nPczCjzI2devNBz1zQrb", // Brian
    speed: 0.98,
    settings: { stability: 0.75, similarity_boost: 0.8, style: 0.05, use_speaker_boost: true },
  },
  KROLL: {
    // Uwe Kroll, Versorgungswart im Konbini E67 — müde, trocken, stoisch.
    voiceId: "onwK4e9ZLuTAKqWW03F9", // Daniel
    speed: 0.9,
    settings: { stability: 0.75, similarity_boost: 0.8, style: 0.1, use_speaker_boost: true },
  },
  MINDEN: {
    // Rosa Minden, Versorgungswartin im Konbini E71 — ruhig, leise, knapp.
    voiceId: "XB0fDUnXU5powFXDhCwa", // Charlotte
    speed: 0.92,
    settings: { stability: 0.8, similarity_boost: 0.8, style: 0.05, use_speaker_boost: true },
  },
  "MANN MIT AKTENTASCHE": { voiceId: "onwK4e9ZLuTAKqWW03F9", speed: 1.0 },
  "FRAU MIT AKTENMAPPE": { voiceId: "Xb7hH8MSUJpSbSDYk0k2", speed: 0.97 },
  BOTE: { voiceId: "TX3LPaxmHKxFdv7VOQHJ", speed: 1.1 },
  HANDWERKER: { voiceId: "JBFqnCBsd6RMkjVDRZzb", speed: 0.95 },
  "ÄLTERER MANN": { voiceId: "pqHfZKP75CvOlQylNhV4", speed: 0.85 },
  "FRAU MIT REGENSCHIRM": { voiceId: "pFZP5JQG7iQjIQuC4Bku", speed: 0.96 },
  SASSE: {
    // Sachbearbeiterin 5011, 55 — freundlich, sehr korrekt, ruhig.
    voiceId: "XB0fDUnXU5powFXDhCwa", // Charlotte
    speed: 0.92,
    settings: { stability: 0.7, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  },
};

/** Sprecher der Fernsehmeldungen; die Stimme steht beim Sender. */
export const tvVoice = (voiceId: string): VoiceProfile => ({ voiceId, speed: 0.95 });

export const VOICE_MODEL = "eleven_v3";
export const VOICE_BUCKET = "tts-cache";

/** Einstellungen, wie sie an ElevenLabs gehen. Die Reihenfolge steckt im Schlüssel. */
export function voiceSettings(p: VoiceProfile) {
  return {
    stability: p.settings?.stability ?? 0.55,
    similarity_boost: p.settings?.similarity_boost ?? 0.8,
    style: p.settings?.style ?? 0.35,
    use_speaker_boost: p.settings?.use_speaker_boost ?? true,
    speed: p.speed,
  };
}

/**
 * Der Text, wie er gesprochen wird. Leer, wenn es nichts zu sprechen gibt.
 * Zahlen werden nur auf Deutsch ausgeschrieben.
 */
export function spokenText(text: string, german = true): string {
  const cleaned = text
    .replace(/\[[^\]]*\]/g, "")
    .replace(/[„"”]/g, "")
    .replace(/—/g, ", ")
    .replace(/…/g, "...")
    .trim();
  // Zeilen wie „…“ ergäben nur ein Klick- oder Atemgeräusch.
  return /[A-Za-zÄÖÜäöüß0-9]/.test(cleaned) ? (german ? speakable(cleaned) : cleaned) : "";
}

/** Kurzer, fester Schlüssel (FNV-1a, 32 Bit). `voiceLines.test.ts` prüft, dass sich keine zwei Zeilen treffen. */
function hashKey(...parts: string[]): string {
  const s = parts.join("\u0001");
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/** Dateiname der Aufnahme. Nicht ändern: Sonst gelten alle bezahlten Aufnahmen als fehlend. */
export const voiceKey = (p: VoiceProfile, spoken: string) =>
  hashKey(p.voiceId, String(p.speed), JSON.stringify(voiceSettings(p)), "v3-elv3", spoken);
