import { memo, type CSSProperties } from "react";
import { ROOM_LIFE, type RoomEffect } from "@/game/roomLife";
import type { SceneId } from "@/game/types";

const box = (x: number, y: number, w: number, h: number): CSSProperties => ({
  left: `${x}%`,
  top: `${y}%`,
  width: `${w}%`,
  height: `${h}%`,
});

function Effect({ effect: e }: { effect: RoomEffect }) {
  switch (e.kind) {
    case "glow":
      return (
        <div
          className={`life-glow life-${e.color} life-${e.tempo}`}
          style={{
            ...box(e.x - e.w / 2, e.y - e.h / 2, e.w, e.h),
            animationDelay: `${e.delay ?? 0}s`,
          }}
        />
      );
    case "steam":
      return (
        <div
          className={`life-steam ${e.smoke ? "life-smoke" : ""}`}
          style={box(e.x - e.w / 2, e.y - e.h, e.w, e.h)}
        >
          <span />
          <span />
          <span />
        </div>
      );
    case "dust":
      return (
        <div className="life-dust" style={box(e.x, e.y, e.w, e.h)}>
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      );
    case "cursor":
      return (
        <div
          className="life-cursor"
          style={{ left: `${e.x}%`, top: `${e.y}%`, background: e.color }}
        />
      );
    case "instruments":
      return <WalterInstruments />;
  }
}

/** Zeiger und Messkurve in Wohnung 1103, in Bildpixeln der Szene (1376 × 768). */
function WalterInstruments() {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 1376 768"
      preserveAspectRatio="none"
    >
      <defs>
        <clipPath id="walter-dial">
          <path d="M196 325 L251 322 L249 348 L241 351.5 L228 352 L219 355 L212.7 360 L196 362 Z" />
        </clipPath>
        <clipPath id="walter-scope">
          <path d="M513 144 L551.5 146 L551.5 192 L522 192 L520 183 L513 169 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#walter-dial)">
        <line className="life-needle" x1="224.7" y1="376.3" x2="224.7" y2="333.5" />
      </g>
      <g clipPath="url(#walter-scope)">
        <path
          className="life-trace"
          d="M472 168 h5 l1.5 -5 l1.5 5 h3 l2 -10 l3 18 l3 -16 l2 8 h6 l2 -7 l3 13 l2 -6 h7
             h5 l1.5 -5 l1.5 5 h3 l2 -10 l3 18 l3 -16 l2 8 h6 l2 -7 l3 13 l2 -6 h7
             h5 l1.5 -5 l1.5 5 h3 l2 -10 l3 18 l3 -16 l2 8 h6 l2 -7 l3 13 l2 -6 h7"
        />
      </g>
    </svg>
  );
}

/** Lampen, Dampf, Staub und Geräte eines Raums. Reine Zierde, ohne Klicks. */
export const RoomLife = memo(function RoomLife({ scene }: { scene: SceneId }) {
  const effects = ROOM_LIFE[scene];
  if (!effects) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {effects.map((effect, i) => (
        <Effect key={`${scene}-${i}`} effect={effect} />
      ))}
    </div>
  );
});
