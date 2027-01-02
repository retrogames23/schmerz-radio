import { useT } from "@/i18n";
import { X } from "lucide-react";
import { useBackToClose } from "@/hooks/useBackButton";

interface Props {
  onClick: () => void;
  /** "amber" (default, Story-Dialoge) oder "phosphor" (Terminal). */
  tone?: "amber" | "phosphor";
  /** Aria-Label, z. B. „Dialog schließen“. */
  label?: string;
  /** Optional: zusätzliche Tailwind-Klassen, z. B. Positionierung. */
  className?: string;
}

/**
 * Einheitlicher Schließen-Button rechts oben in jedem Overlay.
 * Klein, dezent, klar als Wegklick-Element erkennbar. Die Zurück-Taste
 * des Handys löst ihn ebenfalls aus.
 */
export function CloseButton({
  onClick,
  tone = "amber",
  label = "Schließen",
  className = "",
}: Props) {
  useBackToClose(onClick);
  const t = useT();
  const palette =
    tone === "phosphor"
      ? "border-phosphor/40 text-phosphor hover:border-phosphor hover:bg-phosphor/15 hover:text-phosphor"
      : "border-amber-glow/40 text-amber-glow/80 hover:border-amber-glow hover:bg-amber-glow/15 hover:text-amber-glow";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t(label)}
      title={t(label)}
      className={`tap flex h-7 w-7 items-center justify-center rounded-sm border bg-background/70 transition ${palette} ${className}`}
    >
      <X className="h-4 w-4" strokeWidth={2.25} />
    </button>
  );
}