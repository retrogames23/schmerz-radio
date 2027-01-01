/**
 * »EIN FREIER DIENSTAG« — Orte und Texte des Textadventures, das Layard im
 * August 1996 in vierzehn Nachtschichten geschrieben hat.
 *
 * Regeln für Änderungen (siehe LORE.md):
 * - Layard kennt unsere Welt nicht. Er überlegt sich aus seiner heraus, was
 *   geworden wäre, wenn das Provisorium 1949 geendet hätte. Internet,
 *   tragbare Telefone oder die Namen unserer Orte kann er nicht kennen.
 * - Was er für selbstverständlich hält, bleibt: Wankelmotoren, Rohrpost,
 *   Bildröhren. Daran merkt er nicht, dass es auch anders ginge.
 * - Unter `cut` steht, was er als unglaubwürdig gestrichen hat. Das ist fast
 *   immer genau das, was bei uns eingetroffen ist. Der Text zwinkert nie.
 * - [Eckige Klammern] sind Layards eigene Anmerkungen im Programm.
 */

export type RoomId =
  | "zimmer"
  | "treppenhaus"
  | "strasse"
  | "kiosk"
  | "bahnhof"
  | "markt"
  | "rathaus"
  | "cafe"
  | "bruecke"
  | "wiese"
  | "gartenstrasse"
  | "garten";

export type ItemId = "schluessel" | "mark" | "ausweis" | "brief" | "zeitung" | "groschen" | "apfel";
export type Dir = "nord" | "süd" | "ost" | "west" | "raus" | "rein";

export interface AdvState {
  room: RoomId;
  inventory: Set<ItemId>;
  flags: Set<string>;
  /** Die Frau im Garten wartet auf einen Namen bzw. auf Bleiben oder Gehen. */
  asking: null | "name" | "bleiben";
  steps: number;
  talks: number;
  /** Wie oft der Ausweis vorgezeigt wurde. Nötig ist es nie. */
  shown: number;
  finished: boolean;
}

export interface Thing {
  names: string[];
  look: string | ((s: AdvState) => string);
}

export interface Room {
  title: string;
  /** Wörter, mit denen man den Ort als Ziel nennen kann. */
  names: string[];
  desc: (s: AdvState) => string[];
  exits: Partial<Record<Dir, RoomId>>;
  things: Record<string, Thing>;
  cut: string[];
}

export const ITEMS: Record<ItemId, Thing & { name: string }> = {
  schluessel: {
    name: "Schlüssel",
    names: ["schlüssel", "türschlüssel"],
    look: "Messing, ohne Anhänger. Es steht keine Nummer darauf. Wer ihn findet, weiß nicht, wohin er gehört, und das scheint niemanden zu beunruhigen.",
  },
  mark: {
    name: "Markstück",
    names: ["markstück", "mark", "münze", "geld"],
    look: "Eine Mark. Kein Zuteilungsschein dabei, kein Vermerk, wofür sie gedacht ist. Man muss es selbst entscheiden, jedes Mal.",
  },
  ausweis: {
    name: "Ausweis",
    names: ["ausweis", "bewohnerausweis", "papiere"],
    look: "Dein Ausweis, mit Foto und Nummer. [Es gibt ihn hier eigentlich nicht. Ich habe ihn dir trotzdem in den Mantel gesteckt. Ohne kam ich beim Testen nicht aus dem Haus.]",
  },
  brief: {
    name: "Brief",
    names: ["brief", "umschlag", "post"],
    look: "Ein hellblauer Umschlag, von Hand beschriftet: »Johanna Ried, Gartenstraße, das Haus mit dem blauen Tor«. Kein Sektor, kein Quadrant, keine Etage. Er lag im falschen Kasten. Jemand hat sich darauf verlassen, dass so eine Adresse genügt.",
  },
  zeitung: {
    name: "Zeitung",
    names: ["zeitung", "blatt"],
    look: "Dienstag, 14. Mai 1996. Die Regierung hat etwas beschlossen, die eine Hälfte des Landes ist dagegen, und das steht einfach da, auf Seite eins, neben dem Wetter. Auf Seite vier berichtigt die Zeitung einen Fehler von gestern. [Diese Berichtigung ist das Kühnste im ganzen Programm.]",
  },
  groschen: {
    name: "Wechselgeld",
    names: ["wechselgeld", "groschen", "pfennig", "pfennige", "kleingeld"],
    look: "Fünfzig Pfennig in kleinen Münzen. Übrig geblieben. Du musst sie nicht zurückmelden.",
  },
  apfel: {
    name: "Apfel",
    names: ["apfel", "obst"],
    look: "Ein Apfel mit einer Druckstelle und einem Blatt am Stiel. Er riecht. [Einen echten hatte ich zuletzt 1991 in der Hand. Ich habe aus dem Gedächtnis gearbeitet.]",
  },
};

export const ROOMS: Record<RoomId, Room> = {
  zimmer: {
    title: "Ein Zimmer in der Kastanienstraße",
    names: ["zimmer", "wohnung", "zuhause"],
    desc: (s) => [
      "Ein Bett, ein Tisch, ein Fenster, das sich öffnen lässt. Auf dem Fensterbrett steht ein Radio. " +
        (s.flags.has("mantel")
          ? "Der Haken neben der Tür ist leer."
          : "Am Haken neben der Tür hängt ein Mantel."),
      "Auf dem Tisch liegt nichts. Kein Bescheid, kein Termin. [Ich habe den Tisch dreimal beschrieben und jedes Mal etwas daraufgelegt. Dann habe ich es wieder weggenommen.]",
      "RAUS geht es ins Treppenhaus.",
    ],
    exits: { raus: "treppenhaus" },
    things: {
      bett: {
        names: ["bett", "decke"],
        look: "Noch warm. Du könntest dich wieder hinlegen. Das Programm hätte nichts dagegen, ich nur keinen Text dafür.",
      },
      tisch: { names: ["tisch"], look: "Leer. Du siehst noch einmal nach. Leer." },
      fenster: {
        names: ["fenster", "scheibe"],
        look: (s) =>
          s.flags.has("fenster")
            ? "Das Fenster steht offen. Der Vorhang bewegt sich, und es gibt keinen Zuständigen dafür."
            : "Glas, dahinter Kastanien und ein Stück Himmel. Der Griff ist auf deiner Seite.",
      },
      radio: {
        names: ["radio", "gerät", "empfänger"],
        look: (s) =>
          s.flags.has("radioAus")
            ? "Das Radio ist aus. Es sieht genauso aus wie vorher."
            : "Ein kleines Radio. Es spielt leise Musik, auf 104,6. Dort ist hier nur Musik. Vorn sitzt ein Schalter, mit dem man es ausmachen kann.",
      },
      mantel: {
        names: ["mantel", "haken", "jacke", "taschen", "tasche"],
        look: (s) =>
          s.flags.has("mantel")
            ? "Du hast ihn an. Er passt, als hätte ihn jemand für dich ausgesucht. Vermutlich du."
            : "Ein grauer Mantel. In den Taschen: ein Schlüssel, ein Markstück, ein Ausweis. Am einfachsten nimmst du gleich den ganzen Mantel.",
      },
      tuer: {
        names: ["tür", "wohnungstür", "schloss"],
        look: "Eine Tür mit einem Schloss. Abgeschlossen ist sie von innen. Das musst du selbst gewesen sein.",
      },
      uhr: {
        names: ["uhr", "wecker"],
        look: "Zwanzig nach neun. Sie teilt es mit, mehr will sie nicht.",
      },
    },
    cut: [
      "Ein Telefon, das man in der Manteltasche mit sich trägt.",
      "Gestrichen. Eine Nummer gehört zu einer Wand. Wer unterwegs angerufen wird, müsste als Erstes sagen, wo er ist, und davon hätte doch niemand etwas. Außerdem käme man dann nie irgendwo an.",
    ],
  },

  treppenhaus: {
    title: "Treppenhaus",
    names: ["treppenhaus", "flur", "haus"],
    desc: (s) => [
      "Sechs Türen, und an jeder steht ein Name statt einer Nummer. " +
        (s.flags.has("brief")
          ? "Unten hängen die Briefkästen."
          : "Unten hängen die Briefkästen. Aus deinem ragt ein Umschlag."),
      "Ein Nachbar kommt die Treppe herauf, ein Brot unter dem Arm.",
      "REIN geht es zurück ins Zimmer, RAUS auf die Straße.",
    ],
    exits: { rein: "zimmer", raus: "strasse" },
    things: {
      nachbar: {
        names: ["nachbar", "nachbarn", "mann"],
        look: "Etwa fünfzig, gute Schuhe, Mehl am Ärmel. Er sieht dich an, als wäre das schon der Anfang eines Gesprächs.",
      },
      briefkasten: {
        names: ["briefkasten", "briefkästen", "kasten"],
        look: (s) =>
          s.flags.has("brief")
            ? "Leer. Daneben sitzt die Klappe der Rohrpost, drei Rohre von drei Firmen, eines davon angeblich pünktlich. [Drei Firmen für dieselbe Strecke. So stelle ich mir das vor, wenn niemand abstimmt.]"
            : "In deinem Kasten steckt ein hellblauer Umschlag. Eine Handschrift, kein Stempel.",
      },
      namen: {
        names: ["namen", "name", "türschild", "schilder", "schild", "türen"],
        look: "Abel. Fuchs. Novák. Ein Schild ist handgemalt, eines leer. Beim Leeren weiß man nicht, wer dort wohnt. Man könnte klopfen und fragen.",
      },
      brot: {
        names: ["brot", "laib"],
        look: "Ein ganzes Brot. Es hat eine Kruste und eine unregelmäßige Form. Offenbar hat keine Norm danebengelegen.",
      },
    },
    cut: [
      "Dass die meisten Briefe von Fremden kommen, die einem etwas verkaufen wollen, und dass die Leute sie ungelesen wegwerfen.",
      "Gestrichen. Das Porto würde sich nie rechnen.",
    ],
  },

  strasse: {
    title: "Kastanienstraße",
    names: ["straße", "kastanienstraße"],
    desc: () => [
      "Eine Straße, die nach Bäumen heißt, und die Bäume stehen auch da. Wagen rollen vorbei. Man hört nur die Reifen, das ist also wie bei uns.",
      "Menschen gehen in beide Richtungen. Es dauert, bis du merkst, was fehlt: Niemand trägt eine Mappe, die ihn erklärt. An einer Litfaßsäule klebt ein Filmplakat.",
      "NORD liegt der Marktplatz, OST ein Kiosk, WEST der Bahnhof. REIN geht es zurück ins Haus.",
    ],
    exits: { nord: "markt", ost: "kiosk", west: "bahnhof", rein: "treppenhaus" },
    things: {
      kastanien: {
        names: ["kastanien", "kastanie", "bäume", "baum"],
        look: "Sie blühen. Niemand hat sie gegossen, und niemand hat es versäumt.",
      },
      wagen: {
        names: ["wagen", "auto", "autos", "verkehr"],
        look: "Kurze Wagen mit flacher Schnauze, der Wankelmotor braucht ja kaum Platz. Rote, grüne, ein gelber. [Die Farben sind eine Vermutung. Wenn man sie sich aussuchen dürfte, würde doch keiner mehr Grau nehmen.]",
      },
      leute: {
        names: ["leute", "menschen", "passanten", "mappe"],
        look: "Eine Frau bleibt mitten auf dem Gehweg stehen, weil ihr etwas einfällt. Die anderen gehen um sie herum. Mehr geschieht nicht.",
      },
      plakat: {
        names: ["plakat", "filmplakat", "litfaßsäule", "kino", "säule"],
        look: "Ein amerikanischer Film: ein Mann mit Hut, eine Wüste, viel Himmel. [Ich kenne drei amerikanische Filme und von keinem den Schluss. Hier im Programm läuft er deshalb auch nie zu Ende.]",
      },
    },
    cut: [
      "Dass in fast jedem Wagen nur ein einziger Mensch sitzt und vier Plätze leer bleiben, und dass sie morgens alle gleichzeitig losfahren und dann stehen.",
      "Gestrichen. Freie Leute würden sich doch absprechen.",
    ],
  },

  kiosk: {
    title: "Kiosk",
    names: ["kiosk", "zeitungsstand"],
    desc: () => [
      "Eine Bude aus Holz, bis unters Dach voll Zeitungen. Zwölf verschiedene, und alle berichten über denselben Montag. Du vergleichst zwei davon. Es sind zwei Montage.",
      "Der Verkäufer liest selbst und lässt sich nur ungern unterbrechen. Eine Zeitung kostet fünfzig Pfennig.",
      "WEST geht es zurück auf die Straße.",
    ],
    exits: { west: "strasse" },
    things: {
      verkaeufer: {
        names: ["verkäufer", "mann", "händler"],
        look: "Ein Mann mit Strickjacke und Bleistift hinter dem Ohr. Er liest die Zeitungen, bevor er sie verkauft. Er sagt, jemand müsse es ja tun.",
      },
      zeitungen: {
        names: ["zeitungen", "zeitung", "blätter"],
        look: "Zwölf Titel. Drei sind wütend, vier vornehm, eine besteht nur aus Pferderennen. [Zwölf ist übertrieben. Ich habe es dabei gelassen, weil ich die Vorstellung mochte, dass sich eine Stadt so oft irren darf.]",
      },
    },
    cut: [
      "Die Hauptstadt. Ich habe die Karte auf den Tisch gelegt und einen Bleistift fallen lassen. Er traf Bonn.",
      "Gestrichen. Ein ganzes Land, das sich von dort aus regieren lässt, glaubt mir kein Mensch. In der Zeitung steht jetzt nur »die Regierung«.",
    ],
  },

  bahnhof: {
    title: "Bahnhof",
    names: ["bahnhof", "bahn", "station"],
    desc: () => [
      "Eine Halle mit einer großen Tafel. Darauf stehen Orte mit ihren alten Namen, dahinter Uhrzeiten. Keine Bedarfsprüfung, keine Reisegründe. Wer dort steht, fährt offenbar einfach hin.",
      "Hinter dem Schalter sitzt ein Beamter. Es ist keine Schlange da.",
      "OST geht es zurück auf die Straße.",
    ],
    exits: { ost: "strasse" },
    things: {
      tafel: {
        names: ["tafel", "fahrplan", "orte", "anzeige"],
        look: "Hamburg, 10:14. Wien, 10:31. Triest, 11:02, dahinter steht »ca.«. [Die Abfahrtszeiten sind echt, aus einem Kursbuch von 1938. Es waren die letzten, die ich finden konnte.]",
      },
      beamter: {
        names: ["beamter", "beamten", "mann", "schalter"],
        look: "Er trägt eine Mütze, aber locker. Wenn du näher kommst, legt er sein Brötchen weg. Er isst es hinterher weiter, vor allen Leuten.",
      },
    },
    cut: [
      "Dass die vier Mächte sich nicht einigen und jede ihr Stück behält, mit einem Zaun darum. Dann hielten die Züge mitten auf der Strecke, und auf dem Bahnsteig stünden Leute, die einander nur zuwinken dürfen.",
      "Gestrichen. Die vier haben sich doch immer geschrieben. Wer sich schreibt, zieht keinen Zaun.",
    ],
  },

  markt: {
    title: "Marktplatz",
    names: ["markt", "marktplatz", "platz"],
    desc: (s) => [
      "Stände mit Gemüse, an dem noch Erde ist. Man darf es anfassen, bevor man es nimmt. Man darf es sogar zurücklegen.",
      s.flags.has("stand")
        ? "Die Obstfrau hat ihre Äpfel zu einer Pyramide gestapelt. Der Tisch hält."
        : "Am Stand der Obstfrau ist ein Tischbein zu kurz. Jedes Mal, wenn jemand sich aufstützt, rollt ein Apfel davon, und sie läuft ihm nach.",
      "NORD führt eine Gasse zum Fluss, OST ist ein Café, WEST das Rathaus, SÜD die Kastanienstraße.",
    ],
    exits: { nord: "bruecke", ost: "cafe", west: "rathaus", süd: "strasse" },
    things: {
      obstfrau: {
        names: ["obstfrau", "frau", "marktfrau", "händlerin"],
        look: "Kräftige Hände, Kopftuch, ein Bleistiftstummel an einer Schnur. Sie rechnet laut, damit man mitrechnen kann.",
      },
      stand: {
        names: ["stand", "tisch", "tischbein", "bein"],
        look: (s) =>
          s.flags.has("stand")
            ? "Er steht gerade. Man sieht noch, was unter dem Bein steckt. Niemand hat eine Reparatur gemeldet."
            : "Ein Bein ist einen Finger breit zu kurz. Etwas Flaches müsste darunter, gefaltet oder fest.",
      },
      aepfel: {
        names: ["äpfel", "apfel", "pyramide"],
        look: "Kein Apfel sieht aus wie der andere. Du suchst eine Weile nach dem Fehler.",
      },
      gemuese: {
        names: ["gemüse", "erde", "stände", "möhren", "kartoffeln"],
        look: "Möhren, Kartoffeln, etwas Grünes mit Blättern. Dass Erde daran ist, scheint den Preis nicht zu senken.",
      },
    },
    cut: [
      "Erdbeeren im Dezember, eingeflogen von der anderen Seite der Erde, billiger als die eigenen im Juni.",
      "Gestrichen. Das hat nicht einmal bei uns jemand beantragt.",
    ],
  },

  rathaus: {
    title: "Rathaus",
    names: ["rathaus", "amt", "behörde"],
    desc: () => [
      "Ein Flur mit Holzbänken. In einer Loge sitzt ein Pförtner, daneben hängt ein Schild: »Dienstags geschlossen«. Die Tür stand trotzdem offen.",
      "[Ich wollte kein Amt einbauen. Dann war da ein leerer Platz auf der Karte, und er sah aus wie ein Amt.]",
      "OST geht es zurück auf den Markt.",
    ],
    exits: { ost: "markt" },
    things: {
      pfoertner: {
        names: ["pförtner", "mann", "portier"],
        look: "Ein alter Mann mit einem Kreuzworträtsel. Fünf waagerecht, »Gegenteil von Bescheid«, sieben Buchstaben. Er hat »ANTWORT« eingetragen und ist sich nicht sicher.",
      },
      baenke: {
        names: ["bänke", "bank", "holzbänke"],
        look: "Blank gesessen. Es gab also Jahre, in denen hier gewartet wurde. Das hat mich beim Schreiben beruhigt.",
      },
      schild: {
        names: ["schild"],
        look: "»Dienstags geschlossen.« Darunter hat jemand mit Bleistift geschrieben: »macht nichts«.",
      },
    },
    cut: [
      "Dass es hier genauso viele Formulare gibt wie bei uns.",
      "Gestrichen. Wozu hätte man sich dann die ganze Mühe mit der Freiheit gemacht?",
    ],
  },

  cafe: {
    title: "Café am Markt",
    names: ["café", "cafe", "lokal"],
    desc: (s) => [
      "Kleine Tische, und an jedem sitzen Leute ohne erkennbaren Anlass. Einer spielt Schach gegen sich selbst und ärgert sich über den Gegner.",
      s.flags.has("sitzt")
        ? "Du sitzt am Fenster. Der Stuhl gegenüber ist frei und muss es nicht begründen. Die Kellnerin lehnt an der Theke."
        : "Am Fenster ist ein Stuhl frei. Eine Ausgabe für Wartenummern gibt es nicht. Die Kellnerin nickt dir zu und dann dem Stuhl.",
      "WEST geht es zurück auf den Markt.",
    ],
    exits: { west: "markt" },
    things: {
      kellnerin: {
        names: ["kellnerin", "bedienung", "frau"],
        look: "Sie lacht mit dem ganzen Gesicht und hört auf, wenn sie fertig ist. [So hat 1986 jemand gelacht, der mich zum Aufzug gebracht hat. Ich habe es mir geborgt.]",
      },
      stuhl: {
        names: ["stuhl", "platz", "tisch"],
        look: "Ein Stuhl aus gebogenem Holz. Frei. Er ist nicht reserviert, nicht gesperrt und niemandem zugewiesen.",
      },
      schachspieler: {
        names: ["schachspieler", "spieler", "schach", "mann"],
        look: "Weiß steht besser. Er dreht das Brett um und sieht jetzt auch unzufrieden aus.",
      },
      kaffee: {
        names: ["kaffee", "tasse"],
        look: "Man riecht ihn bis zur Tür. Er wird aus Bohnen gemacht, vor deinen Augen. Mein Nachbar sagt, so sei es richtig.",
      },
    },
    cut: [
      "Dass die Leute ihren Kaffee in Bechern aus Pappe kaufen und im Gehen trinken, weil sie keine Zeit haben.",
      "Gestrichen. Wer frei ist, hat Zeit. Sonst müsste man das Wort ja anders erklären.",
    ],
  },

  bruecke: {
    title: "Brücke über den Fluss",
    names: ["brücke", "fluss", "gasse"],
    desc: (s) => [
      "Eine schmale Holzbrücke. Kein Posten, keine Schleuse, kein Feld für den Tagescode. Darunter zieht der Fluss vorbei, und man kann bis auf den Grund sehen.",
      s.flags.has("pferd")
        ? "Das Pferd steht am Ufer und kaut. Der Weg ist frei."
        : "Mitten auf der Brücke steht ein Pferd. [Es kommt in keiner meiner Quellen vor. Es stand eines Nachts da, und ich brachte es nicht über mich, es zu löschen.]",
      "NORD, am anderen Ufer, beginnt eine Wiese. SÜD geht es zurück zum Markt.",
    ],
    exits: { nord: "wiese", süd: "markt" },
    things: {
      pferd: {
        names: ["pferd", "tier", "gaul"],
        look: (s) =>
          s.flags.has("pferd")
            ? "Es hat dich schon vergessen, auf eine freundliche Art."
            : "Groß, braun, ohne Sattel. Es versperrt den Weg, meint es aber nicht so. Es schnuppert an deiner Manteltasche und wirkt enttäuscht.",
      },
      fluss: {
        names: ["fluss", "wasser", "grund"],
        look: "Steine, ein Fisch, ein verlorener Schuh. Der Fluss hat einen Namen, er steht auf keinem Schild. Man müsste fragen.",
      },
    },
    cut: [
      "Dass die Fabriken ihr Abwasser in den Fluss leiten, bis er schäumt, dass alle es wissen, und dass es trotzdem zwanzig Jahre dauert.",
      "Gestrichen. Wo jeder etwas sagen darf, sagt doch einer etwas.",
    ],
  },

  wiese: {
    title: "Die Wiese",
    names: ["wiese", "feld", "gras"],
    desc: () => [
      "Gras bis zu den Knien, mehrere hundert Meter lang und auffällig gerade. Hier steht nichts. Mitten darin steckt ein rostiger Pflock.",
      "[Ich habe die Lage auf zwei Karten nachgemessen. Es ist genau hier.]",
      "Ein Trampelpfad führt NORD zur Gartenstraße. SÜD liegt die Brücke.",
    ],
    exits: { nord: "gartenstrasse", süd: "bruecke" },
    things: {
      pflock: {
        names: ["pflock", "pfahl", "schild", "metall"],
        look: "Ein Vermessungspflock von 1963. Man kann die Prägung noch lesen: E67. Das Vorhaben wurde nicht weiterverfolgt. Es hat sich niemand gefunden, der dort wohnen musste.",
      },
      gras: {
        names: ["gras", "wiese", "halme", "boden"],
        look: "Wo jetzt die Halme schwanken, wäre die zweite Etage. Ungefähr da, wo der Vogel sitzt, wäre mein Tisch.",
      },
      vogel: { names: ["vogel", "amsel"], look: "Eine Amsel. Sie singt in Aufgang 6." },
    },
    cut: [
      "Dass man das Haus trotzdem baut, genau so, mit denselben Fluren, und es »Wohnpark« nennt.",
      "Gestrichen. Nach drei Tagen wieder eingesetzt. Dann endgültig gestrichen.",
    ],
  },

  gartenstrasse: {
    title: "Gartenstraße",
    names: ["gartenstraße", "pfad", "trampelpfad"],
    desc: () => [
      "Niedrige Häuser hinter Hecken. Hausnummern gibt es, aber sie springen. Offenbar ist hier der Reihe nach gebaut worden und nicht der Lage nach.",
      "Drei Tore: ein GRÜNES, ein WEISSES, ein BLAUES. An jedem hängt eine Klingel.",
      "SÜD geht es zurück über die Wiese.",
    ],
    exits: { süd: "wiese" },
    things: {
      gruenes: {
        names: ["grünes", "grüne", "grün", "grünen"],
        look: "Grün, frisch gestrichen, ein Pinsel liegt noch daneben. Er wird nachher wohl noch daliegen.",
      },
      weisses: {
        names: ["weißes", "weiße", "weiß", "weißen"],
        look: "Weiß, ordentlich, mit einem Hundeschild. Dahinter bellt es, aber eher der Form halber.",
      },
      blaues: {
        names: ["blaues", "blaue", "blau", "blauen"],
        look: "Blau, an den Kanten abgegriffen, nicht ganz geschlossen. Daran steht »Ried«, mit einem Pinsel gemalt.",
      },
      hecken: {
        names: ["hecken", "hecke", "häuser", "haus"],
        look: "Jede Hecke hat eine andere Höhe.",
      },
    },
    cut: [
      "Dass zwei Nachbarn sich vor Gericht treffen, weil die Hecke des einen elf Zentimeter zu hoch ist.",
      "Gestrichen. Das wäre ja wie bei uns.",
    ],
  },

  garten: {
    title: "Ein Garten",
    names: ["garten"],
    desc: () => [
      "Ein Tisch unter einem Birnbaum, zwei Stühle, ein dritter an der Hauswand. Eine Frau mit Erde an den Händen sieht dich an und wartet auf eine Antwort.",
    ],
    exits: { raus: "gartenstrasse" },
    things: {
      frau: {
        names: ["frau", "johanna", "ried"],
        look: "Johanna Ried, um die sechzig. Sie hat dich nicht erwartet und rückt trotzdem den dritten Stuhl heran.",
      },
      tisch: {
        names: ["tisch", "birnbaum", "stuhl", "stühle"],
        look: "Zwei Teller. Während du hinsiehst, stellt sie einen dritten dazu.",
      },
    },
    cut: [
      "Dass die meisten Leute hier abends allein zu Hause sitzen, jeder vor seinem eigenen Bildschirm, und sich ansehen, wie andere leben.",
      "Gestrichen. Dafür hätte man nicht nach draußen gemusst.",
    ],
  },
};

export const INTRO: string[] = [
  "══════════════════════════════",
  "EIN FREIER DIENSTAG",
  "Ein Programm für eine Person",
  "",
  "L. Worag, Zimmer 2611",
  "August 1996 · nicht freigegeben",
  "══════════════════════════════",
];

export const PREMISE: string[] = [
  "Angenommen, die vier Mächte wären 1949 nach Hause gegangen. Nicht aus Einsicht. Aus Müdigkeit, das halte ich für am wahrscheinlichsten. Und angenommen, danach hätte niemand übernommen, sondern jeder ein wenig.",
  "Dann wäre heute Dienstag, der 14. Mai 1996. Das wäre er allerdings auch so.",
  "Du wachst auf, weil du ausgeschlafen hast. Einen anderen Grund findest du nicht.",
];
