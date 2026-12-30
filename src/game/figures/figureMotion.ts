import type { MouthShape } from "./speechMouth";

/** Alles, was die Zeichenfläche für ein Bild braucht. */
export interface FigurePose {
  /** 0 … 1 */
  open: number;
  /** -1 breit … 1 spitz */
  round: number;
  /** 0 offen … 1 geschlossen */
  lids: number;
  gazeX: number;
  gazeY: number;
  /** 0 … 1 eingeatmet */
  breath: number;
  /** Drehung in Radiant, Verschiebung in Bildpixeln */
  headTurn: number;
  headX: number;
  headY: number;
  brow: number;
}

export interface FigureInput {
  /** Spricht die Figur gerade? Dann die gewünschte Mundform. */
  mouth: MouthShape | null;
  /** Läuft ein Gespräch? Dann sieht sie Layard an und nicht nach unten. */
  attentive: boolean;
}

const BLINK_MS = 210;
const BREATH_MS = 4600;

/** Geschmeidig zum Ziel, unabhängig von der Bildrate. */
const ease = (from: number, to: number, dt: number, ms: number) =>
  from + (to - from) * (1 - Math.exp(-dt / ms));

/** Schneller zu als wieder auf, wie ein echter Lidschlag. */
export function blinkAt(t: number): number {
  if (t < 0 || t >= BLINK_MS) return 0;
  const p = t / BLINK_MS;
  return p < 0.35 ? p / 0.35 : p < 0.45 ? 1 : 1 - (p - 0.45) / 0.55;
}

/**
 * Bewegung einer sitzenden Figur. Reine Rechnung ohne DOM; `dt` in ms.
 * Kleine, unregelmäßige Abstände, damit nichts wie eine Schleife wirkt.
 */
export function createFigureMotion(random: () => number = Math.random) {
  const between = (a: number, b: number) => a + random() * (b - a);
  let now = 0;
  let breathPhase = random();
  let blinkStart = between(900, 2500);
  let nextLook = between(5000, 9000);
  let lookingDown = false;
  let nextShift = 0;
  let turnTo = 0;
  let xTo = 0;
  let gazeTo = 0;
  let browTo = 0;
  let down = 0;
  const pose: FigurePose = {
    open: 0,
    round: 0,
    lids: 0,
    gazeX: 0,
    gazeY: 0,
    breath: 0,
    headTurn: 0,
    headX: 0,
    headY: 0,
    brow: 0,
  };

  return function step(dt: number, input: FigureInput): Readonly<FigurePose> {
    // Nach einer Pause (verdeckter Tab) nicht springen.
    dt = Math.min(Math.max(dt, 0), 100);
    now += dt;
    const talking = input.mouth !== null;

    breathPhase = (breathPhase + dt / BREATH_MS) % 1;
    pose.breath = 0.5 - 0.5 * Math.cos(2 * Math.PI * breathPhase);

    if (now >= blinkStart + BLINK_MS) {
      // Ab und zu zweimal kurz hintereinander.
      blinkStart = now + (random() < 0.14 ? between(90, 160) : between(2200, 6200));
    }

    if (input.attentive) {
      if (lookingDown) {
        lookingDown = false;
        blinkStart = now;
      }
      nextLook = Math.max(nextLook, now + 3500);
    } else if (now >= nextLook) {
      lookingDown = !lookingDown;
      blinkStart = now;
      nextLook = now + (lookingDown ? between(2200, 4500) : between(6000, 13000));
    }

    if (now >= nextShift) {
      const size = talking ? 1 : 0.45;
      turnTo = between(-0.016, 0.016) * size;
      xTo = between(-0.9, 0.9) * size;
      gazeTo = random() < 0.6 ? 0 : between(-1.1, 1.1);
      browTo = talking && random() < 0.4 ? between(0.5, 1) : 0;
      nextShift = now + (talking ? between(500, 1300) : between(1800, 4200));
    }

    const mouth = input.mouth ?? { open: 0, round: 0 };
    pose.open = ease(pose.open, mouth.open, dt, 42);
    pose.round = ease(pose.round, mouth.round, dt, 70);
    down = ease(down, lookingDown ? 1 : 0, dt, 170);
    pose.gazeX = ease(pose.gazeX, gazeTo * (1 - down), dt, 35);
    pose.gazeY = 2 * down;
    pose.headTurn = ease(pose.headTurn, turnTo, dt, 320);
    pose.headX = ease(pose.headX, xTo, dt, 380);
    pose.headY = 2.2 * down + 0.5 * pose.open;
    pose.brow = ease(pose.brow, browTo, dt, 140);
    pose.lids = Math.max(blinkAt(now - blinkStart), 0.5 * down);
    return pose;
  };
}
