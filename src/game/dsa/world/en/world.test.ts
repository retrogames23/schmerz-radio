import { test } from "node:test";
import assert from "node:assert/strict";
import { balancedAttrsFor, englishHeroName, NAME_POOL } from "../../creator/data";
import { DSA_CLASSES } from "../../classes";
import { ENEMY_STATS } from "../../combat";
import { FLAWS } from "../../flaws";
import { addItem, carriedNames, COMPANION_GEAR, defaultGearFor, equipWeapon, removeItem, unequipArmor, unequipWeapon } from "../../gear";
import { holdingsText, ledgerMarkers } from "../../group/ledger";
import { buildDynamicGroupMasterState, buildStaticGroupMasterLore } from "../../group/prompt";
import { IDEA_EFFECTS } from "../../ideas";
import { DSA_SETTINGS, parseMasterTurn } from "../../llmAdventure";
import { buildDynamicMasterState, buildStaticMasterLore } from "../../llmMasterPrompt";
import { SPELLS } from "../../rules";
import { TALENTS } from "../../rules/talents";
import type { DsaCharacterSummary } from "@/game/types";
import { className, gearIn } from "./gear";
import catalog from "@/i18n/en/rollenspiel.json";
import { DIFFICULTIES } from "../../difficulty";
import { cutParaphrasedRestart } from "../../replyCleanup";
import * as EN from "./prompts";

const hero = (classId: string): DsaCharacterSummary => {
  const cls = DSA_CLASSES.find((c) => c.id === classId)!;
  return { name: "Alrik", className: cls.name, classId, attrs: balancedAttrsFor(cls), le: 20, leMax: 30, ae: cls.magic ? 20 : null, wounds: 1, rerolled: false, lang: "en" } as unknown as DsaCharacterSummary;
};
const all = (ids: { id: string }[]) => Object.fromEntries(ids.map((x) => [x.id, 5]));

/** Marken, Kennungen und JSON-Schlüssel sind Signale und dürfen deutsch sein. */
const prose = (text: string) =>
  text
    .replace(/\[(WUNDE|GELD|NSC|INVENTAR|PROBE)[^\]]*\]/g, "")
    .replace(/SPIELLEITER-CUE|Halbgroschen|nin' Salwiel/g, "")
    .replace(/LE, AE, GELD, NSC and WUNDE/g, "")
    .replace(/\b[a-z]+(_[a-z]+)+\b|\bsumpfwurm\b|\bglatzkopf\b|\bspiegelhueter\b/g, "");
const GERMAN = /[äöüß]|\b(der|das|und|ist|nicht|ein|eine|mit|von|Held|Helden|Spieler|Waffe|Rüstung|Dukaten|Silbertaler|Heller|Kreuzer|Abenteuer|MU|KL|FF|GE|KK|TP|RS|TaW|AsP|LeP|Meister)\b/;
const isEnglish = (label: string, text: string) => {
  const hit = GERMAN.exec(prose(text));
  assert.ok(!hit, `${label}: „${hit && prose(text).slice(Math.max(0, hit.index - 40), hit.index + 40)}“`);
};

test("Anweisungen: Auf Englisch steht in keiner Abenteuerart und für keinen Beruf ein deutsches Wort", () => {
  for (const s of DSA_SETTINGS) {
    for (const mode of ["e67", "standalone"] as const) {
      const text = buildStaticMasterLore(s.id, mode, "en");
      isEnglish(`${s.id}/${mode}`, text);
      assert.ok(text.length > 18_000 && text.length < 36_000, `${s.id}: ${text.length} Zeichen`);
      if (mode === "standalone") assert.doesNotMatch(text, /Layard|E67/);
    }
    for (const companions of [true, false]) {
      const text = buildStaticGroupMasterLore(s.id, companions, "en");
      isEnglish(`Gruppe ${s.id}`, text);
      assert.doesNotMatch(text, /\[COMBAT: [a-z…]/);
    }
  }
  for (const c of DSA_CLASSES) {
    const args = {
      setting: "wish" as const, character: hero(c.id), summary: "", offtopicStreak: 5, cooldown: false, flawDue: true,
      flaws: FLAWS.map((f) => f.id), knownSpells: all(SPELLS), knownTalents: all(TALENTS), wishBrief: "A masked ball in 1030 BF",
      memory: { chronicle: [{ setting: "city", status: "victory", summary: "They found the ring.", title: "The Ring" }], npcs: [{ name: "Mira", role: "innkeeper", note: "Owes Alrik a favour.", stance: "freund" }] } as never,
    };
    for (const mode of ["e67", "standalone"] as const) isEnglish(c.id, buildDynamicMasterState({ ...args, mode }));
    const text = buildDynamicMasterState({ ...args, setting: "city", cooldown: true });
    assert.match(text, new RegExp(`Profession: ${className(c.id)}`));
    assert.match(text, /QUIET PHASE/);
    isEnglish("Gruppe", buildDynamicGroupMasterState({ setting: "city", heroes: [{ userId: "x", displayName: "A", character: hero(c.id), gear: null, absent: false }], includeCompanions: true, summary: "", assistantTurns: 3 }, "en"));
  }
});

test("Kurze Anweisungen: englisch, mit denselben Schlüsseln", () => {
  const gear = gearIn("en", defaultGearFor("streuner"));
  for (const [name, text] of Object.entries({
    guard: EN.guard(38, false), guardGroup: EN.guard(0, true), reminder: EN.reminder(false), reminderGroup: EN.reminder(true),
    note: EN.AUTHORS_NOTE_EN, few: EN.FEW_SHOT_EN, cue: EN.openerCue("e67"), cue2: EN.openerCue("standalone"), group: EN.GROUP_OPENER_CUE,
    tracker: EN.trackerText([{ name: "Mira", note: "grateful", turn: 1 }]), loss: EN.gearLossText(gear), sum: EN.SUMMARY_PROMPT_EN,
    outcome: EN.outcomeText("[PROBE] Climbing ±0: 3D20=1/1/5, SR 4 · double 1 — success (SP* 4)"),
    open: EN.openActionsText(EN.roundText(["  · Nala: I throw my knife."], ["Bero"])),
  })) {
    assert.ok(text, name);
    isEnglish(name, text);
  }
  assert.ok(EN.openerCue("e67").startsWith("(SPIELLEITER-CUE"));
  assert.ok(EN.GROUP_OPENER_CUE.startsWith("(SPIELLEITER-CUE"));
  assert.equal(EN.openActionsText(EN.roundText(["  · Nala: OOC: What is a Ducat?"], [])), "");
  assert.equal(EN.outcomeText("I go on."), "");
  for (const id of Object.keys(IDEA_EFFECTS)) assert.ok(EN.IDEA_PROMPT_EN.includes(`- ${id}: `));
  assert.match(EN.LOSS_PROMPT_EN, /\{"weg":\[/);
  assert.match(EN.LEDGER_PROMPT_EN, /"von":"Bero","an":"Nala","sache":"Silverthalers","anzahl":1/);
});

test("Gegner und Beispiele: Jede Kennung im Text gibt es, jede Beispielprobe lässt sich würfeln", () => {
  const text = buildStaticMasterLore("city", "e67", "en");
  for (const id of Object.keys(ENEMY_STATS)) assert.ok(text.includes(id), id);
  for (const [, body] of `${text}\n${EN.FEW_SHOT_EN}`.matchAll(/\[CHECK: ((?:Climbing|Tracking|Treat Wounds)[^\]]*)\]/g))
    assert.ok(parseMasterTurn(`[TJARK] .\n[CHECK: ${body}]`).check, body);
  for (const level of ["easy", "normal", "hard", "masterful"]) assert.ok(parseMasterTurn(`[TJARK] .\n[CHECK: STR | ${level} | It hurts]`).check);
  assert.ok(parseMasterTurn("[TJARK] .\n[GELD: +5 Silverthalers]").moneyDelta > 0);
});

test("Heldenbogen: Hin und zurück ändert nichts, und Tjarks Namen treffen", () => {
  for (const g of [...DSA_CLASSES.map((c) => defaultGearFor(c.id)), COMPANION_GEAR.brem]) {
    const worn = unequipArmor(unequipWeapon(g));
    for (const gear of [g, worn]) {
      assert.deepEqual(gearIn("de", gearIn("en", gear)), gear);
      for (const name of carriedNames(gearIn("en", defaultGearFor("magier")), "en")) assert.doesNotMatch(name, /[äöüß]/);
    }
  }
  // Der Meister streicht und gibt auf Englisch, gespeichert wird deutsch.
  const rogue = gearIn("en", defaultGearFor("streuner"));
  const after = gearIn("de", addItem(removeItem(rogue, "Set of lockpicks"), { name: "Long Sword" }));
  assert.ok(!after.items.some((i) => i.id === "dietrich_set"));
  const sword = after.items.find((i) => i.name === "Langschwert");
  assert.equal(sword?.weaponId, "langschwert");
  assert.match(sword?.description ?? "", /^Waffe · TP \dW/);
  assert.equal(equipWeapon(after, sword!.id).weaponId, "langschwert");
  // Mehr von derselben Sache ergibt einen Stapel, keinen zweiten Eintrag.
  const more = gearIn("de", addItem(rogue, { name: "Set of lockpicks" }));
  assert.equal(more.items.find((i) => i.id === "dietrich_set")?.count, 2);
  assert.equal(more.items.length, rogue.items.length);
  // Erfundenes behält seinen Namen.
  assert.ok(gearIn("de", addItem(rogue, { name: "Letter to the Baron" })).items.some((i) => i.name === "Letter to the Baron"));
});

test("Buchführung der Gruppe: englische Namen werden gebucht", () => {
  const heroes = [{ name: "Bero", gear: gearIn("en", defaultGearFor("krieger")) }, { name: "Nala", gear: gearIn("en", defaultGearFor("streuner")) }];
  isEnglish("Besitz", holdingsText(heroes, "en"));
  assert.match(holdingsText(heroes, "en"), /Long Sword/);
  const marks = ledgerMarkers('{"buchungen":[{"von":"Bero","an":"Nala","sache":"Long Sword","anzahl":1}]}', heroes, "en");
  assert.deepEqual(marks, ["[ITEM-: Bero: 1 Long Sword]", "[ITEM+: Nala: 1 Long Sword]"]);
});

test("Namensvorschläge: kein deutscher Beiname bleibt", () => {
  for (const pool of Object.values(NAME_POOL))
    for (const name of [...pool.männlich, ...pool.weiblich])
      assert.doesNotMatch(englishHeroName(name), /[äöüß]|\b(der|die|das|des|vom|mit)\b/, name);
});

test("Anzeige: Jede Stufe hat einen englischen Namen, und „(OOC)“ gilt wie „(Outtime)“", () => {
  for (const { id } of DIFFICULTIES) if (id !== "normal") assert.ok((catalog[""] as Record<string, string>)[id], id);
  const para = "The lantern swings above the narrow bridge while the river roars below and the guards watch every traveller with tired suspicious eyes.";
  assert.equal(cutParaphrasedRestart(`[TJARK] (OOC) ${para}\n\n[TJARK] ${para}`), `[TJARK] (OOC) ${para}\n\n[TJARK] ${para}`);
});
