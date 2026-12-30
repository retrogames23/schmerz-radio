import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { registeredUser, useAuth } from "@/auth/AuthContext";
import { AuthDialog } from "@/auth/AuthDialog";
import { VOICE_BUCKET } from "@/audio/voices";
import type { StudioResult } from "@/audio/voiceStudio";
import { authHeaders } from "@/lib/authHeaders";
import type { VoiceOverview } from "./api/voice-studio";

/** Verwaltung der Aufnahmen. Nirgends verlinkt; vertonen darf nur, wer in `voice_admins` steht. */
export const Route = createFileRoute("/vertonung")({
  head: () => ({ meta: [{ title: "Vertonung" }, { name: "robots", content: "noindex" }] }),
  component: VoiceStudioPage,
});

type Line = VoiceOverview[number];
const num = (n: number) => n.toLocaleString("de-DE");
const chars = (lines: Line[]) => lines.reduce((n, l) => n + l.spoken.length, 0);
/** Ohne Rückfrage vertonbar: noch nie beauftragt oder sicher nicht berechnet. */
const open = (l: Line) => l.status === "fehlt" || l.status === "abgelehnt";
const LABEL: Record<Line["status"], string> = {
  fehlt: "fehlt",
  laeuft: "läuft",
  fertig: "fertig",
  abgelehnt: "abgelehnt",
  unklar: "gesperrt",
};

async function ask<T>(body: unknown): Promise<T> {
  const r = await fetch("/api/voice-studio", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error ?? `Fehler ${r.status}`);
  return data as T;
}

const BUTTON =
  "min-h-11 rounded border-2 border-[#3a2c1a] bg-[#fbf2d8] px-4 font-bold disabled:opacity-40";
const STRONG =
  "min-h-11 rounded border-2 border-[#6b1a0e] bg-[#6b1a0e] px-4 font-bold text-[#f1e6c8] disabled:opacity-40";

function VoiceStudioPage() {
  const { user, loading } = useAuth();
  const signedIn = !!user && registeredUser(user);
  const [authOpen, setAuthOpen] = useState(false);
  const [lines, setLines] = useState<Line[] | null>(null);
  const [ready, setReady] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [unfolded, setUnfolded] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ lines: Line[]; release: boolean } | null>(null);
  const [run, setRun] = useState<{ done: number; total: number } | null>(null);
  const stop = useRef(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const d = await ask<{ lines: Line[]; ready: boolean }>({ action: "overview" });
      setLines(d.lines);
      setReady(d.ready);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    if (signedIn) void load();
  }, [signedIn, load]);
  useEffect(() => () => void (stop.current = true), []);

  const speakers = useMemo(() => {
    const by = new Map<string, Line[]>();
    for (const l of lines ?? []) by.set(l.speaker, [...(by.get(l.speaker) ?? []), l]);
    return [...by].sort((a, b) => a[0].localeCompare(b[0], "de"));
  }, [lines]);
  const chosen = (lines ?? []).filter((l) => picked.has(l.key) && open(l));
  const stuck = (lines ?? []).filter((l) => l.status === "unklar" || l.status === "abgelehnt");
  const missing = (lines ?? []).filter((l) => l.status !== "fertig");

  const pick = (some: Line[], on: boolean) =>
    setPicked((p) => {
      const n = new Set(p);
      for (const l of some)
        if (on) n.add(l.key);
        else n.delete(l.key);
      return n;
    });

  /** Eine Zeile nach der anderen; beim ersten Problem ist Schluss. */
  async function record(batch: Line[], release: boolean) {
    setConfirm(null);
    setError(null);
    stop.current = false;
    for (const [i, l] of batch.entries()) {
      if (stop.current) break;
      setRun({ done: i, total: batch.length });
      try {
        const r = await ask<StudioResult>({ action: "record", key: l.key, release });
        setLines(
          (all) =>
            all?.map((x) =>
              x.key === l.key ? { ...x, status: r.status, note: "note" in r ? r.note : null } : x,
            ) ?? null,
        );
        if (r.status !== "fertig") {
          setError(`Angehalten bei „${l.spoken.slice(0, 60)}“: ${r.note}`);
          break;
        }
        pick([l], false);
      } catch (e) {
        setError(`Angehalten: ${(e as Error).message}`);
        break;
      }
    }
    setRun(null);
    void ask<{ lines: Line[] }>({ action: "overview" })
      .then((d) => setLines(d.lines))
      .catch(() => {});
  }

  return (
    <main className="h-dvh overflow-y-auto bg-[#1c140b] p-3 font-serif text-[#2a1f10] sm:p-6">
      <div className="dsa-paper mx-auto max-w-3xl space-y-5 p-4 sm:p-7">
        <header>
          <h1 className="text-3xl font-bold">Vertonung</h1>
          <p className="mt-2 leading-relaxed">
            Hier entstehen die Aufnahmen für die Dialoge. Jede Zeile wird höchstens einmal bezahlt.
            Solange eine Zeile fehlt, spricht im Spiel die Stimme des Browsers. Vertone einen Teil
            erst, wenn seine Texte feststehen: Ein geänderter Satz gilt als neue Zeile.
          </p>
        </header>

        {!loading && !signedIn && (
          <button type="button" className={STRONG} onClick={() => setAuthOpen(true)}>
            Anmelden
          </button>
        )}
        {error && (
          <p role="alert" className="border-l-4 border-[#6b1a0e] bg-[#6b1a0e]/10 p-3">
            {error}
          </p>
        )}
        {signedIn &&
          !lines &&
          (error ? (
            <button type="button" className={BUTTON} onClick={() => void load()}>
              Nochmal versuchen
            </button>
          ) : (
            <p>Lädt …</p>
          ))}
        {lines && !ready && (
          <p role="alert" className="border-l-4 border-[#6b1a0e] bg-[#6b1a0e]/10 p-3">
            Der Schlüssel für ElevenLabs fehlt auf dem Server.
          </p>
        )}

        {lines && (
          <>
            <p className="text-lg">
              <b>
                {num(lines.length - missing.length)} von {num(lines.length)}
              </b>{" "}
              Zeilen sind vertont. Es fehlen {num(missing.length)} Zeilen mit {num(chars(missing))}{" "}
              Zeichen.
            </p>

            {stuck.length > 0 && (
              <section className="space-y-2 border-2 border-[#6b1a0e]/60 p-3">
                <h2 className="text-xl font-bold">Nicht geklappt</h2>
                {stuck.map((l) => (
                  <div key={l.key} className="border-t border-[#3a2c1a]/30 pt-2">
                    <p>
                      <b>{l.speaker}</b>: {l.spoken}
                    </p>
                    <p className="text-sm">
                      {l.note ?? "Der Auftrag brach ab. Es ist unklar, ob er bezahlt ist."}
                    </p>
                    {l.status === "unklar" && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {l.paid && (
                          <button
                            type="button"
                            className={BUTTON}
                            disabled={!!run}
                            onClick={() => void record([l], false)}
                          >
                            Kostenlos nachholen
                          </button>
                        )}
                        <button
                          type="button"
                          className={BUTTON}
                          disabled={!!run}
                          onClick={() => setConfirm({ lines: [l], release: true })}
                        >
                          Neu vertonen …
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </section>
            )}

            <section>
              <h2 className="text-xl font-bold">Was soll vertont werden?</h2>
              {speakers.map(([name, all]) => {
                const todo = all.filter(open);
                const on = todo.length > 0 && todo.every((l) => picked.has(l.key));
                const talks = [...new Set(all.flatMap((l) => l.where))];
                return (
                  <div key={name} className="border-t border-[#3a2c1a]/30 py-1">
                    <div className="flex items-center gap-3">
                      <label className="flex min-h-11 flex-1 items-center gap-3">
                        <input
                          type="checkbox"
                          className="size-5 shrink-0"
                          checked={on}
                          disabled={!todo.length || !!run}
                          onChange={(e) => pick(todo, e.target.checked)}
                        />
                        <span>
                          <b>{name}</b> ·{" "}
                          {todo.length
                            ? `${num(todo.length)} von ${num(all.length)} fehlen, ${num(chars(todo))} Zeichen`
                            : "fertig"}
                        </span>
                      </label>
                      <button
                        type="button"
                        className="min-h-11 px-2 underline"
                        aria-expanded={unfolded === name}
                        onClick={() => setUnfolded((u) => (u === name ? null : name))}
                      >
                        {unfolded === name ? "Zuklappen" : "Einzeln"}
                      </button>
                    </div>
                    {unfolded === name &&
                      talks.map((t) => {
                        const mine = all.filter((l) => l.where.includes(t));
                        const free = mine.filter(open);
                        return (
                          <fieldset
                            key={t}
                            className="mb-3 ml-3 border-l-2 border-[#3a2c1a]/30 pl-3"
                          >
                            <label className="flex min-h-11 items-center gap-3 font-bold">
                              <input
                                type="checkbox"
                                className="size-5 shrink-0"
                                checked={free.length > 0 && free.every((l) => picked.has(l.key))}
                                disabled={!free.length || !!run}
                                onChange={(e) => pick(free, e.target.checked)}
                              />
                              Gespräch „{t}“
                            </label>
                            {mine.map((l) => (
                              <label key={l.key} className="flex items-start gap-3 py-1.5">
                                <input
                                  type="checkbox"
                                  className="mt-1 size-5 shrink-0"
                                  checked={picked.has(l.key) && open(l)}
                                  disabled={!open(l) || !!run}
                                  onChange={(e) => pick([l], e.target.checked)}
                                />
                                <span>
                                  {l.spoken}{" "}
                                  <small className="opacity-70">({LABEL[l.status]})</small>
                                  {l.status === "fertig" && (
                                    <audio
                                      className="mt-1 h-9 w-full"
                                      controls
                                      preload="none"
                                      src={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/${VOICE_BUCKET}/${l.key}.mp3`}
                                    />
                                  )}
                                </span>
                              </label>
                            ))}
                          </fieldset>
                        );
                      })}
                  </div>
                );
              })}
            </section>

            <footer className="sticky -bottom-3 -mx-4 border-t-2 border-[#3a2c1a] bg-[#f1e6c8] p-4 sm:-bottom-6 sm:-mx-7 sm:px-7">
              {run ? (
                <div className="flex items-center justify-between gap-3" role="status">
                  <span>
                    Vertone Zeile {num(run.done + 1)} von {num(run.total)} …
                  </span>
                  <button type="button" className={BUTTON} onClick={() => (stop.current = true)}>
                    Anhalten
                  </button>
                </div>
              ) : confirm ? (
                <div role="alertdialog" aria-label="Vertonen bestätigen">
                  <p className="mb-2">
                    {confirm.release ? (
                      <>
                        Diese Zeile ist vielleicht schon bezahlt. Neu vertonen kann{" "}
                        <b>noch einmal {num(chars(confirm.lines))} Zeichen</b> kosten.
                      </>
                    ) : (
                      <>
                        <b>{num(confirm.lines.length)} Zeilen</b> kosten etwa{" "}
                        <b>{num(chars(confirm.lines))} Zeichen</b> bei ElevenLabs. Stehen die Texte
                        fest?
                      </>
                    )}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={STRONG}
                      onClick={() => void record(confirm.lines, confirm.release)}
                    >
                      Jetzt vertonen
                    </button>
                    <button type="button" className={BUTTON} onClick={() => setConfirm(null)}>
                      Abbrechen
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <span>
                    {chosen.length
                      ? `${num(chosen.length)} Zeilen gewählt, ${num(chars(chosen))} Zeichen`
                      : "Noch nichts gewählt"}
                  </span>
                  <button
                    type="button"
                    className={STRONG}
                    disabled={!chosen.length || !ready}
                    onClick={() => setConfirm({ lines: chosen, release: false })}
                  >
                    Vertonen …
                  </button>
                </div>
              )}
            </footer>
          </>
        )}
      </div>
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </main>
  );
}
