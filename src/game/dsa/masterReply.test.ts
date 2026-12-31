import assert from "node:assert/strict";
import test from "node:test";
import { addItem, carriedNames, defaultGearFor, equipArmor, lossAnswer, lostInStory, removeItem } from "./gear";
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

test("Zerrissene Marker wirken und stehen nie im Text", () => {
  const t = parseMasterTurn("[T JARK] Es regnet. [M OOD: dread] [ITEM -: Dolch] [LICHT AUS: ja] Er sagt [leise]: Komm.");
  assert.equal(t.mood, "dread");
  assert.deepEqual(t.itemsRemoved, ["Dolch"]);
  assert.equal(t.lines[0].text.replace(/ +/g, " "), "Es regnet. Er sagt [leise]: Komm.");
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
  const real = "Dein Kettenhemd ist fort, das Langschwert, der Schild, der Dolch — alles. Am Rand brennt ein Feuer.";
  assert.ok(lostInStory(real, g).includes("Geldbeutel"));
  assert.ok(!lostInStory("Dein Schwert ist fort. Alles ist still.", g).includes("Geldbeutel"));
  assert.equal(lostInStory("Sie haben dir alles abgenommen, eure Sachen sind weg.", g).length, carriedNames(g).length);
});

test("Antwort auf die Nachfrage, was verloren ist", () => {
  const names = ["Langschwert", "Kettenhemd", "Geldbeutel"];
  assert.deepEqual(lossAnswer('```json\n{"weg":[1,"3",9]}\n```', names), ["Langschwert", "Geldbeutel"]);
  assert.deepEqual(lossAnswer('{"weg":[]}', names), []);
  assert.equal(lossAnswer("Das Schwert ist weg.", names), null);
  assert.equal(lossAnswer('{"weg":"alles"}', names), null);
});

test("Nachfrage: ohne brauchbare Antwort entscheidet die Wortliste", async () => {
  const { askWhatIsLost } = await import("./lossCheck.server");
  const g = defaultGearFor("krieger");
  const story = "Er wiegt dein Langschwert in der Hand. Dein Kettenhemd ist fort.";
  const real = globalThis.fetch;
  try {
    const answer = (content: string, status = 200) => {
      globalThis.fetch = (async () => Response.json({ choices: [{ message: { content } }] }, { status })) as unknown as typeof fetch;
    };
    answer('{"weg":[1,2]}');
    assert.deepEqual(await askWhatIsLost("k", story, g), ["Langschwert", "Kettenhemd"]);
    answer("", 500);
    assert.deepEqual(await askWhatIsLost("k", story, g), ["Kettenhemd"]);
  } finally {
    globalThis.fetch = real;
  }
});
