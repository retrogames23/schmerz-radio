import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { useT } from "@/i18n";

const VISIBLE_MS = 8000;

/**
 * Im Hochformat liegt das Spiel auf der Seite. Der Hinweis steht dagegen
 * aufrecht, erscheint einmal pro Spielstart und verschwindet von selbst.
 */
export function RotateHint() {
  const t = useT();
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setVisible(false), VISIBLE_MS);
    return () => window.clearTimeout(t);
  }, []);
  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={() => setVisible(false)}
      className="absolute left-1/2 top-1/2 z-[80] flex w-60 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3 rounded-sm border-2 border-amber-glow/80 bg-background/95 p-5 text-amber-glow shadow-[0_0_30px_rgba(0,0,0,0.8)]"
    >
      <Smartphone className="rotate-hint-phone h-12 w-12" strokeWidth={1.5} aria-hidden />
      <span className="font-mono-crt text-base leading-snug">
        {t("Dreh dein Handy nach rechts. Gespielt wird im Querformat.")}
      </span>
      <span className="font-mono-crt text-sm text-foreground/80">{t("Antippen zum Schließen")}</span>
    </button>
  );
}
