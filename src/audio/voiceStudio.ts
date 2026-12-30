import { VOICE_MODEL, voiceSettings } from "./voices";
import type { VoiceLine } from "./voiceLines";

/**
 * Vertont eine Zeile höchstens einmal.
 *
 * Bevor ElevenLabs gefragt wird, trägt sich der Auftrag in `voice_lines` ein.
 * Der Eintrag wird nie gelöscht. Nur wenn sicher nichts berechnet wurde
 * (`abgelehnt`), darf dieselbe Zeile ohne Weiteres noch einmal versucht
 * werden. Ist der Ausgang unklar, bleibt sie gesperrt, bis ein Mensch sie
 * freigibt. Bei jedem Zweifel gilt: lieber keine Aufnahme als zweimal zahlen.
 */
export type VoiceStatus = "laeuft" | "fertig" | "abgelehnt" | "unklar";

export interface VoiceRow {
  status: VoiceStatus;
  /** Nummer bei ElevenLabs; damit lässt sich eine bezahlte Aufnahme kostenlos noch einmal holen. */
  history_id: string | null;
  claimed_at: string;
}

export interface StudioDeps {
  /** Wirft, wenn der Speicher nicht antwortet. */
  exists(key: string): Promise<boolean>;
  /** Wirft bei jedem Fehler, außer die Datei ist schon da. */
  store(key: string, audio: ArrayBuffer): Promise<void>;
  row(key: string): Promise<VoiceRow | null>;
  /** Legt den Eintrag an. Falsch, wenn es ihn schon gibt. */
  insert(line: VoiceLine, status: VoiceStatus): Promise<boolean>;
  /** Übernimmt einen vorhandenen Eintrag, nur wenn er noch genau so dasteht. */
  take(key: string, seen: VoiceRow): Promise<boolean>;
  update(
    key: string,
    change: { status?: VoiceStatus; history_id?: string; note?: string },
  ): Promise<void>;
  /** Anfrage an ElevenLabs. */
  call(path: string, body?: unknown): Promise<Response>;
  wait(ms: number): Promise<void>;
  now(): number;
}

export type StudioResult =
  { status: "fertig"; paid: boolean } | { status: "laeuft" | "abgelehnt" | "unklar"; note: string };

/** So lange gilt ein laufender Auftrag als lebendig. */
export const RUNNING_MS = 5 * 60_000;
export const stateOf = (row: VoiceRow, now: number): VoiceStatus =>
  row.status === "laeuft" && now - Date.parse(row.claimed_at) > RUNNING_MS ? "unklar" : row.status;

export async function recordLine(
  line: VoiceLine,
  d: StudioDeps,
  release = false,
): Promise<StudioResult> {
  const { key } = line;
  const seen = await d.row(key);
  if (seen?.status === "fertig") return { status: "fertig", paid: false };

  // Wirft der Speicher hier, endet der Auftrag, bevor etwas kostet.
  if (await d.exists(key)) {
    if (seen) await d.update(key, { status: "fertig" });
    else await d.insert(line, "fertig");
    return { status: "fertig", paid: false };
  }

  if (seen) {
    const state = stateOf(seen, d.now());
    if (state === "laeuft") return { status: "laeuft", note: "Diese Zeile wird gerade vertont." };
    if (state === "unklar" && !seen.history_id && !release)
      return { status: "unklar", note: "Gesperrt: Es ist unklar, ob die Zeile schon bezahlt ist." };
    if (!(await d.take(key, seen)))
      return { status: "laeuft", note: "Diese Zeile wird gerade vertont." };
  } else if (!(await d.insert(line, "laeuft"))) {
    return { status: "laeuft", note: "Diese Zeile wird gerade vertont." };
  }

  const fail = async (status: "abgelehnt" | "unklar", note: string): Promise<StudioResult> => {
    // Scheitert auch das, steht der Eintrag auf „läuft“ und gilt nach fünf Minuten als unklar.
    await d.update(key, { status, note }).catch(() => {});
    return { status, note };
  };
  const keep = async (audio: ArrayBuffer): Promise<string | null> => {
    if (!audio.byteLength) return "Die Aufnahme war leer.";
    for (let i = 0; i < 4; i++) {
      if (i) await d.wait(500 * 2 ** i);
      try {
        await d.store(key, audio);
        return null;
      } catch {
        /* nächster Versuch */
      }
    }
    return "Die Aufnahme ließ sich nicht speichern.";
  };

  // Schon bezahlt, aber nicht gespeichert: noch einmal holen statt neu erzeugen.
  if (seen?.history_id) {
    const old = await d
      .call(`/v1/history/${encodeURIComponent(seen.history_id)}/audio`)
      .catch(() => null);
    if (!old || old.status >= 500) return fail("unklar", "ElevenLabs war nicht erreichbar.");
    if (old.ok) {
      const note = await old
        .arrayBuffer()
        .then(keep)
        .catch(() => "Die Aufnahme kam nicht vollständig an.");
      if (note) return fail("unklar", note);
      await d.update(key, { status: "fertig" }).catch(() => {});
      return { status: "fertig", paid: false };
    }
    if (!release)
      return fail("unklar", `ElevenLabs hat die bezahlte Aufnahme nicht mehr (${old.status}).`);
  }

  let resp: Response;
  try {
    resp = await d.call(
      `/v1/text-to-speech/${encodeURIComponent(line.profile.voiceId)}?output_format=mp3_44100_128`,
      {
        text: line.spoken,
        model_id: VOICE_MODEL,
        voice_settings: voiceSettings(line.profile),
      },
    );
  } catch {
    return fail("unklar", "Die Verbindung zu ElevenLabs ist abgebrochen.");
  }
  // 4xx: ElevenLabs hat den Auftrag nicht angenommen. 5xx kann nach der Berechnung kommen.
  if (!resp.ok)
    return fail(
      resp.status < 500 ? "abgelehnt" : "unklar",
      `ElevenLabs meldet Fehler ${resp.status}.`,
    );

  const history = resp.headers.get("history-item-id");
  if (history) await d.update(key, { history_id: history }).catch(() => {});
  const note = await resp
    .arrayBuffer()
    .then(keep)
    .catch(() => "Die Aufnahme kam nicht vollständig an.");
  if (note) return fail("unklar", note);
  // Die Datei liegt sicher; ein fehlender Vermerk wird beim nächsten Blick über `exists` nachgeholt.
  await d.update(key, { status: "fertig" }).catch(() => {});
  return { status: "fertig", paid: true };
}
