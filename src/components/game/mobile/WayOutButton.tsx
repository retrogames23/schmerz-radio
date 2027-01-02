import { LogOut } from "lucide-react";
import { useT } from "@/i18n";
import { useGame } from "@/game/GameContext";
import { useInventoryDrag } from "@/game/InventoryDragContext";
import { scenes } from "@/game/scenes";
import { findWayOut, leavesByBus } from "@/game/wayOut";

/**
 * Auf dem Handy gibt es keinen Mauszeiger, der Ausgänge verrät. Der Weg
 * hinaus steht deshalb immer an derselben Stelle, neben dem Auge.
 */
export function WayOutButton() {
  const t = useT();
  const { scene, api, flags, dialogId, setCaption, openMap } = useGame();
  const { activeItem } = useInventoryDrag();
  if (dialogId || activeItem) return null;

  const exit = findWayOut(scenes[scene].hotspots, api);
  const byBus = !exit || leavesByBus(scene);
  if (byBus && !(leavesByBus(scene) && flags.has("sectorMapUnlocked"))) return null;

  const label = byBus
    ? t("Zurück mit dem Bus")
    : t(exit.labelFn?.(api) ?? exit.label, { ctx: scene });
  return (
    <button
      type="button"
      data-way-out
      onClick={() => {
        setCaption(null);
        if (byBus) openMap();
        else exit.onUse(api);
      }}
      className="tap inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-sm border border-amber-glow/40 bg-background/85 px-3 font-mono-crt text-sm text-amber-glow amber-glow"
    >
      <LogOut className="h-5 w-5 shrink-0 -scale-x-100" aria-hidden />
      {label}
    </button>
  );
}
