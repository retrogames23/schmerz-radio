import { chooseLang, PUBLISHED, useLang, type Lang } from "@/i18n";

const CHOICES: { lang: Lang; short: string; name: string }[] = [
  { lang: "de", short: "DE", name: "Deutsch" },
  { lang: "en", short: "EN", name: "English" },
];

/**
 * Sprachwahl im Startbild und im Pausenmenü. Solange nur Deutsch fertig ist,
 * sieht sie nur, wer schon auf eine andere Sprache gestellt hat.
 */
export function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useLang();
  if (PUBLISHED.length < 2 && lang === "de") return null;
  return (
    <div className={`flex gap-1 font-mono-crt text-xs ${className}`}>
      {CHOICES.map((c) => (
        <button
          key={c.lang}
          type="button"
          lang={c.lang}
          aria-label={c.name}
          title={c.name}
          aria-pressed={c.lang === lang}
          onClick={() =>
            void chooseLang(c.lang).catch((err) => console.warn("Sprache nicht ladbar:", err))
          }
          className={`tap flex items-center justify-center rounded-sm border px-2 py-2 tracking-widest transition ${
            c.lang === lang
              ? "border-amber-glow bg-amber-glow/20 text-amber-glow"
              : "border-amber-glow/40 bg-background/70 text-foreground/80 hover:bg-amber-glow/15"
          }`}
        >
          {c.short}
        </button>
      ))}
    </div>
  );
}
