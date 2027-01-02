import { CloseButton } from "./CloseButton";
import { useT } from "@/i18n";

/** Anleitung für iPhone und iPad: Dort kann eine Seite nicht selbst fragen. */
export function InstallAppHelp({ onClose }: { onClose: () => void }) {
  const t = useT();
  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t("Als App auf den Startbildschirm")}
    >
      <div className="relative max-h-full w-full max-w-lg overflow-y-auto rounded-sm border border-amber-glow/50 bg-background p-6 text-left phone:p-4">
        <CloseButton onClick={onClose} className="sticky top-0 z-10 float-right ml-2" />
        <h2 className="font-display text-lg uppercase tracking-[0.15em] text-amber-glow">
          {t("Als App auf den Startbildschirm")}
        </h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 font-mono-crt text-sm text-foreground">
          <li>{t("Tippe im Browser auf „Teilen“ (das Viereck mit dem Pfeil nach oben).")}</li>
          <li>{t("Wähle „Zum Home-Bildschirm“.")}</li>
        </ol>
        <p className="mt-4 font-mono-crt text-sm text-foreground">
          {t("Danach startet das Spiel ohne Browserleiste.")}
        </p>
        <p className="mt-3 font-mono-crt text-sm text-amber-glow">
          {t("Dein automatischer Spielstand zieht dabei vielleicht nicht mit um. Melde dich vorher im Menü an und speichere in einen Slot.")}
        </p>
      </div>
    </div>
  );
}
