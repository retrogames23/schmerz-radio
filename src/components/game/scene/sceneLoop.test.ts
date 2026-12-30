import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { setScenePaused, startSceneLoop } from "./sceneLoop";

let queue = new Map<number, (now: number) => void>();
let id = 0;
const g = globalThis as Record<string, unknown>;
const old = { raf: g.requestAnimationFrame, caf: g.cancelAnimationFrame };
const step = () => {
  const due = [...queue.values()];
  queue.clear();
  for (const f of due) f(0);
};

beforeEach(() => {
  queue = new Map();
  g.requestAnimationFrame = (f: (now: number) => void) => (queue.set(++id, f), id);
  g.cancelAnimationFrame = (n: number) => queue.delete(n);
});
afterEach(() => {
  setScenePaused(false);
  g.requestAnimationFrame = old.raf;
  g.cancelAnimationFrame = old.caf;
});

it("fordert angehalten kein Bild an und läuft danach weiter", () => {
  let n = 0;
  const stop = startSceneLoop(() => void n++);
  step();
  step();
  assert.equal(n, 2);
  setScenePaused(true);
  step();
  step();
  assert.equal(n, 2);
  assert.equal(queue.size, 0);
  setScenePaused(false);
  step();
  assert.equal(n, 3);
  assert.equal(queue.size, 1);
  stop();
  assert.equal(queue.size, 0);
});

it("startet angehalten nicht und endet mit false oder stop", () => {
  let n = 0;
  setScenePaused(true);
  startSceneLoop(() => ++n < 2);
  const stop = startSceneLoop(() => void (n += 100));
  stop();
  assert.equal(queue.size, 0);
  setScenePaused(false);
  step();
  step();
  step();
  assert.equal(n, 2);
  assert.equal(queue.size, 0);
});
