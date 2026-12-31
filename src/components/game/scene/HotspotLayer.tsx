import { memo, type MouseEvent } from "react";
import type { Hotspot as HotspotType } from "@/game/types";
import { distanceTo, keepInView, TAP_SLOP, type Box } from "@/game/stageFit";
import { Hotspot } from "../Hotspot";

interface Props {
  hotspots: HotspotType[];
  reveal: boolean;
  applyOverride: <T extends { id: string; x: number; y: number; w: number; h: number }>(
    key: string,
    box: T,
  ) => T;
  /** Sichtbarer Bildteil in Prozent. */
  view: Box;
}

/** Knapp daneben getippt: die nächste Klickzone nehmen. */
function tapNearest(e: MouseEvent<HTMLDivElement>) {
  if ((e.nativeEvent as PointerEvent).pointerType !== "touch") return;
  let best: HTMLElement | null = null;
  let bestDistance = TAP_SLOP;
  const zones = e.currentTarget.parentElement?.querySelectorAll<HTMLElement>("[data-hotspot]");
  zones?.forEach((zone) => {
    const d = distanceTo(zone.getBoundingClientRect(), e.clientX, e.clientY);
    if (d < bestDistance) {
      best = zone;
      bestDistance = d;
    }
  });
  (best as HTMLElement | null)?.click();
}

/**
 * Hotspot-Schicht. Memoisiert: Re-Rendert nur, wenn sich Szene, Bildausschnitt
 * oder Reveal-Flag ändern — nicht bei jedem Caption-Tick.
 */
export const HotspotLayer = memo(function HotspotLayer({
  hotspots,
  reveal,
  applyOverride,
  view,
}: Props) {
  return (
    <>
      <div className="absolute inset-0 z-10" aria-hidden="true" onClick={tapNearest} />
      {hotspots.map((rawH) => {
        const h = keepInView(applyOverride(rawH.id, rawH), view);
        return <Hotspot key={h.id} hotspot={h} reveal={reveal} />;
      })}
    </>
  );
});
