import { useT } from "@/i18n";
import { memo } from "react";
import type { Channel } from "@/game/tv/channels";

interface Props {
  channel: Channel;
  bulletinIdx: number;
  bulletin: string;
  bulletinTotal: number;
  time: string;
}

/**
 * Reines Präsentations-Layer der Mattscheibe (Header + Video + Bauchbinde
 * + Footer + Ticker). Memoisiert: rendert nur, wenn sich Channel oder
 * Bulletin ändern — das per-Sekunden-Tick (für die Uhr) führt zu einem
 * harmlosen Re-Render mit derselben Time-String-Optimierung.
 */
function TvScreenImpl({
  channel,
  bulletinIdx,
  bulletin,
  bulletinTotal,
  time,
}: Props) {
  const t = useT();
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-[oklch(0.16_0.02_120)] scanlines">
      <div className="flex items-start justify-between px-5 pr-20 pt-5 phone:pt-2 phone:pr-[calc(60px*var(--tb))]">
        <div>
          <div
            className={`font-mono-crt text-2xl amber-glow ${channel.accentClass}`}
          >
            {t(channel.name)}
          </div>
          <div className="mt-1 font-display text-sm uppercase tracking-widest text-muted-foreground phone:hidden">
            {t(channel.tag)}
          </div>
        </div>
        <div className="text-right font-mono-crt text-amber-glow/80">
          <div className="text-lg leading-none">{time}</div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">
            {t("Live · Sektorfunk")}
          </div>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-5 py-4 phone:py-2">
        <video
          key={channel.id}
          src={channel.videoUrl}
          autoPlay
          loop
          muted
          playsInline
          className="h-full w-auto max-w-full object-contain"
        />
        <div
          key={`${channel.id}-${bulletinIdx}`}
          className="fade-in pointer-events-none absolute inset-x-3 bottom-3 rounded-sm border border-amber-glow/30 bg-black/85 px-4 py-3 backdrop-blur-sm"
        >
          <div
            className={`font-mono-crt text-xs uppercase tracking-widest ${channel.accentClass}`}
          >
            {t(channel.name)}
          </div>
          <p className="mt-1 font-display text-lg leading-snug text-foreground">
            {t(bulletin)}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-amber-glow/20 px-5 py-2 font-mono-crt text-sm uppercase tracking-widest text-muted-foreground">
        <span>
          {t("Meldung {n} / {alle}", { vars: { n: bulletinIdx + 1, alle: bulletinTotal } })}
        </span>
        <span className="text-amber-glow/70">▌{t("Programm läuft")}</span>
      </div>

      <div className="overflow-hidden border-t border-amber-glow/30 bg-black/60 py-1">
        <div className="tv-ticker whitespace-nowrap font-mono-crt text-base text-amber-glow amber-glow">
          {t(channel.ticker)}
          <span className="px-8">·</span>
          {t(channel.ticker)}
        </div>
      </div>
    </div>
  );
}

export const TvScreen = memo(TvScreenImpl);
