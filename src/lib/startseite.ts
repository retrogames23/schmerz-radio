import { PUBLISHED, startPath } from "@/i18n";

/** Angaben der beiden Startseiten (`/` und `/en`) für Suchmaschinen und Vorschauen. */
const SITE = "https://schmerz-radio.com";

const TEXT = {
  de: {
    title: "SCHMERZ·RADIO – Cozypunk Point-&-Click-Adventure",
    short: "SCHMERZ·RADIO – Cozypunk Adventure",
    description:
      "Ein 2D Point & Click-Adventure über bürokratische Erstarrung und das heimliche Begehren nach echtem Erleben.",
    locale: "de_DE",
  },
  en: {
    title: "SCHMERZ·RADIO (Pain Radio) – a cosypunk point-and-click adventure",
    short: "SCHMERZ·RADIO – a cosypunk adventure",
    description:
      "A 2D point-and-click adventure about life stifled by bureaucracy and the secret longing to feel something real. Free to play in your browser.",
    locale: "en_GB",
  },
} as const;
type StartLang = keyof typeof TEXT;

export const startText = (lang: StartLang) => TEXT[lang];
export const startUrl = (lang: StartLang) => SITE + startPath(lang);

export function startHead(lang: StartLang, published = PUBLISHED) {
  const { title, short, description, locale } = TEXT[lang];
  const ready = (["de", "en"] as const).filter((l) => published.includes(l));
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: short },
      { property: "og:description", content: description },
      { property: "og:url", content: startUrl(lang) },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: locale },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: short },
      { name: "twitter:description", content: description },
      ...(published.includes(lang) ? [] : [{ name: "robots", content: "noindex,follow" }]),
    ],
    links: [
      { rel: "canonical", href: startUrl(lang) },
      // Die Seiten verweisen erst aufeinander, wenn es wirklich zwei gibt.
      ...(ready.length > 1
        ? [
            ...ready.map((l) => ({ rel: "alternate", hrefLang: l, href: startUrl(l) })),
            { rel: "alternate", hrefLang: "x-default", href: startUrl("de") },
          ]
        : []),
    ],
  };
}
