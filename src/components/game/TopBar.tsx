import { memo } from "react";
import { useT } from "@/i18n";
import { useGame } from "@/game/GameContext";
import { useSettings } from "@/audio/SettingsContext";
import { useFullscreen } from "@/hooks/useFullscreen";
import { useTrackSwitch } from "@/hooks/useTrackSwitch";
import { scenes } from "@/game/scenes";
import { useBusRide } from "@/game/busRideState";
import { Radio, Menu, ChevronLeft, ChevronRight, Music2, ScrollText, HelpCircle, Lightbulb, Maximize2, Minimize2, Map as MapIcon } from "lucide-react";

interface Props {
  onOpenPause: () => void;
  onOpenHelp: (tab?: "cheatsheet" | "hints") => void;
}

function TopBarImpl({ onOpenPause, onOpenHelp }: Props) {
  const game = useGame();
  const t = useT();
  const { scene, radioActive, flags, ending, dsaCharacter, dsaSheetOpen, toggleDsaSheet, inventory, mapOpen, openMap, closeMap } = game;
  const ride = useBusRide();
  // Im Gericht liegt das Radio beim Wachtmeister.
  const radioTaken = /^court(?!Exterior)/.test(scene) && flags.has("act3GateDone");
  const hasPainRadio = inventory.some((i) => i.id === "painRadio") && !radioTaken;
  const hasMap = flags.has("sectorMapUnlocked") && scene !== "gartenSonntag";
  const { musicEnabled } = useSettings();
  const track = useTrackSwitch();
  const fullscreen = useFullscreen();

  return (
    <>
    <header className="shrink-0 border-b border-border bg-background/95 px-4 py-2 backdrop-blur phone:py-1">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 md:max-w-none phone:max-w-none">
        <div className="flex items-center gap-3 min-w-0 text-xs uppercase tracking-[0.25em] text-muted-foreground">
          <span className="text-foreground/80 phone:truncate phone:tracking-[0.12em]">{t(scenes[scene]?.title ?? scene, { ctx: scene })}</span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {track.available && <div
            className={`group inline-flex phone:hidden items-center gap-1 rounded-sm border px-1.5 py-1 text-[10px] uppercase tracking-[0.2em] transition-all duration-200 ${
              musicEnabled
                ? "border-amber-glow/30 bg-gradient-to-b from-amber-glow/10 to-transparent text-amber-glow/80 hover:border-amber-glow/60"
                : "border-border/60 bg-secondary/30 text-muted-foreground/60"
            }`}
            title="Musik-Track wechseln"
          >
            <button
              type="button"
              onClick={track.prev}
              className="rounded-sm p-0.5 transition-colors hover:text-amber-glow disabled:opacity-40"
              disabled={!musicEnabled}
              aria-label="Vorheriger Track"
            >
              <ChevronLeft className="h-3 w-3" strokeWidth={2.25} />
            </button>
            <Music2
              className={`h-3 w-3 ${musicEnabled ? "text-amber-glow/70" : ""}`}
              strokeWidth={2.25}
              aria-hidden
            />
            <span className="font-mono-crt min-w-[7rem] max-w-[10rem] truncate text-center text-[10px] tracking-[0.1em] normal-case">
              {track.title}
            </span>
            <button
              type="button"
              onClick={track.next}
              className="rounded-sm p-0.5 transition-colors hover:text-amber-glow disabled:opacity-40"
              disabled={!musicEnabled}
              aria-label="Nächster Track"
            >
              <ChevronRight className="h-3 w-3" strokeWidth={2.25} />
            </button>
          </div>}
          {hasPainRadio && <button
            type="button"
            onClick={() => game.api.openRadio()}
            title="Schmerz-Radio öffnen (R)"
            aria-label="Schmerz-Radio öffnen"
            className={`tap group relative inline-flex items-center gap-2 overflow-hidden phone:justify-center phone:p-0 rounded-sm border px-3 py-1.5 text-xs uppercase tracking-[0.2em] transition-all duration-200 ${
              radioActive
                ? "border-amber-glow bg-amber-glow/15 text-amber-glow shadow-[0_0_14px_rgba(255,170,60,0.35)]"
                : "border-amber-glow/30 bg-gradient-to-b from-amber-glow/10 to-transparent text-amber-glow/85 hover:-translate-y-px hover:border-amber-glow/70 hover:text-amber-glow hover:shadow-[0_0_12px_rgba(255,170,60,0.25)]"
            }`}
          >
            <Radio
              className={`h-3.5 w-3.5 ${radioActive ? "animate-pulse" : ""}`}
              strokeWidth={2.25}
            />
            <span className="font-display phone:hidden">Radio</span>
            {radioActive && (
              <span
                aria-hidden
                className="ml-0.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-amber-glow shadow-[0_0_6px_rgba(255,170,60,0.9)]"
              />
            )}
          </button>}
          {hasMap && !ending && !ride && (
            <button
              type="button"
              onClick={() => (mapOpen ? closeMap() : openMap())}
              title="Karte von Sektor 28"
              aria-label="Karte von Sektor 28"
              className={`tap group inline-flex items-center gap-2 phone:justify-center phone:p-0 rounded-sm border px-3 py-1.5 text-xs uppercase tracking-[0.2em] transition-all duration-200 ${
                mapOpen
                  ? "border-amber-glow bg-amber-glow/15 text-amber-glow shadow-[0_0_14px_rgba(255,170,60,0.35)]"
                  : "border-amber-glow/30 bg-gradient-to-b from-amber-glow/10 to-transparent text-amber-glow/85 hover:-translate-y-px hover:border-amber-glow/70 hover:text-amber-glow"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" strokeWidth={2.25} />
              <span className="font-display phone:hidden">Karte</span>
            </button>
          )}
          {dsaCharacter && (
            <button
              type="button"
              onClick={toggleDsaSheet}
              title={`Charakterbogen ${dsaSheetOpen ? "schließen" : "öffnen"} (C)`}
              aria-label={`Charakterbogen ${dsaSheetOpen ? "schließen" : "öffnen"}`}
              className={`tap group inline-flex items-center gap-2 phone:justify-center phone:p-0 rounded-sm border px-3 py-1.5 text-xs uppercase tracking-[0.2em] transition-all duration-200 ${
                dsaSheetOpen
                  ? "border-amber-glow bg-amber-glow/15 text-amber-glow shadow-[0_0_14px_rgba(255,170,60,0.35)]"
                  : "border-amber-glow/30 bg-gradient-to-b from-amber-glow/10 to-transparent text-amber-glow/85 hover:-translate-y-px hover:border-amber-glow/70 hover:text-amber-glow"
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" strokeWidth={2.25} />
              <span className="font-display hidden sm:inline phone:hidden">Bogen</span>
              <span className="font-mono-crt text-[10px] opacity-80 hidden md:inline phone:hidden">
                {dsaCharacter.name.split(" ")[0]} · LE {dsaCharacter.le}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPause}
            title="Menü (ESC)"
            aria-label="Menü öffnen"
            className="tap group inline-flex items-center gap-2 phone:justify-center phone:p-0 rounded-sm border border-border bg-secondary/40 px-3 py-1.5 text-xs uppercase tracking-[0.2em] text-foreground/85 transition-all duration-200 hover:-translate-y-px hover:border-amber-glow/60 hover:text-amber-glow"
          >
            <Menu className="h-3.5 w-3.5" strokeWidth={2.25} />
            <span className="font-display phone:hidden">Menü</span>
          </button>
          <button
            type="button"
            onClick={fullscreen.toggle}
            title={fullscreen.active ? "Vollbild verlassen" : "Vollbild"}
            aria-label={fullscreen.active ? "Vollbild verlassen" : "Vollbild aktivieren"}
            className="group hidden h-8 w-8 items-center justify-center rounded-sm border border-amber-glow/30 bg-gradient-to-b from-amber-glow/10 to-transparent text-amber-glow/85 transition-all duration-200 hover:-translate-y-px hover:border-amber-glow/70 hover:text-amber-glow hover:shadow-[0_0_12px_rgba(255,170,60,0.25)] sm:inline-flex phone:hidden"
          >
            {fullscreen.active ? (
              <Minimize2 className="h-4 w-4" strokeWidth={2.25} />
            ) : (
              <Maximize2 className="h-4 w-4" strokeWidth={2.25} />
            )}
          </button>
          <button
            type="button"
            onClick={() => onOpenHelp("cheatsheet")}
            title="Spielehilfe (F1)"
            aria-label="Spielehilfe öffnen"
            className="tap group inline-flex h-8 w-8 items-center phone:justify-center phone:p-0 justify-center rounded-sm border border-amber-glow/30 bg-gradient-to-b from-amber-glow/10 to-transparent text-amber-glow/85 transition-all duration-200 hover:-translate-y-px hover:border-amber-glow/70 hover:text-amber-glow hover:shadow-[0_0_12px_rgba(255,170,60,0.25)]"
          >
            <HelpCircle className="h-4 w-4" strokeWidth={2.25} />
          </button>
          <button
            type="button"
            onClick={() => onOpenHelp("hints")}
            title="Tipps anzeigen"
            aria-label="Tipps anzeigen — wenn du nicht weiterkommst"
            className="tap group inline-flex h-8 items-center gap-1.5 phone:justify-center phone:p-0 rounded-sm border border-amber-glow/30 bg-gradient-to-b from-amber-glow/10 to-transparent px-2 text-amber-glow/85 transition-all duration-200 hover:-translate-y-px hover:border-amber-glow/70 hover:text-amber-glow hover:shadow-[0_0_12px_rgba(255,170,60,0.25)]"
          >
            <Lightbulb className="h-4 w-4" strokeWidth={2.25} />
            <span className="font-display text-[10px] uppercase tracking-[0.2em] hidden sm:inline phone:hidden">
              Tipps
            </span>
          </button>
        </div>
      </div>
    </header>
    </>
  );
}

/**
 * Memoisiert: re-rendert nur, wenn sich `onOpenPause`/`onOpenHelp` oder
 * der konsumierte GameContext tatsächlich ändert. Voraussetzung dafür ist,
 * dass die Handler-Props in `Game.tsx` mit `useCallback` stabilisiert sind.
 */
export const TopBar = memo(TopBarImpl);