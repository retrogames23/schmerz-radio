import { memo, useEffect, useRef } from "react";
import { useSettings } from "@/audio/SettingsContext";
import { getSpeechState } from "@/audio/speech";
import { useGame } from "@/game/GameContext";
import { getDialog } from "@/game/dialogs/lookup";
import { createFigureMotion } from "@/game/figures/figureMotion";
import type { FigureRig } from "@/game/figures/rigs";
import { mouthTrack, type MouthTrack } from "@/game/figures/speechMouth";
import { FIGURE_FRAGMENT, FIGURE_VERTEX } from "./figureShader";

const FRAME_MS = 1000 / 30;
/** Weiteste Mundöffnung in Bildpixeln, bezogen auf die Mundbreite. */
const OPEN_BY_WIDTH = 0.15;
const BREATH_PX = 1.7;

/** Startet die Zeichnung; ohne WebGL bleibt einfach das gemalte Bild stehen. */
function createRenderer(canvas: HTMLCanvasElement, image: HTMLImageElement, rig: FigureRig) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, FIGURE_VERTEX],
    [gl.FRAGMENT_SHADER, FIGURE_FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Figur nicht animiert:", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [key, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ])
    gl.texParameteri(gl.TEXTURE_2D, key, value);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const { area, eyes, mouth, head, body } = rig;
  gl.uniform2f(at("uSize"), ...rig.image);
  gl.uniform4f(at("uArea"), area.x, area.y, area.w, area.h);
  gl.uniform4fv(
    at("uEye"),
    eyes.flatMap((e) => [...e.left, ...e.right]),
  );
  gl.uniform4f(at("uLid"), eyes[0].upper, eyes[0].lower, eyes[1].upper, eyes[1].lower);
  gl.uniform4f(at("uMouth"), ...mouth.left, ...mouth.right);
  gl.uniform3f(at("uJaw"), mouth.sag, rig.chin, rig.throat);
  gl.uniform4f(at("uHead"), ...head.center, ...head.radius);
  gl.uniform2f(at("uNeck"), ...rig.neck);
  gl.uniform4f(at("uBody"), ...body.center, ...body.radius);
  gl.uniform1f(at("uStill"), body.still);
  const uLips = at("uLips");
  const uLook = at("uLook");
  const uPose = at("uPose");
  const uBrow = at("uBrow");
  const openPx = (mouth.right[0] - mouth.left[0]) * OPEN_BY_WIDTH;

  return {
    draw(pose: ReturnType<ReturnType<typeof createFigureMotion>>) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uLips, pose.open * openPx, pose.round);
      gl.uniform3f(uLook, pose.lids, pose.gazeX, pose.gazeY);
      gl.uniform4f(uPose, pose.breath * BREATH_PX, pose.headTurn, pose.headX, pose.headY);
      gl.uniform1f(uBrow, pose.brow);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

/**
 * Haucht einer in den Hintergrund gemalten Figur Leben ein: atmen,
 * blinzeln, Blick, kleine Kopfbewegungen, Mund beim Sprechen. Reine Zierde,
 * nimmt keine Klicks an und ändert nichts am Spielstand.
 */
export const LivingFigure = memo(function LivingFigure({
  rig,
  src,
}: {
  rig: FigureRig;
  src: string;
}) {
  const { dialogId, dialogLineId } = useGame();
  const { ttsEnabled } = useSettings();
  const hostRef = useRef<HTMLDivElement>(null);
  const line = dialogId && dialogLineId ? getDialog(dialogId)?.lines[dialogLineId] : undefined;
  const text = line?.speaker === rig.speaker ? line.text : null;

  const talk = useRef<{
    track: MouthTrack | null;
    elapsed: number;
    voice: boolean;
    attentive: boolean;
  }>({
    track: null,
    elapsed: 0,
    voice: false,
    attentive: false,
  });
  useEffect(() => {
    talk.current = {
      track: text ? mouthTrack(text) : null,
      elapsed: 0,
      voice: ttsEnabled,
      attentive: Boolean(dialogId),
    };
  }, [text, dialogId, dialogLineId, ttsEnabled]);

  useEffect(() => {
    const host = hostRef.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!host || motion.matches) return;
    const canvas = document.createElement("canvas");
    canvas.className = "block h-full w-full";
    host.append(canvas);
    let raf = 0;
    let disposed = false;
    let renderer: ReturnType<typeof createRenderer> = null;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    canvas.addEventListener("webglcontextlost", () => {
      cancelAnimationFrame(raf);
      canvas.style.display = "none";
    });

    const step = createFigureMotion();
    let last: number | undefined;
    const mouthNow = (dt: number) => {
      const t = talk.current;
      if (!t.track) return null;
      if (t.voice) {
        const speech = getSpeechState();
        // Mund erst bewegen, wenn die Stimme wirklich zu hören ist.
        if (speech.phase !== "playing") return null;
        if (speech.progress !== null) return t.track.at(speech.progress);
      }
      t.elapsed += dt;
      const progress = t.elapsed / t.track.durationMs;
      return progress < 1 ? t.track.at(progress) : null;
    };
    const frame = (now: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(frame);
      const dt = last === undefined ? 0 : now - last;
      if (last !== undefined && dt < FRAME_MS - 2) return;
      last = now;
      const clamped = Math.min(dt, 100);
      renderer?.draw(
        step(clamped, { mouth: mouthNow(clamped), attentive: talk.current.attentive }),
      );
    };
    const image = new Image();
    image.onload = () => {
      if (disposed) return;
      renderer = createRenderer(canvas, image, rig);
      if (renderer) raf = requestAnimationFrame(frame);
    };
    image.src = src;
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      renderer?.dispose();
      canvas.remove();
    };
  }, [rig, src]);

  const { area, image } = rig;
  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="living-figure pointer-events-none absolute"
      style={{
        left: `${(100 * area.x) / image[0]}%`,
        top: `${(100 * area.y) / image[1]}%`,
        width: `${(100 * area.w) / image[0]}%`,
        height: `${(100 * area.h) / image[1]}%`,
      }}
    />
  );
});
