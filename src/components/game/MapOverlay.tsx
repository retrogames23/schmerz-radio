import { useEffect, useState } from "react";
import { useGame } from "@/game/GameContext";
import { mapPlaces, type MapPlace } from "@/game/mapSector28";
import { CloseButton } from "./CloseButton";
import { courtDay, leaveCourt } from "@/game/dialogs/gericht";
import { saturdayDoor } from "@/game/dialogs/samstag";
import { startBusRide } from "@/game/busRideState";
import { pickBusComposition } from "@/game/busPassengers";
import { useDevMode } from "@/dev/devMode";
import mapBg from "@/assets/map-sector-28.jpg";
import { useT } from "@/i18n";

/**
 * Ausschnitt von Sektor 28 (Vogelperspektive).
 * Freigeschaltet, sobald Vossbeck die Zentralverwaltungsstelle nennt.
 */
export function MapOverlay() {
  const t = useT();
  const { mapOpen, closeMap, api, scene } = useGame();
  const [selected, setSelected] = useState<MapPlace | null>(null);
  const dev = useDevMode();

  useEffect(() => {
    if (!mapOpen) return;
    setSelected(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMap();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mapOpen, closeMap]);

  if (!mapOpen) return null;

  /** Startet die Busfahrt mit einer vollständigen, perspektivisch festen Besetzung. */
  const beginRide = (target: MapPlace["travelTo"], label: string) => {
    if (!target) return;
    const selection = pickBusComposition();
    startBusRide({
      target,
      targetLabel: label,
      startedAt: Date.now(),
      composition: selection.id,
      passengers: selection.passengers,
    });
  };

  const travel = (place: MapPlace) => {
    if (!place.travelTo || place.travelTo === scene) return;
    closeMap();
    // Am Gerichtstag führt jeder Weg über den Ausgang.
    if (courtDay(api)) return leaveCourt(api);
    // Am Samstag geht Layard zuerst durch die Wohnungstür, sonst beginnt die Suche nie.
    if (scene === "apartment" && saturdayDoor(api)) return;
    if (place.farAway) {
      beginRide(place.travelTo, place.label);
      return;
    }
    api.goTo(place.travelTo);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 px-3 py-4 phone:p-0"
      onClick={closeMap}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-full w-full max-w-5xl phone:max-w-none flex-col overflow-hidden rounded-sm border border-amber-glow/30 bg-[#0d0e0c]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-amber-glow/20 px-4 py-2 phone:py-0">
          <div className="font-display text-xs uppercase tracking-[0.28em] text-amber-glow/85">
            {t("Sektor 28 — Lageplan (Ausschnitt)")}
          </div>
          <div className="font-mono-crt hidden text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:block">
            {t("Bestandsübersicht · Stand lfd. Jahr")}
          </div>
          <CloseButton onClick={closeMap} tone="amber" label="Karte schließen" />
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row phone:flex-row phone:overflow-hidden">
          {/* Karte */}
          <div className="relative shrink-0 md:my-auto md:flex-1 phone:my-0 phone:aspect-video phone:h-full phone:flex-none">
            <img
              src={mapBg}
              alt={t("Ausschnitt aus dem Lageplan von Sektor 28 aus der Vogelperspektive")}
              width={1920}
              height={1080}
              loading="lazy"
              className="block w-full select-none phone:h-full"
            />
            {/* Nordpfeil */}
            <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-center text-amber-glow/70">
              <span className="text-lg leading-none">↑</span>
              <span className="font-mono-crt text-[10px] tracking-[0.2em]">N</span>
            </div>
            {mapPlaces(api).map((p) => {
              const isHere = p.travelTo === scene;
              const active = selected?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelected(p)}
                  onDoubleClick={() => travel(p)}
                  title={t(p.label)}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 phone:p-[calc(9px*var(--tb))] ${
                    p.travelTo ? "z-10" : ""
                  }`}
                >
                  <span
                    aria-hidden
                    className={`block rounded-full border transition-all duration-150 ${
                      p.travelTo ? "h-3 w-3 sm:h-3.5 sm:w-3.5 phone:h-[calc(13px*var(--tb))] phone:w-[calc(13px*var(--tb))]" : "h-2 w-2 sm:h-2.5 sm:w-2.5 phone:h-[calc(9px*var(--tb))] phone:w-[calc(9px*var(--tb))]"
                    } ${
                      active
                        ? "border-amber-glow bg-amber-glow shadow-[0_0_12px_rgba(255,170,60,0.6)]"
                        : p.travelTo
                          ? "border-amber-glow bg-amber-glow/50 shadow-[0_0_8px_rgba(255,170,60,0.35)] group-hover:bg-amber-glow"
                          : "border-white/70 bg-black/60 group-hover:border-amber-glow group-hover:bg-amber-glow/60"
                    }`}
                  />
                  <span
                    className={`pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-sm border border-amber-glow/50 bg-black/85 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] text-amber-glow transition-opacity duration-150 sm:text-[10px] ${
                      active ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                    }`}
                  >
                    {t(p.label)}
                    {isHere && <span className="ml-1 opacity-70">{t("(hier)")}</span>}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Detailspalte */}
          <div className="flex shrink-0 flex-col gap-3 border-t border-amber-glow/20 p-4 md:w-80 md:border-l md:border-t-0 phone:w-auto phone:flex-1 phone:overflow-y-auto phone:border-l phone:border-t-0">
            {selected ? (
              <>
                <div>
                  <div className="font-display text-sm uppercase tracking-[0.2em] text-amber-glow">
                    {t(selected.label)}
                  </div>
                  {selected.kicker && (
                    <div className="font-mono-crt mt-0.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                      {t(selected.kicker)}
                    </div>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-foreground/85">
                  {t(selected.text)}
                </p>
                {selected.travelTo && selected.travelTo !== scene && (
                  <button
                    type="button"
                    onClick={() => travel(selected)}
                    className="tap mt-auto inline-flex shrink-0 items-center justify-center rounded-sm border border-amber-glow/60 bg-gradient-to-b from-amber-glow/15 to-transparent px-3 py-2 text-xs uppercase tracking-[0.2em] text-amber-glow transition-all hover:-translate-y-px hover:border-amber-glow"
                  >
                    {selected.farAway ? t("Mit der Linie 28 fahren") : t("Dorthin gehen")}
                  </button>
                )}
                {selected.travelTo && selected.travelTo === scene && (
                  <div className="mt-auto text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                    {t("Sie befinden sich hier.")}
                  </div>
                )}
                {selected.travelPending && (
                  <div className="mt-auto rounded-sm border border-white/15 bg-black/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                    {t("Zutritt derzeit nur nach Vorlage — Termin wird zugewiesen.")}
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("Punkt auf dem Plan wählen für Einzelheiten. Größere, hell gefüllte Punkte sind begehbar.")}
              </p>
            )}
            {dev && (
              <button
                type="button"
                onClick={() => {
                  closeMap();
                  beginRide("e71Lobby", "Zentralverwaltungsstelle (Test)");
                }}
                className="mt-2 rounded-sm border border-border/60 px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground hover:border-amber-glow/60 hover:text-amber-glow"
              >
                Dev · Testfahrt Linie 28
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
