import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Kontingent für Gäste im Solo-DSA.
 *
 * Die Gast-ID kommt aus dem Browser und lässt sich beliebig neu erzeugen;
 * gelöschte Abenteuer hinterlassen keine Spur. Deshalb zählt der Server
 * zusätzlich selbst: pro Gast-ID auf Dauer und pro Anschluss am Tag. Beide
 * Zähler liegen in `anon_cloud_usage` und werden atomar erhöht. Die
 * Doppelpunkte im Schlüssel schließen Kollisionen mit Gast-IDs aus.
 */

/** Eröffnung + 20 Runden, mit etwas Luft für fehlgeschlagene Antworten. */
export const GUEST_LIFETIME_REQUESTS = 25;
/** Rund zwei Schnupper-Abenteuer pro Anschluss und UTC-Tag. */
export const GUEST_NETWORK_DAILY_REQUESTS = 45;

export type GuestQuotaResult = "ok" | "guest_limit" | "network_limit" | "error";

/** IPv6-Anschlüsse bekommen ein ganzes /64 — gezählt wird das Netz. */
export function networkOf(ip: string): string {
  const addr = ip.trim().toLowerCase();
  if (!addr.includes(":")) return addr;
  const mapped = addr.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return mapped[1];
  const [head, tail] = addr.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const fill = addr.includes("::") ? Math.max(0, 8 - left.length - right.length) : 0;
  return [...left, ...Array<string>(fill).fill("0"), ...right]
    .slice(0, 4)
    .map((g) => g.replace(/^0+(?=.)/, ""))
    .join(":");
}

/** Die Adresse selbst wird nie gespeichert, nur ein geschlüsselter Tageswert. */
export function networkKey(ip: string, secret: string, now = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  const digest = createHmac("sha256", secret)
    .update(`${day}|${networkOf(ip)}`)
    .digest("hex")
    .slice(0, 32);
  return `dsa-net:${day}:${digest}`;
}

export async function consumeGuestQuota(
  admin: Pick<SupabaseClient, "rpc">,
  opts: { guestId: string; ip: string; secret: string },
): Promise<GuestQuotaResult> {
  const steps = [
    [networkKey(opts.ip, opts.secret), GUEST_NETWORK_DAILY_REQUESTS, "network_limit"],
    [`dsa-guest:${opts.guestId}`, GUEST_LIFETIME_REQUESTS, "guest_limit"],
  ] as const;
  for (const [key, limit, refusal] of steps) {
    const { data, error } = await admin.rpc("try_increment_anon_cloud_request_count", {
      _anon_id: key,
      _hard_limit: limit,
    });
    const row = (Array.isArray(data) ? data[0] : data) as { limit_reached?: boolean } | null;
    if (error || !row) return "error";
    if (row.limit_reached) return refusal;
  }
  return "ok";
}
