import { getLang, useT } from "@/i18n";
import { Satz } from "@/i18n/Satz";
import { createFileRoute, Link, Navigate, Outlet, useNavigate, useParams, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Crown, Dices, LogOut, Play, RefreshCw, UserX } from "lucide-react";
import { registeredUser, useAuth } from "@/auth/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { getFreshAccessToken } from "@/auth/freshToken";
import {
  SLOT_INDICES,
  type SlotIndex,
} from "@/components/dsa-standalone/slotStorage";
import { cloudFetchAllHeroes } from "@/components/dsa-standalone/cloudHeroSync";
import type { DsaHero } from "@/game/types";
import { DSA_SETTINGS } from "@/game/dsa/llmAdventure";

export const Route = createFileRoute("/dsa/gruppe/$roomId")({
  head: () => ({ meta: [
    { title: "Vorzimmer der Tafelrunde – SCHMERZ·RADIO DSA" },
    { name: "description", content: "Helden auswählen und die gemeinsame DSA-Tafelrunde vorbereiten." },
    { property: "og:title", content: "Vorzimmer der Tafelrunde – SCHMERZ·RADIO DSA" },
    { property: "og:description", content: "Helden auswählen und die gemeinsame DSA-Tafelrunde vorbereiten." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: VorzimmerPage,
});

interface RoomState {
  id: string;
  name: string;
  setting: string;
  status: string;
  max_players: number;
  include_npc_companions: boolean;
  host_user_id: string;
}
interface MemberState {
  user_id: string;
  ready: boolean;
  hero_snapshot: { name?: string; className?: string } | null;
  slot: number;
}

function VorzimmerPage() {
  const t = useT();
  const { roomId } = useParams({ from: "/dsa/gruppe/$roomId" });
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user: authUser, loading: authLoading } = useAuth();
  const user = registeredUser(authUser);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [members, setMembers] = useState<MemberState[]>([]);
  const [me, setMe] = useState<MemberState | null>(null);
  const [heroes, setHeroes] = useState<Record<SlotIndex, DsaHero | null>>({
    1: null, 2: null, 3: null, 4: null, 5: null, 6: null,
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const aliveRef = useRef(true);

  const loadState = useCallback(async () => {
    const token = await getFreshAccessToken();
    if (!token) {
      setError("Bitte melde dich erneut an.");
      return;
    }
    const resp = await fetch("/api/public/dsa-group", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: "getState", roomId }),
    });
    const data = (await resp.json()) as {
      ok?: boolean;
      error?: string;
      room?: RoomState;
      members?: MemberState[];
      me?: MemberState | null;
    };
    if (!aliveRef.current) return;
    if (!resp.ok || !data.ok || !data.room) {
      setError(data.error ?? "Raum konnte nicht geladen werden.");
      return;
    }
    setRoom(data.room);
    setMembers(data.members ?? []);
    setMe(data.me ?? null);
  }, [roomId]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: "/dsa/gruppe" });
      return;
    }
    aliveRef.current = true;
    setLoading(true);
    void Promise.all([loadState(), cloudFetchAllHeroes()]).then(([, h]) => {
      if (!aliveRef.current) return;
      setHeroes(h);
      setLoading(false);
    });
    const ch = supabase
      .channel(`dsa_group_room_${roomId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "dsa_group_rooms", filter: `id=eq.${roomId}` }, () => void loadState())
      .on("postgres_changes", { event: "*", schema: "public", table: "dsa_group_members", filter: `room_id=eq.${roomId}` }, () => void loadState())
      .subscribe();
    return () => {
      aliveRef.current = false;
      void supabase.removeChannel(ch);
    };
  }, [roomId, user, authLoading, navigate, loadState]);

  // Bei aktiven/abgeschlossenen Räumen direkt ins Spiel — kein
  // Vorzimmer-Flash, keine "Start"-Buttons, die 409 werfen.
  if (room && room.status !== "lobby" && !pathname.endsWith("/spiel")) {
    return <Navigate to="/dsa/gruppe/$roomId/spiel" params={{ roomId }} replace />;
  }

  async function call(action: string, extra: Record<string, unknown> = {}) {
    setBusy(true);
    setError(null);
    try {
      const token = await getFreshAccessToken();
      if (!token) {
        setError("Bitte melde dich erneut an.");
        return false;
      }
      const resp = await fetch("/api/public/dsa-group", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ action, roomId, ...extra }),
      });
      const data = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        setError(data.error ?? "Fehler.");
        return false;
      }
      // Sofort frischen Server-State nachladen — nicht auf Realtime warten.
      await loadState();
      return true;
    } finally {
      setBusy(false);
    }
  }

  if (pathname.endsWith("/spiel")) {
    return <Outlet />;
  }

  if (authLoading || !user || loading) {
    return <div className="min-h-screen bg-[#1a120a] p-8 text-[#f1e6c8]">{t("Lade …")}</div>;
  }
  if (!room) return <div className="min-h-screen bg-[#1a120a] p-8 text-[#f1e6c8]">{t("Lade Raum …")}</div>;

  const setting = DSA_SETTINGS.find((s) => s.id === room.setting);
  const isHost = room.host_user_id === user.id;
  const myMember = me ?? members.find((m) => m.user_id === user.id) ?? null;
  const allReady = members.length >= 2 && members.every((m) => m.ready && !!m.hero_snapshot);

  async function pickHero(slot: SlotIndex) {
    const hero = heroes[slot];
    if (!hero) return;
    await call("pickHero", { slot, hero });
  }
  async function toggleReady() {
    if (!myMember?.hero_snapshot) {
      setError("Wähle zuerst einen Helden.");
      return;
    }
    await call("setReady", { ready: !myMember.ready });
  }

  return (
    <div className="min-h-screen w-full bg-[#1a120a] text-[#f1e6c8]">
      <header className="border-b border-[#3a2c1a] bg-[#241a0e]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/dsa/gruppe" className="inline-flex items-center gap-1 rounded border border-[#3a2c1a] px-2 py-1 text-[10px] uppercase tracking-wider opacity-70 hover:opacity-100">
            <ArrowLeft className="h-3 w-3" /> {t("Lobby")}
          </Link>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-[0.3em] opacity-60">{t("Vorzimmer")}</div>
            <h1 className="font-serif text-xl">{room.name}</h1>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <p className="mb-4 text-sm opacity-80">
          <Satz teile={{ setting: <strong>{t(setting?.title ?? room.setting)}</strong> }}>{t("Setting: {setting}")}</Satz>
          {room.include_npc_companions && ` · ${t("Brem & Yelva am Tisch")}`}
          {" · "}{t("max. {n} Spieler", { vars: { n: room.max_players } })}
        </p>

        {error && <div className="mb-3 rounded border border-red-700/60 bg-red-900/30 p-2 text-sm text-red-200">{t(error)}</div>}

        <section className="mb-6">
          <h2 className="mb-2 text-xs uppercase tracking-[0.3em] opacity-70">{t("Wähle deinen Helden")}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SLOT_INDICES.map((slot) => {
              const h = heroes[slot];
              const picked = myMember?.slot === slot && myMember.hero_snapshot;
              if (!h) {
                return (
                  <Link
                    key={slot}
                    to="/dsa/$slot"
                    params={{ slot: String(slot) }}
                    search={{ returnTo: `/dsa/gruppe/${roomId}`, view: undefined }}
                    className="rounded border border-dashed border-[#3a2c1a] bg-[#241a0e] p-3 text-left text-sm hover:bg-[#3a2c1a]"
                  >
                    <div className="text-[10px] uppercase opacity-60">{t("Slot {slot}", { vars: { slot } })}</div>
                    <p className="mt-1 inline-flex items-center gap-1.5 font-serif italic opacity-80">
                      <Dices className="h-3.5 w-3.5" /> {t("Held jetzt würfeln")}
                    </p>
                    <p className="mt-1 text-[11px] opacity-60">
                      {t("Wird automatisch in deinem Solo-Slot {slot} gespeichert.", { vars: { slot } })}
                    </p>
                  </Link>
                );
              }
              return (
                <button
                  key={slot}
                  type="button"
                  disabled={busy}
                  onClick={() => pickHero(slot)}
                  className={`rounded border p-3 text-left text-sm ${picked ? "border-[#c9a84c] bg-[#3a2c1a]" : "border-[#3a2c1a] bg-[#241a0e] hover:bg-[#3a2c1a]"} disabled:opacity-40`}
                >
                  <div className="text-[10px] uppercase opacity-60">{t("Slot {slot}", { vars: { slot } })}</div>
                  <div className="font-serif text-base">{h.name}</div>
                  <div className="text-xs opacity-70">{t(h.className)}</div>
                  <div className="mt-1 text-[11px] opacity-60">{t("LE {le}/{leMax}", { vars: { le: h.le, leMax: h.leMax } })}{h.ae != null && ` · ${t("AE {ae}", { vars: { ae: h.ae } })}`}</div>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] opacity-60">
            <Satz teile={{ solo: <Link to="/dsa/helden" className="underline">{t("Solo-Bereich")}</Link> }}>{t("Helden, die du hier würfelst, stehen auch im {solo} bereit.")}</Satz>
          </p>
        </section>

        <section className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs uppercase tracking-[0.3em] opacity-70">{t("Mitspieler ({n}/{max})", { vars: { n: members.length, max: room.max_players } })}</h2>
            <button
              type="button"
              onClick={() => void loadState()}
              disabled={busy}
              title={t("Aktualisieren")}
              className="inline-flex items-center gap-1 rounded border border-[#3a2c1a] px-2 py-1 text-[10px] uppercase tracking-wider opacity-70 hover:opacity-100 disabled:opacity-40"
            >
              <RefreshCw className="h-3 w-3" /> {t("Aktualisieren")}
            </button>
          </div>
          <div className="space-y-2">
            {members.map((m) => {
              const snap = m.hero_snapshot as { name?: string; className?: string } | null;
              const isHostRow = m.user_id === room.host_user_id;
              return (
                <div key={m.user_id} className="flex items-center justify-between rounded border border-[#3a2c1a] bg-[#241a0e] px-3 py-2">
                  <div className="flex items-center gap-2 text-sm">
                    {isHostRow && <Crown className="h-3.5 w-3.5 text-[#c9a84c]" />}
                    <span>{snap?.name ?? t("(noch kein Held)")}</span>
                    {snap?.className && <span className="text-xs opacity-60">— {t(snap.className)}</span>}
                    {m.user_id === user.id && <span className="text-[10px] uppercase tracking-wider opacity-60">{t("(du)")}</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    {m.ready ? <Check className="h-4 w-4 text-green-400" /> : <span className="text-[10px] uppercase opacity-50">{t("wartet")}</span>}
                    {isHost && m.user_id !== user.id && (
                      <button type="button" title={t("Entfernen")} onClick={() => call("kick", { targetUserId: m.user_id })} className="rounded p-1 opacity-50 hover:bg-black/30 hover:opacity-100">
                        <UserX className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={async () => {
              if (await call("leave")) navigate({ to: "/dsa/gruppe" });
            }}
            disabled={busy}
            className="inline-flex items-center gap-1 rounded border border-[#3a2c1a] px-3 py-2 text-xs uppercase tracking-wider opacity-70 hover:opacity-100"
          >
            <LogOut className="h-3 w-3" /> {t("Raum verlassen")}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleReady}
              disabled={busy}
              className={`rounded border-2 px-4 py-2 text-xs font-bold uppercase tracking-wider ${myMember?.ready ? "border-green-600 bg-green-700 text-white" : "border-[#3a2c1a] bg-[#3a2c1a] text-[#f1e6c8]"} hover:opacity-90`}
            >
              {myMember?.ready ? t("Bereit ✓") : t("Bereit")}
            </button>
            {isHost && (
              <button
                type="button"
                disabled={!allReady || busy}
                onClick={() => call("start", { lang: getLang() })}
                className="inline-flex items-center gap-1 rounded border-2 border-[#c9a84c] bg-[#c9a84c] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1a120a] hover:bg-[#e0bf65] disabled:opacity-40"
              >
                <Play className="h-3.5 w-3.5" /> {t("Abenteuer starten")}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}