import { useT } from "@/i18n";
import { Satz } from "@/i18n/Satz";
import { CloseButton } from "./CloseButton";
import {
  DSA_ATTRIBUTION_HEADLINE,
  DSA_ATTRIBUTION_PARAGRAPHS,
} from "@/lib/dsaAttribution";

interface Props {
  open: boolean;
  onClose: () => void;
}

const BINDING = "Verbindlich ist die deutsche Fassung.";

export function ImpressumOverlay({ open, onClose }: Props) {
  const t = useT();
  if (!open) return null;
  // Verbindlich ist der deutsche Text. In anderen Sprachen steht das darüber.
  const note = t(BINDING);
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 px-4 phone:py-2">
      <div className="fade-in relative max-h-full w-full max-w-lg overflow-y-auto rounded-sm border border-amber-glow/50 bg-background p-6 shadow-[0_0_60px_rgba(0,0,0,0.85)]">
        <CloseButton
          onClick={onClose}
          label="Schließen"
          className="absolute right-3 top-3"
        />
        <h2 className="mb-5 font-display text-xl uppercase tracking-[0.3em] text-amber-glow amber-glow">
          {t("Impressum")}
        </h2>
        {note !== BINDING && <p className="mb-4 text-xs text-muted-foreground">{note}</p>}
        <div className="space-y-4 font-mono-crt text-sm leading-relaxed text-foreground">
          <div>
            <div>Stephan Dörner</div>
            <div>Bornholmer Str. 89</div>
            <div>10439 Berlin</div>
          </div>
          <div>
            <span className="text-muted-foreground">{t("Kontakt:")} </span>
            <a
              href="mailto:stephan.doerner@posteo.de"
              className="text-amber-glow underline-offset-4 hover:underline amber-glow"
            >
              stephan.doerner@posteo.de
            </a>
          </div>
          <p className="text-xs italic leading-relaxed text-muted-foreground">
            <Satz
              teile={{
                lovable: (
                  <a
                    href="https://lovable.dev/invite/LN0I260"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-glow/80 underline-offset-4 hover:underline"
                  >
                    lovable.dev
                  </a>
                ),
              }}
            >
              {t("Dies ist ein privates Hobbyprojekt, das ich in meiner Freizeit entwickle. Um die Kosten der Entwicklung mit {lovable} und der Cloud-AI-Chats zu decken, freue ich mich über freiwillige Unterstützungsbeiträge.")}
            </Satz>
          </p>

          <div className="rounded border border-amber-glow/20 bg-background/50 p-3 text-xs leading-relaxed text-muted-foreground">
            <p className="mb-1.5 font-semibold text-amber-glow/80">
              {t(DSA_ATTRIBUTION_HEADLINE)}
            </p>
            <div className="space-y-1.5">
              {DSA_ATTRIBUTION_PARAGRAPHS.map((p, i) => (
                <p key={i}>{t(p)}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}