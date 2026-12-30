import { createFileRoute } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestUserId, authRequiredResponse } from "@/lib/requestUser.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { voiceLines, type VoiceLine } from "@/audio/voiceLines";
import { VOICE_BUCKET } from "@/audio/voices";
import { recordLine, stateOf, type StudioDeps, type VoiceRow } from "@/audio/voiceStudio";

/**
 * Einzige Stelle, an der Aufnahmen entstehen und Tokens kosten. Nur für die
 * Konten in `voice_admins` und nur für Zeilen, die es im Spiel gibt.
 */
// Die neuen Tabellen fehlen noch in den erzeugten Typen.
const db = supabaseAdmin as unknown as SupabaseClient;
const files = () => supabaseAdmin.storage.from(VOICE_BUCKET);
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
const must = <T>({ data, error }: { data: T; error: { message: string } | null }): T => {
  if (error) throw new Error(error.message);
  return data;
};

/** Holt alles; die Datenbank gibt höchstens 1000 Zeilen auf einmal heraus. */
async function all<T>(page: (from: number) => Promise<T[]>): Promise<T[]> {
  const out: T[] = [];
  for (;;) {
    const part = await page(out.length);
    out.push(...part);
    if (part.length < 1000) return out;
  }
}

const deps: StudioDeps = {
  exists: async (key) => (must(await files().list("", { search: key, limit: 1 })) ?? []).length > 0,
  store: async (key, audio) => {
    const { error } = await files().upload(`${key}.mp3`, audio, {
      contentType: "audio/mpeg",
      cacheControl: "31536000",
      upsert: false,
    });
    if (error && !/already exists|duplicate/i.test(error.message)) throw new Error(error.message);
  },
  row: async (key) =>
    must(
      await db
        .from("voice_lines")
        .select("status, history_id, claimed_at")
        .eq("key", key)
        .maybeSingle<VoiceRow>(),
    ),
  insert: async (line, status) => {
    const { error } = await db
      .from("voice_lines")
      .insert({ key: line.key, speaker: line.speaker, spoken: line.spoken, status });
    if (error && error.code !== "23505") throw new Error(error.message);
    return !error;
  },
  take: async (key, seen) =>
    (
      must(
        await db
          .from("voice_lines")
          .update({ status: "laeuft", claimed_at: new Date().toISOString(), note: null })
          .eq("key", key)
          .eq("status", seen.status)
          .eq("claimed_at", seen.claimed_at)
          .select("key"),
      ) ?? []
    ).length === 1,
  update: async (key, change) => {
    must(await db.from("voice_lines").update(change).eq("key", key));
  },
  call: (path, body) =>
    fetch(`https://api.elevenlabs.io${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY!,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    }),
  wait: (ms) => new Promise((r) => setTimeout(r, ms)),
  now: Date.now,
};

async function overview(lines: VoiceLine[]) {
  const [rows, stored] = await Promise.all([
    all(
      async (from) =>
        must(
          await db
            .from("voice_lines")
            .select("key, status, history_id, claimed_at, note")
            .order("key")
            .range(from, from + 999)
            .returns<(VoiceRow & { key: string; note: string | null })[]>(),
        ) ?? [],
    ),
    all(
      async (from) =>
        must(
          await files().list("", {
            limit: 1000,
            offset: from,
            sortBy: { column: "name", order: "asc" },
          }),
        ) ?? [],
    ),
  ]);
  const have = new Set(stored.map((f) => f.name.replace(/\.mp3$/, "")));
  const byKey = new Map(rows.map((r) => [r.key, r]));
  return lines.map(({ key, speaker, spoken, where }) => {
    const row = byKey.get(key);
    const status = have.has(key) ? "fertig" : row ? stateOf(row, Date.now()) : "fehlt";
    return {
      key,
      speaker,
      spoken,
      where,
      status,
      note: row?.note ?? null,
      paid: !!row?.history_id,
    };
  });
}
export type VoiceOverview = Awaited<ReturnType<typeof overview>>;

export const Route = createFileRoute("/api/voice-studio")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const userId = await getRequestUserId(request);
        if (!userId) return authRequiredResponse();
        try {
          const admin = must(
            await db.from("voice_admins").select("user_id").eq("user_id", userId).maybeSingle(),
          );
          if (!admin)
            return json({ error: "Dieses Konto darf nicht vertonen.", code: "not_admin" }, 403);

          const body = (await request.json().catch(() => null)) as {
            action?: string;
            key?: string;
            release?: boolean;
          } | null;
          const lines = voiceLines();
          if (body?.action === "overview")
            return json({ lines: await overview(lines), ready: !!process.env.ELEVENLABS_API_KEY });
          if (body?.action !== "record") return json({ error: "Unbekannte Anfrage." }, 400);

          const line = lines.find((l) => l.key === body.key);
          if (!line)
            return json(
              { error: "Diese Zeile gibt es im Spiel nicht mehr. Bitte die Seite neu laden." },
              404,
            );
          if (!process.env.ELEVENLABS_API_KEY)
            return json({ error: "Der Schlüssel für ElevenLabs fehlt." }, 503);
          return json(await recordLine(line, deps, body.release === true));
        } catch (err) {
          console.error("Vertonung:", err);
          return json(
            {
              error:
                "Die Datenbank oder der Speicher antwortet nicht. Es wurde nichts Neues erzeugt.",
            },
            503,
          );
        }
      },
    },
  },
});
