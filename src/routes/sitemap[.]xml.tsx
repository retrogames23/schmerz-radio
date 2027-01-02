import { createFileRoute } from "@tanstack/react-router";
import { PUBLISHED, startPath } from "@/i18n";

const SITE = "https://schmerz-radio.com";
const lastmod = new Date().toISOString().slice(0, 10);

const urls = [
  ...PUBLISHED.map((lang) => ({
    loc: SITE + startPath(lang),
    changefreq: "monthly",
    priority: "1.0",
  })),
  { loc: `${SITE}/dsa`, changefreq: "weekly", priority: "0.9" },
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url><loc>${u.loc}</loc><lastmod>${lastmod}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
  )
  .join("\n")}
</urlset>`;

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () =>
        new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        }),
    },
  },
});