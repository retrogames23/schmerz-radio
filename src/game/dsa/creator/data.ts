import { defaultTalents } from "@/game/dsa/advancement";
import { TALENTS } from "@/game/dsa/rules/talents";
import type { Attrs } from "@/game/dsa/dice";
import {
  type DsaClass,
  type DsaClassId,
} from "@/game/dsa/classes";

export type Geschlecht = "männlich" | "weiblich";

/** Ein paar typische DSA3-Vornamen je Klasse + Geschlecht. */
export const NAME_POOL: Record<DsaClassId, { männlich: string[]; weiblich: string[] }> = {
  krieger: {
    männlich: [
      "Hjalmar von Salzgar", "Edur von Tannstein", "Roban Greifenklau", "Aldred von Eberstamm",
      "Praiodan vom Eberstamm", "Garlef von Wertlingen", "Answin zu Rabenmund", "Folkward von Hartsteen",
      "Reto von Trottberg", "Wulfhelm von Garlischgrötz", "Cuanu ui Bennain", "Bosper von Falkenhag",
      "Storko von Ehrenstein", "Hartmuth Sturmfels", "Brin von Notmark", "Eolan von Albenhus",
    ],
    weiblich: [
      "Sigwine von Salzgar", "Brynja Greifenklau", "Hilde von Tannstein", "Roana von Eberstamm",
      "Rondrigane von Wertlingen", "Alrike zu Rabenmund", "Walpurga von Hartsteen", "Mechthild von Ehrenstein",
      "Yppolita von Trottberg", "Genoveva von Garlischgrötz", "Cuana ui Bennain", "Bospera von Falkenhag",
      "Irmenella Sturmfels", "Hjalda von Notmark", "Praiodane vom Eberstamm", "Eolwyn von Albenhus",
    ],
  },
  streuner: {
    männlich: [
      "Knut Schattenstrich", "Marek Pfennigfuchs", "Dietrich Krummfinger",
      "Hagen Rattenpfote", "Olwin Dreifaltig", "Garmin Spitzohr", "Tibor Nimmersatt",
      "Jorge Halbschatten", "Pjotr Silberzahn", "Kunz Wegelagerer", "Erbo Kröte",
      "Sven Glücksstern", "Hadu der Schiefe", "Quentor Hehler",
    ],
    weiblich: [
      "Lisbeth Schattenstrich", "Mara Pfennigfuchs", "Yala Krummfinger",
      "Tinka Rattenpfote", "Esmer Dreifaltig", "Garmina Spitzohr", "Tibora Nimmersatt",
      "Jorga Halbschatten", "Pjotra Silberzahn", "Kunigunde Wegelagerin", "Erba Kröte",
      "Svenja Glücksstern", "Haduwig die Schiefe", "Quenta Hehlerin",
    ],
  },
  magier: {
    männlich: [
      "Wendelmir der Genaue", "Halmir vom Drachenstein", "Aldebrand der Stille",
      "Saldor Foslarin", "Rakorium Muntagonus", "Khadan ben Khefu", "Galottas Adept Korian",
      "Thargunitoth-Schüler Brandil", "Eslam ibn Yakuban", "Olnar Eisenfels",
      "Pherengar von Khunchom", "Tsaiane Sonnenstaub", "Hesindian von Punin",
    ],
    weiblich: [
      "Wendelmira die Genaue", "Halma vom Drachenstein", "Aldebranda die Stille",
      "Saldora Foslarin", "Rakoria Muntagona", "Khadana bint Khefu", "Koriane Sterndeuterin",
      "Brandila Tiefsicht", "Yasmina bint Yakuban", "Olnara Eisenfels",
      "Pherengara von Khunchom", "Tsaiane Sonnenstaub", "Hesindiane von Punin",
    ],
  },
  elf: {
    männlich: [
      "Niamhal Silberlied", "Faenor Mondhauch", "Cael Tiefwurzel",
      "Quellwasser nin' Mereth", "Aerdana vom Sternenpfad", "Lyriel Windkuss", "Salwain Tautropf",
      "Galador Schattenhain", "Iliad nin' Fenwasil", "Tirion Morgenwind", "Erinya Blattlicht",
      "Mond-Trinker", "Sturm-Reiter", "Wolken-Tänzer",
    ],
    weiblich: [
      "Niamhuin Silberlied", "Faelin Mondhauch", "Caela Tiefwurzel",
      "Quellwasser nin' Salwiel", "Aerdana vom Sternenpfad", "Lyriene Windkuss", "Salwiane Tautropf",
      "Galadrielle Schattenhain", "Iliane nin' Fenwasil", "Tiriana Morgenwind", "Erinya Blattlicht",
      "Mond-Sängerin", "Sturm-Reiterin", "Wolken-Tänzerin",
    ],
  },
  zwerg: {
    männlich: [
      "Angbar, Sohn des Angrosch", "Torin Steinaxt", "Brogar Erzhand",
      "Arombolosch Hammerschlag", "Grimbur Eisenbart", "Thorbosch Tiefgräber", "Ingramosch Goldfaust",
      "Xorlosch Felsbeißer", "Durak Schildwart", "Bardo Runenritzer", "Glimbron Schwarzkiesel",
    ],
    weiblich: [
      "Anga, Tochter des Angrosch", "Torina Steinaxt", "Brogina Erzhand",
      "Arombolinde Hammerschlag", "Grimba Eisenbart", "Thorbosa Tiefgräberin", "Ingrama Goldfaust",
      "Xorla Felsbeißerin", "Duraka Schildwartin", "Barda Runenritzerin", "Glimbra Schwarzkiesel",
    ],
  },
  gaukler: {
    männlich: [
      "Tjelvar mit dem doppelten Gesicht", "Riko Buntfuß", "Faldur Lautenklang",
      "Salim al'Schelm", "Tarsan Schellenklang", "Brindar Funkenwurf", "Hadu Maskenwechsler",
      "Ferro vom Phexcaer-Markt", "Ognan Feuerschlucker", "Vitus Sonnenrad", "Aldo Tausendzunge",
    ],
    weiblich: [
      "Tjelva mit dem doppelten Gesicht", "Rika Buntfuß", "Faldura Lautenklang",
      "Salimah al'Schelmin", "Tarsane Schellenklang", "Brindara Funkenwurf", "Haduwig Maskenwechslerin",
      "Ferra vom Phexcaer-Markt", "Ognara Feuerschluckerin", "Vita Sonnenrad", "Alda Tausendzunge",
    ],
  },
  thorwaler: {
    männlich: [
      "Asleif Walfangsohn", "Garm Eisbart", "Sven Sturmhand",
      "Beorn Drachentöter", "Hjalle Salzhaar", "Ulfgar Mövenfreund", "Ragnar Ottaskjamm",
      "Knut Wellenreiter", "Birka Hochmast", "Tjure Robbenstecher", "Eik Brandungssohn",
    ],
    weiblich: [
      "Asleif Walfangstochter", "Gerda Eisbart", "Svenja Sturmhand",
      "Beorna Drachentöterin", "Hjalla Salzhaar", "Ulfgara Mövenfreundin", "Ragna Ottaskjamm",
      "Knuta Wellenreiterin", "Birka Hochmast", "Tjura Robbenstecherin", "Eika Brandungstochter",
    ],
  },
  druide: {
    männlich: [
      "Brandil von der Eiche", "Ailwin Mistelzweig", "Tarvil Hainwacht",
      "Maurvan Wurzelbruder", "Ulwen Rabenstimme", "Cethelin Mondsichel", "Garwen Krähenruf",
      "Bran Beerenzunge", "Tairon Steinkreis", "Olwen Fünfblatt", "Eldur Erlenweh",
    ],
    weiblich: [
      "Brandila von der Eiche", "Ailwina Mistelzweig", "Tarvila Hainwacht",
      "Maurvana Wurzelschwester", "Ulwena Rabenstimme", "Cethelinde Mondsichel", "Garwina Krähenruf",
      "Brana Beerenzunge", "Tairona Steinkreis", "Olwena Fünfblatt", "Eldura Erlenweh",
    ],
  },
};

/** Sprechende Beinamen auf Englisch. Alles andere ist ein Eigenname und bleibt. */
const ENGLISH_BYNAMES: Record<string, string> = {
  "vom Eberstamm": "von Eberstamm", Greifenklau: "Gryphonclaw", "von Garlischgrötz": "von Garlischgrotz", Sturmfels: "Stormrock", Schattenstrich: "Shadowstroke", Pfennigfuchs: "Pennyfox", Krummfinger: "Crookfinger",
  Rattenpfote: "Ratpaw", Dreifaltig: "Threefold", Spitzohr: "Sharp-Ear", Nimmersatt: "Neverfull", Halbschatten: "Halfshade",
  Silberzahn: "Silvertooth", Wegelagerer: "Waylay", Wegelagerin: "Waylay", Kröte: "the Toad", Glücksstern: "Luckystar",
  "der Schiefe": "the Crooked", "die Schiefe": "the Crooked", Hehler: "the Fence", Hehlerin: "the Fence",
  "der Genaue": "the Exact", "die Genaue": "the Exact", "vom Drachenstein": "of Dragonstone", "der Stille": "the Quiet", "die Stille": "the Quiet",
  "Galottas Adept Korian": "Korian the Adept", "Thargunitoth-Schüler Brandil": "Brandil Deepsight", Eisenfels: "Ironcliff", "von Khunchom": "of Khunchom",
  Sonnenstaub: "Sundust", "von Punin": "of Punin", Sterndeuterin: "the Stargazer", Tiefsicht: "Deepsight",
  Silberlied: "Silversong", Mondhauch: "Moonbreath", Tiefwurzel: "Deeproot", Quellwasser: "Springwater", "vom Sternenpfad": "of the Star Path",
  Windkuss: "Windkiss", Tautropf: "Dewdrop", Schattenhain: "Shadowgrove", Morgenwind: "Morningwind", Blattlicht: "Leaflight",
  "Mond-Trinker": "Moon-Drinker", "Sturm-Reiter": "Storm-Rider", "Wolken-Tänzer": "Cloud-Dancer",
  "Mond-Sängerin": "Moon-Singer", "Sturm-Reiterin": "Storm-Rider", "Wolken-Tänzerin": "Cloud-Dancer",
  "Sohn des": "son of", "Tochter des": "daughter of", Steinaxt: "Stoneaxe", Erzhand: "Orehand", Hammerschlag: "Hammerblow", Eisenbart: "Ironbeard",
  Tiefgräber: "Deepdelver", Tiefgräberin: "Deepdelver", Goldfaust: "Goldfist", Felsbeißer: "Rockbiter", Felsbeißerin: "Rockbiter",
  Schildwart: "Shieldwarden", Schildwartin: "Shieldwarden", Runenritzer: "Runecarver", Runenritzerin: "Runecarver", Schwarzkiesel: "Blackpebble",
  "mit dem doppelten Gesicht": "Two-Face", Buntfuß: "Motleyfoot", Lautenklang: "Lutestring", "al'Schelmin": "al'Schelm", Schellenklang: "Jinglebell",
  Funkenwurf: "Sparkthrow", Maskenwechsler: "Maskchanger", Maskenwechslerin: "Maskchanger", "vom Phexcaer-Markt": "of Phexcaer Market",
  Feuerschlucker: "Fire-Eater", Feuerschluckerin: "Fire-Eater", Sonnenrad: "Sunwheel", Tausendzunge: "Thousandtongue",
  Walfangsohn: "Whalerson", Walfangstochter: "Whalersdaughter", Eisbart: "Icebeard", Sturmhand: "Stormhand", Drachentöter: "Dragonslayer",
  Drachentöterin: "Dragonslayer", Salzhaar: "Salthair", Mövenfreund: "Gullfriend", Mövenfreundin: "Gullfriend", Wellenreiter: "Waverider",
  Wellenreiterin: "Waverider", Hochmast: "Highmast", Robbenstecher: "Sealspear", Robbenstecherin: "Sealspear",
  Brandungssohn: "Surfson", Brandungstochter: "Surfdaughter", "von der Eiche": "of the Oak", Mistelzweig: "Mistletoe", Hainwacht: "Grovewatch",
  Wurzelbruder: "Rootbrother", Wurzelschwester: "Rootsister", Rabenstimme: "Ravenvoice", Mondsichel: "Crescent", Krähenruf: "Crowcall",
  Beerenzunge: "Berrytongue", Steinkreis: "Stonecircle", Fünfblatt: "Cinquefoil", Erlenweh: "Alderwind",
};

export const englishHeroName = (name: string): string =>
  Object.keys(ENGLISH_BYNAMES)
    .sort((a, b) => b.length - a.length)
    .reduce((n, de) => (n === de || n.endsWith(` ${de}`) || n.startsWith(`${de} `) || n.includes(` ${de} `) ? n.replace(de, ENGLISH_BYNAMES[de]) : n), name);

export function pickRandomName(cid: DsaClassId, g: Geschlecht, lang: string = "de"): string {
  const pool = NAME_POOL[cid][g];
  const name = pool[Math.floor(Math.random() * pool.length)];
  return lang === "en" ? englishHeroName(name) : name;
}

/** Bissige Kommentare nach 10 Re-Rolls. */
export const SNIPPY_COMMENTS: { speaker: "BREM" | "YELVA" | "TJARK"; text: string }[] = [
  { speaker: "BREM", text: "Zehn Würfe. Zehn! Wir sind hier nicht bei der Lotterie." },
  { speaker: "YELVA", text: "Du weißt schon, dass die Würfel sich nicht ändern, wenn man sie öfter wirft?" },
  { speaker: "TJARK", text: "Spätestens beim Zwanzigsten erwarte ich eine Bestechung." },
  { speaker: "BREM", text: "Bei mir hat's beim ersten Mal geklappt. Nur so." },
  { speaker: "YELVA", text: "Statistisch gesehen … nein, lass es. Würfel einfach." },
];

/** Flavor-Default-Felder je Klasse. */
export const CLASS_FLAVOR: Record<
  DsaClassId,
  { stand: string; standW?: string; heimat: string; goetter: string; haar: string; augen: string }
> = {
  krieger: { stand: "Edelmann", standW: "Edelfrau", heimat: "Mittelreich, Gareth", goetter: "Rondra · Praios", haar: "dunkelbraun", augen: "graublau" },
  streuner: { stand: "Bürgerlich", heimat: "Havena, Albernia", goetter: "Phex", haar: "strohblond", augen: "braun" },
  magier: { stand: "Magier-Adept", standW: "Magier-Adeptin", heimat: "Akademie zu Punin", goetter: "Hesinde", haar: "schwarz", augen: "grün" },
  elf: { stand: "Auelf", heimat: "Salamandersteine", goetter: "Nurti · Zerzal", haar: "kupferrot", augen: "moosgrün" },
  zwerg: { stand: "Erzzwerg", heimat: "Xorlosch, Koschberge", goetter: "Angrosch", haar: "rotbraun", augen: "stahlgrau" },
  gaukler: { stand: "Fahrendes Volk", heimat: "Khunchom, Tulamidenlande", goetter: "Phex · Rahja", haar: "pechschwarz", augen: "haselnuss" },
  thorwaler: { stand: "Hetmann", standW: "Hetfrau", heimat: "Thorwal, Olport", goetter: "Swafnir · Travia", haar: "honigblond", augen: "eisblau" },
  druide: { stand: "Hain-Druide", heimat: "Salamandersteine", goetter: "Sumu", haar: "ergraut", augen: "tief schwarz" },
};

/**
 * Stellt einen gebalancten Satz Eigenschaftswerte für eine Klasse zusammen.
 */
export function balancedAttrsFor(cls: DsaClass): Attrs {
  const base: Attrs = { MU: 11, KL: 11, CH: 11, FF: 11, GE: 11, IN: 11, KK: 11 };
  if (cls.min) {
    for (const k of Object.keys(cls.min) as Array<keyof Attrs>) {
      const need = cls.min[k];
      if (need !== undefined) base[k] = Math.min(13, need + 1);
    }
  }
  if (cls.max) {
    for (const k of Object.keys(cls.max) as Array<keyof Attrs>) {
      const cap = cls.max[k];
      if (cap !== undefined && base[k] > cap) base[k] = cap;
    }
  }
  return base;
}

export function emptyAttrs(): Partial<Attrs> {
  return {};
}

export function talentsFor(classId: DsaClassId | undefined): string[] {
  const t = defaultTalents(classId ?? "krieger");
  return Object.entries(t)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([id, v]) => `${TALENTS.find((x) => x.id === id)?.name ?? id} +${v}`);
}
