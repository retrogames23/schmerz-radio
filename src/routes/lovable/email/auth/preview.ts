import * as React from "react";
import { render } from "@react-email/render";
import { createFileRoute } from "@tanstack/react-router";
import { AUTH_MAIL, AuthMail, type AuthMailKind } from "@/lib/email-templates/auth-mail";

// Vorschau der Konto-Mails für Lovable. Nur mit LOVABLE_API_KEY erreichbar.
// Lovable ersetzt diese Beispieladresse beim Testversand.
const SAMPLE_EMAIL = "user@example.test";
const SAMPLE_URL = "https://schmerz-radio.com";

export const Route = createFileRoute("/lovable/email/auth/preview")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) {
          return Response.json({ error: "Server configuration error" }, { status: 500 });
        }
        if (request.headers.get("Authorization") !== `Bearer ${apiKey}`) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        let type: unknown;
        try {
          type = (await request.json())?.type;
        } catch {
          return Response.json({ error: "Invalid JSON in request body" }, { status: 400 });
        }
        if (typeof type !== "string" || !Object.hasOwn(AUTH_MAIL, type)) {
          return Response.json({ error: `Unknown email type: ${String(type)}` }, { status: 400 });
        }

        const kind = type as AuthMailKind;
        const html = await render(
          React.createElement(
            AuthMail,
            kind === "reauthentication"
              ? { kind, code: "123456" }
              : { kind, url: SAMPLE_URL, email: SAMPLE_EMAIL },
          ),
        );
        return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
      },
    },
  },
});
