import { useEffect, useRef, useState, type ReactNode } from "react";
import { RotateHint } from "./mobile/RotateHint";

/**
 * Mobile-Stage: skaliert die Desktop-App (virtuelle 1280×720-Bühne) so,
 * dass sie das gesamte iPhone-/Mobil-Viewport ausfüllt. Auf Desktop
 * (>= 768px Breite, kein Handy) wird der Wrapper transparent — die Kinder rendern
 * unverändert.
 *
 * Im Hochformat auf Mobil wird die Bühne um 90° gedreht und so
 * gestreckt, dass keine schwarzen Balken mehr sichtbar sind.
 */
const STAGE_W = 1280;
const STAGE_H = 720;
const MOBILE_BREAKPOINT = 768;
/**
 * Große Handys sind quer breiter als 768px. Erkannt an der kurzen Seite des
 * Bildschirms, nicht am Fenster: Das schrumpft auf Tablets mit offener
 * Tastatur. Gleiche Grenze in styles.css.
 */
const PHONE_SHORT_SIDE = 500;

/** Rand, den Kamera-Aussparung oder Bedienleiste des Handys belegen. */
function safeArea(side: "top" | "right" | "bottom" | "left"): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--safe-${side}`);
  return parseFloat(value) || 0;
}

/**
 * `uprightOnPortrait`: Wenn true, wird im Hochformat NICHT gedreht — die
 * Bühne bleibt aufrecht und wird passend skaliert. Wird für offene
 * Text-Konsolen (Terminal, NodeTerminal) gesetzt, weil dort die
 * System-Tastatur aufpoppt und mit einer 90°-Rotation kollidiert.
 */
export function MobileStage({
  children,
  overlay,
  uprightOnPortrait = false,
}: {
  children: ReactNode;
  /** Liegt über der Bühne: dreht sich mit, wird aber nicht verkleinert. */
  overlay?: ReactNode;
  uprightOnPortrait?: boolean;
}) {
  const [enabled, setEnabled] = useState(false);
  const [scale, setScale] = useState(1);
  const [rotate, setRotate] = useState(false);
  const [passthrough, setPassthrough] = useState(false);
  const [stageH, setStageH] = useState(STAGE_H);
  const [stageW, setStageW] = useState(STAGE_W);
  const [view, setView] = useState({ w: 0, h: 0, dx: 0, dy: 0 });
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const compute = () => {
      // 100dvw/dvh berücksichtigen die tatsächliche sichtbare Fläche inkl.
      // dynamischer Browser-UI (Adressleiste etc.) und füllen das Display
      // auf iPhones vollständig aus.
      let w = document.documentElement.clientWidth;
      let h = document.documentElement.clientHeight;
      const isMobile =
        w < MOBILE_BREAKPOINT ||
        Math.min(window.screen.width, window.screen.height) < PHONE_SHORT_SIDE;
      setEnabled(isMobile);
      if (isMobile) {
        const isPortrait = h > w;
        // Nur an den schmalen Seiten ausweichen: Höhe ist quer zu kostbar.
        let dx = 0;
        let dy = 0;
        if (isPortrait) {
          const [top, bottom] = [safeArea("top"), safeArea("bottom")];
          h -= top + bottom;
          dy = (top - bottom) / 2;
        } else {
          const [left, right] = [safeArea("left"), safeArea("right")];
          w -= left + right;
          dx = (left - right) / 2;
        }
        setView((v) =>
          v.w === w && v.h === h && v.dx === dx && v.dy === dy ? v : { w, h, dx, dy },
        );
        setStageW(STAGE_W);
        if (isPortrait && !uprightOnPortrait) {
          // Bühne um 90° drehen. Die Bühnen-Höhe wird so gewählt, dass
          // nach der Rotation beide Achsen exakt den Viewport ausfüllen
          // (keine schwarzen Balken mehr).
          const desiredStageH = (w * STAGE_W) / h;
          setRotate(true);
          setPassthrough(false);
          setStageH(desiredStageH);
          setScale(Math.min(h / STAGE_W, w / desiredStageH));
        } else if (isPortrait && uprightOnPortrait) {
          // Aufrecht im Hochformat (Konsole offen): Pass-Through-Modus.
          setRotate(false);
          setPassthrough(true);
          setStageH(STAGE_H);
          setScale(1);
        } else {
          setRotate(false);
          setPassthrough(false);
          setStageH(STAGE_H);
          // Quer: Bühne so breit wie das Display, ohne schwarze Balken.
          const wide = Math.max(STAGE_W, (STAGE_H * w) / h);
          setStageW(wide);
          setScale(Math.min(w / wide, h / STAGE_H));
        }
      }
    };
    compute();
    window.addEventListener("resize", compute);
    window.addEventListener("orientationchange", compute);
    // iOS Safari ändert die sichtbare Höhe beim Scrollen; hier neu berechnen.
    window.addEventListener("scroll", compute, { passive: true });
    return () => {
      window.removeEventListener("resize", compute);
      window.removeEventListener("orientationchange", compute);
      window.removeEventListener("scroll", compute);
    };
  }, [uprightOnPortrait]);

  if (!enabled) {
    // Desktop-Pfad: unverändert, kein Wrapper-Effekt.
    return (
      <>
        {children}
        {overlay}
      </>
    );
  }

  // WICHTIG: Die DOM-Struktur ist in allen Modi identisch (fixed-Wrapper +
  // Bühnen-Div). Sonst würde React beim Umschalten (z. B. wenn ein Buch
  // öffnet) den kompletten Spiel-Baum ab- und neu mounten — dabei ging das
  // gerade geöffnete Overlay verloren.
  return (
    <div
      data-mobile-passthrough={passthrough ? "true" : undefined}
      className="fixed inset-0 overflow-hidden bg-black"
      style={{ touchAction: "manipulation" }}
    >
      <div
        ref={wrapRef}
        data-mobile-stage="true"
        style={
          passthrough
            ? {
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                ["--stage-scale" as string]: "1",
                ["--stage-h" as string]: "100dvh",
              }
            : {
                position: "absolute",
                left: `calc(50% + ${view.dx}px)`,
                top: `calc(50% + ${view.dy}px)`,
                width: stageW,
                height: stageH,
                transform: `translate(-50%, -50%) rotate(${rotate ? -90 : 0}deg) scale(${scale})`,
                transformOrigin: "center center",
                ["--stage-scale" as string]: String(scale),
                ["--stage-h" as string]: `${stageH}px`,
              }
        }
      >
        {children}
      </div>
      <div
        // Dieselben Lesegrößen wie auf der Bühne (styles.css).
        data-mobile-stage="true"
        className="pointer-events-none"
        style={{
          ["--stage-scale" as string]: "1",
          position: "absolute",
          left: `calc(50% + ${view.dx}px)`,
          top: `calc(50% + ${view.dy}px)`,
          width: rotate ? view.h : view.w,
          height: rotate ? view.w : view.h,
          transform: `translate(-50%, -50%) rotate(${rotate ? -90 : 0}deg)`,
        }}
      >
        {overlay}
      </div>
      <HintOnce show={rotate} />
    </div>
  );
}

/** Zeigt den Dreh-Hinweis nur beim ersten Mal, nicht nach jedem Fenster. */
function HintOnce({ show }: { show: boolean }) {
  const [seen, setSeen] = useState(false);
  const wasShown = useRef(false);
  useEffect(() => {
    if (show) wasShown.current = true;
    else if (wasShown.current) setSeen(true);
  }, [show]);
  return show && !seen ? <RotateHint /> : null;
}
