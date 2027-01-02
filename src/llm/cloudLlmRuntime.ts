import type { ChatMsg, LlmContext, LlmRuntime } from "./runtime";
import { supabase } from "@/integrations/supabase/client";
import { chatLiveTrack } from "@/dev/chatLive";
import { getLang } from "@/i18n";
import { getPersona } from "@/game/npcPersonas";

// Globaler Hook für UI-Side-Effects (Spenden-Modal triggern, Counter aktualisieren).
export type CloudUsageEvent = {
  count: number | null;
  limit: number;
  softLimit: number;
  unlocked: boolean;
};

const usageListeners = new Set<(e: CloudUsageEvent) => void>();
export function onCloudUsage(cb: (e: CloudUsageEvent) => void): () => void {
  usageListeners.add(cb);
  return () => usageListeners.delete(cb);
}
function emitUsage(e: CloudUsageEvent) {
  for (const cb of usageListeners) {
    try {
      cb(e);
    } catch {
      /* ignore */
    }
  }
}

export type CloudErrorEvent = {
  code: "donation_required" | "auth_required" | "other";
  message: string;
};
const errorListeners = new Set<(e: CloudErrorEvent) => void>();
export function onCloudError(cb: (e: CloudErrorEvent) => void): () => void {
  errorListeners.add(cb);
  return () => errorListeners.delete(cb);
}
function emitError(e: CloudErrorEvent) {
  for (const cb of errorListeners) {
    try {
      cb(e);
    } catch {
      /* ignore */
    }
  }
}

export type MarvUpdate = {
  empathyScore: number;
  unlocked: boolean;
  oiled: boolean;
  messageCount: number;
  delta: number;
  justUnlocked: boolean;
};
const marvListeners = new Set<(e: MarvUpdate) => void>();
export function onMarvUpdate(cb: (e: MarvUpdate) => void): () => void {
  marvListeners.add(cb);
  return () => marvListeners.delete(cb);
}
function emitMarv(e: MarvUpdate) {
  for (const cb of marvListeners) {
    try {
      cb(e);
    } catch {
      /* ignore */
    }
  }
}

/**
 * Cloud-Runtime: schickt den Chat-Verlauf an unsere Server-Route
 * /api/public/npc-chat, die ihrerseits den Lovable AI Gateway anruft.
 * Der API-Key bleibt strikt server-seitig.
 */
export function createCloudRuntime(npcId: string): LlmRuntime {
  return {
    status: { kind: "cloud", ready: true },
    async send(messages, opts) {
      const history = messages.filter((m) => m.role !== "system");
      const last = history[history.length - 1];
      if (!last || last.role !== "user") {
        throw new Error("Letzte Nachricht muss vom Spieler stammen.");
      }
      const priorHistory = history.slice(0, -1).map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));
      // LLM-Live-Mitschrift (Cheat »chatlivecheat«).
      const live = chatLiveTrack(`npc:${npcId}`, "npc", getPersona(npcId)?.displayName ?? npcId);
      live.user(last.content);

      // User-Token mitsenden (falls eingeloggt) — sonst Anon-ID
      // aus dem localStorage, damit der Server das Kontingent zählen kann.
      const { getFreshAccessToken } = await import("@/auth/freshToken");
      const token = await getFreshAccessToken().catch(() => null);
      let anonId: string | null = null;
      if (!token) {
        try {
          anonId = window.localStorage.getItem("dsa.anonId");
        } catch {
          anonId = null;
        }
        if (!anonId) {
          // Neue Anon-ID lokal erzeugen und speichern.
          const rand = new Uint8Array(12);
          crypto.getRandomValues(rand);
          anonId =
            "anon" +
            Array.from(rand)
              .map((b) => b.toString(16).padStart(2, "0"))
              .join("");
          try {
            window.localStorage.setItem("dsa.anonId", anonId);
          } catch {
            /* ignore */
          }
        }
      }

      const ctx: LlmContext | undefined = opts?.context;
      // Server baut den System-Prompt selbst — wir schicken nur
      // typisierte Felder, keinen Freitext.
      const ctxPayload = ctx
        ? ctx.kind === "persona"
          ? {
              sceneTitle: ctx.sceneTitle,
              resonance: ctx.resonance,
              activeFlags: ctx.activeFlags,
              playedDialogIds: ctx.playedDialogIds,
              marvState: ctx.marvState,
              runId: ctx.runId,
            }
          : { seatedCount: ctx.seatedCount, myShift: ctx.myShift }
        : {};
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      const resp = await fetch("/api/public/npc-chat", {
        method: "POST",
        signal: opts?.signal,
        headers,
        body: JSON.stringify({
          npcId,
          context: ctxPayload,
          history: priorHistory,
          userMessage: last.content,
          anonId: token ? undefined : anonId,
          lang: getLang(),
        }),
      });

      if (!resp.ok) {
        let err = "Gerade kommt keine Antwort. Versuch es gleich noch einmal.";
        let code: string | undefined;
        try {
          const j = (await resp.json()) as { error?: string; code?: string };
          if (j?.error) err = j.error;
          if (j?.code) code = j.code;
        } catch {
          /* ignore */
        }
        if (resp.status === 429) {
          throw new Error("Zu viele Anfragen. Versuch es in einer Minute noch einmal.");
        }
        if (resp.status === 401) {
          if (code === "auth_required") emitError({ code: "auth_required", message: err });
          throw new Error(err);
        }
        if (resp.status === 402) {
          if (code === "donation_required") {
            emitError({ code: "donation_required", message: err });
          } else if (code === "auth_required") {
            emitError({ code: "auth_required", message: err });
          }
          throw new Error(err || "Cloud-Limit erreicht. Bitte unterstützen, um weiter zu chatten.");
        }
        throw new Error(err);
      }
      const data = (await resp.json()) as {
        reply?: string;
        count?: number | null;
        limit?: number;
        softLimit?: number;
        unlocked?: boolean;
        marv?: MarvUpdate;
      };
      if (!data.reply) throw new Error("Leere Antwort vom Server.");
      live.assistant(data.reply);
      if (typeof data.limit === "number" && typeof data.softLimit === "number") {
        emitUsage({
          count: data.count ?? null,
          limit: data.limit,
          softLimit: data.softLimit,
          unlocked: !!data.unlocked,
        });
      }
      if (data.marv) emitMarv(data.marv);
      return data.reply;
    },
  };
}
