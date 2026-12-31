import assert from "node:assert/strict";
import test from "node:test";
import { npcPersonas, playedDialogIds } from "./npcPersonas";
import { buildSystemPrompt, getFewshotMetaDeflection } from "./promptBuilder";
import type { StoryFlag } from "./types";

const prompt = (id: string, activeFlags: StoryFlag[] = []) =>
  buildSystemPrompt(npcPersonas[id], { sceneTitle: "Flur", resonance: 50, activeFlags, playedDialogIds: [] });

test("Jede Figur redet Layard im freien Gespräch so an wie in der Geschichte", () => {
  assert.match(prompt("bodo"), /Du siezt Layard.*Herr Worag/);
  assert.match(prompt("mira"), /Du duzt Layard/);
  assert.match(prompt("ralf"), /Du siezt Layard/);
  assert.match(prompt("ralf", ["ralfStage3"]), /Du duzt Layard/);
  assert.match(getFewshotMetaDeflection(npcPersonas.helka)[0].assistant, /Schauen Sie/);
});

test("Nur geführte Gespräche gelten als geführt", () => {
  assert.deepEqual(playedDialogIds(npcPersonas.bodo, () => false), []);
  assert.deepEqual(playedDialogIds(npcPersonas.bodo, (f) => f === "metBodo"), ["bodoDoor"]);
});
