import { useEffect, useMemo, useRef, useState } from "react";
import { useGame } from "@/game/GameContext";
import { registeredUser, useAuth } from "@/auth/AuthContext";
import { AuthDialog } from "@/auth/AuthDialog";
import { CloseButton } from "./CloseButton";
import { usePubPresence, PUB_MAX_SEATS } from "@/multiplayer/usePubPresence";
import { usePubChat, type PubChatMessage } from "@/multiplayer/usePubChat";
import { supabase } from "@/integrations/supabase/client";
import { getLang, useT } from "@/i18n";

type Tab = "bar" | "bram";

/** Wie lange ein Sitzender ohne eigene Aktion auf dem Hocker bleiben darf. */
const SEAT_IDLE_MS = 5 * 60_000;
/** Bram lässt nicht jede Sekunde mit sich reden. */
const BRAM_COOLDOWN_MS = 2500;

export function PubOverlay() {
  const t = useT();
  const game = useGame();
  const sceneActive = game.scene === "pub";

  // Vor dem Eintreten in die Kneipe: Belegung peeken (rein lesend).
  // Wenn 5/5 → wir lassen den Spieler trotzdem rein, aber im "Vorschau"-Modus.
  // Implementierung: wir treten dem Channel ohne Sitzanspruch bei (presence
  // nur als Beobachter). Ist isFull true und mySeat null → kein Senden.

  const presence = usePubPresence(sceneActive);
  const chat = usePubChat(sceneActive);

  const [tab, setTab] = useState<Tab>("bar");
  const [barInput, setBarInput] = useState("");
  const [bramInput, setBramInput] = useState("");
  // Im Stehen eingeklappt: So bleiben die Hocker im Bild erreichbar.
  const [minimized, setMinimized] = useState(true);
  const signedIn = !!registeredUser(useAuth().user);
  const [authOpen, setAuthOpen] = useState(false);
  const [bramHistory, setBramHistory] = useState<{ role: "user" | "assistant"; content: string }[]>(
    [],
  );
  const [bramSending, setBramSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const lastBramRef = useRef(0);
  const lastActivityRef = useRef(Date.now());
  const scrollRef = useRef<HTMLDivElement>(null);
  const bramScrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll Bar-Chat
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 1e9 });
  }, [chat.messages.length]);
  useEffect(() => {
    bramScrollRef.current?.scrollTo({ top: 1e9 });
  }, [bramHistory.length, bramSending]);

  const seatedCount = presence.seats.filter(Boolean).length;
  const isFull = seatedCount >= PUB_MAX_SEATS && presence.mySeat === null;

  // Auto-Kick bei Inaktivität: wer sitzt und 5min nichts tut, fliegt vom Hocker.
  useEffect(() => {
    if (!sceneActive || presence.mySeat === null) return;
    const t = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current > SEAT_IDLE_MS) {
        void presence.leaveSeat();
        setErr("Du bist vom Hocker gefallen. (Inaktivität)");
      }
    }, 30_000);
    return () => window.clearInterval(t);
  }, [sceneActive, presence.mySeat, presence]);

  // Beim Verlassen der Szene Sitz freigeben.
  useEffect(() => {
    if (!sceneActive) {
      void presence.disconnect();
    }
  }, [sceneActive, presence]);

  // Sitz per Klick auf einen Hocker im Hintergrundbild.
  useEffect(() => {
    if (!sceneActive) return;
    const onTake = (e: Event) => {
      const detail = (e as CustomEvent<{ index: number }>).detail;
      if (!detail || typeof detail.index !== "number") return;
      lastActivityRef.current = Date.now();
      void presence.takeSeat(detail.index);
      setMinimized(false);
    };
    const onBram = () => {
      setTab("bram");
      setMinimized(false);
    };
    window.addEventListener("pub:takeSeat", onTake);
    window.addEventListener("pub:bram", onBram);
    return () => {
      window.removeEventListener("pub:takeSeat", onTake);
      window.removeEventListener("pub:bram", onBram);
    };
  }, [sceneActive, presence]);

  // Wer sitzt, redet mit. Wer aufsteht, sieht wieder die Hocker.
  useEffect(() => {
    if (presence.mySeat !== null) {
      setMinimized(false);
      setErr(null);
    } else if (tab === "bar") setMinimized(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presence.mySeat]);

  const lastFiveBar = useMemo<PubChatMessage[]>(() => chat.messages.slice(-5), [chat.messages]);

  if (!sceneActive) return null;

  function bumpActivity() {
    lastActivityRef.current = Date.now();
  }

  async function onSendBar() {
    if (!presence.me || presence.mySeat === null) return;
    bumpActivity();
    const r = await chat.send({
      userId: presence.me.userId,
      displayName: presence.me.displayName,
      seatIndex: presence.mySeat,
      shiftNumber: presence.me.shiftNumber,
      text: barInput,
      isAnonymous: presence.me.isAnonymous,
    });
    if (r.ok) {
      setBarInput("");
      setErr(null);
    } else {
      setErr(r.error ?? "Fehler.");
    }
  }

  /**
   * „Bram zuwinken“ — privater Tab. Geht über die bestehende NPC-Chat-Route
   * (npcId="bram"). Verlangt ein angemeldetes Konto. Antwort
   * wird NICHT in den Bar-Chat geschrieben — bleibt privat.
   */
  async function onSendBram() {
    const text = bramInput.trim();
    if (!text || !signedIn) return;
    if (Date.now() - lastBramRef.current < BRAM_COOLDOWN_MS) {
      setErr("Bram braucht einen Moment.");
      return;
    }
    lastBramRef.current = Date.now();
    bumpActivity();
    setBramInput("");
    setBramSending(true);
    setErr(null);
    const next = [...bramHistory, { role: "user" as const, content: text }];
    setBramHistory(next);
    // Ohne Antwort wandert der Satz zurück ins Eingabefeld.
    const fail = (why: string) => {
      setErr(why);
      setBramHistory(bramHistory);
      setBramInput(text);
    };
    try {
      const { getFreshAccessToken } = await import("@/auth/freshToken");
      const token = await getFreshAccessToken();
      if (!token) {
        fail("Du bist nicht mehr angemeldet.");
        return;
      }
      const resp = await fetch("/api/public/npc-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          npcId: "bram",
          context: {
            seatedCount,
            myShift: presence.me?.shiftNumber ?? null,
          },
          history: bramHistory.slice(-30),
          userMessage: text,
          lang: getLang(),
        }),
      });
      if (!resp.ok) {
        let msg = "Bram hört gerade nicht zu. Versuch es gleich noch einmal.";
        try {
          const j = (await resp.json()) as { error?: string };
          if (j?.error) msg = j.error;
        } catch {
          /* ignore */
        }
        fail(msg);
        return;
      }
      const data = (await resp.json()) as { reply?: string };
      if (!data.reply) {
        fail("Bram schweigt.");
        return;
      }
      setBramHistory((prev) => [...prev, { role: "assistant", content: data.reply! }]);
    } catch (e) {
      console.warn("bram chat failed", e);
      fail("Bram hört gerade nicht zu. Versuch es gleich noch einmal.");
    } finally {
      setBramSending(false);
    }
  }

  const canType = presence.mySeat !== null;

  const collapsed = minimized;

  return (
    <div
      className={`absolute inset-x-0 bottom-0 z-30 flex flex-col border-t border-amber-glow/40 bg-background/95 backdrop-blur-sm ${
        collapsed ? "max-h-[28%] phone:max-h-[60%]" : "max-h-[60%] phone:max-h-[72%]"
      }`}
    >
      {/* Header */}
      <div className="relative flex items-center justify-between gap-3 border-b border-amber-glow/20 px-4 py-2 pr-28 phone:py-1 phone:pr-[calc(112px*var(--tb))]">
        <span className="font-mono-crt text-xs uppercase tracking-widest text-amber-glow">
          {t("„Zum stillen Funk“ · {n}/{max} besetzt", {
            vars: { n: seatedCount, max: PUB_MAX_SEATS },
          })}
          {presence.me &&
            ` · ${t("du bist Schicht {nr}", { vars: { nr: presence.me.shiftNumber } })}`}
        </span>
        <div className="flex items-center gap-1">
          <TabButton
            active={tab === "bar"}
            onClick={() => {
              setTab("bar");
              setMinimized(false);
            }}
            label={`${t("Bar-Chat")}${chat.messages.length > 0 ? ` (${chat.messages.length})` : ""}`}
          />
          <TabButton
            active={tab === "bram"}
            onClick={() => {
              setTab("bram");
              setMinimized(false);
            }}
            label={`Bram${bramHistory.length > 0 ? ` (${bramHistory.length})` : ""}`}
          />
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            className="tap-row ml-2 rounded-sm border border-amber-glow/40 px-2 py-1 font-mono-crt text-[10px] uppercase tracking-widest text-amber-glow hover:bg-amber-glow/10"
            title={collapsed ? t("Chat-Fenster ausklappen") : t("Chat-Fenster einklappen")}
          >
            {collapsed ? t("▲ Chat") : t("▼ Chat")}
          </button>
          <button
            type="button"
            onClick={() => game.api.goTo("pubToilet")}
            className="tap-row ml-2 rounded-sm border border-amber-glow/40 px-2 py-1 font-mono-crt text-[10px] uppercase tracking-widest text-amber-glow hover:bg-amber-glow/10"
          >
            {t("Toilette →")}
          </button>
        </div>
        <span className="absolute right-2 top-2 phone:top-0">
          <CloseButton onClick={() => game.api.goTo("passage")} label="Kneipe verlassen" text="Hinaus" />
        </span>
      </div>

      {/* Voll-Vorschau-Banner (immer sichtbar, wenn voll) */}
      {isFull && (
        <div className="border-b border-rust/40 bg-rust/10 px-4 py-2 font-mono-crt text-[11px] uppercase tracking-widest text-rust">
          {t("Alle fünf Hocker besetzt. Du stehst am Eingang und hörst zu. Wird ein Platz frei, kannst du dich setzen.")}
        </div>
      )}

      {err && (
        <p role="alert" className="px-4 pt-2 font-mono-crt text-xs text-rust">
          {t(err)}
        </p>
      )}

      {/* Rechts Platz für den Inventarkoffer. */}
      <div className="flex min-h-0 flex-1 gap-2 p-3 pr-20 phone:pr-[calc(60px*var(--tb))]">
        {/* Sitzplätze — links, immer sichtbar */}
        <div
          className={`flex shrink-0 flex-col gap-1 ${collapsed ? "w-full flex-row flex-wrap phone:grid phone:grid-cols-5" : "w-44 phone:hidden"}`}
        >
          {presence.seats.map((occ, i) => {
            const mine = presence.mySeat === i;
            const occupied = !!occ && !mine;
            return (
              <button
                key={i}
                disabled={!presence.ready || occupied}
                onClick={() => {
                  bumpActivity();
                  if (mine) void presence.leaveSeat();
                  else void presence.takeSeat(i);
                }}
                className={`tap-row rounded-sm border px-2 py-1 text-left font-mono-crt text-xs uppercase tracking-widest transition ${
                  mine
                    ? "border-phosphor bg-phosphor/15 text-phosphor"
                    : occupied
                      ? "border-amber-glow/40 bg-amber-glow/5 text-foreground"
                      : "border-border bg-background/60 text-muted-foreground hover:bg-amber-glow/5"
                }`}
                title={
                  occ
                    ? occ.isAnonymous
                      ? t("Anonym, Schicht {nr}", { vars: { nr: occ.shiftNumber } })
                      : occ.displayName
                    : t("Frei")
                }
              >
                {t("Hocker {n}:", { vars: { n: i + 1 } })}{" "}
                {mine ? t("du · aufstehen") : occ ? truncate(occ.displayName, 16) : t("frei · setzen")}
              </button>
            );
          })}
          {!collapsed && (
            <div className="mt-2 rounded-sm border border-border bg-background/40 p-2 font-mono-crt text-[10px] uppercase tracking-widest text-muted-foreground">
              {t("5 Min ohne Aktion → der Hocker wird frei.")}
            </div>
          )}
        </div>

        {/* Rechts: aktiver Tab */}
        {!collapsed && (
          <div className="flex flex-1 min-w-0 flex-col">
            {tab === "bar" && (
              <>
                <div
                  ref={scrollRef}
                  className="min-h-0 flex-1 overflow-y-auto rounded-sm border border-border bg-background/60 p-2"
                >
                  {/* Vorschau im Voll-Modus: nur die letzten 5 Nachrichten */}
                  {isFull ? (
                    lastFiveBar.length === 0 ? (
                      <p className="font-display text-sm italic text-muted-foreground">
                        {t("Drinnen ist es still. Nur Gläser klirren.")}
                      </p>
                    ) : (
                      <>
                        <p className="mb-1 font-mono-crt text-[10px] uppercase tracking-widest text-muted-foreground">
                          {t("Du hörst nur das Letzte mit:")}
                        </p>
                        {lastFiveBar.map((m) => (
                          <ChatLine key={m.id} m={m} />
                        ))}
                      </>
                    )
                  ) : chat.messages.length === 0 ? (
                    <p className="font-display text-sm italic text-muted-foreground">
                      {t("Stille. Nur das Brummen der Leuchtstoffröhre.")}
                    </p>
                  ) : (
                    chat.messages.map((m) => <ChatLine key={m.id} m={m} />)
                  )}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    value={barInput}
                    onChange={(e) => {
                      bumpActivity();
                      setBarInput(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void onSendBar();
                    }}
                    maxLength={240}
                    placeholder={
                      isFull
                        ? t("Voll — du kannst hier nichts sagen.")
                        : canType
                          ? t("Sag was. Bram hört auch zu.")
                          : t("Erst auf einen Hocker setzen …")
                    }
                    disabled={!canType || isFull}
                    className="tap-row flex-1 rounded-sm border border-border bg-background/80 px-2 py-1 font-display text-sm text-foreground placeholder:text-muted-foreground/60 disabled:opacity-50"
                  />
                  <button
                    onClick={() => void onSendBar()}
                    disabled={!canType || isFull || !barInput.trim()}
                    className="tap-row rounded-sm border border-amber-glow/50 bg-amber-glow/10 px-3 py-1 font-mono-crt text-xs uppercase tracking-widest text-amber-glow disabled:opacity-40"
                  >
                    {t("Senden")}
                  </button>
                </div>
              </>
            )}

            {tab === "bram" && (
              <>
                <div
                  ref={bramScrollRef}
                  className="min-h-0 flex-1 overflow-y-auto rounded-sm border border-amber-glow/30 bg-amber-glow/5 p-2"
                >
                  {bramHistory.length === 0 && (
                    <p className="font-display text-sm italic text-muted-foreground">
                      {t("Bram trocknet ein Glas, schaut dich kurz an. „Was’n?“")}
                    </p>
                  )}
                  {bramHistory.map((m, i) => (
                    <div key={i} className="mb-2 font-display text-sm leading-snug">
                      <span
                        className={`font-mono-crt text-[10px] uppercase tracking-widest ${
                          m.role === "user" ? "text-muted-foreground" : "text-amber-glow"
                        }`}
                      >
                        {m.role === "user" ? t("Du · leise") : t("Bram · über die Theke")}
                      </span>
                      <div className="text-foreground whitespace-pre-wrap">{m.content}</div>
                    </div>
                  ))}
                  {bramSending && (
                    <p className="font-mono-crt text-xs italic text-amber-glow">{t("Bram überlegt …")}</p>
                  )}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    value={bramInput}
                    onChange={(e) => {
                      bumpActivity();
                      setBramInput(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !bramSending) void onSendBram();
                    }}
                    maxLength={400}
                    placeholder={signedIn ? t("Bram leise zuwinken …") : t("Erst anmelden.")}
                    disabled={bramSending || !signedIn}
                    className="tap-row flex-1 rounded-sm border border-border bg-background/80 px-2 py-1 font-display text-sm text-foreground placeholder:text-muted-foreground/60 disabled:opacity-50"
                  />
                  <button
                    onClick={() => void onSendBram()}
                    disabled={bramSending || !signedIn || !bramInput.trim()}
                    className="tap-row rounded-sm border border-amber-glow/50 bg-amber-glow/10 px-3 py-1 font-mono-crt text-xs uppercase tracking-widest text-amber-glow disabled:opacity-40"
                  >
                    {t("Sagen")}
                  </button>
                </div>
                {!signedIn && (
                  <p className="mt-2 flex flex-wrap items-center gap-2 font-display text-sm text-foreground">
                    {t("Mit Bram kannst du reden, sobald du angemeldet bist.")}
                    <button
                      type="button"
                      onClick={() => setAuthOpen(true)}
                      className="tap rounded-sm border border-amber-glow/60 px-2 py-1 font-mono-crt text-xs uppercase tracking-widest text-amber-glow hover:bg-amber-glow/10"
                    >
                      {t("Anmelden")}
                    </button>
                  </p>
                )}
                <p className="mt-1 font-mono-crt text-[10px] uppercase tracking-widest text-muted-foreground">
                  {t("Privates Gespräch — die anderen am Tresen hören es nicht.")}
                </p>
              </>
            )}
          </div>
        )}
      </div>
      <AuthDialog open={authOpen && !signedIn} onClose={() => setAuthOpen(false)} />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`tap-row rounded-sm border px-2 py-1 font-mono-crt text-[10px] uppercase tracking-widest transition ${
        active
          ? "border-amber-glow bg-amber-glow/15 text-amber-glow"
          : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function ChatLine({ m }: { m: PubChatMessage }) {
  return (
    <div className="mb-1 font-display text-sm leading-snug">
      <span className="font-mono-crt text-xs uppercase tracking-widest text-amber-glow">
        {m.displayName}:
      </span>{" "}
      <span className="text-foreground">{m.text}</span>
    </div>
  );
}

function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}
