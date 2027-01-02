import * as React from "react";
import { createAuthEmailHandler } from "@lovable.dev/email-js";
import { createFileRoute } from "@tanstack/react-router";
import {
  AUTH_MAILS,
  AuthMail,
  mailLang,
  type AuthMailKind,
} from "@/lib/email-templates/auth-mail";

const SITE_NAME = "Schmerz-Radio";
const SENDER_DOMAIN = "notify.schmerz-radio.com";
const FROM_DOMAIN = "schmerz-radio.com";

interface AuthMailData {
  url: string;
  email: string;
  new_email: string | null;
  token: string | null;
  callback_url?: string;
}

const mail = (kind: AuthMailKind) => (data: AuthMailData) => {
  const lang = mailLang(data.url, data.callback_url);
  return {
    subject: AUTH_MAILS[lang][kind].subject,
    element: React.createElement(
      AuthMail,
      kind === "reauthentication"
        ? { kind, lang, code: data.token ?? "" }
        : {
            kind,
            lang,
            url: data.url,
            email: (kind === "email_change" && data.new_email) || data.email,
          },
    ),
  };
};

// Lovable ruft diese Adresse für jede Konto-Mail auf. Prüfung der Anfrage,
// Versand und Wiederholung übernimmt das Paket, hier stehen nur die Mails.
export const Route = createFileRoute("/lovable/email/auth/webhook")({
  server: {
    handlers: {
      POST: ({ request }) => {
        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) {
          console.error("LOVABLE_API_KEY is not configured");
          return Response.json({ error: "Server configuration error" }, { status: 500 });
        }
        const handler = createAuthEmailHandler({
          apiKey,
          from: { name: SITE_NAME, address: `noreply@${FROM_DOMAIN}` },
          senderDomain: SENDER_DOMAIN,
          sendUrl: process.env["LOVABLE_SEND_URL"],
          emails: {
            signup: mail("signup"),
            invite: mail("invite"),
            magiclink: mail("magiclink"),
            recovery: mail("recovery"),
            email_change: mail("email_change"),
            reauthentication: mail("reauthentication"),
          },
        });
        return handler(request);
      },
    },
  },
});
