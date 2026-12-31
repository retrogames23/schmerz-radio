import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { distanceTo, fitImage, keepInView, visiblePart, type Box } from "../stageFit";
import type { GameApi, Hotspot, StoryFlag } from "../types";
import { scenes } from "./index";

/** Bühne (ohne Kopfleiste) auf typischen Geräten. */
const STAGES = {
  desktop: { w: 1248, h: 734 },
  breit: { w: 2528, h: 1014 },
  handy: { w: 1264, h: 516 },
  tablet: { w: 992, h: 704 },
};
/** Bildformate im Spiel: fast alle 16:9, einige breiter oder höher. */
const IMAGES = { normal: 16 / 9, breit: 2.36, hoch: 4 / 3 };

const ACT1: StoryFlag[] = ["doorbellRang", "metPhilippeBefore", "metRalf", "noticedTransferCode"];
const ACT2: StoryFlag[] = [...ACT1, "act2Started", "zvsIntakeDone", "tookPainRadio"];
const ACT3: StoryFlag[] = [...ACT2, "searchPursued", "act3Started", "act3LeftHome"];
const STATES: Record<string, StoryFlag[]> = {
  Anfang: [],
  "Akt I": ACT1,
  "Akt II": [...ACT2, "calledInsa2", "sectorDoorOpen"],
  "Akt III": [...ACT3, "calledInsa2", "sectorDoorOpen"],
  Prozess: [...ACT3, "act3StudioEntered", "act3Knock", "act3Testified"],
};

const apiWith = (flags: StoryFlag[]) =>
  new Proxy({} as GameApi, {
    get: (_, key) => {
      if (key === "hasFlag") return (f: StoryFlag) => flags.includes(f);
      if (key === "getMiraFloors") return () => [3, 4, 5];
      return () => false;
    },
  });

const shown = (hotspots: Hotspot[], flags: StoryFlag[]) =>
  hotspots.filter(
    (h) =>
      (h.requires ?? []).every((f) => flags.includes(f)) &&
      !(h.hiddenWhen ?? []).some((f) => flags.includes(f)) &&
      (h.visible?.(apiWith(flags)) ?? true),
  );

/** Hier steht zeitweise jemand davor, auch im Bild. */
const BEHIND_SOMEONE = ["traktPassageLobby", "door4603Look", "poster46"];

/** Anteil der Zone, der nicht unter einer späteren (oberen) Zone liegt. */
function freeShare(zones: Box[], index: number): number {
  const n = 20;
  const z = zones[index];
  let free = 0;
  for (let i = 0; i < n * n; i++) {
    const x = z.x + (z.w * ((i % n) + 0.5)) / n;
    const y = z.y + (z.h * (Math.floor(i / n) + 0.5)) / n;
    const covered = zones
      .slice(index + 1)
      .some((o) => x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h);
    if (!covered) free++;
  }
  return free / (n * n);
}

describe("Bildausschnitt", () => {
  test("höchstens ein Zwanzigstel verschwindet je Kante", () => {
    for (const stage of Object.values(STAGES)) {
      for (const ratio of Object.values(IMAGES)) {
        const rect = fitImage(stage, { w: ratio * 1000, h: 1000 });
        const view = visiblePart(stage, rect);
        assert.ok(view.x <= 5.001);
        assert.ok(view.y <= 5.001);
        assert.ok(Math.abs(rect.width / rect.height - ratio) < 0.001);
      }
    }
  });

  test("eine Zone am Rand rutscht ins Bild, die anderen bleiben", () => {
    const view = { x: 5, y: 5, w: 90, h: 90 };
    const inside = { x: 20, y: 20, w: 10, h: 10 };
    assert.equal(keepInView(inside, view), inside);
    assert.deepEqual(keepInView({ x: 0, y: 92, w: 100, h: 8 }, view), { x: 5, y: 87, w: 90, h: 8 });
    assert.deepEqual(keepInView({ x: 97, y: 30, w: 3, h: 40 }, view), {
      x: 92,
      y: 30,
      w: 3,
      h: 40,
    });
  });

  test("Abstand zur Zone", () => {
    const r = { left: 10, top: 10, width: 20, height: 20 };
    assert.equal(distanceTo(r, 15, 15), 0);
    assert.equal(distanceTo(r, 33, 34), 5);
  });
});

describe("Klickzonen", () => {
  for (const [id, scene] of Object.entries(scenes)) {
    test(id, () => {
      const ids = scene.hotspots.map((h) => h.id);
      assert.equal(new Set(ids).size, ids.length);
      for (const h of scene.hotspots) {
        const inImage = h.x >= 0 && h.y >= 0 && h.x + h.w <= 100.01 && h.y + h.h <= 100.01;
        assert.ok(inImage, `${h.id} ragt aus dem Bild`);
      }
      for (const [state, flags] of Object.entries(STATES)) {
        const visible = shown(scene.hotspots, flags);
        for (const [device, stage] of Object.entries(STAGES)) {
          for (const ratio of Object.values(IMAGES)) {
            const rect = fitImage(stage, { w: ratio * 1000, h: 1000 }, scene.bgFit);
            const zones = visible.map((h) => keepInView(h, visiblePart(stage, rect)));
            zones.forEach((z, i) => {
              if (BEHIND_SOMEONE.includes(z.id)) return;
              const share = freeShare(zones, i);
              assert.ok(share >= 0.45, `${z.id}: nur ${share} frei (${state}, ${device})`);
            });
          }
        }
      }
    });
  }
});
