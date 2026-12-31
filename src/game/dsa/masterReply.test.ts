import assert from "node:assert/strict";
import test from "node:test";
import { addItem, carriedNames, defaultGearFor, equipArmor, lostInStory, removeItem } from "./gear";
import { parseMasterTurn } from "./llmAdventure";
import { purseKreuzer } from "./money";

const check = (name: string) => parseMasterTurn(`[TJARK] Los. [CHECK: ${name} | schwer | Es geht schief]`).check;

test("Eine geforderte Probe geht nie verloren", () => {
  assert.equal(check("Fingerfertigkeit")?.attr, "FF");
  assert.equal(check("Körperkraft")?.attr, "KK");
  assert.equal(check("Akrobatik")?.talentId, "athletik");
  assert.equal(check("Verstecken")?.talentId, "sich_verstecken");
  assert.equal(check("Erste Hilfe")?.talentId, "heilkunde_wunden");
  assert.deepEqual(check("Bierdeckel stapeln"), { attr: "IN", label: "IN", modifier: 3, stake: "Es geht schief" });
});

test("Sprecherwechsel mitten in der Zeile", () => {
  const { lines } = parseMasterTurn("[TJARK] Es ist dunkel. [BREM] *röchelt* Lebend. [TJARK] Der Bewacher pfeift.");
  assert.deepEqual(lines.map((l) => l.speaker), ["TJARK", "BREM", "TJARK"]);
  assert.equal(lines[1].text, "*röchelt* Lebend.");
});

test("Angelegte Ausrüstung und Geldbeutel lassen sich verlieren und wiederbekommen", () => {
  let g = defaultGearFor("krieger");
  for (const name of carriedNames(g)) g = removeItem(g, name);
  assert.deepEqual([g.weaponId, g.armorId, g.shieldId, g.items.length, purseKreuzer(g)], [null, null, null, 0, 0]);
  g = addItem(g, { name: "Kettenhemd" });
  assert.equal(equipArmor(g, g.items[0].id).armorId, "kettenhemd");
});

test("Erzählter Verlust wird erkannt, bloße Erwähnung nicht", () => {
  const g = defaultGearFor("krieger");
  const story =
    "Du erwachst. Dein Kettenhemd ist fort — ebenso der Schild, das Langschwert und die Geldkatze. Der Dolch im Gürtel drückt.";
  assert.deepEqual(lostInStory(story, g).sort(), ["Geldbeutel", "Kettenhemd", "Langschwert", "Rundschild"]);
  assert.deepEqual(lostInStory("Das Kettenhemd drückt. Der Weg ist frei.", g), []);
  assert.equal(lostInStory("Sie haben dir alles abgenommen, eure Sachen sind weg.", g).length, carriedNames(g).length);
});
