import assert from "node:assert/strict";
import test from "node:test";
import { npcPersonas, personaFlags, playedDialogIds } from "./npcPersonas";
import { buildSystemPrompt, getFewshotMetaDeflection } from "./promptBuilder";
import type { StoryFlag } from "./types";

const prompt = (id: string, activeFlags: StoryFlag[] = []) =>
  buildSystemPrompt(npcPersonas[id], {
    sceneTitle: "Flur",
    resonance: 50,
    activeFlags,
    playedDialogIds: [],
  });

test("Jede Figur redet Layard im freien Gespräch so an wie in der Geschichte", () => {
  assert.match(prompt("bodo"), /Du siezt Layard.*Herr Worag/);
  assert.match(prompt("mira"), /Du duzt Layard/);
  assert.match(prompt("ralf"), /Du siezt Layard/);
  assert.match(prompt("ralf", ["ralfStage3"]), /Du duzt Layard/);
  assert.match(getFewshotMetaDeflection(npcPersonas.helka)[0].assistant, /Schauen Sie/);
});

test("Mira weiß, wer an ihrem Rechner war", () => {
  const broken: StoryFlag[] = ["metMira", "miraTerminalTrespass", "miraConfrontedTrespass"];
  assert.match(prompt("mira", broken), /abgestritten/);
  assert.match(prompt("mira", [...broken, "miraTrespassAdmitted"]), /Er hat es zugegeben/);
  assert.match(prompt("mira", ["metMira", "miraSystemic"]), /abgewiesen/);
});

test("Nur geführte Gespräche gelten als geführt", () => {
  assert.deepEqual(
    playedDialogIds(npcPersonas.bodo, () => false),
    [],
  );
  assert.deepEqual(
    playedDialogIds(npcPersonas.bodo, (f) => f === "metBodo"),
    ["bodoDoor"],
  );
});

test("Jede Figur weiß, welcher Tag ist", () => {
  const sat: StoryFlag[] = ["act2Started", "act3Started"];
  for (const id of Object.keys(npcPersonas)) {
    assert.match(prompt(id), /HEUTE ist Donnerstag, der 6\. November 1997/);
    assert.match(prompt(id, ["act2Started"]), /HEUTE ist Freitag/);
    assert.match(prompt(id, sat), /HEUTE ist Samstag.*gegen 11 Uhr/);
    assert.match(prompt(id, [...sat, "act3StudioEntered"]), /gegen 20 Uhr/);
    assert.match(prompt(id, [...sat, "act3CourtDay"]), /13\. Januar 1998/);
  }
});

test("Über 104,6 redet nur, wer davon weiß", () => {
  assert.match(prompt("mira"), /EXISTIERT FÜR DICH NICHT/);
  assert.match(prompt("walter"), /ÜBER 104,6 darfst du reden/);
  assert.match(prompt("setsuko"), /EXISTIERT FÜR DICH NICHT/);
  assert.match(prompt("setsuko", ["act3SetsukoAdmitted"]), /ÜBER 104,6 darfst du reden/);
});

test("Jede Flag, die Wissen steuert, kommt beim Server an", () => {
  for (const p of Object.values(npcPersonas)) {
    const known = new Set<string>(personaFlags(p));
    for (const f of [...(p.layardKnowledge ?? []), ...(p.storyAwareness ?? [])])
      for (const flag of [...(f.requireFlags ?? []), ...(f.forbidFlags ?? [])])
        assert.ok(known.has(flag), `${p.id}: ${flag}`);
    assert.ok(known.size <= 128);
  }
});
