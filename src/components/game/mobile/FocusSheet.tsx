import { useT } from "@/i18n";
import { useEffect } from "react";
import { useGame } from "@/game/GameContext";
import { useInventoryDrag } from "@/game/InventoryDragContext";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { useBackToClose } from "@/hooks/useBackButton";
import { combineItem } from "@/game/combine";
import type { InventoryItemId } from "@/game/types";
import { ItemIcon } from "../ItemIcon";

/**
 * Mobiles Fokus-Sheet (Bottom-Sheet) für Hotspot-Interaktion.
 *
 * Aktiviert nur auf Coarse-Pointer-Geräten. Sobald der Spieler einen
 * Hotspot antippt (außer Ausgängen und reinem Ansehen), slidet dieses Sheet aus der Thumb-Zone hoch und
 * zeigt:
 *  - die Hotspot-Bezeichnung (Fokus)
 *  - eine kontextuelle Primär-Aktion (Benutzen / Sprechen),
 *    abgeleitet aus `hotspot.kind`
 *  - einen horizontal scrollbaren Inventar-Strip, sofern Items
 *    vorhanden sind, mit dem ein Item auf das Ziel angewandt wird.
 *
 * Desktop bleibt komplett unberührt — der Sheet rendert dort nichts.
 */
export function FocusSheet() {
  const isCoarse = useCoarsePointer();
  const t = useT();
  const drag = useInventoryDrag();
  const { api, inventory, setCaption, scene } = useGame();
  const hotspot = drag.focusHotspot;

  useBackToClose(drag.closeFocus, isCoarse && !!hotspot);

  // Escape schließt das Sheet (Tastaturen an Tablets).
  useEffect(() => {
    if (!hotspot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        drag.closeFocus();
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [hotspot, drag]);

  if (!isCoarse || !hotspot) return null;

  const primaryLabel = hotspot.kind === "talk" ? t("Sprechen") : t("Benutzen");
  const label = t(hotspot.labelFn?.(api) ?? hotspot.label, { ctx: scene });

  const handlePrimary = () => {
    setCaption(null);
    const h = hotspot;
    drag.closeFocus();
    h.onUse(api);
  };

  const handleItem = (itemId: InventoryItemId) => {
    const h = hotspot;
    setCaption(null);
    drag.closeFocus();
    drag.clearSelection();
    combineItem(itemId, {
      api,
      targetId: h.id,
      targetKind: "hotspot",
      targetLabel: h.label,
      onClick: () => h.onUse(api),
    });
  };

  return (
    <>
      {/* Backdrop — dunkelt die Szene ab und schließt bei Tap. */}
      <button
        type="button"
        aria-label={t("Schließen")}
        onClick={() => drag.closeFocus()}
        className="pointer-events-auto fixed inset-0 z-[60] bg-black/55 backdrop-blur-[2px] animate-in fade-in duration-150"
      />

      {/* Sheet — fixiert am unteren Rand, in der Daumen-Zone. */}
      <div
        role="dialog"
        aria-label={t("Fokus: {ziel}", { vars: { ziel: label } })}
        className="pointer-events-auto fixed inset-x-0 bottom-0 z-[61] max-h-full overflow-y-auto border-t-2 border-amber-glow/70 bg-background/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_40px_rgba(0,0,0,0.7)] animate-in slide-in-from-bottom duration-200"
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono-crt text-[10px] uppercase tracking-widest text-amber-glow/70">
              {t("Fokus")}
            </div>
            <div className="truncate font-display text-sm uppercase tracking-[0.2em] text-amber-glow">
              {label}
            </div>
          </div>
          <button
            type="button"
            onClick={() => drag.closeFocus()}
            className="tap shrink-0 rounded-sm border border-border bg-secondary/40 px-3 py-1.5 font-mono-crt text-[11px] uppercase tracking-wider text-muted-foreground active:border-amber-glow/60 active:text-amber-glow"
          >
            {t("Abbrechen")}
          </button>
        </div>

        <button
          type="button"
          onClick={handlePrimary}
          className="mb-3 w-full rounded-sm border-2 border-amber-glow/70 bg-amber-glow/15 py-3 font-display text-sm uppercase tracking-[0.25em] text-amber-glow shadow-[0_0_16px_rgba(255,170,60,0.25)] active:bg-amber-glow/30"
        >
          {primaryLabel}
        </button>

        {inventory.length > 0 && (
          <div className="border-t border-border/60 pt-2">
            <div className="mb-1.5 font-mono-crt text-[10px] uppercase tracking-widest text-muted-foreground">
              {t("Gegenstand verwenden…")}
            </div>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {inventory.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItem(item.id)}
                  className="flex h-24 w-24 shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-sm border border-border bg-secondary/30 p-1 active:border-amber-glow active:bg-amber-glow/15"
                >
                  <ItemIcon id={item.id} size={28} title={t(item.name)} count={item.count} />
                  <span className="line-clamp-2 w-full hyphens-auto break-words text-center font-mono-crt text-[10px] leading-tight text-amber-glow/90">
                    {t(item.name)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}