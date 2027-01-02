import type { GameApi, Hotspot, SceneId } from "./types";

/** Draußen an der Linie 28: Weg geht es nur über die Karte. */
const BY_BUS: readonly SceneId[] = ["gartenWeg", "zvsExterior"];

export const leavesByBus = (scene: SceneId): boolean => BY_BUS.includes(scene);

const isShown = (h: Hotspot, api: GameApi): boolean =>
  !h.requires?.some((f) => !api.hasFlag(f)) &&
  !h.hiddenWhen?.some((f) => api.hasFlag(f)) &&
  (h.visible?.(api) ?? true);

/**
 * Der Weg hinaus aus einem Raum: der markierte Ausgang (`wayOut`), sonst der
 * einzige. Im Aufzug gibt es keinen, dort sind die Knöpfe die Ausgänge.
 */
export function findWayOut(hotspots: Hotspot[], api: GameApi): Hotspot | undefined {
  const exits = hotspots.filter((h) => h.kind === "exit");
  const out = exits.find((h) => h.wayOut) ?? (exits.length === 1 ? exits[0] : undefined);
  return out && isShown(out, api) ? out : undefined;
}
