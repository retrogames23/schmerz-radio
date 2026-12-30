import { test } from "node:test";
import assert from "node:assert/strict";
import {
  adventureCommand,
  adventureComplete,
  adventureStart,
  newAdventureState,
} from "./adventureGame";
import { ITEMS, ROOMS, INTRO, PREMISE, type RoomId } from "./adventureWorld";

const play = (...lines: string[]) => {
  const s = newAdventureState();
  let last = adventureCommand(s, "schau");
  for (const l of lines) last = adventureCommand(s, l);
  return { s, text: last.out.join(" "), quit: last.quit };
};
const TO_GATE = [
  "nimm mantel",
  "raus",
  "nimm brief",
  "raus",
  "ost",
  "kauf zeitung",
  "west",
  "nord",
  "leg zeitung unter das tischbein",
  "nord",
  "gib dem pferd den apfel",
  "nord",
  "nord",
];

test("der ganze Dienstag lässt sich durchspielen, mit beiden Schlüssen", () => {
  const stay = play(...TO_GATE, "klingel am blauen tor", "Layard", "bleiben");
  assert.ok(stay.quit && stay.s.finished);
  assert.match(stay.text, /ein Verb/);
  const go = play(...TO_GATE, "öffne das blaue Tor", "ich heiße Anna", "ich will gehen");
  assert.ok(go.quit);
  assert.match(go.text, /Du legst das Brot darauf/);
});

test("der Ausweis hilft genau einmal: unter dem Tischbein", () => {
  const { s, text } = play("nimm mantel", "raus", "raus", "nord", "schieb ausweis unter tisch");
  assert.match(text, /richtige Dicke/);
  assert.ok(s.inventory.has("apfel") && !s.inventory.has("ausweis"));
});

test("Tür, Pferd und Garten lassen einen erst durch, wenn etwas dafür getan ist", () => {
  assert.equal(play("raus").s.room, "zimmer");
  assert.equal(play(...TO_GATE.slice(0, 10), "nord").s.room, "bruecke");
  const noLetter = TO_GATE.filter((l) => l !== "nimm brief");
  assert.equal(play(...noLetter, "klingel blaues tor").s.room, "gartenstrasse");
});

test("es gibt keine Sackgasse: Apfel und Mark lassen sich nicht vertun", () => {
  assert.ok(play(...TO_GATE.slice(0, 9), "iss apfel").s.inventory.has("apfel"));
  assert.ok(
    play("nimm mantel", "raus", "raus", "nord", "ost", "setz dich", "trink kaffee").s.inventory.has(
      "mark",
    ),
  );
});

test("wer den Garten verlässt, kommt wieder hinein", () => {
  const { s, text } = play(...TO_GATE, "klingel blau", "geh raus", "klingel blau");
  assert.equal(s.room, "garten");
  assert.match(text, /wer sind Sie/i);
});

test("eine Nummer ist kein Name", () => {
  const { s, text } = play(...TO_GATE, "klingel blau", "4317");
  assert.equal(s.asking, "name");
  assert.match(text, /Das ist eine Nummer/);
});

test("Umlaute, Umschreibungen und ganze Sätze werden verstanden", () => {
  assert.match(play("Schau dich um").text, /Ein Zimmer/);
  assert.match(play("mach das Radio aus").text, /Es ruft niemand an/);
  assert.match(play("oeffne das Fenster").text, /Luft kommt herein/);
  assert.match(
    play("nimm den Schlüssel", "geh ins Treppenhaus", "frag den Nachbarn nach dem Brief").text,
    /Über den Markt/,
  );
  assert.equal(play("nimm mantel", "raus", "raus", "zum Bahnhof").s.room, "bahnhof");
  assert.match(play("constructor").text, /kennt das Programm nicht/);
});

test("jeder Ort ist erreichbar, jeder Ausgang führt zurück und jedes Ding ist beschrieben", () => {
  const seen = new Set<RoomId>(["zimmer"]);
  for (const id of seen) for (const to of Object.values(ROOMS[id].exits)) seen.add(to);
  seen.add("garten"); // über das blaue Tor
  assert.equal(seen.size, Object.keys(ROOMS).length);
  for (const [id, room] of Object.entries(ROOMS)) {
    assert.equal(room.cut.length, 2, id);
    if (id !== "garten")
      for (const to of Object.values(room.exits))
        assert.ok(Object.values(ROOMS[to].exits).includes(id as RoomId), `${id} → ${to}`);
    for (const t of Object.values(room.things))
      assert.ok((typeof t.look === "string" ? t.look : t.look(newAdventureState())).length > 5);
  }
});

test("Layard weiß nichts, was er 1996 im Mandatsgebiet nicht wissen kann", () => {
  const s = newAdventureState();
  const all = [
    ...INTRO,
    ...PREMISE,
    ...Object.values(ROOMS).flatMap((r) => [
      ...r.desc(s),
      ...r.cut,
      ...Object.values(r.things).map((t) => (typeof t.look === "string" ? t.look : t.look(s))),
    ]),
    ...Object.values(ITEMS).map((i) => (typeof i.look === "string" ? i.look : i.look(s))),
  ].join(" ");
  assert.doesNotMatch(
    all,
    /smartphone|internet|wlan|laptop|handy|\bapp\b|qr-code|\bEU\b|\beuro\b|20[0-9]{2}\b|hitler|stalin/i,
  );
});

test("ein angefangener Tag geht weiter", () => {
  const s = newAdventureState();
  for (const l of TO_GATE) adventureCommand(s, l);
  assert.match(adventureStart(s).join(" "), /immer noch Dienstag/);
});

test("Tab kennt Befehle, Ausgänge und Dinge", () => {
  const s = newAdventureState();
  assert.equal(adventureComplete(s, "inv").newInput, "inventar ");
  assert.equal(adventureComplete(s, "geh r").newInput, "geh raus ");
  assert.equal(adventureComplete(s, "untersuche man").newInput, "untersuche mantel ");
  assert.deepEqual(adventureComplete(s, "xyz").matches, []);
});
