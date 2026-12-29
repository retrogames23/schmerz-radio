import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import {
  consumeGuestQuota,
  GUEST_LIFETIME_REQUESTS,
  GUEST_NETWORK_DAILY_REQUESTS,
  networkKey,
  networkOf,
} from "./guestQuota.server";

function fakeAdmin() {
  const counts = new Map<string, number>();
  return {
    counts,
    rpc: async (_fn: string, a: { _anon_id: string; _hard_limit: number }) => {
      const n = counts.get(a._anon_id) ?? 0;
      if (n >= a._hard_limit) return { data: [{ new_count: n, limit_reached: true }], error: null };
      counts.set(a._anon_id, n + 1);
      return { data: [{ new_count: n + 1, limit_reached: false }], error: null };
    },
  };
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const use = (admin: any, guestId: string, ip = "203.0.113.7") =>
  consumeGuestQuota(admin, { guestId, ip, secret: "s" });

describe("Gast-Kontingent", () => {
  it("begrenzt eine Gast-ID auf Dauer", async () => {
    const a = fakeAdmin();
    for (let i = 0; i < GUEST_LIFETIME_REQUESTS; i++) assert.equal(await use(a, "gast-0001"), "ok");
    assert.equal(await use(a, "gast-0001"), "guest_limit");
  });

  it("neue Gast-IDs umgehen die Tagesgrenze des Anschlusses nicht", async () => {
    const a = fakeAdmin();
    for (let i = 0; i < GUEST_NETWORK_DAILY_REQUESTS; i++) assert.equal(await use(a, `gast-${i}`), "ok");
    assert.equal(await use(a, "gast-frisch"), "network_limit");
    assert.equal(await use(a, "gast-frisch", "198.51.100.4"), "ok");
  });

  it("zählt IPv6 nach /64 und speichert keine Adresse", () => {
    assert.equal(networkOf("2001:db8:1:2:aaaa::1"), networkOf("2001:0db8:1:2:bbbb:1:2:3"));
    assert.notEqual(networkOf("2001:db8:1:3::1"), networkOf("2001:db8:1:2::1"));
    assert.equal(networkOf("::ffff:203.0.113.7"), "203.0.113.7");
    assert.ok(!networkKey("203.0.113.7", "s").includes("203.0.113.7"));
  });

  it("lässt bei einem Zählerfehler nichts durch", async () => {
    assert.equal(await use({ rpc: async () => ({ data: null, error: { message: "x" } }) }, "gast-0001"), "error");
  });
});
