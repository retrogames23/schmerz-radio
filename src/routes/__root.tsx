import { useEffect, useState } from "react";
import {
  Outlet,
  Link,
  createRootRoute,
  HeadContent,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { AuthProvider } from "@/auth/AuthContext";
import { MailLinkDialog } from "@/auth/MailLinkDialog";
import { startText } from "@/lib/startseite";
import { PUBLISHED, startPath, useFirstLang, useT } from "@/i18n";

function NotFoundComponent() {
  const t = useT();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t("Diese Seite gibt es nicht")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Vielleicht wurde sie verlegt, vielleicht hat es sie nie gegeben.")}
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("Zur Startseite")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover",
      },
      { title: "SCHMERZ·RADIO – Cozypunk Point-&-Click-Adventure" },
      {
        name: "description",
        content: "Ein dystopisch-gemütliches Cozypunk-Grafik-Adventure im Browser.",
      },
      { name: "author", content: "Stephan Dörner" },
      { name: "robots", content: "index, follow" },
      { name: "theme-color", content: "#000000" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Schmerz-Radio" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black" },
      { property: "og:title", content: "SCHMERZ·RADIO – Cozypunk Adventure" },
      {
        property: "og:description",
        content: "Ein dystopisch-gemütliches Cozypunk-Grafik-Adventure im Browser.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "SCHMERZ·RADIO" },
      { property: "og:locale", content: "de_DE" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "SCHMERZ·RADIO – Cozypunk Adventure" },
      {
        name: "twitter:description",
        content: "Ein dystopisch-gemütliches Cozypunk-Grafik-Adventure im Browser.",
      },
      {
        property: "og:image",
        content:
          "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/bc900fd6-891e-4eb3-94e5-250b99b05fd1/id-preview-ff0a6747--1c79d45f-aa8e-4dca-81ae-ef180577487c.lovable.app-1776893954764.png",
      },
      {
        name: "twitter:image",
        content:
          "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/bc900fd6-891e-4eb3-94e5-250b99b05fd1/id-preview-ff0a6747--1c79d45f-aa8e-4dca-81ae-ef180577487c.lovable.app-1776893954764.png",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "icon", type: "image/png", href: "/icons/icon-192.png" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "VideoGame",
          name: "SCHMERZ·RADIO",
          alternateName: "Schmerz-Radio 104,6",
          description: "Kostenloses klassisches Point-&-Click-Adventure im Cozypunk-Universum.",
          url: "https://schmerz-radio.com/",
          inLanguage: PUBLISHED,
          genre: ["Adventure", "Point and Click", "Cozypunk"],
          gamePlatform: "Web Browser",
          applicationCategory: "Game",
          operatingSystem: "Any",
          author: { "@type": "Person", name: "Stephan Dörner" },
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "EUR",
          },
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  // Nur für den ersten Aufbau, danach setzt setLang die Sprache der Seite.
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [lang] = useState(path === startPath("en") ? "en" : "de");
  return (
    <html lang={lang}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/** Seitentitel im Browser. Der Server schickt ihn auf Deutsch, `/en` auf Englisch. */
function useTranslatedTitle() {
  const t = useT();
  const title = useRouterState({
    select: (s) => s.matches.flatMap((m) => m.meta ?? []).reverse().find((m) => m?.title)?.title,
  });
  useEffect(() => {
    // Auf `/en` steht der Titel schon auf Englisch. Umgeschaltet gilt wieder der deutsche.
    if (title) document.title = t(title === startText("en").title ? startText("de").title : title);
  }, [t, title]);
}

function RootComponent() {
  useFirstLang();
  useTranslatedTitle();
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("dev") === "1") return;
    if (window.self === window.top) return;
    const h = url.hostname;
    if (
      !h.includes("lovable.app") &&
      !h.includes("lovableproject.com") &&
      !h.includes("lovable.dev") &&
      h !== "localhost"
    )
      return;
    url.searchParams.set("dev", "1");
    window.location.replace(url.toString());
  }, []);

  return (
    <AuthProvider>
      <Outlet />
      <MailLinkDialog />
    </AuthProvider>
  );
}
