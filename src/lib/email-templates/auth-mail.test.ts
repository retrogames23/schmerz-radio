import { createHmac } from "node:crypto";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { AUTH_MAIL, type AuthMailKind } from "./auth-mail";

const KINDS = Object.keys(AUTH_MAIL) as AuthMailKind[];
const LINK = "https://example.test/verify?token=abc&type=signup";
const KEY = "test-key";

interface Sent {
  to: string;
  subject: string;
  html: string;
  text: string;
  sender_domain: string;
}
const sent: Sent[] = [];
const env = { key: process.env.LOVABLE_API_KEY, url: process.env.LOVABLE_SEND_URL };
const realFetch = globalThis.fetch;

before(() => {
  process.env.LOVABLE_API_KEY = KEY;
  process.env.LOVABLE_SEND_URL = "https://versand.test/send";
  // Nichts geht ins Netz. Vor dem Versand stellt das Paket eine Anfrage ohne
  // Betreff (prepare-uploads), gezählt wird nur die Mail selbst.
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(await new Request(input, init).text()) as Partial<Sent>;
    if (body.subject) sent.push(body as Sent);
    return Response.json({ success: true });
  }) as typeof fetch;
});
after(() => {
  globalThis.fetch = realFetch;
  for (const [name, value] of [
    ["LOVABLE_API_KEY", env.key],
    ["LOVABLE_SEND_URL", env.url],
  ] as const) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

async function post(kind: string, key = KEY): Promise<Response> {
  const { Route } = await import("@/routes/lovable/email/auth/webhook");
  const handlers = Route.options.server?.handlers as unknown as {
    POST: (ctx: { request: Request }) => Promise<Response>;
  };
  const body = JSON.stringify({
    version: "1",
    type: "auth",
    run_id: "r1",
    data: {
      action_type: kind,
      url: LINK,
      email: "user@example.test",
      new_email: kind === "email_change" ? "neu@example.test" : null,
      token: "123456",
    },
  });
  const time = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", key).update(`${time}.${body}`).digest("hex");
  return handlers.POST({
    request: new Request("https://schmerz-radio.com/lovable/email/auth/webhook", {
      method: "POST",
      body,
      headers: { "x-lovable-timestamp": time, "x-lovable-signature": `sha256=${signature}` },
    }),
  });
}

test("jede Konto-Mail geht auf Deutsch und mit Spielnamen hinaus", async () => {
  for (const kind of KINDS) {
    sent.length = 0;
    assert.equal((await post(kind)).status, 200);
    const mail = sent[0];
    assert.equal(mail.to, "user@example.test");
    assert.equal(mail.subject, AUTH_MAIL[kind].subject);
    assert.ok(mail.subject.includes("Schmerz-Radio"));
    assert.equal(mail.sender_domain, "notify.schmerz-radio.com");
    assert.ok(mail.html.includes('lang="de"'));
    if (kind === "reauthentication") assert.ok(mail.html.includes("123456"));
    else {
      assert.ok(mail.html.includes(LINK.replace("&", "&amp;")));
      assert.ok(mail.text.includes(LINK));
    }
    if (kind === "email_change") assert.ok(mail.html.includes("neu@example.test"));
  }
});

test("fremde Anfragen verschicken nichts", async () => {
  sent.length = 0;
  assert.equal((await post("signup", "falscher-schluessel")).status, 401);
  assert.equal(sent.length, 0);
});
