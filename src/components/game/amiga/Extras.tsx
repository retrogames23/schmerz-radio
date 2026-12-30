import { useEffect, useRef, useState } from "react";

/** Der Ball von der CES 1984, auf eigenem Schirm. */
export function Boing() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext("2d")!;
    const W = c.width,
      H = c.height,
      R = 46;
    let ac: AudioContext | null = null;
    try {
      ac = new AudioContext();
    } catch {
      /* ohne Ton */
    }
    const thump = (pan: number) => {
      if (!ac || ac.state !== "running") return;
      const o = ac.createOscillator(),
        v = ac.createGain(),
        p = ac.createStereoPanner(),
        t = ac.currentTime;
      o.type = "triangle";
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.25);
      v.gain.setValueAtTime(0.25, t);
      v.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      p.pan.value = pan;
      o.connect(v).connect(p).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.42);
    };
    let x = 90,
      vx = 1.5,
      t = 0,
      spin = 0,
      raf = 0,
      last = 0;
    const tilt = -0.28;
    const at = (la: number, lo: number, cx: number, cy: number) => {
      const px = Math.cos(la) * Math.sin(lo) * R,
        py = Math.sin(la) * R;
      return [
        cx + px * Math.cos(tilt) - py * Math.sin(tilt),
        cy + px * Math.sin(tilt) + py * Math.cos(tilt),
      ] as const;
    };
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 19) return;
      last = now;
      g.fillStyle = "#aaa";
      g.fillRect(0, 0, W, H);
      g.strokeStyle = "#a0a";
      g.lineWidth = 1;
      g.beginPath();
      for (let i = 0; i <= 15; i++) {
        const lx = 25.5 + i * 18;
        g.moveTo(lx, 8);
        g.lineTo(lx, 188);
        g.lineTo(lx + (lx - 160) * 0.12, 198);
      }
      for (let i = 0; i <= 10; i++) {
        g.moveTo(25, 8.5 + i * 18);
        g.lineTo(295, 8.5 + i * 18);
      }
      for (const k of [0.4, 1]) {
        g.moveTo(25 - 16 * k, 188.5 + 9 * k);
        g.lineTo(295 + 16 * k, 188.5 + 9 * k);
      }
      g.stroke();
      t += 0.031;
      x += vx;
      spin += vx > 0 ? 0.045 : -0.045;
      if (x < R + 14 || x > W - R - 14) {
        vx *= -1;
        x += vx * 2;
        thump(x < W / 2 ? -0.8 : 0.8);
      }
      if (t >= 1) {
        t -= 1;
        thump((x / W) * 2 - 1);
      }
      const y = 188 - R - 4 * 88 * t * (1 - t);
      g.fillStyle = "rgba(70,70,70,.55)";
      g.beginPath();
      g.arc(x + 16, y + 3, R, 0, 7);
      g.fill();
      const da = Math.PI / 8;
      for (let i = 0; i < 8; i++)
        for (let j = -1; j < 9; j++) {
          const la = -Math.PI / 2 + i * da;
          const lo = -Math.PI / 2 + j * da + (((spin % (2 * da)) + 2 * da) % (2 * da)) - da;
          const [a, b] = [Math.max(-Math.PI / 2, lo), Math.min(Math.PI / 2, lo + da)];
          if (b <= a) continue;
          g.fillStyle = (i + j) & 1 ? "#fff" : "#f00";
          g.beginPath();
          for (const [k, [u, v]] of [
            [la, a],
            [la, b],
            [la + da, b],
            [la + da, a],
          ].entries()) {
            const [px, py] = at(u, v, x, y);
            if (k) g.lineTo(px, py);
            else g.moveTo(px, py);
          }
          g.fill();
        }
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      void ac?.close();
    };
  }, []);
  return (
    <canvas
      ref={ref}
      width={320}
      height={200}
      aria-label="Boing Ball"
      role="img"
      style={{
        width: "100%",
        flex: 1,
        minHeight: 0,
        objectFit: "contain",
        background: "#aaa",
        imageRendering: "pixelated",
      }}
    />
  );
}

/** Einschalten: Hand mit Diskette, dann das Startfenster von AmigaDOS. */
export function Boot({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const steps = [500, 500, 2200, 700, 900, 700, 900];
    if (n >= steps.length) {
      done.current();
      return;
    }
    const t = setTimeout(() => setN(n + 1), steps[n]);
    return () => clearTimeout(t);
  }, [n]);
  const bg = ["#555", "#aaa", "#fff"][n];
  if (n < 2) return <div style={{ position: "absolute", inset: 0, background: bg }} />;
  if (n === 2)
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "#fff",
          display: "grid",
          placeItems: "center",
        }}
        onClick={() => setN(3)}
      >
        <svg
          viewBox="0 0 120 90"
          style={{ height: "62%", maxWidth: "80%" }}
          shapeRendering="crispEdges"
          role="img"
          aria-label="Hand mit Workbench-Diskette"
        >
          <g stroke="#000" strokeWidth="1.5" strokeLinejoin="bevel">
            <path d="M44 6 H88 L92 10 V52 H44 Z" fill="#77c" />
            <rect x="54" y="6" width="26" height="15" fill="#fff" />
            <rect x="70" y="8" width="6" height="11" fill="#77c" />
            <rect x="50" y="27" width="36" height="25" fill="#fff" />
            <path
              d="M30 86 V66 L22 52 Q20 46 26 46 L36 56 V44 Q36 39 41 39 H62 Q67 39 67 44 T62 48 H52 H66 Q71 49 70 53 T65 56 H54 H64 Q69 57 68 61 T63 64 H53 H61 Q65 65 64 69 T59 72 L56 74 V86 Z"
              fill="#fc9"
            />
            <rect x="26" y="80" width="34" height="10" fill="#77c" />
          </g>
          <text x="68" y="36" textAnchor="middle" fontSize="6" fontFamily="Werkbank, monospace">
            Workbench
          </text>
          <text x="74" y="46" textAnchor="middle" fontSize="7" fontFamily="Werkbank, monospace">
            1.3
          </text>
        </svg>
      </div>
    );
  return (
    <div style={{ position: "absolute", inset: 0, background: "var(--c0)", padding: 4 }}>
      <div className="am-win" style={{ inset: 0, borderTopWidth: 0 }}>
        <div className="am-bar">
          <span style={{ padding: "2px 6px", whiteSpace: "pre" }}>AmigaDOS</span>
          <span className="am-stripes" />
        </div>
        <div style={{ padding: 4, whiteSpace: "pre-wrap" }}>
          {"Copyright ©1987 Commodore-Amiga, Inc.\nAll rights reserved.\nRelease 1.3\n"}
          {n > 3 && "A500/A2000 Workbench disk. Release 1.3 version 34.20\n\n"}
          {n > 4 && "SetPatch r\nBindDrivers\n"}
          {n > 5 && "LoadWB delay\n"}
        </div>
      </div>
    </div>
  );
}

export function Guru({ onDone }: { onDone: () => void }) {
  return (
    <button
      type="button"
      onClick={onDone}
      autoFocus
      style={{
        position: "absolute",
        inset: 0,
        background: "#000",
        color: "#f00",
        display: "block",
        width: "100%",
        cursor: "pointer",
      }}
    >
      <span
        className="am-guru"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          border: "6px solid #f00",
          padding: "12px 8px",
          display: "block",
          lineHeight: "26px",
        }}
      >
        Software Failure. Press left mouse button to continue.
        <br />
        Guru Meditation #81000009.00C06560
      </span>
    </button>
  );
}
