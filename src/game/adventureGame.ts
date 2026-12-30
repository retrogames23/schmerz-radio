/**
 * »EIN FREIER DIENSTAG« (adventure.bin) — Satzverständnis und Ablauf.
 * Orte und Texte stehen in adventureWorld.ts, dort auch die Regeln dafür,
 * was Layard wissen kann und was nicht.
 */
import {
  INTRO,
  ITEMS,
  PREMISE,
  ROOMS,
  type AdvState,
  type Dir,
  type ItemId,
  type RoomId,
} from "./adventureWorld";

export type { AdvState } from "./adventureWorld";

export interface AdvResult {
  /** Ausgabezeilen. */
  out: string[];
  /** Wenn true, endet das Programm und das Hauptterminal übernimmt. */
  quit?: boolean;
}

export function newAdventureState(): AdvState {
  return {
    room: "zimmer",
    inventory: new Set(),
    flags: new Set(),
    asking: null,
    steps: 0,
    talks: 0,
    shown: 0,
    finished: false,
  };
}

// ── Ausgabe ────────────────────────────────────────────────────

/** Absätze mit Leerzeile dazwischen. Umbrechen tut der Bildschirm. */
const print = (...paragraphs: string[]): string[] =>
  paragraphs.flatMap((p, i) => (i ? ["", p] : [p]));

const say = (...p: string[]): AdvResult => ({ out: print(...p) });

const describe = (s: AdvState): string[] => [
  `── ${ROOMS[s.room].title}`,
  "",
  ...print(...ROOMS[s.room].desc(s)),
];

const HELP: string[] = [
  "Das Programm versteht kurze Sätze. Zum Beispiel:",
  "",
  "SCHAU — noch einmal umsehen",
  "UNTERSUCHE MANTEL — genauer hinsehen",
  "GEH NORD, GEH RAUS, GEH ZUM MARKT — oder nur NORD",
  "NIMM, KAUF, LIES, ÖFFNE, BENUTZE — und dazu ein Ding",
  "GIB oder LEG — ein Ding jemandem geben oder irgendwohin legen",
  "REDE MIT NACHBAR, FRAG NACHBAR NACH BRIEF",
  "SETZ DICH, WARTE, HORCH, KLINGEL, SAG",
  "INVENTAR — was du bei dir hast",
  "VERWORFEN — was ich an dieser Stelle gestrichen habe",
  "NEU — von vorn anfangen",
  "BEENDEN — zurück zu CentralOS",
  "",
  "Punkte werden nicht vergeben. Ich wüsste nicht, wofür.",
];

// ── Satzverständnis ────────────────────────────────────────────

/** Klein, ohne Satzzeichen; »ü« und »ue« gelten als dasselbe. */
const fold = (t: string): string =>
  t
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/é/g, "e")
    .replace(/[^a-z0-9 ]+/g, " ")
    .trim();

const FILLER = new Set(
  "der die das den dem des ein eine einen einem einer mit nach zu zum zur im in ins am an auf aus unter bei beim von vom fuer ueber mich dich mir dir mal bitte und doch noch hin her es ihm ihr".split(
    " ",
  ),
);

const VERBS: Record<string, string> = {};
const verb = (name: string, words: string) => words.split(" ").forEach((w) => (VERBS[w] = name));
verb("schau", "schau schaue sieh umsehen look l untersuche untersuch betrachte x pruefe");
verb("lies", "lies lese lesen");
verb("geh", "geh gehe go laufe lauf betritt verlasse ueberquere");
verb("nimm", "nimm nehme take hol hole zieh ziehe pflueck");
verb("kauf", "kauf kaufe bestell bestelle bezahl bezahle zahl zahle");
verb("oeffne", "oeffne oeffnen aufmachen mach mache schliess schliesse schliesst");
verb("aus", "schalte schalt stell stelle dreh drehe");
verb("benutze", "benutze benutz benutzen use verwende");
verb("gib", "gib gebe ueberreiche fuetter fuettere wirf reich");
verb("zeig", "zeig zeige vorzeigen");
verb("leg", "leg lege steck stecke schieb schiebe klemm klemme falte");
verb("rede", "rede red sprich spreche frag frage gruess gruesse begruesse sprechen");
verb("sag", "sag sage antworte rufe ruf");
verb("setz", "setz setze sitz hinsetzen");
verb("warte", "warte wart warten z");
verb("horch", "horch horche hoer hoere lausche lausch");
verb("klingel", "klingel klingle klingeln klopf klopfe laeute");
verb("iss", "iss esse trink trinke koste");
verb("streichle", "streichle streichel streichele");
verb("bleib", "bleib bleibe bleiben");
verb("inventar", "inventar inv i");
verb("hilfe", "hilfe help");
verb("verworfen", "verworfen gestrichen verwerfe");
verb("report", "report melde meld abmelden");
verb("antrag", "antrag beantrage formular ausfuellen");
verb("danke", "danke danken bedanke");
verb("neu", "neu neustart");
verb("beenden", "beenden beende quit exit ende");

const DIRS: Record<string, Dir> = {
  n: "nord",
  nord: "nord",
  norden: "nord",
  s: "süd",
  sued: "süd",
  sueden: "süd",
  o: "ost",
  ost: "ost",
  osten: "ost",
  w: "west",
  west: "west",
  westen: "west",
  raus: "raus",
  hinaus: "raus",
  draussen: "raus",
  runter: "raus",
  unten: "raus",
  rein: "rein",
  hinein: "rein",
  hoch: "rein",
  oben: "rein",
};

const matches = (names: string[], word: string) =>
  names.some((n) => fold(n) === word || (word.length >= 4 && fold(n).startsWith(word)));

const itemsIn = (s: AdvState, words: string[]): ItemId[] =>
  words.flatMap((w) => [...s.inventory].filter((id) => matches(ITEMS[id].names, w)));

const thingsIn = (s: AdvState, words: string[]): string[] =>
  words.flatMap((w) =>
    Object.entries(ROOMS[s.room].things)
      .filter(([, t]) => matches(t.names, w))
      .map(([id]) => id),
  );

const PEOPLE = new Set([
  "nachbar",
  "verkaeufer",
  "beamter",
  "obstfrau",
  "pfoertner",
  "kellnerin",
  "schachspieler",
  "pferd",
  "leute",
  "frau",
]);

// ── Handlungen ─────────────────────────────────────────────────

function enter(s: AdvState, room: RoomId, lead: string[] = []): AdvResult {
  s.room = room;
  s.steps++;
  s.flags.delete("sitzt");
  return { out: [...(lead.length ? [...print(...lead), ""] : []), ...describe(s)] };
}

function go(s: AdvState, words: string[]): AdvResult {
  const { exits } = ROOMS[s.room];
  const named = (Object.entries(exits) as [Dir, RoomId][]).find(([, to]) =>
    words.some((w) => matches(ROOMS[to].names, w)),
  );
  const dir = words.map((w) => DIRS[w]).find(Boolean) ?? named?.[0];
  if (s.room === "gartenstrasse" && !dir && thingsIn(s, words).length) return ring(s, words);
  if (!dir) {
    return say(
      words.length
        ? "Dorthin führt von hier aus kein direkter Weg. Das ist kein Verbot, nur Geographie."
        : `Wohin? Von hier aus: ${Object.keys(exits).join(", ")}.`,
    );
  }
  const to = exits[dir];
  if (!to) return say(`Dort geht es nicht weiter. Von hier aus: ${Object.keys(exits).join(", ")}.`);
  if (s.room === "zimmer" && !s.flags.has("offen")) {
    if (!s.inventory.has("schluessel"))
      return say(
        "Die Tür ist abgeschlossen, von innen. Es kommt auch niemand, um sie freizugeben. Den Schlüssel musst du selbst irgendwo haben. Die meisten haben ihn im Mantel.",
      );
    s.flags.add("offen");
    return enter(s, to, [
      "Du schließt auf. Kein Summer, keine Freigabe. Der Schlüssel dreht sich, weil du ihn drehst.",
    ]);
  }
  if (s.room === "bruecke" && dir === "nord" && !s.flags.has("pferd"))
    return say("Das Pferd steht im Weg. Du sagst »Verzeihung«. Es ist nicht zuständig.");
  return enter(s, to);
}

function look(s: AdvState, words: string[]): AdvResult {
  if (!words.length) return { out: describe(s) };
  const item = itemsIn(s, words)[0];
  // Am Kiosk und am Markt liegen gleichnamige Dinge aus; das Eigene geht vor.
  const thing = item ? ITEMS[item] : ROOMS[s.room].things[thingsIn(s, words)[0]];
  if (!thing)
    return say(
      "Davon steht hier nichts. Entweder ist es nicht da, oder ich habe vergessen, es zu beschreiben. Beides kommt vor.",
    );
  return say(typeof thing.look === "string" ? thing.look : thing.look(s));
}

function wearCoat(s: AdvState): AdvResult {
  s.flags.add("mantel");
  for (const id of ["schluessel", "mark", "ausweis"] as const) s.inventory.add(id);
  return say(
    "Du ziehst den Mantel an. In den Taschen sind ein Schlüssel, ein Markstück und ein Ausweis.",
  );
}

function take(s: AdvState, words: string[]): AdvResult {
  if (!words.length)
    return say("Was möchtest du nehmen? Es wird nicht geprüft, ich muss es nur wissen.");
  if (
    s.room === "zimmer" &&
    !s.flags.has("mantel") &&
    (words.includes("alles") ||
      thingsIn(s, words).includes("mantel") ||
      ["schluessel", "mark", "ausweis"].some((i) =>
        words.some((w) => matches(ITEMS[i as ItemId].names, w)),
      ))
  )
    return wearCoat(s);
  if (itemsIn(s, words).length) return say("Das hast du schon bei dir.");
  const things = thingsIn(s, words);
  if (
    s.room === "treppenhaus" &&
    !s.flags.has("brief") &&
    (words.includes("alles") ||
      things.includes("briefkasten") ||
      words.some((w) => matches(ITEMS.brief.names, w)))
  ) {
    s.flags.add("brief");
    s.inventory.add("brief");
    return say(
      "Du nimmst den Umschlag heraus.",
      ITEMS.brief.look as string,
      "Zurückgeben könntest du ihn nur jemandem, der zuständig ist. Du könntest ihn auch einfach hinbringen.",
    );
  }
  if (things.includes("zeitungen")) return buy(s, words);
  if (things.includes("aepfel"))
    return say(
      s.flags.has("stand")
        ? "Einen hast du schon bekommen. Einen zweiten würde sie dir verkaufen. [Ich habe keinen Preis dafür gefunden.]"
        : "Du greifst nach einem Apfel, der Tisch kippt, der Apfel rollt davon. Die Obstfrau läuft ihm nach. »Das Bein!«, ruft sie. »Es ist immer das Bein!«",
    );
  if (things.some((t) => PEOPLE.has(t)))
    return say("Man nimmt hier keine Leute mit. Man fragt, ob sie mitkommen.");
  if (things.includes("stuhl")) return sit(s);
  if (things.length)
    return say("Das lässt du, wo es ist. Es gehört entweder jemandem oder hierher.");
  return say("Das findest du hier nicht.");
}

function buy(s: AdvState, words: string[]): AdvResult {
  if (s.room === "kiosk") {
    if (s.inventory.has("zeitung"))
      return say(
        "Eine Zeitung hast du. Mit zweien müsstest du dich entscheiden, welcher du glaubst.",
      );
    if (s.inventory.has("mark")) {
      s.inventory.delete("mark");
      s.inventory.add("zeitung").add("groschen");
      return say(
        "Du legst die Mark hin. Er gibt dir eine Zeitung und fünfzig Pfennig zurück. Er fragt nicht, wozu du sie brauchst. Du hattest dir schon etwas überlegt.",
      );
    }
    return say(
      s.inventory.has("groschen")
        ? "Du legst das Wechselgeld hin. »Die von heute haben Sie doch schon mitgenommen«, sagt er. Er merkt sich so etwas offenbar ohne Kartei."
        : "Du hast kein Geld bei dir. »Morgen steht eh etwas anderes drin«, sagt der Verkäufer.",
    );
  }
  if (s.room === "cafe") return drinkCoffee(s);
  if (s.room === "bahnhof")
    return say(
      "»Wohin?«, fragt der Beamte. Du wartest darauf, dass er es dir sagt. Er wartet auch.",
      "Nach einer Weile meinst du, du müsstest es dir noch überlegen. »Dann morgen«, sagt er, als wäre das eine Auskunft wie jede andere.",
    );
  if (s.room === "markt")
    return say(
      "»Heute verkauf ich nichts«, ruft die Obstfrau, »heute lauf ich!«" +
        (s.flags.has("stand")
          ? " Dann fällt ihr ein, dass der Tisch ja jetzt steht."
          : " Wieder rollt ein Apfel vom Tisch."),
    );
  void words;
  return say("Hier gibt es nichts zu kaufen. Das meiste hier ist einfach da.");
}

function sit(s: AdvState): AdvResult {
  if (s.room === "cafe") {
    if (s.flags.has("sitzt")) return say("Du sitzt schon.");
    s.flags.add("sitzt");
    return say(
      "Du setzt dich. Niemand ruft dich auf, und gerade deshalb bist du offenbar dran: Die Kellnerin kommt herüber.",
      "»Kaffee?«, fragt sie. »Oder erst mal gucken?«",
    );
  }
  if (s.room === "rathaus")
    return say(
      "Du setzt dich auf eine Bank und wartest. Nach einer Weile fragt der Pförtner, worauf. Du weißt es nicht. »Dann können Sie es auch draußen machen«, sagt er freundlich. »Da ist es wärmer.«",
    );
  if (s.room === "wiese")
    return say(
      "Du setzt dich ins Gras. Es ist feucht. Du bleibst trotzdem sitzen. [Zweite Etage, Aufgang 6.]",
    );
  if (s.room === "zimmer")
    return say(
      "Du setzt dich an den leeren Tisch. Nach einer Minute stehst du wieder auf. Er wird nicht voller davon.",
    );
  return say("Du bleibst lieber stehen. Es wäre aber gegangen.");
}

function drinkCoffee(s: AdvState): AdvResult {
  if (!s.flags.has("sitzt"))
    return say("»Setzen Sie sich doch«, sagt die Kellnerin. »Im Stehen schmeckt er nicht.«");
  if (s.flags.has("kaffee"))
    return say("Du nimmst noch einen Schluck. Er ist kalt geworden, während du nichts getan hast.");
  if (!s.inventory.has("groschen") && !s.inventory.has("mark")) {
    s.flags.add("kaffee");
    return say(
      "Du sagst, du hättest kein Geld. »Dann beim nächsten Mal«, sagt sie und stellt dir die Tasse hin. Sie schreibt es nicht auf. Du siehst genau hin. Sie schreibt es nicht auf.",
    );
  }
  // Die Mark bleibt für die Zeitung: Wer noch keine hat, bekommt den Kaffee geschenkt.
  s.flags.add("kaffee");
  if (s.inventory.delete("groschen"))
    return say(
      "Du bezahlst mit dem Wechselgeld und trinkst. Der Kaffee ist bitter und heiß und dann, im Nachhinein, gut. Du brauchst eine halbe Stunde dafür. Es entsteht kein Rückstand.",
    );
  return say(
    "»Auf eine Mark kann ich nicht herausgeben«, sagt sie. »Geht aufs Haus.« Du fragst, auf welches. Sie lacht.",
  );
}

function fixTable(s: AdvState, id: ItemId): AdvResult {
  if (s.flags.has("stand"))
    return say("Der Tisch steht schon gerade. Mehr als gerade braucht er nicht.");
  if (id !== "zeitung" && id !== "ausweis")
    return say(`${ITEMS[id].name}: Das hat nicht die richtige Form. Es müsste flach sein.`);
  s.flags.add("stand");
  s.inventory.delete(id);
  s.inventory.add("apfel");
  return say(
    id === "zeitung"
      ? "Du faltest die Zeitung dreimal und schiebst sie unter das Bein. Der Tisch steht. Seite eins trägt jetzt etwas."
      : "Du schiebst den Ausweis unter das Bein. Er hat genau die richtige Dicke. Jahrelang hast du ihn getragen. Jetzt trägt er etwas.",
    "Die Obstfrau rüttelt am Tisch, erst vorsichtig, dann mit Schwung. »Na also«, sagt sie und drückt dir einen Apfel in die Hand. Du fragst, wo du quittieren sollst. »Reinbeißen«, sagt sie.",
  );
}

function feedHorse(s: AdvState, id: ItemId): AdvResult {
  if (s.flags.has("pferd")) return say("Das Pferd ist satt und schaut aufs Wasser.");
  if (id === "ausweis") {
    s.shown++;
    return say(
      "Das Pferd riecht am Ausweis, leckt darüber und bleibt stehen. Das Foto ist jetzt etwas unschärfer.",
    );
  }
  if (id === "zeitung")
    return say("Das Pferd frisst den Wetterbericht und lässt den Rest. Es bleibt stehen.");
  if (id !== "apfel")
    return say("Das Pferd sieht erst den Gegenstand an und dann dich. Es bleibt stehen.");
  s.inventory.delete("apfel");
  s.flags.add("pferd");
  return say(
    "Du hältst ihm den Apfel auf der flachen Hand hin. Es nimmt ihn mit einer Vorsicht, die man ihm nicht zugetraut hätte, und trottet kauend ans Ufer.",
    "[Woher ich das mit der flachen Hand weiß, kann ich nicht belegen.]",
  );
}

function showPass(s: AdvState): AdvResult {
  s.shown++;
  const lines: Partial<Record<RoomId, string>> = {
    treppenhaus:
      "Der Nachbar sieht sich das Foto an. »Da waren Sie müde«, sagt er und gibt ihn dir zurück.",
    kiosk: "»Hab ich schon gelesen«, sagt der Verkäufer.",
    bahnhof: "»Den brauch ich nicht«, sagt der Beamte. »Ich brauch nur einen Ort.«",
    markt:
      "Die Obstfrau hat keine Hand frei. »Legen Sie's irgendwohin!«, ruft sie und läuft einem Apfel nach.",
    rathaus:
      "Der Pförtner setzt die Brille auf. »Schönes Papier«, sagt er. Mehr fällt ihm dazu nicht ein.",
    cafe: "»Und was trinkt der Herr auf dem Foto?«, fragt die Kellnerin.",
    bruecke: "Das Pferd liest nicht.",
    gartenstrasse: "Du hältst den Ausweis über das Tor. Eine Hecke bewegt sich im Wind.",
  };
  return say(
    lines[s.room] ??
      "Du zeigst den Ausweis vor. Es ist niemand da, der ihn sehen will. Du steckst ihn wieder ein, an dieselbe Stelle.",
  );
}

function give(s: AdvState, words: string[]): AdvResult {
  const id = itemsIn(s, words)[0];
  if (!id) return say("Das hast du nicht bei dir.");
  const to = thingsIn(s, words).filter(
    (t) => !matches(ROOMS[s.room].things[t].names, fold(ITEMS[id].names[0])),
  );
  if (
    s.room === "markt" &&
    to.some((t) => t === "stand" || t === "obstfrau") &&
    (id === "zeitung" || id === "ausweis")
  )
    return fixTable(s, id);
  if (s.room === "bruecke") return feedHorse(s, id);
  if (s.room === "kiosk" && id === "mark") return buy(s, words);
  if (s.room === "cafe" && (id === "groschen" || id === "mark")) return drinkCoffee(s);
  if (id === "ausweis") return showPass(s);
  if (id === "brief") {
    if (s.room === "gartenstrasse") return say("An welchem Tor? Auf dem Umschlag steht, welches.");
    if (s.room === "rathaus")
      return say(
        "Der Pförtner hält den Brief gegen das Licht. »Ich könnte ihn in die Ablage tun«, sagt er. »Oder Sie bringen ihn hin.« Er klingt, als wäre das eine Fangfrage.",
      );
    return say("Der Brief ist für jemand anderen. In der Gartenstraße, jenseits des Flusses.");
  }
  return say("Dafür findet sich hier gerade niemand.");
}

function applyItem(s: AdvState, words: string[]): AdvResult {
  const id = itemsIn(s, words)[0];
  const things = thingsIn(s, words);
  if (s.room === "zimmer" && things.includes("radio")) return radio(s);
  if (s.room === "zimmer" && things.includes("fenster")) return open(s, words);
  if (id === "schluessel")
    return s.room === "zimmer"
      ? go(s, ["raus"])
      : say(
          "Hier ist nichts abgeschlossen. Du behältst den Schlüssel in der Hand, das hilft ein wenig.",
        );
  if (s.room === "markt" && id && things.length) return fixTable(s, id);
  if (s.room === "bruecke" && id) return feedHorse(s, id);
  if (id === "ausweis") return showPass(s);
  if (id === "zeitung" || id === "brief") return look(s, words);
  if (id === "apfel") return eat(s, words);
  if (id) return give(s, words);
  if (things.includes("stuhl") || things.includes("baenke")) return sit(s);
  return say(things.length ? "Wie genau, müsstest du dazusagen." : "Das hast du nicht bei dir.");
}

function open(s: AdvState, words: string[]): AdvResult {
  const things = thingsIn(s, words);
  if (s.room === "zimmer") {
    if (things.includes("radio")) return radio(s);
    if (things.includes("fenster")) {
      if (s.flags.delete("fenster"))
        return say("Du schließt das Fenster. Draußen geht es ohne dich weiter, aber leiser.");
      s.flags.add("fenster");
      return say(
        "Du öffnest das Fenster. Luft kommt herein, ohne Filter und ohne Ansage. Unten sagt jemand »Guten Morgen«, und jemand anderes sagt es zurück.",
      );
    }
    if (things.includes("tuer") || words.some((w) => matches(ITEMS.schluessel.names, w)))
      return go(s, ["raus"]);
  }
  if (s.room === "treppenhaus" && things.includes("briefkasten"))
    return s.flags.has("brief") ? look(s, words) : take(s, words);
  if (itemsIn(s, words).includes("brief"))
    return say("Er ist nicht an dich. Dafür gibt es hier keinen Paragraphen. Es ist nur so.");
  if (s.room === "gartenstrasse") return ring(s, words);
  if (words.includes("tuer") && ROOMS[s.room].exits.raus) return go(s, ["raus"]);
  return say("Das lässt sich nicht öffnen, oder es steht schon offen. Hier ist beides häufig.");
}

function radio(s: AdvState): AdvResult {
  if (s.flags.delete("radioAus"))
    return say("Du schaltest es wieder ein. Es macht weiter, ohne beleidigt zu sein.");
  s.flags.add("radioAus");
  return say(
    "Du schaltest das Radio aus. Es ist aus. Du wartest drei Minuten. Es ruft niemand an.",
  );
}

function eat(s: AdvState, words: string[]): AdvResult {
  if (s.room === "cafe") return drinkCoffee(s);
  if (itemsIn(s, words).includes("apfel"))
    return say(
      "Du hebst den Apfel zum Mund. Dann denkst du, dass sich vielleicht noch jemand darüber freut, und steckst ihn wieder ein. [Beim ersten Testlauf habe ich ihn gegessen. Danach kam ich nicht mehr über den Fluss.]",
    );
  return say(
    "Du hast nichts dabei, und eine Ausgabe gibt es nicht. Man isst hier, wenn man Hunger hat. Ich habe das zweimal nachgelesen.",
  );
}

const LETTER_WORDS = ["brief", "johanna", "ried", "gartenstrasse", "adresse", "weg", "umschlag"];

function talk(s: AdvState, words: string[]): AdvResult {
  const who =
    thingsIn(s, words).find((t) => PEOPLE.has(t)) ??
    Object.keys(ROOMS[s.room].things).find((t) => PEOPLE.has(t));
  if (!who) return say("Hier ist gerade niemand. Du sagst trotzdem etwas, leise. Es hallt nicht.");
  s.talks++;
  const letter = words.some((w) => LETTER_WORDS.includes(w));
  switch (who) {
    case "nachbar":
      if (letter)
        return say(
          "»Gartenstraße? Über den Markt und dann über den Fluss«, sagt der Nachbar. »Grüßen Sie, wen immer Sie treffen.«",
        );
      return say(
        "»Morgen«, sagt er. »Ich wollte gerade bei Ihnen klopfen.« Du fragst, was vorgefallen sei. »Nichts«, sagt er. »Deswegen ja.«",
        "[Er klopft an die Tür. Nicht an die Wand. Darauf habe ich Wert gelegt.]",
      );
    case "verkaeufer":
      if (letter)
        return say(
          "»Einen Stadtplan hab ich nicht«, sagt er. »Fragen Sie im Café. Die weiß, wo alle wohnen, und erzählt es nur, wenn man nett ist.«",
        );
      return say(
        "Du fragst, welche Zeitung stimmt. Er überlegt ernsthaft. »Die von gestern«, sagt er. »Da weiß man inzwischen, was falsch war.«",
      );
    case "beamter":
      if (letter)
        return say("»Gartenstraße? Da fährt nichts hin«, sagt der Beamte. »Da geht man.«");
      return say(
        "Du fragst, ob man für die Fahrt einen Grund brauche. Er denkt nach. »Hilft vielleicht«, sagt er. »Gegen die Langeweile unterwegs.«",
      );
    case "obstfrau":
      if (letter)
        return say(
          "»Ried? Die kauft hier ihre Birnen. Dabei hat sie einen Baum«, sagt die Obstfrau. »Über die Brücke. Wenn der Gaul Sie lässt.«",
        );
      return say(
        s.flags.has("stand")
          ? "»Steht!«, sagt sie und klopft auf den Tisch. »Zwölf Jahre hab ich mir vorgenommen, das zu machen. Man muss nur jemanden haben, der nicht fragt, wessen Aufgabe es ist.«"
          : "»Das Bein ist zu kurz«, sagt sie und fängt im Reden einen Apfel. »Da müsste man was drunterlegen. Was Flaches. Aber wer hat schon was Flaches dabei?«",
      );
    case "pfoertner":
      if (letter)
        return say(
          "»Da gibt es ein Verzeichnis«, sagt der Pförtner und zeigt auf ein Regal. »Sie können es beantragen, dienstags ist allerdings zu. Oder Sie fragen jemanden, der in der Stadt wohnt.« Er wartet. »Mich zum Beispiel. Über die Brücke, dann über die Wiese.«",
        );
      return say(
        "Du fragst, wer hier zuständig sei. »Für was?«, fragt er. Du sagst: allgemein. »Alle vier Jahre wird nachgefragt«, sagt er. »Dazwischen beschweren sich die Leute. Das funktioniert so mittel.«",
        "[Vier Jahre wegen der vier Mächte. Irgendeine Zahl musste ich nehmen.]",
      );
    case "schachspieler":
      return say("»Nicht helfen«, sagt er. »Wir haben es gleich.«");
    case "kellnerin":
      if (!s.flags.has("sitzt"))
        return say("»Setzen Sie sich erst mal«, sagt sie. »Dann reden wir.«");
      if (letter)
        return say(
          "»Johanna? Blaues Tor, gleich hinter der Wiese«, sagt die Kellnerin. »Auf der Brücke steht meistens das Pferd. Es gehört niemandem. Mit einem Apfel kommen Sie vorbei.«",
        );
      return say(
        "Du fragst, worauf die Leute hier warten. Sie sieht sich um. »Ich glaube, die sind schon da«, sagt sie.",
      );
    case "pferd":
      return say("Du erklärst dem Pferd die Lage. Es hört besser zu als die meisten Schalter.");
    case "leute":
      return say(
        "Du fragst eine Frau, wohin sie geht. »Weiß ich noch nicht«, sagt sie, und es klingt nicht wie ein Versäumnis.",
      );
  }
  return say("Es ergibt sich kein Gespräch.");
}

function ring(s: AdvState, words: string[]): AdvResult {
  if (s.room === "treppenhaus")
    return say(
      "Du klopfst an die Tür mit dem leeren Schild. Eine Kinderstimme sagt: »Wir haben noch keins gemalt!«",
    );
  if (s.room !== "gartenstrasse")
    return say("Hier gibt es nichts, woran du klopfen müsstest. Es ist überall offen.");
  const gate = thingsIn(s, words).find((t) => t !== "hecken");
  if (!gate) return say("Welches Tor? Das grüne, das weiße oder das blaue?");
  if (gate === "gruenes")
    return say(
      "Ein Mann mit Farbe im Haar öffnet. »Ried? Nein. Aber fassen Sie das Tor nicht an, es ist frisch.« Du hast es schon angefasst. Ihr seht beide deine Hand an.",
    );
  if (gate === "weisses")
    return say(
      "Der Hund bellt dreimal und legt sich hin. Eine Frau ruft aus dem Fenster: »Er tut nichts! Er kann auch nichts!« Nach nebenan schickt sie dich trotzdem nicht. Vielleicht müsstest du nachlesen, wohin du willst.",
    );
  if (s.flags.has("abgegeben")) {
    s.asking = "name";
    return enter(s, "garten", [
      "Das Tor steht noch offen. Sie hat offenbar damit gerechnet. »Also noch einmal«, sagt sie. »Wer sind Sie?«",
    ]);
  }
  if (!s.inventory.has("brief"))
    return say(
      "Eine Frau öffnet und sieht dich freundlich an. »Ja?«",
      "Du hast nichts in der Hand, und es fällt dir kein Anliegen ein. Ihr wünscht euch beide einen guten Tag. [Ohne Brief geht es hier nicht weiter. Es ging mir selbst so. Im Treppenhaus müsste einer sein.]",
    );
  s.inventory.delete("brief");
  s.flags.add("abgegeben");
  s.asking = "name";
  s.room = "garten";
  s.steps++;
  s.talks++;
  return {
    out: [
      "── Ein Garten",
      "",
      ...print(
        "Das Tor war gar nicht zu. Unter einem Birnbaum stehen ein Tisch und zwei Stühle. Eine Frau mit Erde an den Händen kommt dir entgegen, und du hältst ihr den Brief hin, bevor sie fragen kann.",
        "Sie liest ihn im Stehen. Dann lacht sie, kurz, und steckt ihn in die Schürze.",
        "»Und wer sind Sie?«, fragt sie.",
      ),
    ],
  };
}

function answerName(s: AdvState, raw: string, v: string | undefined, words: string[]): AdvResult {
  const pass = itemsIn(s, words).includes("ausweis");
  if (pass || /\d/.test(raw)) {
    if (pass) s.shown++;
    return say("»Das ist eine Nummer«, sagt sie freundlich. »Ich meinte Sie.«");
  }
  if (
    v === "beenden" ||
    v === "hilfe" ||
    v === "neu" ||
    v === "verworfen" ||
    v === "schau" ||
    v === "inventar"
  )
    return perform(s, v, words, raw);
  if (v === "geh") {
    s.asking = null;
    return enter(s, "gartenstrasse", [
      "Du murmelst etwas von einem Irrtum und gehst. Am Tor bleibst du stehen. Der Brief ist abgegeben, der Vorgang wäre damit geschlossen. »Sie können auch wieder hereinkommen«, ruft sie.",
    ]);
  }
  const name = raw
    .replace(/^\s*(sag|sage|antworte|ich bin|ich hei(ß|ss)e|mein name ist)\s+/i, "")
    .replace(/[»«"„“.!]/g, "")
    .trim();
  if (!name || (v && v !== "sag" && v !== "rede"))
    return say("Sie wartet. Sie scheint wirklich nur deinen Namen wissen zu wollen.");
  s.asking = "bleiben";
  const shown = (name[0].toUpperCase() + name.slice(1)).slice(0, 40);
  return say(
    `»${shown}«, wiederholt sie, als wollte sie hören, wie es klingt.` +
      (/layard|worag/i.test(name)
        ? " [Ich wollte hier einen anderen Namen vorgeben. Es ist mir keiner eingefallen, der so lange wach war.]"
        : ""),
    "Du fragst, was in dem Brief stand. Du hättest nicht fragen müssen. Sie hätte es nicht sagen müssen.",
    "»Da steht: Wer dir das hier bringt, der ist den ganzen Weg gelaufen. Gib ihm etwas zu essen.«",
    "Sie zieht den dritten Stuhl an den Tisch. Du kannst BLEIBEN oder GEHEN. Es wird beides nicht vermerkt.",
  );
}

function ending(s: AdvState, stay: boolean): AdvResult {
  s.finished = true;
  const story = stay
    ? [
        "Du bleibst. Es gibt Brot, Butter und Eier. Jemand aus dem Haus mit dem grünen Tor kommt dazu, dann die Frau mit dem Hund. Niemand eröffnet das Gespräch, es hat einfach angefangen.",
        "Irgendwann fragt Johanna Ried, was du machst. Dir fällt zuerst eine Abteilung ein. Dann, nach einer Pause, ein Verb.",
        "»Und worüber?«, fragt sie.",
        "[Hier höre ich auf. Ich weiß, wie ein solcher Abend beginnt. Wie er endet, wenn ihn niemand beendet, habe ich in keiner Quelle gefunden.]",
      ]
    : [
        "Du bedankst dich und gehst. Sie gibt dir ein Stück Brot mit, eingewickelt in Zeitungspapier. Auf der Brücke lässt dich das Pferd vorbei, als kennte es dich.",
        "In der Kastanienstraße gehen die Lichter an, in jedem Fenster zu einer anderen Zeit. Oben schließt du die Tür hinter dir. Du schließt sie nicht ab.",
        "Auf dem Tisch liegt immer noch nichts. Du legst das Brot darauf.",
        "[Ich hatte hier zuerst einen Bescheid liegen lassen. Aus Gewohnheit. Es ist besser so.]",
      ];
  const row = (k: string, n: number | string) => `  ${k.padEnd(28, ".")} ${n}`;
  return {
    out: [
      ...print(...story),
      "",
      "── AUSWERTUNG (aus Gewohnheit)",
      row("Wege", s.steps),
      row("Gespräche", s.talks),
      row("Erlaubnis eingeholt", 0),
      row("Ausweis vorgezeigt", s.shown),
      row("  davon erforderlich", 0),
      row("Stille gehört", s.flags.has("stille") ? "ja" : "nein"),
      "",
      "ENDE. Der Mittwoch ist nicht programmiert.",
      ">> ADVENTURE.BIN beendet. Zurück zu CentralOS.",
    ],
    quit: true,
  };
}

function listen(s: AdvState): AdvResult {
  if (s.room === "wiese") {
    s.flags.add("stille");
    return say(
      "Du bleibst stehen und hörst hin. Kein Brummen. Du wartest auf das Brummen dahinter. Auch das ist nicht da.",
      "[An dieser Stelle fehlt ein Satz. Er müsste anfangen mit »Stille ist«. Ich habe die Zeile frei gelassen, das Programm springt darüber hinweg.]",
    );
  }
  if (s.room === "zimmer")
    return say(
      s.flags.has("radioAus")
        ? "Die Uhr. Ein Rohr. Unten eine Tür. Alles einzeln."
        : "Das Radio spielt leise. Darunter ist nichts versteckt, du hast nachgehört.",
    );
  if (s.room === "bruecke") return say("Wasser, Holz, ein Pferd, das atmet.");
  return say("Schritte, Stimmen, irgendwo ein Lachen, das nicht gedämpft wird. Keine Durchsage.");
}

function perform(s: AdvState, v: string, words: string[], raw: string): AdvResult {
  switch (v) {
    case "hilfe":
      return { out: HELP };
    case "neu":
      Object.assign(s, newAdventureState());
      return { out: adventureStart(s) };
    case "beenden":
      return {
        out: [
          ">> Der Dienstag bleibt stehen, solange der Rechner läuft.",
          ">> ADVENTURE.BIN beendet. Zurück zu CentralOS.",
        ],
        quit: true,
      };
    case "schau":
    case "lies":
      return look(s, words);
    case "inventar":
      return s.inventory.size
        ? { out: ["Du hast bei dir:", ...[...s.inventory].map((id) => `  - ${ITEMS[id].name}`)] }
        : say("Du hast nichts bei dir. Du bist gerade erst aufgestanden.");
    case "verworfen": {
      const [idea, why] = ROOMS[s.room].cut;
      return { out: ["── Gestrichene Fassung", "", ...print(idea, `[${why}]`)] };
    }
    case "geh":
      return go(s, words);
    case "nimm":
      return take(s, words);
    case "kauf":
      return buy(s, words);
    case "oeffne":
    case "aus":
      return open(s, words);
    case "benutze":
      return applyItem(s, words);
    case "gib":
      return give(s, words);
    case "zeig":
      return itemsIn(s, words).includes("ausweis") ? showPass(s) : give(s, words);
    case "leg": {
      const id = itemsIn(s, words)[0];
      if (!id) return say("Das hast du nicht bei dir.");
      if (s.room === "markt") return fixTable(s, id);
      return say("Du behältst es lieber. Man weiß nicht, ob es hier eine Fundstelle gibt.");
    }
    case "rede":
      return talk(s, words);
    case "sag":
      return s.room === "bruecke" || Object.keys(ROOMS[s.room].things).some((t) => PEOPLE.has(t))
        ? talk(s, words)
        : say("Du sagst es laut. Es hallt nicht, und niemand nimmt es auf.");
    case "danke":
      return say("Du bedankst dich. Es wird angenommen, ohne Durchschlag.");
    case "setz":
      return sit(s);
    case "warte":
      return say(
        "Du wartest. Nichts wird aufgerufen. Nach einer Weile merkst du, dass das Warten hier keine Tätigkeit ist.",
      );
    case "horch":
      return listen(s);
    case "klingel":
      return ring(s, words);
    case "iss":
      return eat(s, words);
    case "streichle":
      return s.room === "bruecke"
        ? say(
            "Das Pferd ist wärmer, als du gedacht hast." +
              (s.flags.has("pferd") ? "" : " Es bleibt trotzdem stehen."),
          )
        : say("Hier ist kein Tier. Bei den übrigen Anwesenden fragt man vorher.");
    case "report":
      return say(
        "Du meldest dich ab. Es ist niemand da, der es aufnimmt.",
        "[Ich habe den Befehl eingebaut, weil ich ihn beim Testen selbst dreimal getippt habe.]",
      );
    case "antrag":
      return say(
        "Ein Formular gibt es nicht.",
        "[Ich hatte eines entworfen, für alle Fälle. Es hatte ein einziges Feld. Dann wusste ich nicht, wie das Feld heißen soll.]",
      );
    case "bleib":
      return say("Du bleibst. Das kannst du hier überall, solange du willst.");
  }
  return say(`Mit »${raw.trim()}« kann das Programm nichts anfangen.`);
}

/** Eingabe verarbeiten. Verändert den Zustand und liefert die Ausgabe. */
export function adventureCommand(s: AdvState, raw: string): AdvResult {
  const all = fold(raw).split(" ").filter(Boolean);
  if (!all.length) return { out: [] };
  const [head, ...rest] = all;
  const words = rest.filter((w) => !FILLER.has(w));
  let v: string | undefined = Object.hasOwn(VERBS, head) ? VERBS[head] : undefined;
  if (raw.trim() === "?") v = "hilfe";
  // »nord« allein genügt; »geh« darf entfallen.
  if (!v && all.length === 1 && Object.hasOwn(DIRS, head))
    return s.asking ? answerAsked(s, raw, "geh", [head]) : go(s, [head]);
  if (s.asking) return answerAsked(s, raw, v, words);
  // »zum Bahnhof«, »ins Café« — auch das ist eine Richtung.
  if (!v && ["zum", "zur", "ins", "in", "nach"].includes(head)) return go(s, words);
  if (!v)
    return say(
      `Das Wort »${raw.trim().split(/\s+/)[0]}« kennt das Programm nicht. Das liegt am Programm. Mit »hilfe« siehst du, was es versteht.`,
    );
  // »mach das Radio aus«, »zieh den Mantel an«, »schau dich um«
  if (v === "schau" && words.every((w) => w === "um")) return look(s, []);
  return perform(s, v, words, raw);
}

function answerAsked(s: AdvState, raw: string, v: string | undefined, words: string[]): AdvResult {
  if (s.asking === "name") return answerName(s, raw, v, words);
  const text = fold(raw);
  if (v === "bleib" || v === "setz" || v === "iss" || /\b(bleiben|ja|gern|gerne)\b/.test(text))
    return ending(s, true);
  if (v === "geh" || /\b(gehen|nein)\b/.test(text)) return ending(s, false);
  if (
    v === "beenden" ||
    v === "hilfe" ||
    v === "neu" ||
    v === "verworfen" ||
    v === "schau" ||
    v === "inventar"
  )
    return perform(s, v, words, raw);
  return say("Der Stuhl steht da. Du kannst BLEIBEN oder GEHEN.");
}

/** Text beim Start. Ein angefangener Dienstag geht dort weiter, wo er stand. */
export function adventureStart(s: AdvState): string[] {
  if (s.steps || s.flags.size)
    return [
      ...INTRO,
      "",
      "Es ist immer noch Dienstag. (»neu« fängt von vorn an.)",
      "",
      ...describe(s),
      ...(s.asking === "name"
        ? ["", "»Und wer sind Sie?«"]
        : s.asking
          ? ["", "Du kannst BLEIBEN oder GEHEN."]
          : []),
    ];
  return [
    ...INTRO,
    "",
    ...print(...PREMISE),
    "",
    ...describe(s),
    "",
    "(»hilfe« erklärt, was das Programm versteht.)",
  ];
}

// ── Tab-Vervollständigung ──────────────────────────────────────

const ADV_COMMANDS = [
  "schau",
  "untersuche",
  "geh",
  "nimm",
  "kauf",
  "lies",
  "öffne",
  "benutze",
  "gib",
  "leg",
  "rede",
  "frag",
  "sag",
  "setz",
  "warte",
  "horch",
  "klingel",
  "bleib",
  "inventar",
  "verworfen",
  "hilfe",
  "neu",
  "beenden",
];

export interface AdvCompleteResult {
  newInput: string;
  matches: string[];
}

function commonPrefix(list: string[]): string {
  let p = list[0] ?? "";
  for (const t of list) while (!t.startsWith(p)) p = p.slice(0, -1);
  return p;
}

export function adventureComplete(s: AdvState, input: string): AdvCompleteResult {
  const tokens = input.split(/\s+/);
  const last = (tokens.at(-1) ?? "").toLowerCase();
  const head = VERBS[fold(tokens[0] ?? "")];
  const pool =
    tokens.length <= 1
      ? ADV_COMMANDS
      : head === "geh"
        ? Object.keys(ROOMS[s.room].exits)
        : [
            ...Object.values(ROOMS[s.room].things).map((t) => t.names[0]),
            ...[...s.inventory].map((id) => ITEMS[id].names[0]),
          ];
  const hits = [...new Set(pool)].filter(
    (c) => c.startsWith(last) || fold(c).startsWith(fold(last) || " "),
  );
  if (!hits.length) return { newInput: input, matches: [] };
  const done = hits.length === 1 ? `${hits[0]} ` : commonPrefix(hits);
  return {
    newInput: [...tokens.slice(0, -1), done.length >= last.length ? done : last].join(" "),
    matches: hits,
  };
}
