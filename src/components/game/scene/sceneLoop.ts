/**
 * Gemeinsamer Takt für alles, was in der Szene per requestAnimationFrame
 * gezeichnet wird. Liegt ein Vollbild-Fenster (z. B. ein Terminal) darüber,
 * hält `SceneView` die Szene an: Dann wird kein Bild mehr angefordert, was
 * auf schwachen Mobilgeräten Rechenzeit und Akku spart.
 *
 * Neue Szenen-Animationen bitte hierüber laufen lassen. Reine CSS-Animationen
 * hält die Klasse `scene-paused` an (styles.css).
 */
let paused = false;
const loops = new Set<() => void>();

export function setScenePaused(value: boolean) {
  if (paused === value) return;
  paused = value;
  if (!paused) for (const schedule of [...loops]) schedule();
}

/** Ruft `frame` je Bild auf, bis `stop` läuft oder `frame` false liefert. */
export function startSceneLoop(frame: (now: number) => boolean | void): () => void {
  let raf = 0;
  const schedule = () => {
    if (!raf && !paused) raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    loops.delete(schedule);
  };
  const tick = (now: number) => {
    raf = 0;
    // Läuft beim Anhalten noch ein Bild, wird es ausgelassen.
    if (paused) return;
    if (frame(now) === false) return stop();
    if (loops.has(schedule)) schedule();
  };
  loops.add(schedule);
  schedule();
  return stop;
}
