import { dialogs } from "@/game/dialogs";
import { PARAMEDICS_LINES } from "@/game/cutscenes";
import { CHANNELS } from "@/game/tv/channels";
import { PROFILES, spokenText, tvVoice, voiceKey, type Speaker, type VoiceProfile } from "./voices";

/** Eine Zeile, die im Spiel gesprochen wird. Gleiche Zeilen gibt es nur einmal. */
export interface VoiceLine {
  key: string;
  speaker: string;
  profile: VoiceProfile;
  /** So wird die Zeile gesprochen, Zahlen ausgeschrieben. */
  spoken: string;
  /** Gespräche, in denen sie vorkommt. */
  where: string[];
}

/**
 * Alle vertonbaren Zeilen des Spiels, direkt aus den Texten gelesen. Neue und
 * geänderte Dialoge stehen damit von selbst in der Liste. Der Server vertont
 * nichts, was hier nicht vorkommt.
 */
export function voiceLines(): VoiceLine[] {
  const out = new Map<string, VoiceLine>();
  const add = (speaker: string, profile: VoiceProfile, text: string, where: string) => {
    const spoken = spokenText(text);
    if (!spoken) return;
    const key = voiceKey(profile, spoken);
    const known = out.get(key);
    if (!known) out.set(key, { key, speaker, profile, spoken, where: [where] });
    else if (known.spoken !== spoken || JSON.stringify(known.profile) !== JSON.stringify(profile))
      throw new Error(
        `Zwei Zeilen hätten dieselbe Datei ${key}: „${known.spoken}“ und „${spoken}“`,
      );
    else if (!known.where.includes(where)) known.where.push(where);
  };
  for (const [id, tree] of Object.entries(dialogs))
    for (const l of Object.values(tree.lines))
      add(l.speaker, PROFILES[l.speaker as Speaker], l.text, id);
  for (const l of PARAMEDICS_LINES.flat())
    add(l.speaker, PROFILES[l.speaker], l.speech ?? l.text, "Sanitäter-Szene");
  for (const c of CHANNELS)
    for (const b of c.bulletins) add("FERNSEHER", tvVoice(c.voiceId), b, c.name);
  return [...out.values()];
}
