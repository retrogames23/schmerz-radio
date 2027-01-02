import test from "node:test";
import assert from "node:assert/strict";
import { active, advance, enemiesOf, heroCast, heroFlee, heroGuard, heroIdea, heroPotion, heroStrike, type BattleEvent } from "./battle";
import { createTrial, type TrialHeroId, type TrialLevel } from "./battleTrial";
import { giveIn, parseCheckLine, rollCheck } from "./checkLine";
import { checkOutcomeNote } from "./difficulty";
import { FLAWS } from "./flaws";
import { guessIdea } from "./ideas";
import { parseMasterTurn, resolveCheckTarget } from "./llmAdventure";
import { COINS, coinFor, parseMoney } from "./money";
import { readGroupSummary, writeGroupSummary } from "./adventureLog";
import en from "./names/en.json";
import { idOf, startLang, storedLang, type DsaLang } from "./names";
import { ARMORS } from "./rules/armor";
import { SPELLS } from "./rules/spells";
import { TALENTS } from "./rules/talents";
import { WEAPONS } from "./rules/weapons";

function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Manche Proben würfeln mit `Math.random`; hier bekommt es eine feste Saat. */
function withSeed<T>(seed: number, run: (rng: () => number) => T): T {
  const was = Math.random;
  Math.random = seeded(seed);
  try {
    return run(Math.random);
  } finally {
    Math.random = was;
  }
}

/** Deutsch, das in einem englischen Satz nichts zu suchen hat. */
const GERMAN = /[äöüß„]|\b(der|das|und|mit|nicht|ein|eine|ist|auf|den|dem|Schaden|Wunde|Probe|gegen|W20|Runde|Gegner)\b/;

const IDEAS: [string, string][] = [
  ["Ich werfe Sand in die Augen", "I throw sand in their eyes"],
  ["Ich stelle ihm ein Bein", "I trip them up"],
  ["Ich brülle ihn an", "I roar at them"],
  ["Ich gehe in Deckung", "I take cover"],
];

/** Spielt einen Probekampf aus; gleiche Saat, gleiche Entscheidungen. */
function fight(hero: TrialHeroId, level: TrialLevel, lang: DsaLang, rng: () => number): BattleEvent[] {
  const s = createTrial(hero, level, rng, lang);
  const out = [...advance(s)];
  for (let i = 0; i < 60 && s.phase === "ongoing"; i++) {
    const h = active(s);
    if (h?.id !== "hero") break;
    const foes = enemiesOf(s, h);
    const foe = foes[Math.floor(rng() * foes.length)];
    const k = Math.floor(rng() * 8);
    const spells = Object.keys(h.spells ?? {});
    if (k < 3) out.push(...heroStrike(s, foe.id, (["angriff", "wucht", "finte"] as const)[k]));
    else if (k === 3 && spells.length) out.push(...heroCast(s, spells[Math.floor(rng() * spells.length)], foe.id));
    else if (k === 4) out.push(...heroGuard(s));
    else if (k === 5) out.push(...heroPotion(s));
    else if (k === 6 && rng() < 0.3) out.push(...heroFlee(s));
    else {
      const idea = IDEAS[Math.floor(rng() * IDEAS.length)];
      out.push(...heroIdea(s, guessIdea(idea[lang === "en" ? 1 : 0], lang), foe.id));
    }
    out.push(...advance(s));
  }
  return out;
}

test("Kampf: Auf Englisch fallen dieselben Würfel, und es bleibt kein deutsches Wort stehen", () => {
  let seen = 0;
  for (const hero of ["krieger", "streuner", "elf", "magier"] as const)
    for (let seed = 1; seed <= 12; seed++) {
      const level = (["leicht", "normal", "schwer"] as const)[seed % 3];
      const de = withSeed(seed, (rng) => fight(hero, level, "de", rng));
      const eng = withSeed(seed, (rng) => fight(hero, level, "en", rng));
      const facts = (l: BattleEvent[]) => l.map((e) => [e.kind, e.actorId, e.targetId, e.amount]);
      assert.deepEqual(facts(eng), facts(de), `${hero} ${seed}`);
      for (const e of eng) for (const line of [e.text, e.dice ?? ""]) assert.doesNotMatch(line, GERMAN);
      seen += eng.length;
    }
  assert.ok(seen > 500);
});

test("Proben: Die englische Zeile liest sich genauso wieder ein wie die deutsche", () => {
  const attrs = { MU: 12, KL: 11, CH: 13, FF: 10, GE: 12, IN: 11, KK: 13 };
  const checks = [
    ...TALENTS.map((t) => resolveCheckTarget((en.talents as Record<string, string>)[t.id], 3)),
    ...Object.keys(attrs).map((a) => resolveCheckTarget((en.attrNames as Record<string, string>)[a], -2)),
    ...FLAWS.map((f) => ({ ...resolveCheckTarget((en.flaws as Record<string, string>)[f.id], 0)!, flawValue: 5 })),
  ];
  for (const check of checks) {
    assert.ok(check);
    for (let i = 1; i <= 5; i++) {
      const roll = (lang: DsaLang): string => withSeed(i, () => rollCheck(check, attrs, 4, undefined, lang));
      const [de, eng] = [parseCheckLine(roll("de")), parseCheckLine(roll("en"))];
      assert.ok(de && eng, roll("en"));
      assert.equal(eng.outcome, de.outcome);
      assert.deepEqual(eng.dice.map((d) => d.roll), de.dice.map((d) => d.roll));
      assert.doesNotMatch(roll("en"), GERMAN);
      assert.equal(!!checkOutcomeNote(roll("en")), !!checkOutcomeNote(roll("de")));
    }
    if ("flawValue" in check) assert.ok(parseCheckLine(giveIn(check, "en")));
  }
});

test("Meisterantwort: Englische Marken gelten wie die deutschen", () => {
  const turn = parseMasterTurn("[SCENE: forest_path]\n[TJARK] The cliff rises.\n[CHECK: Climbing +3]");
  assert.equal(turn.check?.talentId, "klettern");
  assert.equal(turn.check?.modifier, 3);
});

test("Namen: Alles, was Regeln hat, heißt auch auf Englisch, und jeder Name führt zurück", () => {
  const kinds = {
    talents: TALENTS.map((x) => x.id), spells: SPELLS.map((x) => x.id), flaws: FLAWS.map((x) => x.id),
    coins: COINS.map((x) => x.id), armor: Object.values(ARMORS).map((x) => x.id), weapons: Object.values(WEAPONS).map((x) => x.id),
  } as const;
  for (const [kind, ids] of Object.entries(kinds) as [keyof typeof kinds, string[]][]) {
    const names = en[kind] as Record<string, string>;
    for (const id of ids) {
      assert.ok(names[id], `${kind}: ${id} hat keinen englischen Namen`);
      assert.equal(idOf(kind, names[id]), id, `${kind}: ${names[id]} ist doppelt vergeben`);
    }
    for (const id of Object.keys(names)) assert.ok(ids.includes(id), `${kind}: ${id} gibt es nicht mehr`);
  }
  for (const c of COINS) assert.equal(coinFor((en.coins as Record<string, string>)[c.id])?.id, c.id);
  assert.equal(parseMoney("2 Ducats"), parseMoney("2 Dukaten"));
});

test("Sprache: Ein Abenteuer behält seine, Unbekanntes ist deutsch", () => {
  assert.equal(startLang("en"), "en");
  assert.equal(startLang("xx"), "de");
  assert.equal(storedLang(null), "de");
  assert.equal(storedLang({ lang: "en" }), "en");
  assert.deepEqual(readGroupSummary(writeGroupSummary("They fled.", 12, "en")), { text: "They fled.", upTo: 12, lang: "en" });
  assert.equal(readGroupSummary(writeGroupSummary("Sie flohen.", 12)).lang, "de");
  assert.equal(readGroupSummary("Alter Text ohne Kopf").lang, "de");
});
