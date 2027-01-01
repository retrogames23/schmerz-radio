import { createHash, pbkdf2Sync, timingSafeEqual } from "crypto";

/** Mehr Schritte lässt Cloudflare Workers nicht zu, der Aufruf bricht sonst ab. */
const ITERATIONS = 100_000;

/** PBKDF2-SHA256; die Raum-ID dient als eigenes Salz. */
export function hashPw(roomId: string, pw: string): string {
  const hex = pbkdf2Sync(pw, `${roomId}::dsa-room`, ITERATIONS, 32, "sha256").toString("hex");
  return `pbkdf2$${ITERATIONS}$${hex}`;
}

export function verifyPw(roomId: string, pw: string, stored: string): boolean {
  // Ältere Räume tragen noch einen einfachen SHA-256-Wert.
  const candidate = stored.startsWith("pbkdf2$")
    ? hashPw(roomId, pw)
    : createHash("sha256").update(`${roomId}::${pw}`).digest("hex");
  const a = Buffer.from(candidate);
  const b = Buffer.from(stored);
  return a.length === b.length && timingSafeEqual(a, b);
}
