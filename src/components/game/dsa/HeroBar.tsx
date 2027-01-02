import { useT } from "@/i18n";
import { useState } from "react";
import { Backpack, Coins, Droplet, Heart, Sparkles, WandSparkles } from "lucide-react";
import { upgradeToHero } from "@/game/dsa/advancement";
import { coinFor, formatKreuzer, purseKreuzer } from "@/game/dsa/money";
import { nameOf, type DsaLang } from "@/game/dsa/names";
import { SPELLS } from "@/game/dsa/rules/spells";
import { TALENTS } from "@/game/dsa/rules/talents";
import type { DsaCharacterSummary } from "@/game/types";

/** Satzanfänge, die der Spieler zu Ende schreibt; sie gehen an den Meister. */
const PHRASE: Record<DsaLang, Record<"talent" | "spell" | "item", (name: string) => string>> = {
  de: {
    talent: (n) => `Ich setze ${n} ein, um `,
    spell: (n) => `Ich wirke ${n} auf `,
    item: (n) => `Ich benutze ${n}, um `,
  },
  en: { talent: (n) => `I use ${n} to `, spell: (n) => `I cast ${n} on `, item: (n) => `I use ${n} to ` },
};

type Panel = "talents" | "spells" | "items";

interface Entry {
  id: string;
  label: string;
  detail?: string;
  /** Satzanfang, der im Eingabefeld landet. */
  phrase: string;
}

/**
 * Lebens- und Astralenergie, Geld und Schnellzugriff während des
 * Abenteuers. Ein Tipp auf einen Eintrag beginnt einen Satz im
 * Eingabefeld, abgeschickt wird erst mit „Sagen“.
 */
export function HeroBar({
  character,
  onUse,
  lang,
}: {
  character: DsaCharacterSummary;
  /** Fehlt, solange der Spieler nichts sagen kann. */
  onUse?: (phrase: string) => void;
  /** Sprache des Abenteuers: So beginnt der Satz im Eingabefeld. */
  lang: DsaLang;
}) {
  const t = useT();
  const [panel, setPanel] = useState<Panel | null>(null);
  const hero = upgradeToHero(character);
  if (!hero) return null;

  const entries: Record<Panel, Entry[]> = {
    talents: TALENTS.filter((x) => (hero.talents[x.id] ?? 0) > 0)
      .sort((a, b) => hero.talents[b.id] - hero.talents[a.id])
      .map((x) => ({
        id: x.id,
        label: t(x.name),
        detail: `${hero.talents[x.id]}`,
        phrase: PHRASE[lang].talent(nameOf(lang, "talents", x.id, x.name)),
      })),
    spells: SPELLS.filter((s) => typeof hero.spells[s.id] === "number").map((s) => ({
      id: s.id,
      label: t(s.name),
      detail: `${hero.spells[s.id]} · ${t("{n} AsP", { vars: { n: t(s.cost) } })}`,
      phrase: PHRASE[lang].spell(nameOf(lang, "spells", s.id, s.name)),
    })),
    items: (hero.gear?.items ?? [])
      .filter((it) => !coinFor(it.id))
      .map((it) => ({
        id: it.id,
        label: t(it.name),
        detail: (it.count ?? 1) > 1 ? `×${it.count}` : undefined,
        phrase: PHRASE[lang].item(it.name),
      })),
  };
  const tabs: { id: Panel; label: string; Icon: typeof Backpack }[] = [
    { id: "talents", label: t("Talente"), Icon: Sparkles },
    ...(entries.spells.length > 0
      ? [{ id: "spells" as const, label: t("Zauber"), Icon: WandSparkles }]
      : []),
    { id: "items", label: t("Gepäck"), Icon: Backpack },
  ];
  const low = hero.le <= Math.max(5, Math.floor(hero.leMax * 0.3));

  return (
    <div className="shrink-0 border-y border-[#3a2c1a]/30 bg-[#fbf2d8]/60 px-3 sm:px-6 py-1.5 text-[#2a1f10]" data-dsa-herobar>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex items-center gap-3 text-sm font-bold tabular-nums">
          <span
            className="inline-flex items-center gap-1"
            style={low ? { color: "#8a1a0e" } : undefined}
            title={t("Lebensenergie")}
          >
            <Heart className="h-4 w-4" strokeWidth={2.5} />
            {t("{le}/{leMax} LE", { vars: { le: hero.le, leMax: hero.leMax } })}
          </span>
          {!!hero.wounds && (
            <span className="inline-flex items-center gap-1" style={{ color: "#8a1a0e" }} title={t("Offene Wunden: Angriff und Abwehr −{wounds}, bis sie versorgt sind", { vars: { wounds: hero.wounds } })}>
              <Droplet className="h-4 w-4" strokeWidth={2.5} />
              {hero.wounds === 1 ? t("1 Wunde") : t("{n} Wunden", { vars: { n: hero.wounds } })}
            </span>
          )}
          {hero.ae !== null && (
            <span className="inline-flex items-center gap-1" title={t("Astralenergie")}>
              <WandSparkles className="h-4 w-4" strokeWidth={2.5} />
              {t("{ae}/{n} AsP", { vars: { ae: hero.ae, n: hero.aeMax ?? hero.ae } })}
            </span>
          )}
          {hero.gear && (
            <span className="inline-flex items-center gap-1" title={t("Geld")}>
              <Coins className="h-4 w-4" strokeWidth={2.5} />
              {t(formatKreuzer(purseKreuzer(hero.gear)))}
            </span>
          )}
        </div>
        <div className="flex gap-1.5">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-expanded={panel === id}
              onClick={() => setPanel(panel === id ? null : id)}
              className={
                "inline-flex min-h-9 items-center gap-1 rounded border px-2 text-xs font-bold " +
                (panel === id
                  ? "border-[#3a2c1a] bg-[#3a2c1a] text-[#f1e6c8]"
                  : "border-[#3a2c1a]/60 bg-[#fbf2d8] hover:bg-[#f1d99a]")
              }
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
              {label}
            </button>
          ))}
        </div>
      </div>
      {panel && (
        <div className="mt-2 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pb-1">
          {entries[panel].length === 0 && <span className="text-sm italic">{t("Nichts dabei.")}</span>}
          {entries[panel].map((e) => (
            <button
              key={e.id}
              type="button"
              disabled={!onUse}
              onClick={() => {
                onUse?.(e.phrase);
                setPanel(null);
              }}
              className="min-h-9 rounded border border-[#3a2c1a]/50 bg-[#fbf2d8] px-2 text-left text-sm hover:bg-[#f1d99a] disabled:opacity-60"
            >
              {e.label}
              {e.detail && <span className="ml-1.5 text-xs opacity-70">{e.detail}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
