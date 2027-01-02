import { useT } from "@/i18n";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from "react";
import { scenes, useGame } from "@/game/GameContext";
import { FloatingChatter } from "./FloatingChatter";
import { useDevMode } from "@/dev/devMode";
import { HotspotEditor } from "@/dev/HotspotEditor";
import { useQA } from "@/dev/overlayQAState";
import { getOverridesFor } from "@/dev/overlayQAState";
import { Eye, EyeOff } from "lucide-react";
import { NpcLayer } from "./scene/NpcLayer";
import { LivingFigure } from "./scene/LivingFigure";
import { RoomLife } from "./scene/RoomLife";
import { FIGURE_RIGS, PET_RIGS } from "@/game/figures/rigs";
import { E71LobbyLife } from "./scene/E71LobbyLife";
import { PlazaWalker } from "./scene/PlazaWalker";
import { PlazaRain } from "./scene/PlazaRain";
import { setScenePaused } from "./scene/sceneLoop";
import { useRainEnabled } from "./useRainEnabled";
import plazaForegroundMask from "@/assets/sprites/zvs-walker-foreground-v3.png.asset.json";
import { DecalLayer } from "./scene/DecalLayer";
import { HotspotLayer } from "./scene/HotspotLayer";
import { fitImage, visiblePart, type Box } from "@/game/stageFit";
import { CinemaProjection } from "./CinemaProjection";
import { WayOutButton } from "./mobile/WayOutButton";
import { useCourt } from "@/game/court/clock";
import { courtPhase } from "@/game/scenes/gericht";
import { useEditActive } from "@/dev/dialogPatchState";
import {
  applyTextPatch,
  setTextLine,
  useTextPatchTick,
} from "@/dev/textPatchState";

export function SceneView() {
  const t = useT();
  const rainEnabled = useRainEnabled();
  const {
    scene,
    caption,
    setCaption,
    radioActive,
    resonance,
    flags,
    api,
    markEssentialAssetsLoaded,
    dialogId,
    terminalOpen,
    nodeOpen,
    amigaWorkbenchOpen,
    dsaCreatorOpen,
    dsaAdventureOpen,
    handbookOpen,
    bookOpen,
  } = useGame();
  // Unter einem Vollbild-Fenster ist die Szene kaum zu sehen: anhalten.
  const paused =
    terminalOpen ||
    nodeOpen ||
    amigaWorkbenchOpen ||
    dsaCreatorOpen ||
    dsaAdventureOpen ||
    handbookOpen ||
    bookOpen;
  useLayoutEffect(() => {
    setScenePaused(paused);
    return () => setScenePaused(false);
  }, [paused]);
  // Die Säle wechseln ihr Bild mit der Gerichtsuhr, nicht mit einem Flag.
  useCourt((ms) => courtPhase(scene, ms));
  const current = scenes[scene];
  const backgroundSrc =
    typeof current.background === "function"
      ? current.background(api)
      : current.background;
  const rig = FIGURE_RIGS[scene];
  const pet = PET_RIGS[scene];
  const figure = rig && (rig.visible?.(api) ?? true) ? rig : undefined;
  // Optionaler Bild-Zoom (siehe Scene.bgFocus). Wird gemeinsam auf
  // Hintergrund UND Hotspot-/NPC-/Decal-Layer angewendet, damit das
  // Bild-Koordinatensystem erhalten bleibt.
  const bgFocus = current.bgFocus;
  // Stabiles Style-Objekt: nur neu erzeugen, wenn der Szenen-Zoom wechselt.
  // Andernfalls würde jeder Re-Render (Caption, Resize, Reveal) ein neues
  // Objekt produzieren und alle gespreadeten Layer-Styles invalidieren.
  const bgFocusStyle = useMemo<React.CSSProperties | undefined>(
    () =>
      bgFocus
        ? {
            transform: `scale(${bgFocus.scale})`,
            transformOrigin: `${bgFocus.originX}% ${bgFocus.originY}%`,
          }
        : undefined,
    [bgFocus?.scale, bgFocus?.originX, bgFocus?.originY],
  );
  const [showIntro, setShowIntro] = useState(true);
  // Wackelt nur für max. 10 Sekunden ab dem Moment, in dem die Überlastung beginnt.
  const [shakeActive, setShakeActive] = useState(false);
  const shakeTimeoutRef = useRef<number | null>(null);
  const shakeStartedRef = useRef(false);
  // Space gedrückt halten → alle Hotspots der aktuellen Szene werden mit
  // Rahmen und Label eingeblendet. Beim Loslassen wieder ausgeblendet.
  // Tastatureingaben in Eingabefeldern (Terminal etc.) werden ignoriert.
  const [revealHotspots, setRevealHotspots] = useState(false);
  const dev = useDevMode();
  const editActive = useEditActive();
  useTextPatchTick();
  const editing = dev && editActive;
  // Touch-Geräte haben keine Leertaste — wir blenden stattdessen einen
  // kleinen Augen-Button ein, mit dem man die Hotspot-Rahmen umschaltet.
  const [isTouch, setIsTouch] = useState(false);
  const [touchReveal, setTouchReveal] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(hover: none), (pointer: coarse)");
    const update = () => setIsTouch(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);
  const qa = useQA();
  // Persistente Editor-Overrides (localStorage) — bei jedem QA-Tick neu
  // gelesen, damit Drag/Resize sofort sichtbar wird.
  const overrides = getOverridesFor(scene);
  const applyOverride = useCallback(
    <T extends { id: string; x: number; y: number; w: number; h: number }>(
      key: string,
      box: T,
    ): T => {
      const o = overrides[key];
      return o ? { ...box, x: o.x, y: o.y, w: o.w, h: o.h } : box;
    },
    [overrides],
  );
  // Pixelgenaues Layout: Hotspot-/NPC-/Decal-Layer werden exakt über die
  // sichtbare Bildfläche gelegt — auch wenn das Asset nicht exakt 16:9
  // ist. Dadurch sind alle Hotspot-Koordinaten (in % des Bildes)
  // unabhängig von der tatsächlichen Bühnen-/Asset-Geometrie korrekt.
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgRect, setImgRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  // Sichtbarer Bildteil in %: Klickzonen am Rand werden dort hineingeholt.
  const [view, setView] = useState<Box>({ x: 0, y: 0, w: 100, h: 100 });
  // Verhindert ein 1-Frame-Verzerren beim Szenenwechsel: solange das
  // neue Asset noch keine gültigen naturalWidth/Height hat, bleibt das
  // <img> unsichtbar. Sobald onLoad (oder der Cache-Hit-Pfad) feuert
  // und die Geometrie neu berechnet ist, wird es eingeblendet.
  const [bgReady, setBgReady] = useState(false);
  // Bricht die Leitung beim Szenenwechsel ab, holt das Spiel das Bild nach:
  // nach kurzer Pause und sofort, wenn der Browser wieder online ist.
  const [bgFailed, setBgFailed] = useState(0);
  const [bgTry, setBgTry] = useState(0);
  useEffect(() => setBgFailed(0), [backgroundSrc]);
  useEffect(() => {
    if (!bgFailed) return;
    const retry = () => setBgTry((n) => n + 1);
    const t = window.setTimeout(retry, Math.min(1000 * 2 ** (bgFailed - 1), 15000));
    window.addEventListener("online", retry);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("online", retry);
    };
  }, [bgFailed]);

  const recomputeImgRect = useCallback(() => {
    const stage = stageRef.current;
    const img = imgRef.current;
    if (!stage || !img) return;
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (!sw || !sh || !nw || !nh) return;
    const stageBox = { w: sw, h: sh };
    const rect = fitImage(stageBox, { w: nw, h: nh }, current.bgFit);
    setImgRect(rect);
    setView(visiblePart(stageBox, rect));
  }, [current.bgFit]);

  useEffect(() => {
    recomputeImgRect();
    const stage = stageRef.current;
    if (!stage) return;
    const ro = new ResizeObserver(() =>
      window.requestAnimationFrame(() => recomputeImgRect()),
    );
    ro.observe(stage);
    window.addEventListener("resize", recomputeImgRect);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", recomputeImgRect);
    };
  }, [recomputeImgRect]);

  // Wenn das Hintergrundbild wechselt: Rect zurücksetzen, damit kein
  // alter Bildausschnitt für das neue Asset verwendet wird.
  useEffect(() => {
    // WICHTIG: imgRect NICHT auf null zurücksetzen. Sonst fallen Layer
    // und <img> für einen Frame auf das 100%/100%-Stretch-Fallback
    // zurück und das alte Bild wird sichtbar verzerrt, bevor das neue
    // geladen ist. Stattdessen den alten Rect halten und das neue Bild
    // erst einblenden, wenn die Maße bekannt und Layer aktualisiert sind.
    setBgReady(false);
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      recomputeImgRect();
      setBgReady(true);
    }
  }, [backgroundSrc, recomputeImgRect]);
  useEffect(() => {
    const isTypingTarget = (t: EventTarget | null) => {
      if (!(t instanceof HTMLElement)) return false;
      const tag = t.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        t.isContentEditable
      );
    };
    const onDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      if (e.repeat) {
        // Verhindert ungewolltes Scrollen, wenn die Taste gehalten wird.
        e.preventDefault();
        return;
      }
      if (isTypingTarget(e.target)) return;
      e.preventDefault();
      setRevealHotspots(true);
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      setRevealHotspots(false);
    };
    const onBlur = () => setRevealHotspots(false);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  useEffect(() => {
    setShowIntro(true);
    // Im Text-Edit-Modus darf der Intro-Text nicht wegblenden.
    if (editing) return;
    const t = setTimeout(() => setShowIntro(false), 20000);
    return () => clearTimeout(t);
  }, [scene, editing]);

  useEffect(() => {
    const hide = () => setShowIntro(false);
    window.addEventListener("scene:hideIntro", hide);
    return () => window.removeEventListener("scene:hideIntro", hide);
  }, []);

  // Sicherheitsnetz: Captions beim Szenenwechsel immer zurücksetzen, falls
  // ein onMouseLeave nicht gefeuert hat (z. B. weil der Hotspot beim Klick
  // zur Szenen-Transition geführt hat und das DOM-Element direkt unmountet
  // wurde, bevor der Maus-Verlassen-Event ausgelöst werden konnte).
  useEffect(() => {
    setCaption(null);
  }, [scene, setCaption]);

  useEffect(() => {
    if (resonance > 75) {
      // Beginnt erst zu wackeln, sobald die Schwelle frisch überschritten wird.
      if (!shakeStartedRef.current) {
        shakeStartedRef.current = true;
        setShakeActive(true);
        if (shakeTimeoutRef.current) window.clearTimeout(shakeTimeoutRef.current);
        shakeTimeoutRef.current = window.setTimeout(() => {
          setShakeActive(false);
        }, 10000);
      }
    } else {
      // Sobald die Resonanz wieder unter die Schwelle fällt: Reset, damit das
      // 10-Sekunden-Fenster beim nächsten Anstieg neu starten kann.
      shakeStartedRef.current = false;
      if (shakeTimeoutRef.current) {
        window.clearTimeout(shakeTimeoutRef.current);
        shakeTimeoutRef.current = null;
      }
      setShakeActive(false);
    }
  }, [resonance]);

  useEffect(() => {
    return () => {
      if (shakeTimeoutRef.current) window.clearTimeout(shakeTimeoutRef.current);
    };
  }, []);

  // Stabiler Layer-Style: Position/Größe der sichtbaren Bildfläche +
  // optionaler Bild-Zoom. Wird sowohl vom Background- als auch vom
  // Interaktions-Layer verwendet — gleiche Referenz, damit memoisierte
  // Layer (NpcLayer/DecalLayer/HotspotLayer) nicht neu rendern.
  const layerStyle = useMemo<React.CSSProperties>(
    () => ({
      left: imgRect ? imgRect.left : 0,
      top: imgRect ? imgRect.top : 0,
      width: imgRect ? imgRect.width : "100%",
      height: imgRect ? imgRect.height : "100%",
      ...(bgFocusStyle ?? {}),
    }),
    [imgRect, bgFocusStyle],
  );

  return (
    <div
      ref={stageRef}
      className={`relative mx-auto h-full max-h-full w-full max-w-full overflow-clip border border-border bg-black scanlines ${
        shakeActive ? "resonance-shake" : ""
      } ${paused ? "scene-paused" : ""}`}
    >
      {/* Passt das Bild nicht auf die Bühne, füllt es den Rand unscharf. */}
      <img
        key={`rand-${bgTry}`}
        src={backgroundSrc}
        alt=""
        aria-hidden="true"
        className="scene-backdrop pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      {/*
        Bild-Layer: Hintergrund + Hotspot-/NPC-/Decal-Layer teilen sich
        EXAKT die Bildfläche (object-cover-Geometrie, pixelgenau aus
        naturalWidth/Height berechnet). Dadurch sind alle Koordinaten
        in % des Original-Bildes — unabhängig vom Asset-Format.
      */}
      <div
        className="pointer-events-none absolute z-0 overflow-hidden"
        style={layerStyle}
      >
        <img
          key={bgTry}
          ref={imgRef}
          src={backgroundSrc}
          alt={t(current.title, { ctx: scene })}
          fetchPriority="high"
          decoding="async"
          onLoad={() => {
            recomputeImgRect();
            setBgReady(true);
            setBgFailed(0);
            markEssentialAssetsLoaded();
          }}
          onError={() => {
            setBgFailed((n) => n + 1);
            markEssentialAssetsLoaded();
          }}
          style={{ opacity: bgReady ? 1 : 0 }}
          className={`pointer-events-none block h-full w-full select-none transition-opacity duration-150 ${
            scene === "corridor56" && flags.has("burnedNode5610")
              ? "corridor-emergency-power"
              : ""
          }`}
        />
        {scene === "elevator" && <div className="fluorescent-flicker" aria-hidden="true" />}
        {figure && bgReady && <LivingFigure rig={figure} src={backgroundSrc} />}
        {pet && bgReady && <LivingFigure rig={pet} src={backgroundSrc} />}
        <RoomLife scene={scene} />
        {scene === "zvsRoom5011" && (
          <div className="r5011-ambience" aria-hidden="true">
            <div className="r5011-window" />
            <div className="r5011-lamp" />
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className={`r5011-dust r5011-dust-${n}`} />
            ))}
          </div>
        )}
        {scene === "pub" && (
          <div className="pub-ambience" aria-hidden="true">
            <div className="pub-lamp" />
          </div>
        )}
        {scene === "cafeteriaE67" && !flags.has("sentForgedQuittung") && (
          <div className="cafeteria-red-lamp" aria-hidden="true" />
        )}
        {scene === "apartment" && (
          <div className="apt-ambience" aria-hidden="true">
            {rainEnabled && <div className="apt-window-rain">
              <div className="apt-rain apt-rain-far" />
              <div className="apt-rain apt-rain-near" />
              <div className="apt-drip apt-drip-1" />
              <div className="apt-drip apt-drip-2" />
              <div className="apt-drip apt-drip-3" />
            </div>}
            <div className="apt-lamp" />
            <div className="apt-cursor" />
          </div>
        )}
      </div>

      <div
        className="absolute z-10 overflow-hidden"
        style={layerStyle}
      >

        {/* NPC sprites — gerendert über dem Hintergrund, unter den Hotspots */}
        <NpcLayer
          npcs={current.npcs}
          flags={flags}
          api={api}
          applyOverride={applyOverride}
        />

        {/* Decals — sichtbare Wandgeräte etc., unter den Hotspots */}
        <DecalLayer
          decals={current.decals}
          flags={flags}
          applyOverride={applyOverride}
        />

        {/* Leben-Ebene E71-Empfang: Telefon-LED */}
        {scene === "e71Lobby" && <E71LobbyLife />}
        {scene === "zvsExterior" && (
          <>
            <PlazaWalker reveal={revealHotspots || touchReveal} />
            <img src={backgroundSrc} alt="" aria-hidden="true"
              style={{ maskImage: `url(${plazaForegroundMask.url})`, WebkitMaskImage: `url(${plazaForegroundMask.url})` }}
              className="plaza-walker-foreground pointer-events-none absolute inset-0 h-full w-full" />
            {rainEnabled && <PlazaRain />}
          </>
        )}

        {/* Lichtspielsaal 5: Film läuft auf der Leinwand */}
        <CinemaProjection />

        {/* Hotspots */}
        <HotspotLayer
          hotspots={current.hotspots}
          reveal={revealHotspots || touchReveal || qa.active}
          applyOverride={applyOverride}
          view={view}
        />

        {/* Dev-only: drag/resize Editor über allen Hotspots, NPCs und
            Decals — nur sichtbar mit ?dev=1 + gehaltener Space-Taste. */}
        {dev && (revealHotspots || (qa.active && qa.editorForced)) && (
          <HotspotEditor
            sceneId={scene}
            hotspots={current.hotspots}
            npcs={current.npcs}
            decals={current.decals}
          />
        )}

        {/* Hintergrund-Sprechblasen der DSA-Runde im Gemeinschaftsraum */}
        <FloatingChatter enabled={scene === "commonRoomE67"} variant="dsa" />
        {/* Hintergrund-Sprechblasen Kowalk/Brust in der Kantine */}
        <FloatingChatter
          enabled={scene === "cafeteriaE67"}
          variant="cafeteria"
        />
        {/* Hintergrund-Sprechblasen der drei Nerds im E71-Gemeinschaftsraum */}
        <FloatingChatter
          enabled={scene === "commonRoomE71"}
          variant="e71Nerds"
        />
        {/* Hintergrund-Telefonate der Empfangsdame im E71-Empfang */}
        <FloatingChatter
          enabled={scene === "e71Lobby"}
          variant="e71Reception"
        />

        {/* Amber vignette when radio is active */}
        {radioActive && <div className="amber-vignette" />}
      </div>

      {/* Ab hier an der Bühne ausgerichtet, nicht am Bild: Auf dem Handy ragt
          das Bild oben und unten über den sichtbaren Bereich hinaus. */}

      {/* Mobile: Toggle für Hotspot-Rahmen (Ersatz für Leertaste), daneben der Weg hinaus */}
      {isTouch && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-30 flex items-end gap-2 *:pointer-events-auto">
          <button
            type="button"
            onClick={() => setTouchReveal((v) => !v)}
            className="tap inline-flex h-10 w-10 items-center justify-center rounded-sm border border-amber-glow/40 bg-background/85 text-amber-glow amber-glow"
            aria-label={touchReveal ? t("Hotspots ausblenden") : t("Hotspots einblenden")}
            aria-pressed={touchReveal}
          >
            {touchReveal ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
          <WayOutButton />
        </div>
      )}

      {/* Caption */}
      {caption && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-sm border border-amber-glow/40 bg-background/90 px-3 py-1 font-mono-crt text-sm text-amber-glow amber-glow">
          {caption}
        </div>
      )}

      {/* Scene title intro — im Gespräch weg, sie läge über den Gesichtern */}
      {showIntro && (editing || !dialogId) && (
        // Outer wrapper is pointer-events-none so the intro never blocks
        // clicks on hotspots underneath (e.g. elevator buttons). Only the
        // title/intro panels themselves are clickable to dismiss.
        <div className="pointer-events-none absolute inset-x-0 top-6 z-30 flex flex-col items-center gap-2 px-4 text-center">
          {(() => {
            const titleArr = [current.title];
            const shownTitle = applyTextPatch(titleArr)[0] ?? current.title;
            if (editing) {
              return (
                <div
                  className="fade-in pointer-events-auto inline-block rounded-sm bg-background/85 px-4 py-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <textarea
                    value={shownTitle}
                    onChange={(e) =>
                      setTextLine(titleArr, 0, e.target.value)
                    }
                    rows={1}
                    className="w-[32rem] max-w-full resize-y rounded-sm border border-amber-glow/40 bg-black/60 p-1 text-center font-display text-2xl text-foreground"
                  />
                </div>
              );
            }
            return (
              <button
                type="button"
                onClick={() => setShowIntro(false)}
                className="fade-in pointer-events-auto inline-block cursor-pointer rounded-sm bg-background/85 px-4 py-2"
                aria-label={t("Weiter")}
              >
                <div className="font-display text-2xl text-foreground text-shadow-hard">
                  {t(shownTitle, { ctx: scene })}
                </div>
              </button>
            );
          })()}
          {(() => {
            const introText =
              typeof current.intro === "function"
                ? current.intro(api)
                : current.intro;
            if (!introText) return null;
            const introArr = [introText];
            const shownIntro =
              applyTextPatch(introArr)[0] ?? introText;
            if (editing) {
              return (
                <div
                  className="fade-in pointer-events-auto mx-auto max-w-2xl rounded-sm bg-background/85 px-4 py-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <textarea
                    value={shownIntro}
                    onChange={(e) =>
                      setTextLine(introArr, 0, e.target.value)
                    }
                    rows={Math.max(2, Math.ceil(shownIntro.length / 60))}
                    className="w-full resize-y rounded-sm border border-amber-glow/40 bg-black/60 p-2 text-left font-display text-sm leading-relaxed text-muted-foreground sm:text-base"
                  />
                </div>
              );
            }
            return (
              <button
                type="button"
                onClick={() => setShowIntro(false)}
                className="fade-in pointer-events-auto mx-auto max-w-2xl cursor-pointer rounded-sm bg-background/85 px-4 py-2 text-left font-display text-sm leading-relaxed text-muted-foreground sm:text-base"
                aria-label={t("Weiter")}
              >
                {t(shownIntro, { ctx: scene })}
              </button>
            );
          })()}
        </div>
      )}
    </div>
  );
}