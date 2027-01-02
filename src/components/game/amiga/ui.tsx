import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as RPE,
  type ReactNode,
} from "react";
import { useT } from "@/i18n";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Bildpunkte des Browsers je Workbench-Einheit, waagrecht und senkrecht. */
export interface Scale {
  x: number;
  y: number;
}

/**
 * Rechnet eine Strecke auf dem Glas in die Einheiten des Elements um. Auf dem
 * hochkant gehaltenen Handy ist das ganze Spiel gedreht, deshalb zählen alle
 * Transformationen darüber mit.
 */
export function toLocal(el: Element, dx: number, dy: number): { dx: number; dy: number } {
  let m = new DOMMatrix();
  for (let n: Element | null = el; n; n = n.parentElement) {
    const t = getComputedStyle(n).transform;
    if (t !== "none") m = new DOMMatrix(t).multiply(m);
  }
  m.e = m.f = 0;
  const v = m.inverse().transformPoint({ x: dx, y: dy });
  return { dx: v.x, dy: v.y };
}

/** Ziehen mit der linken Taste oder dem Finger; meldet die Strecke in Workbench-Einheiten. */
export function useDrag(on: {
  start?: () => void;
  move: (dx: number, dy: number) => void;
  end: (dx: number, dy: number, moved: boolean) => void;
}) {
  const at = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const dist = (e: RPE) => {
    const [x, y] = [e.clientX - at.current!.x, e.clientY - at.current!.y];
    if (Math.abs(x) + Math.abs(y) > 3) at.current!.moved = true;
    return toLocal(e.currentTarget, x, y);
  };
  return {
    onPointerDown: (e: RPE) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      at.current = { x: e.clientX, y: e.clientY, moved: false };
      on.start?.();
    },
    onPointerMove: (e: RPE) => {
      if (!at.current) return;
      const { dx, dy } = dist(e);
      if (at.current.moved) on.move(dx, dy);
    },
    onPointerUp: (e: RPE) => {
      if (!at.current) return;
      const { dx, dy } = dist(e);
      const { moved } = at.current;
      at.current = null;
      on.end(dx, dy, moved);
    },
    onPointerCancel: () => {
      if (!at.current) return;
      at.current = null;
      on.end(0, 0, false);
    },
  };
}

/** Zwei übereinander liegende Blätter: nach hinten, nach vorn. */
export function DepthGadgets({ onBack, onFront }: { onBack: () => void; onFront: () => void }) {
  const t = useT();
  const sheet = (front: boolean) => (
    <svg
      width="20"
      height="12"
      viewBox="0 0 20 6"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden
    >
      <rect x="0" y="0" width="12" height="4" fill={front ? "var(--c1)" : "var(--c2)"} />
      <rect x="7" y="2" width="13" height="4" fill="var(--c0)" />
      <rect x="8" y="2" width="12" height="4" fill={front ? "var(--c2)" : "var(--c1)"} />
    </svg>
  );
  const stop = (e: RPE) => e.stopPropagation();
  return (
    <>
      <button
        type="button"
        className="am-gad"
        style={{ width: 28 }}
        aria-label={t("Nach hinten")}
        title={t("Nach hinten")}
        onPointerDown={stop}
        onClick={onBack}
      >
        {sheet(false)}
      </button>
      <button
        type="button"
        className="am-gad"
        style={{ width: 28 }}
        aria-label={t("Nach vorn")}
        title={t("Nach vorn")}
        onPointerDown={stop}
        onClick={onFront}
      >
        {sheet(true)}
      </button>
    </>
  );
}

export function CloseGadget({
  onClose,
  label,
}: {
  onClose: () => void;
  label?: string;
}) {
  const t = useT();
  return (
    <button
      type="button"
      className="am-gad"
      style={{ width: 24 }}
      aria-label={label ?? t("Schließen")}
      title={label ?? t("Schließen")}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClose}
    >
      <span
        style={{
          width: 10,
          height: 8,
          background: "var(--c1)",
          display: "grid",
          placeItems: "center",
        }}
      >
        <span style={{ width: 4, height: 4, background: "var(--c2)" }} />
      </span>
    </button>
  );
}

const BAR = 16;
/** Inhalt mit den Rollbalken der Workbench. Der Knopf zeigt, welcher Teil zu sehen ist. */
export function Scroller({
  children,
  horizontal,
  corner,
  style,
  innerRef,
}: {
  children: ReactNode;
  horizontal?: boolean;
  corner?: ReactNode;
  style?: CSSProperties;
  innerRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const own = useRef<HTMLDivElement>(null);
  const ref = innerRef ?? own;
  const [m, setM] = useState({ t: 0, h: 1, H: 1, l: 0, w: 1, W: 1 });
  const measure = useCallback(() => {
    const e = ref.current;
    if (e)
      setM((o) =>
        o.t === e.scrollTop &&
        o.h === e.clientHeight &&
        o.H === e.scrollHeight &&
        o.l === e.scrollLeft &&
        o.w === e.clientWidth &&
        o.W === e.scrollWidth
          ? o
          : {
              t: e.scrollTop,
              h: e.clientHeight,
              H: e.scrollHeight,
              l: e.scrollLeft,
              w: e.clientWidth,
              W: e.scrollWidth,
            },
      );
  }, [ref]);
  useLayoutEffect(measure);
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, [measure, ref]);
  const t = useT();
  const by = (dx: number, dy: number) => ref.current?.scrollBy({ left: dx, top: dy });
  const arrow = (label: string, ch: string, dx: number, dy: number) => (
    <button
      type="button"
      className="am-gad"
      style={{ width: dy ? BAR + 4 : 22, height: 20 }}
      aria-label={label}
      onClick={() => by(dx, dy)}
    >
      {ch}
    </button>
  );
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
        <div
          ref={ref}
          className="am-scroll"
          onScroll={measure}
          style={{ flex: 1, minWidth: 0, ...style }}
        >
          {children}
        </div>
        <div
          style={{
            width: BAR + 4,
            flex: "none",
            display: "flex",
            flexDirection: "column",
            borderLeft: "2px solid var(--c1)",
          }}
        >
          <Track
            pos={m.t / m.H}
            part={m.h / m.H}
            onPos={(p) => ref.current?.scrollTo({ top: p * m.H })}
            vertical
          />
          {arrow(t("Hoch"), "▲", 0, -48)}
          {arrow(t("Runter"), "▼", 0, 48)}
          {!horizontal && corner}
        </div>
      </div>
      {horizontal && (
        <div
          style={{ height: 20, flex: "none", display: "flex", borderTop: "2px solid var(--c1)" }}
        >
          <Track
            pos={m.l / m.W}
            part={m.w / m.W}
            onPos={(p) => ref.current?.scrollTo({ left: p * m.W })}
          />
          {arrow(t("Nach links"), "◀", -48, 0)}
          {arrow(t("Nach rechts"), "▶", 48, 0)}
          {corner}
        </div>
      )}
    </div>
  );
}

function Track({
  pos,
  part,
  onPos,
  vertical,
}: {
  pos: number;
  part: number;
  onPos: (p: number) => void;
  vertical?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const base = useRef(0);
  const len = () => (vertical ? el.current!.clientHeight : el.current!.clientWidth);
  const go = (dx: number, dy: number) => onPos(base.current + (vertical ? dy : dx) / len());
  const drag = useDrag({
    start: () => void (base.current = pos),
    move: go,
    end: (dx, dy, moved) => moved && go(dx, dy),
  });
  const p = `${Math.min(1, part) * 100}%`;
  const o = `${pos * 100}%`;
  return (
    <div style={{ flex: 1, padding: 3, minHeight: 0, minWidth: 0 }}>
      <div ref={el} style={{ position: "relative", width: "100%", height: "100%" }}>
        <div
          className="am-knob"
          {...drag}
          style={
            vertical ? { top: o, height: p, width: "100%" } : { left: o, width: p, height: "100%" }
          }
        />
      </div>
    </div>
  );
}

/**
 * Fenster der Workbench 1.3: beim Ziehen wandert nur ein Umriss mit. Ein Klick
 * macht es aktiv, holt es aber nicht nach vorn – dafür sind die Blätter rechts oben.
 */
export function AmigaWindow({
  title,
  box,
  area,
  z,
  active,
  resizable,
  gauge,
  dropId,
  scroll,
  onBox,
  onActivate,
  onClose,
  onBack,
  onFront,
  children,
}: {
  title: string;
  box: Box;
  area: { w: number; h: number };
  z: number;
  active: boolean;
  resizable?: boolean;
  /** Füllstand der Diskette, 0 bis 1. */
  gauge?: number;
  dropId?: number;
  scroll?: boolean;
  onBox: (b: Box) => void;
  onActivate: () => void;
  onClose: () => void;
  onBack: () => void;
  onFront: () => void;
  children: ReactNode;
}) {
  const t = useT();
  const [ghost, setGhost] = useState<Box | null>(null);
  const moved = (dx: number, dy: number): Box => ({
    ...box,
    x: Math.round(Math.max(0, Math.min(box.x + dx, area.w - box.w))),
    y: Math.round(Math.max(20, Math.min(box.y + dy, Math.max(20, area.h - box.h)))),
  });
  const sized = (dx: number, dy: number): Box => ({
    ...box,
    w: Math.round(Math.max(140, Math.min(box.w + dx, area.w - box.x))),
    h: Math.round(Math.max(90, Math.min(box.h + dy, area.h - box.y))),
  });
  const drag = (f: typeof moved) => ({
    start: onActivate,
    move: (dx: number, dy: number) => setGhost(f(dx, dy)),
    end: (dx: number, dy: number, m: boolean) => {
      setGhost(null);
      if (m) onBox(f(dx, dy));
    },
  });
  const move = useDrag(drag(moved));
  const size = useDrag(drag(sized));
  const corner = resizable && (
    <div
      {...size}
      role="button"
      aria-label={t("Größe ändern")}
      className="am-gad"
      style={{ width: 20, height: 20, touchAction: "none" }}
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 6"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        aria-hidden
      >
        <rect width="5" height="2" fill="var(--c1)" />
        <rect x="3" y="2" width="9" height="4" fill="var(--c1)" />
        <rect x="5" y="3" width="5" height="2" fill="var(--c0)" />
      </svg>
    </div>
  );
  return (
    <>
      <section
        className="am-win"
        aria-label={title}
        data-drop={dropId}
        style={{ left: box.x, top: box.y, width: box.w, height: box.h, zIndex: z }}
        onPointerDown={onActivate}
      >
        <header className="am-bar" {...move}>
          <CloseGadget onClose={onClose} />
          <div
            className={active ? undefined : "am-ghost"}
            style={{ position: "relative", flex: 1, display: "flex", minWidth: 0 }}
          >
            <span style={{ padding: "2px 6px", whiteSpace: "pre", overflow: "hidden" }}>
              {title}
            </span>
            <span className="am-stripes" />
          </div>
          <DepthGadgets onBack={onBack} onFront={onFront} />
        </header>
        <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
          {gauge !== undefined && (
            <div
              style={{
                width: 16,
                flex: "none",
                borderRight: "2px solid var(--c1)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                padding: "2px 0",
              }}
              title={t("{n} % belegt", { vars: { n: Math.round(gauge * 100) } })}
            >
              E
              <div
                style={{
                  width: 8,
                  flex: 1,
                  border: "2px solid var(--c1)",
                  background: "var(--c2)",
                  display: "flex",
                  alignItems: "flex-end",
                }}
              >
                <div
                  style={{ width: "100%", height: `${gauge * 100}%`, background: "var(--c3)" }}
                />
              </div>
              F
            </div>
          )}
          {scroll ? (
            <Scroller horizontal corner={corner}>
              {children}
            </Scroller>
          ) : (
            <div
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: 0,
                display: "flex",
                flexDirection: "column",
              }}
            >
              {children}
            </div>
          )}
        </div>
      </section>
      {ghost && (
        <div
          style={{
            position: "absolute",
            left: ghost.x,
            top: ghost.y,
            width: ghost.w,
            height: ghost.h,
            border: "2px solid var(--c3)",
            zIndex: 9000,
            pointerEvents: "none",
          }}
        />
      )}
    </>
  );
}

/** Ein Schirm. Am Titelbalken lässt er sich herunterziehen, dahinter kommt der nächste zum Vorschein. */
export function AmigaScreen({
  title,
  z,
  y,
  size,
  scale,
  vars,
  menus,
  onY,
  onBack,
  onFront,
  onClose,
  onTap,
  onMenu,
  cursor,
  children,
}: {
  title: string;
  z: number;
  y: number;
  size: { w: number; h: number };
  scale: Scale;
  vars: CSSProperties;
  menus?: ReactNode;
  cursor?: string;
  onY: (y: number) => void;
  onBack: () => void;
  onFront: () => void;
  onClose?: () => void;
  onTap?: () => void;
  onMenu?: () => void;
  children: ReactNode;
}) {
  const base = useRef(0);
  const at = (dy: number) =>
    Math.max(0, Math.min(base.current + dy * scale.y, size.h - 20 * scale.y));
  const drag = useDrag({
    start: () => void (base.current = y),
    move: (_, dy) => onY(at(dy)),
    end: (_, dy, m) => (m ? onY(at(dy)) : onTap?.()),
  });
  return (
    <div
      className="amiga"
      style={{
        ...vars,
        position: "absolute",
        left: 0,
        top: 0,
        width: size.w / scale.x,
        height: size.h / scale.y,
        transform: `translateY(${y}px) scale(${scale.x},${scale.y})`,
        transformOrigin: "0 0",
        zIndex: z,
        overflow: "hidden",
        background: "var(--c0)",
        color: "var(--c1)",
        cursor,
        display: "flex",
        flexDirection: "column",
        isolation: "isolate",
      }}
      onPointerDownCapture={(e) => e.button === 2 && onMenu?.()}
      onContextMenu={(e) => e.ctrlKey && onTap?.()}
    >
      <header className="am-bar" {...drag} style={{ zIndex: 8000 }}>
        {onClose && <CloseGadget onClose={onClose} label={`${title} beenden`} />}
        <span style={{ flex: 1, padding: "2px 6px", whiteSpace: "pre", overflow: "hidden" }}>
          {title}
        </span>
        {menus}
        <DepthGadgets onBack={onBack} onFront={onFront} />
      </header>
      {children}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  on,
  style,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  on?: boolean;
  style?: CSSProperties;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="am-btn"
      data-on={on}
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      style={style}
    >
      {children}
    </button>
  );
}

/** Schieber mit Zahlenwert, wie die Farbregler in Preferences. */
export function Slider({
  label,
  value,
  max,
  onChange,
  color,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (v: number) => void;
  color?: string;
}) {
  const set = (e: RPE) =>
    onChange(
      Math.round(
        Math.max(0, Math.min(1, (e.nativeEvent.offsetX - 6) / (e.currentTarget.clientWidth - 12))) *
          max,
      ),
    );
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        set(e);
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && set(e)}
      onKeyDown={(e) => {
        const d =
          e.key === "ArrowLeft" || e.key === "ArrowDown"
            ? -1
            : e.key === "ArrowRight" || e.key === "ArrowUp"
              ? 1
              : 0;
        if (d) {
          e.preventDefault();
          onChange(Math.max(0, Math.min(max, value + d)));
        }
      }}
      style={{
        position: "relative",
        height: 16,
        border: "2px solid var(--c1)",
        flex: "1 0 auto",
        minWidth: 80,
        touchAction: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `calc(${value / max} * (100% - 12px))`,
          width: 12,
          pointerEvents: "none",
          background: color ?? "var(--c3)",
        }}
      />
    </div>
  );
}
