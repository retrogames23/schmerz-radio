import { useT } from "@/i18n";
import { libraryBookByItemId } from "@/game/libraryE71Books";
import { useEffect, useState } from "react";
import { useGame } from "@/game/GameContext";
import { useInventoryDrag } from "@/game/InventoryDragContext";
import { useBusRide } from "@/game/busRideState";
import { combineItem } from "@/game/combine";
import { ItemIcon, BriefcaseIcon } from "./ItemIcon";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { useBackToClose } from "@/hooks/useBackButton";
import type { InventoryItem } from "@/game/types";

/**
 * Klassisches 16-Bit-Adventure-Inventar:
 * - Aktentaschen-Button rechts unten öffnet das kompakte Floating-Panel.
 * - Tipp auf ein Item (Touch): Name, Beschreibung, „Benutzen mit …“.
 * - Linksklick auf ein Item: anschauen (Beschreibung).
 * - Linksklick + halten + ziehen: Item kombinieren mit Hotspot/NPC oder
 *   einem anderen Item (Drop-Ziele sind die Hotspots und die anderen
 *   Item-Slots in diesem Panel).
 */
export function Inventory() {
  const { inventory, api, openHandbook, openIdCard, scene, ending } = useGame();
  const ride = useBusRide();
  const t = useT();
  const drag = useInventoryDrag();
  const isCoarse = useCoarsePointer();
  const [open, setOpen] = useState(false);

  // Auto-Clear: wenn der Spieler die Szene wechselt, soll keine
  // Tap-to-Use-Selektion bestehen bleiben (verhindert versehentliche
  // Kombinationen in der nächsten Szene).
  useEffect(() => {
    drag.clearSelection();
    // Absichtlich nur auf `scene` reagieren.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = isCoarse ? inventory.find((i) => i.id === detailId) : undefined;
  useBackToClose(() => setOpen(false), open);

  // Lesbare/aufschlagbare Items bekommen auf Touch-Geräten einen eigenen Knopf.
  const isReadableItem = (item: InventoryItem) =>
    Boolean(libraryBookByItemId(item.id)) ||
    item.id === "gfaManifest" ||
    item.id === "fullerZettel" ||
    item.id === "e67Handbook" ||
    item.id === "residentId" ||
    item.id === "paragraphenNotizbuch" ||
    item.id === "kantinenverordnung" ||
    item.id === "painRadio";

  // Hilfsfunktion: „ansehen" / lesen.
  const examineItem = (item: InventoryItem) => {
    const libraryBook = libraryBookByItemId(item.id);
    if (libraryBook) {
      api.openBook(libraryBook.id);
    } else if (item.id === "gfaManifest") {
      api.openBook("gfaManifest");
    } else if (item.id === "fullerZettel") {
      api.openBook("fullerZettel");
    } else if (item.id === "e67Handbook") {
      openHandbook();
    } else if (item.id === "residentId") {
      openIdCard();
    } else if (item.id === "paragraphenNotizbuch") {
      api.openParagraphenNotizbuch();
    } else if (item.id === "kantinenverordnung") {
      api.openKantinenverordnung();
    } else if (item.id === "painRadio" && api.hasFlag("act3GateDone")) {
      api.showText(["Das Radio liegt unten beim Wachtmeister in der Schale, bis Layard geht."]);
    } else if (item.id === "painRadio") {
      api.openRadio();
    } else {
      api.showText([item.name, item.description]);
    }
  };

  // Touch-Pfad: Ein Tipp zeigt Name, Beschreibung und die Knöpfe dazu.
  const handleItemTap = (item: InventoryItem) => {
    // Ist schon etwas in der Hand, ist dieses Item das Ziel.
    if (!handleItemTapAsTarget(item)) setDetailId(item.id);
  };

  // Pointerdown auf einem Item: Drag erst nach kleiner Bewegung starten
  // (sonst feuert ein einfacher Klick versehentlich auch einen Drag).
  const handleItemPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: InventoryItem,
  ) => {
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let started = false;

    const onMove = (ev: PointerEvent) => {
      if (started) return;
      const dx = Math.abs(ev.clientX - startX);
      const dy = Math.abs(ev.clientY - startY);
      if (dx > 4 || dy > 4) {
        started = true;
        drag.startDrag(item, ev.clientX, ev.clientY);
      }
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      // Reiner Klick (kein Drag): Beschreibung zeigen.
      if (!started) {
        examineItem(item);
      } else {
        // Wenn beim Loslassen kein Drop-Ziel über uns lag, beendet der
        // globale Listener den Drag von selbst. Hier nichts zu tun.
        void ev;
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Drop eines Items auf einen anderen Item-Slot.
  const handleItemPointerUp = (
    e: React.PointerEvent<HTMLButtonElement>,
    target: InventoryItem,
  ) => {
    // Desktop-Drag-Drop-Pfad.
    if (!drag.dragItem) return;
    e.preventDefault();
    e.stopPropagation();
    const source = drag.endDrag();
    if (!source || source.id === target.id) return;
    combineItem(source.id, {
      api,
      targetId: target.id,
      targetKind: "item",
      targetLabel: target.name,
    });
  };

  // Tap-to-Use auf ein anderes Inventar-Item (Mobile-Pfad).
  const handleItemTapAsTarget = (target: InventoryItem) => {
    if (!drag.selectedItem) return false;
    if (drag.selectedItem.id === target.id) {
      drag.clearSelection();
      return true;
    }
    const source = drag.consumeActive();
    if (!source) return true;
    combineItem(source.id, {
      api,
      targetId: target.id,
      targetKind: "item",
      targetLabel: target.name,
    });
    return true;
  };

  // Unterwegs und auf der Schlusstafel gibt es nichts zu benutzen.
  if (ride || ending) return null;

  return (
    <>
      {/* Aktentaschen-Button rechts unten */}
      <button
        type="button"
        onClick={() => {
          setDetailId(null);
          setOpen((v) => !v);
        }}
        title={open ? t("Aktentasche schließen") : t("Aktentasche öffnen")}
        aria-label={t("Inventar")}
        className={`tap pointer-events-auto fixed bottom-4 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-sm border-2 transition-all duration-200 ${
          open
            ? "border-amber-glow bg-amber-glow/20 shadow-[0_0_18px_rgba(255,170,60,0.45)]"
            : "border-amber-glow/50 bg-background/85 hover:-translate-y-0.5 hover:border-amber-glow hover:shadow-[0_0_14px_rgba(255,170,60,0.35)]"
        }`}
      >
        <BriefcaseIcon
          size={32}
          className="phone:!h-[calc(28px*var(--tb))] phone:!w-[calc(28px*var(--tb))]"
        />
        {inventory.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 phone:h-[calc(18px*var(--tb))] phone:w-[calc(18px*var(--tb))] items-center justify-center rounded-sm border border-amber-glow bg-background font-mono-crt text-xs text-amber-glow">
            {inventory.length}
          </span>
        )}
      </button>

      {/* Floating-Panel */}
      {open && (
        <div
          className="pointer-events-auto fixed bottom-24 right-4 z-40 flex max-h-[calc(100%-7rem)] w-72 flex-col rounded-sm phone:bottom-4 phone:left-4 phone:right-[calc(60px*var(--tb))] phone:h-[calc(min(260px*var(--tb),100%-2rem))] phone:max-h-none phone:w-auto border-2 border-amber-glow/60 bg-background/95 p-3 shadow-[0_8px_30px_rgba(0,0,0,0.7)] backdrop-blur"
          role="dialog"
          aria-label={t("Aktentasche")}
        >
          <div className="mb-2 flex items-center justify-between">
            <div className="font-display text-xs uppercase tracking-[0.3em] text-amber-glow/80">
              {t("Aktentasche")}
            </div>
            <div className="font-mono-crt text-[10px] uppercase tracking-widest text-muted-foreground">
              {t(inventory.length === 1 ? "{n} Ding" : "{n} Dinge", {
                vars: { n: inventory.length },
              })}
            </div>
          </div>

          {inventory.length === 0 ? (
            <div className="py-6 text-center font-mono-crt text-xs italic text-muted-foreground/70">
              — {t("leer")} —
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col phone:flex-row phone:gap-4">
              <div className="grid min-h-0 grid-cols-4 content-start gap-2 overflow-y-auto phone:w-1/2 phone:grid-cols-3">
                {inventory.map((item) => {
                  const isDragging = drag.dragItem?.id === item.id;
                  const isSelected = drag.selectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={t(item.name)}
                      title={`${t(item.name)} — ${t(item.description)}`}
                      onPointerDown={(e) => {
                        if (!isCoarse) handleItemPointerDown(e, item);
                      }}
                      onPointerUp={(e) => {
                        if (isCoarse) return;
                        handleItemPointerUp(e, item);
                      }}
                      onClick={() => {
                        if (isCoarse) handleItemTap(item);
                      }}
                      className={`group relative flex aspect-square flex-col items-center justify-center rounded-sm border bg-secondary/30 p-1 phone:aspect-auto phone:min-h-[calc(76px*var(--tb))] phone:gap-1 phone:[&>svg]:h-[calc(30px*var(--tb))] phone:[&>svg]:w-[calc(30px*var(--tb))] phone:[&>svg]:shrink-0 transition ${
                        isDragging
                          ? "border-amber-glow/30 opacity-30"
                          : isSelected || detail?.id === item.id
                            ? "border-amber-glow bg-amber-glow/15 shadow-[0_0_14px_rgba(255,170,60,0.45)]"
                            : "border-border hover:border-amber-glow/70 hover:bg-amber-glow/10"
                      }`}
                    >
                      <ItemIcon id={item.id} size={28} title={t(item.name)} count={item.count} />
                      <span className="hidden w-full text-center font-mono-crt text-[10px] text-amber-glow/90 phone:line-clamp-2 phone:break-words phone:hyphens-auto">
                        {t(item.name)}
                      </span>
                      {(item.count ?? 1) > 1 && item.id !== "reichsmark" && (
                        <span className="pointer-events-none absolute -bottom-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-sm border border-amber-glow bg-background px-1 font-mono-crt text-[10px] leading-none text-amber-glow">
                          {item.count}
                        </span>
                      )}
                      {/* Custom Hover-Tooltip mit Kurzinfo zum Item. */}
                      <span
                        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden w-44 -translate-x-1/2 rounded-sm border border-amber-glow/60 bg-background/95 px-2 py-1.5 text-left font-mono-crt text-[10px] leading-snug text-amber-glow/90 shadow-[0_4px_18px_rgba(0,0,0,0.7)] pointer-fine:group-hover:block"
                      >
                        <span className="block font-display text-[10px] uppercase tracking-[0.15em] text-amber-glow">
                          {t(item.name)}
                        </span>
                        <span className="mt-0.5 block text-muted-foreground normal-case tracking-normal">
                          {t(item.description)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex min-h-0 flex-col border-t border-border/60 pt-2 font-mono-crt text-[10px] leading-relaxed text-muted-foreground phone:mt-0 phone:w-1/2 phone:border-l phone:border-t-0 phone:pl-4 phone:pt-0">
                {detail ? (
                  <>
                    <div className="min-h-0 flex-1 overflow-y-auto">
                      <div className="text-sm text-amber-glow">{t(detail.name)}</div>
                      <p className="mt-1 text-xs text-foreground">{t(detail.description)}</p>
                    </div>
                    <div className="mt-2 flex shrink-0 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          drag.selectItem(detail);
                        }}
                        className="tap min-h-11 flex-1 rounded-sm border-2 border-amber-glow/70 bg-amber-glow/15 px-2 text-xs text-amber-glow active:bg-amber-glow/30"
                      >
                        {t("Benutzen mit …")}
                      </button>
                      {isReadableItem(detail) && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            examineItem(detail);
                          }}
                          className="tap min-h-11 flex-1 rounded-sm border-2 border-amber-glow/70 bg-amber-glow/15 px-2 text-xs text-amber-glow active:bg-amber-glow/30"
                        >
                          {detail.id === "painRadio" ? t("Öffnen") : t("Ansehen")}
                        </button>
                      )}
                    </div>
                  </>
                ) : isCoarse ? (
                  <p className="text-xs">
                    {drag.selectedItem
                      ? t("{ding} ist in der Hand. Womit benutzen?", {
                          vars: { ding: t(drag.selectedItem.name) },
                        })
                      : t("Tippe auf einen Gegenstand.")}
                  </p>
                ) : (
                  <>
                    {t("Klick: ansehen.")}
                    <br />
                    {t("Halten + ziehen: kombinieren.")}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

/**
 * Cursor-Layer: zeigt das gerade gezogene Item an der Mauszeigerposition.
 * Wird von Game.tsx auf oberster Ebene eingebunden.
 */
export function DragCursorLayer() {
  const drag = useInventoryDrag();
  const t = useT();
  if (!drag.dragItem || !drag.cursor) return null;
  return (
    <div
      className="pointer-events-none fixed z-[80]"
      style={{
        left: drag.cursor.x - 16,
        top: drag.cursor.y - 16,
      }}
    >
      <div className="rounded-sm border border-amber-glow/80 bg-background/85 p-1 shadow-[0_0_18px_rgba(255,170,60,0.6)]">
        <ItemIcon id={drag.dragItem.id} size={28} title={t(drag.dragItem.name)} />
      </div>
    </div>
  );
}
