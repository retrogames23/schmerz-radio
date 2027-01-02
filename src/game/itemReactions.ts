import { konbiniNight } from "./konbiniHours";
import type { GameApi, InventoryItemId } from "./types";

/**
 * Was passiert, wenn Layard jemandem etwas hinhält.
 *
 * 1. `AS_CLICK`: Das Ding gehört genau hierher. Dann gilt dasselbe wie beim
 *    Anklicken, samt allen Bedingungen dort.
 * 2. `REACTIONS`: eine eigene Antwort auf dieses Ding.
 * 3. `SHRUGS`: Jede Figur lehnt alles Übrige auf ihre eigene Art ab.
 */
type Lines = string[];
type Reaction = Lines | ((api: GameApi) => Lines);
type Reactions = Partial<Record<InventoryItemId, Reaction>>;

const BELEGE: InventoryItemId[] = [
  "belegAushangAufzug",
  "belegAushangKorridor46",
  "belegAushangGemeinschaftsraum",
];
const MIRA = ["miraSpot46", "miraInRoom"];
const MIRA_DOOR = ["door4601Enter", "door4601Look"];
const RALF = ["ralfKnown", "ralfHand"];
const LETTER_READERS = [
  "receptionist",
  "okwuTalk",
  "mikaelNpc",
  "mikaelNpcAfter",
  "setsuko",
  "walter",
  "hanne",
  "herbert",
];

const BOOKS: InventoryItemId[] = [
  "buchSumerListen",
  "buchSchmalspur",
  "buchResonanzhygiene",
  "buchGespaltenerGeist",
  "buchOrdnungEigentum",
  "buchDrehendeDreieck",
  "buchMandatsdeutsch",
  "buchLobDesVorgangs",
  "buchNichtVorgesehen",
  "buchResonanzbegriff",
  "buchAbsurd",
  "buchGrundgesetz",
  "heftSperrmuell",
];

const AS_CLICK: Partial<Record<InventoryItemId, string[]>> = {
  protocol: ["insaInPerson"],
  formblatt17V: ["vossbeckSpot"],
  formblatt17VForged: ["vossbeckSpot"],
  b3Ration: ["philippeNpc"],
  teeRalf: RALF,
  miraEinkauf: [...MIRA, ...MIRA_DOOR],
  miraDoorNote: MIRA_DOOR,
  medMask: ["receptionist"],
  rechercheSchreiben: LETTER_READERS,
  reichsmark: ["condomAutomat", "bram"],
  wartungsnotiz5610: ["door5610"],
  vierkantschluessel: ["btnKeller"],
  tillaTransfer: ["kowalkSpot"],
  siegelAbdruck: ["kowalkSpot"],
  b3Authorization: ["kowalkSpot", "brustSpot"],
  okwuListe: ["okwuTalk"],
  paramedicsReport: ["okwuTalk"],
  erhebungsmappe: ["sasse"],
  vorgangsstreifen5610: ["sasse"],
  lieferschein: ["sasse"],
  briefAnVater: ["korr"],
  vorladung: ["zvsReceptionDesk"],
  kasseNotiz: ["konbiniRegister"],
  // Diese beiden wissen mehr über das Gerät, als sie ungefragt sagen.
  painRadio: ["hanne", "walter", "setsuko", "officers4603"],
  fullerZettel: ["hanne"],
  gfaManifest: ["walter"],
  ...Object.fromEntries(BELEGE.map((id) => [id, MIRA])),
  ...Object.fromEntries(BOOKS.map((id) => [id, ["herbert"]])),
};

/** Das Ding gehört hierher: dasselbe tun wie beim Anklicken. */
export const actsAsClick = (item: InventoryItemId, target: string): boolean =>
  AS_CLICK[item]?.includes(target) ?? false;

const act2 = (api: GameApi) => api.hasFlag("act2Started");
const shopOpen = (api: GameApi) => !konbiniNight(api.hasFlag);

const MIRA_REACTIONS: Reactions = {
  painRadio: [
    "„Ein Radio? Und was läuft da?“",
    "Layard überlegt zu lange. „Aha“, sagt Mira. „Also nichts Gutes.“",
  ],
  residentId: [
    "Mira dreht den Ausweis um. „Hinten steht nur eine Nummer“, sagt sie. „Das ist das Ehrlichste daran.“",
  ],
  e67Handbook: [
    "„Das habe ich dreimal gelesen“, sagt Mira. „Such mal das Wort Resonanz-Hygiene. Und dann such, wo steht, was es heißt.“",
  ],
  rechercheSchreiben: ["Mira liest nur den Briefkopf. „Schön. Jetzt fragst du also amtlich.“"],
  buchMandatsdeutsch: [
    "„Leihst du mir das, wenn du durch bist?“ Es klingt beiläufig. Sie lässt das Buch nicht aus den Augen.",
  ],
  b3Ration: [
    "Mira schüttelt den Kopf. „Gib die jemandem, der Hunger hat. Ich habe nur schlechte Laune.“",
  ],
  condom: ["Nein. Das bleibt in der Tasche."],
};

const PHILIPPE_CORRIDOR: Reactions = {
  painRadio: ["„Nicht hier im Gang“, sagt Philippe. „Die Leute sehen so etwas und reden.“"],
  b3Ration: [
    "Philippe sieht die Dose und dann den Gang hinunter. „Nicht hier. Bringen Sie sie mir in die 2613.“",
  ],
};

const REACTIONS: Record<string, Reactions> = {
  philippeNpc: {
    painRadio: [
      "Philippe beugt sich über die Skala, ohne sie anzufassen.",
      "„Bei mir bitte nicht einschalten. Mir reicht, was durch die Wand kommt.“",
    ],
    residentId: ["„Ich weiß, wer Sie sind, Layard“, sagt Philippe. „Auch ohne Lichtbild.“"],
    paramedicsReport: [
      "Philippe liest die erste Zeile und gibt das Blatt zurück. „Das war neben meinem Bett“, sagt er. „Nur die Wand dazwischen.“",
    ],
    reichsmark: ["Philippe schiebt die Hand mit dem Geld zurück. „Unter Nachbarn nicht.“"],
    condom: ["Philippe räuspert sich. „Das ist Ihre Sache, Layard. Ich habe nichts gesehen.“"],
  },
  philippeSpot36: PHILIPPE_CORRIDOR,
  philippeSpot46: PHILIPPE_CORRIDOR,
  philippeSpot56: PHILIPPE_CORRIDOR,
  philippeLobbySpot: PHILIPPE_CORRIDOR,
  door2610Helka: {
    painRadio: [
      "Hinter der Tür: „Ist es das, was man nachts bei Ihnen hört? Dann stellen Sie es leiser, Herr Worag.“",
    ],
    residentId: ["„Durch den Spion erkenne ich nur die Farbe“, sagt Helka. „Die stimmt.“"],
    reichsmark: ["„Ich verkaufe nichts, und ich kaufe nichts“, sagt die Tür."],
    bodoThermos: ["„Grün, mit Delle?“, fragt Helka durch die Tür. „Die gehört dem Marschke.“"],
  },
  bodoNpc: {
    painRadio: [
      "Bodo wiegt das Radio in der Hand. „So eins lag mal im Sperrmüll. Ich hab’s eingeschaltet.“",
      "Pause. „Dann hab’ ich’s wieder ausgeschaltet.“",
    ],
    oilCan: ["„Meins“, sagt Bodo. „Aus der 5610. Behalten Sie’s. Irgendwo quietscht immer was.“"],
    vierkantschluessel: [
      "„Den hab’ ich Ihnen gegeben, damit Sie ihn haben“, sagt Bodo. „Nicht ich.“",
    ],
    pencilStub: [
      "Bodo tastet nach der Stelle hinter seinem Ohr. „Den können Sie behalten. Lotti hat noch drei.“",
    ],
    paramedicsReport: [
      "Bodo liest bis zur Hälfte. „Da steht, was gemacht wurde“, sagt er. „Nicht, was war.“",
    ],
    reichsmark: ["„Trinkgeld?“ Bodo lacht kurz. „Dann müsste ich’s melden.“"],
    residentId: ["„Elf Jahre Nachbarn“, sagt Bodo. „Stecken Sie das weg.“"],
    e67Handbook: [
      "„Die Hälfte davon hab’ ich eingebaut“, sagt Bodo. „Die andere Hälfte stimmt nicht.“",
    ],
  },
  door2614Ennis: {
    painRadio: [
      "Ennis’ Stimme, durch den Spalt: „Macht das auch Musik?“ — „Nein.“ — „Schade. Dann ist es ja wie meins.“",
    ],
    residentId: [
      "„Zeigen Sie das der Schleuse“, sagt Ennis. „Mich interessiert, wer Sie sind, nicht wie Sie heißen.“",
    ],
    reichsmark: ["„Schulden Sie mir was?“, fragt Ennis. „Nein? Dann behalten Sie’s, bis doch.“"],
  },
  miraSpot46: MIRA_REACTIONS,
  miraInRoom: MIRA_REACTIONS,
  kowalkSpot: {
    painRadio: ["Kowalk: „Nicht an meinem Tresen, Worag. Die Leute essen hier.“"],
    reichsmark: [
      "Kowalk: „Hier wird zugeteilt, nicht verkauft. Stecken Sie’s weg, bevor Brust eine Quittung schreibt.“",
    ],
    condom: [
      "Kowalk sieht hin, dann auf den Breitopf. „Die Ausgabe ist hier, Worag. Alles andere ist Ihr Abend.“",
    ],
    teeRalf: ["Kowalk: „Der wird nicht wärmer, wenn Sie ihn mir zeigen.“"],
    kantinenverordnung: [
      "Kowalk: „Das hat noch keiner an meinen Tresen getragen. Passen Sie auf, dass Brust es nicht sieht. Der liest Ihnen vor.“",
    ],
    quittungBlankoB: [
      "Kowalk senkt die Stimme. „Den haben Sie gefunden, nicht bekommen. Verstanden?“",
    ],
  },
  brustSpot: {
    painRadio: [
      "Brust betrachtet das Gerät. „Kein Aushang verbietet es.“ Er sieht nicht erleichtert aus. „Das beunruhigt mich.“",
    ],
    reichsmark: [
      "Brust: „Eine Zahlung ohne Vorgang ist eine Zuwendung. Bitte stecken Sie das ein.“",
    ],
    condom: ["Brust: „Für diesen Artikel ist keine Ausgabestelle benannt.“ Er notiert es."],
    kantinenverordnung: [
      "Brust richtet sich auf. „Die Sammelausgabe. In Leinen.“ Er wischt sich die Hände ab, bevor er sie nicht anfasst.",
    ],
    formblatt17V: [
      "Brust: „Das habe ich gegengezeichnet. Es ist für Oberverwalter Vossbeck. Tür 3603.“",
    ],
    formblatt17VForged: [
      "Brust beugt sich vor. Layard steckt den Bogen schnell wieder ein. Mit diesem Kürzel sollte er ihn hier nicht zeigen.",
    ],
    siegelAbdruck: [
      "Brust beugt sich vor. Layard dreht das Blatt um. Das ist nichts für diese Seite der Theke.",
    ],
    rechercheSchreiben: [
      "Brust: „Ordnungsgemäß gestempelt.“ Für seine Verhältnisse ist das ein Lächeln.",
    ],
  },
  vossbeckSpot: {
    painRadio: [
      "Vossbeck blättert. „In keinem Paragraphen erwähnt. Dann habe ich es auch nicht gesehen.“",
    ],
    reichsmark: [
      "Vossbeck hebt den Bleistift. „Stecken Sie das weg, bevor ich es protokollieren muss.“",
    ],
    condom: ["Vossbeck: „Dafür gibt es kein Formblatt. Ich habe nachgesehen.“"],
    residentId: [
      "Vossbeck: „Wer Sie sind, weiß ich. Was Sie wollen, steht auf einem Formblatt. Oder es steht nirgends.“",
    ],
    kantinenverordnung: [
      "Vossbeck sieht das Buch zum ersten Mal richtig an. „Seite 211“, sagt er. „Die ist von mir.“",
    ],
    erhebungsmappe: [
      "Vossbeck: „Eingänge stempelt Herr Brust. Den Inhalt prüft die Zentralverwaltung. Ich sitze dazwischen.“",
    ],
    e67Handbook: [
      "Vossbeck: „Das ist für Bewohner.“ Er sagt es wie ein Arzt, der ein Hausmittel sieht.",
    ],
    flyer: [
      "Vossbeck liest. „Wir bitten um eine Definition“, wiederholt er langsam. „Die Bitte ist an niemanden gerichtet. So kommt sie nirgends an.“",
    ],
  },
  konbiniKroll: {
    painRadio: (api) =>
      act2(api)
        ? [
            "Kroll zeigt mit dem Daumen auf die Fundkiste. „So eins habe ich schon. Holt keiner ab.“",
          ]
        : ["Kroll: „Batterien hätte ich dafür. Aber nicht nach neunzehn Uhr.“"],
    reichsmark: (api) =>
      shopOpen(api)
        ? ["Kroll: „Erst die Ware, dann das Geld. Sonst kommt der Münzzähler durcheinander.“"]
        : ["Kroll: „Geld haben hier alle. Haben Sie auch einen Schein?“"],
    residentId: [
      "Kroll: „Der Ausweis sagt, wer Sie sind. Der Berechtigungsschein sagt, ob Sie Hunger haben dürfen.“",
    ],
    kasseNotiz: [
      "Kroll liest halblaut mit. „Ja, genau so klingt sie.“ Er sieht auf. „Und was heißt das?“",
    ],
    condom: ["Kroll: „Führen wir nicht. Steht ‚Gastronomie‘ dran, also Kneipe.“"],
    b3Ration: ["Kroll: „B3 kriege ich hier nie rein. Ich frage nicht, woher Sie die haben.“"],
    e67Handbook: [
      "Kroll: „Paragraph fünf Punkt zwei. Das bin ich.“ Ein bisschen stolz ist er schon.",
    ],
  },
  konbiniMinden: {
    painRadio: [
      "Minden hält die Hand über den Lautsprecher, ohne ihn zu berühren. „Hier bitte nicht. Auf den Stationen schlafen Leute.“",
    ],
    medMask: [
      "Minden nickt zum leeren Haken im Regal. „Passen Sie gut darauf auf. Neue gibt es erst im Januar.“",
    ],
    reichsmark: (api) =>
      shopOpen(api)
        ? ["Minden: „Sagen Sie mir erst, was Ihnen fehlt. Dann sehen wir, ob man es kaufen kann.“"]
        : ["Minden: „Nach neunzehn Uhr zählt nur der Schein. Es tut mir leid.“"],
    condom: ["Minden: „Die Haltbarkeit steht auf der Rückseite.“ Mehr sagt sie nicht."],
  },
  lottiSpot: {
    b3Ration: [
      "Lotti schnuppert am Deckel und ist auf einmal sehr wach.",
      "Die Dose ist Philippes. Layard steckt sie wieder ein, bevor es zu einer Abstimmung kommt.",
    ],
    painRadio: ["Lotti legt die Ohren an, noch bevor er den Knopf berührt."],
    oilCan: ["Lotti riecht daran und niest. Dann sieht sie Layard an, als wäre er das gewesen."],
    pencilStub: [
      "Ein Pfotenhieb, und der Stummel rollt über die Decke. Layard fängt ihn gerade noch. Lotti findet, sie habe gewonnen.",
    ],
    briefAnVater: [
      "Das Blechschild klappert. Lottis Pupillen werden groß. Layard steckt den Umschlag schnell wieder ein.",
    ],
    residentId: ["Lotti reibt das Kinn an der Kante des Ausweises. Damit ist er jetzt auch ihrer."],
    condom: ["Lotti schiebt das Päckchen mit der Pfote vom Hocker. Layard hebt es auf."],
    einkaufsnetz: [
      "Lotti steckt den Kopf durch eine Masche, dann eine Pfote. Es dauert, bis beide wieder draußen sind.",
    ],
  },
  receptionist: {
    painRadio: [
      "„Tragbare Geräte bitte ausgeschaltet lassen“, sagt sie. „Auch solche, die ich nicht kenne.“",
    ],
    residentId: [
      "Sie vergleicht das Bild mit ihm, sehr gründlich. „Ein älteres Foto“, sagt sie freundlich.",
    ],
    reichsmark: ["„Die Behandlung ist kostenfrei“, sagt sie. „Die Wartezeit auch.“"],
    condom: ["„Das kommt bitte nicht ins Gesicht“, sagt sie und zeigt auf ihre Maske."],
  },
  okwuTalk: {
    painRadio: [
      "Dr. Okwu dreht das Gerät um, liest das leere Typenschild und gibt es zurück. „Wie viele Stunden am Tag?“ Sie wartet die Antwort nicht ab.",
    ],
    b3Ration: [
      "„Essen Sie das oder verschenken Sie es“, sagt Dr. Okwu. „Beides ist besser als B2.“",
    ],
    buchResonanzhygiene: [
      "„Ich habe es gelesen“, sagt Dr. Okwu. „Auf Seite vierzig habe ich nachgesehen, ob der Verfasser je einen Patienten hatte. Hatte er nicht.“",
    ],
    condom: ["„Vernünftig“, sagt Dr. Okwu und schreibt weiter."],
  },
  nachbar2615: {
    painRadio: [
      "Er sieht das Radio lange an. „Meins steht dort“, sagt er. „Ich lasse es aus. Im Moment höre ich auch so genug.“",
    ],
    flyer: [
      "Er liest es bis zum Ende. „Ein Wort, das alles bedeuten kann“, wiederholt er. „Das kenne ich von beiden Seiten.“",
    ],
    paramedicsReport: [
      "Er liest die Zahl und klopft sie leise auf die Bettkante. „Ja“, sagt er. „So war es.“",
    ],
  },
  mikaelNpc: {
    painRadio: [
      "Mikael sieht das Radio an und dann die Wand. „Das können Sie hier ausgeschaltet lassen.“",
    ],
  },
  insaInPerson: {
    painRadio: [
      "„Das ist also das Hobby, das in Ihrer Akte steht“, sagt Insa. „Ich hatte es mir größer vorgestellt.“",
    ],
    flyer: [
      "Insa liest es zweimal. „Nicht im Verzeichnis, Worag.“ Sie gibt es ihm zurück, statt es einzuziehen.",
    ],
    residentId: ["„Die Stimme reicht mir“, sagt Insa. „Nach all den Nächten.“"],
    reichsmark: [
      "„Gespräche mit der Leitstelle sind gebührenfrei“, sagt Insa. „Auch wenn man davorsteht.“",
    ],
  },
  ralfKnown: {
    painRadio: [
      "„Lassen Sie es aus“, sagt Ralf. „Ich will nur sehen, wie klein es ist.“ Die Hand misst die Luft daneben ab. „So klein.“",
    ],
    peppermint: [
      "Die Hand dreht den Streifen um. „Pfefferminz zur Zigarette? Dann schmeckt ja beides nicht.“ Sie gibt ihn zurück.",
    ],
    flyer: [
      "Das Blatt verschwindet im Schlitz. Es dauert eine halbe Zigarette. Dann kommt es wieder heraus. „Kein einziger Tippfehler“, sagt Ralf.",
    ],
    reichsmark: ["„Wofür?“, fragt Ralf. „Ich komme hier ja zu nichts.“"],
  },
  nerdDetlef: {
    painRadio: [
      "Detlef zieht die Antenne aus und schiebt sie wieder ein. „Eine einzige Frequenz? Ehrlich. Das ist kein Radio, das ist ein Standpunkt.“",
    ],
  },
  nerdSigi: {
    painRadio: [
      "„Das ist ja winzig“, sagt Sigi. „Macht das gute Laune?“ — „Nein.“ — „Ah. Dann passt es ja hierher.“",
    ],
  },
  nerdRuven: {
    painRadio: [
      "Ruven hat schon den Schraubenzieher in der Hand. „Nur kurz den Deckel?“ Layard steckt das Radio wieder ein.",
    ],
    oilCan: [
      "„Für den Lüfter“, sagt Ruven sehnsüchtig. Dann schüttelt er den Kopf. „Nein. Dann hört man ja nicht mehr, ob er läuft.“",
    ],
  },
  tjarkSpot: {
    painRadio: [
      "„In Aventurien gibt es keinen Strom“, sagt Tjark. „Steck das weg, sonst ist die Stimmung hin.“",
    ],
    kantinenverordnung: [
      "Tjark blättert und wird neidisch. „Das hat ja mehr Sonderregeln als unseres.“",
    ],
    reichsmark: ["„Bei uns zahlt man in Dukaten“, sagt Tjark."],
    pencilStub: [
      "„Den nehme ich nicht an“, sagt Tjark. „Ein Spieler gibt seinen Bleistift nicht her.“",
    ],
    condom: ["Nein. Das bleibt in der Tasche."],
  },
  yelvaSpot: {
    painRadio: [
      "Yelva liest die Skala ab. „104,6. Mehr kann es nicht? Dann ist es wenigstens schnell gelernt.“",
    ],
    condom: ["Nein. Das bleibt in der Tasche."],
  },
  bremSpot: {
    painRadio: [
      "Brem pfeift. „Was kriegt man dafür auf dem Schwarzmarkt?“ — „Mitleid.“ — „Dann behalt’s.“",
    ],
    reichsmark: [
      "Brem hat die Hand schon halb ausgestreckt. „Entschuldigung“, sagt er. „Rollenspiel.“",
    ],
    condom: ["Nein. Das bleibt in der Tasche."],
  },
  marvSpeak: {
    painRadio: ["MARV-9: „Ein Kollege. Der redet auch die ganze Nacht, und keiner antwortet.“"],
    residentId: [
      "MARV-9: „Ich sehe einen Ausweis. Ich sehe einen Mann. Das eine erklärt das andere nicht.“",
    ],
    reichsmark: [
      "MARV-9: „Sie wollen mich bestechen. Womit sollte ich es ausgeben, Layard? Ich bin eine Tür.“",
    ],
    condom: ["MARV-9 (nach einer Pause): „Ich bin eine Tür, Layard. Bestenfalls.“"],
    bodoThermos: ["MARV-9: „Etwas, das warm hält und verschlossen ist. Wir würden uns verstehen.“"],
    e67Handbook: ["MARV-9: „Darin steht, wie man eine Tür benutzt. Nie, wie man mit ihr spricht.“"],
    vierkantschluessel: [
      "MARV-9: „Stecken Sie das weg. Das ist, als zeigten Sie einem Menschen ein Skalpell.“",
    ],
  },
  kora4603: {
    painRadio: ["„Ist es an?“, fragt Kora. Es ist aus. Sie hört trotzdem einen Moment hin."],
    flyer: ["Kora liest es und legt es neben die Spule. „Die zählen wenigstens nach“, sagt sie."],
  },
  gero4603: {
    painRadio: [
      "„Dieselbe Schaltung wie die da oben“, sagt Gero. „Nur ohne meine Endstufe.“ Er klopft nicht auf das Gehäuse. Er hätte gern.",
    ],
    oilCan: ["Gero: „Am Verstärker bewegt sich nichts. Wenn doch, hilft kein Öl mehr.“"],
  },
  vera4603: {
    painRadio: ["„Ihr eigenes?“, fragt Vera. „Ohne Schleife. Dann ist es nicht von uns.“"],
    flyer: [
      "Vera liest mit dem Bleistift in der Hand. „Elf Mal. Das sitzt.“ Dann streicht sie in der Luft ein Komma.",
    ],
    pencilStub: ["Vera hält ihren daneben. Ihrer ist kürzer. Sie sieht zufrieden aus."],
    buchMandatsdeutsch: [
      "„Mein Lieblingsbuch“, sagt Vera. „Ich lese es, wenn ich wütend werden muss.“",
    ],
  },
  torben4603: {
    painRadio: [
      "Torben: „Sie haben es selbst gekauft? Das tut mir leid. Oder es freut mich. Ich weiß es nicht mehr.“",
    ],
    residentId: [
      "Torben liest die Wohnungsnummer. „2611. Belegt“, sagt er. Es klingt wie ein Glückwunsch.",
    ],
    vierkantschluessel: ["„Mit so einem fing es an“, sagt Torben. Er fasst ihn nicht an."],
  },
  setsuko4603: {
    painRadio: ["„Na?“, sagt Setsuko. „So ein kleines Ding, und der ganze Ärger passt hinein.“"],
    flyer: ["„Eine Definition!“ Setsuko lacht. „Bitte nicht. Dann hängt auch die noch im Aufzug.“"],
  },
  sasse: {
    painRadio: [
      "Die Sachbearbeiterin rückt den Formularstapel zur Seite. „Ist das ein Beleg? Nein? Dann weg vom Tisch.“",
    ],
    reichsmark: ["„Gebühren werden schriftlich erhoben“, sagt sie. „Und nie in bar.“"],
    paramedicsReport: [
      "Sie sieht nur auf den Kopf des Bogens. „Dafür brauche ich die Mappe. Lose Blätter verschwinden hier.“",
    ],
    flyer: ["„Ein Kürzel ist kein Absender“, sagt sie. „Dann hat es keiner geschrieben.“"],
  },
  korr: {
    painRadio: ["„Lassen Sie das aus“, sagt Korr. „Hier ist es gerade still.“"],
    reichsmark: ["„Für Geld wächst hier nichts“, sagt Korr. „Für Mist schon.“"],
  },
  herbert: {
    painRadio: [
      "„Darf ich es schütteln?“, fragt Herbert. „Nein? Bei Büchern darf ich auch nicht.“",
    ],
    flyer: [
      "Herbert riecht daran. „Billiges Papier. In zehn Jahren ist es braun. Heben Sie es auf, dann ist es eine Quelle.“",
    ],
    e67Handbook: [
      "„Das haben wir zweimal“, sagt Herbert. „Die Ausgaben widersprechen sich. Ich habe sie nebeneinandergestellt, damit sie es klären.“",
    ],
  },

  // ── Dinge ─────────────────────────────────────────────────────
  keypadCall: {
    residentId: ["Das Keypad hat keinen Schlitz für Ausweise. Es will einen Code."],
    vierkantschluessel: [
      "Kein Vierkant, nirgends. Die Schleuse wird gerufen, nicht aufgeschlossen.",
    ],
    oilCan: ["Die Tasten klemmen nicht. Sie kennen ihn nur nicht."],
  },
  konbiniRegister: {
    reichsmark: (api) =>
      shopOpen(api)
        ? ["Die Münzschächte warten. Aber Layard hat nichts, was er bezahlen müsste."]
        : ["Der Münzzähler steht auf 0000. Nachts wird nicht gezählt."],
  },
  konbiniE71Register: {
    reichsmark: (api) =>
      shopOpen(api)
        ? ["Layard hält eine Münze an den Schacht. Ohne Ware nimmt die Kasse sie nicht."]
        : ["Der Münzzähler steht auf 0000. Nachts wird nicht gezählt."],
  },
  cafeteriaCounter: {
    residentId: [
      "Der Ausweis allein bringt noch kein Essen. Dafür stehen zwei Leute hinter der Theke.",
    ],
    reichsmark: ["Auf der Theke liegt kein Zahlteller. Hier wird zugeteilt."],
  },
  cafeteriaPneumaticTube: {
    reichsmark: ["Geld in der Rohrpost kommt immer an. Man erfährt nur nicht, bei wem."],
    flyer: [
      "Layard hält das Blatt vor die Klappe. Wer in E70 die Post aufmacht, weiß er nicht. Er steckt es wieder ein.",
    ],
  },
  televisionE67: {
    painRadio: [
      "Er hält das Radio an den Bildschirm. Der Ton flackert nicht, das Bild auch nicht. Die beiden kennen sich nicht.",
    ],
  },
  wall: {
    painRadio: [
      "Er hält das ausgeschaltete Radio an die Wand. Einen Moment lang ist er nicht sicher, welches von beiden still ist.",
    ],
  },
  amp4603: {
    painRadio: [
      "Layard hält sein Radio neben das kleine graue Gerät obenauf. Zweimal dasselbe Gehäuse, zweimal derselbe Knopf. Nur steht das eine auf einem Verstärker.",
    ],
  },
  heatingControl: {
    oilCan: [
      "Ein Tropfen auf die Ventilspindel. Sie dreht sich jetzt leiser. Mehr ändert sich nicht.",
    ],
  },
};
REACTIONS.ralfHand = REACTIONS.ralfKnown;
REACTIONS.mikaelNpcAfter = REACTIONS.mikaelNpc;
REACTIONS.door5610 = { vierkantschluessel: ["Hier sitzt ein Kartenleser, kein Vierkant."] };

/** So lehnt jede Figur ab, womit sie nichts anfangen kann. */
const SHRUGS: Record<string, Lines> = {
  philippeNpc: [
    "Philippe dreht es einmal um und gibt es zurück. „Schön“, sagt er. „Und was soll ich damit, Layard?“",
  ],
  door2610Helka: [
    "„Was immer es ist“, sagt Helka durch die Tür, „legen Sie es nicht auf die Matte.“",
  ],
  bodoNpc: ["Bodo sieht es an, wie er ein Rohr ansieht. „Ist nicht kaputt. Also nichts für mich.“"],
  door2614Ennis: ["„Kann man das essen?“, fragt Ennis durch den Spalt. „Dann nicht.“"],
  miraInRoom: ["Mira zieht eine Augenbraue hoch. „Und jetzt?“"],
  kowalkSpot: ["Kowalk: „Auf den Tresen kommt nur, was auf ein Tablett gehört, Worag.“"],
  brustSpot: ["Brust: „Dafür liegt mir kein Vorgang vor.“"],
  vossbeckSpot: ["Vossbeck sieht nicht hin. „Nicht beantragt“, sagt er."],
  konbiniKroll: ["Kroll: „Ankauf machen wir nicht.“"],
  konbiniMinden: ["Minden schüttelt leise den Kopf. „Das behalten Sie besser.“"],
  lottiSpot: ["Lotti riecht daran und macht die Augen wieder zu."],
  receptionist: [
    "„Bitte nehmen Sie das wieder an sich“, sagt die Empfangsdame. „Fundsachen nehmen wir nur montags.“",
  ],
  okwuTalk: ["„Ist das ein Symptom?“, fragt Dr. Okwu. „Nein? Dann stecken Sie es ein.“"],
  nachbar2615: [
    "Er nimmt es, sieht es sich an und gibt es vorsichtig zurück. „Danke“, sagt er. „Ich habe hier alles.“",
  ],
  mikaelNpc: [
    "Mikael lässt die Hände liegen. „Behalten Sie es. Was ich hatte, hat mir auch niemand abgenommen.“",
  ],
  insaInPerson: [
    "„Das gehört nicht auf meinen Tisch, Worag“, sagt Insa. „Und auf Ihren vermutlich auch nicht.“",
  ],
  ralfKnown: ["Die Hand mit der Zigarette winkt ab. „Ich habe hier drin schon genug Sachen.“"],
  nerdDetlef: [
    "Detlef sieht nicht vom Bildschirm weg. „Passt das in einen Diskettenschacht? Nein? Eben.“",
  ],
  nerdSigi: [
    "„Ist das für die Kiste?“, fragt Sigi. „Da ist alles drin, was keiner will. Aber das willst du ja noch.“",
  ],
  nerdRuven: ["Ruven sucht die Schrauben daran. Es gibt keine. Er verliert das Interesse."],
  tjarkSpot: ["„Das hat dein Held nicht im Gepäck“, sagt Tjark."],
  yelvaSpot: ["Yelva schiebt es vom Charakterbogen herunter. „Da schreibe ich gerade.“"],
  bremSpot: ["„Kann ich das klauen?“, fragt Brem. „Nein? Dann ist es langweilig.“"],
  marvSpeak: [
    "MARV-9: „Sie halten mir etwas vor die Maske. Früher haben die Leute wenigstens geklopft.“",
  ],
  kora4603: ["Kora schüttelt den Kopf. Sie hat eine Hand an der Spule und will sie dort lassen."],
  gero4603: ["Gero: „Nicht auf den Verstärker legen. Nichts auf den Verstärker legen.“"],
  vera4603: ["„Schreiben kann man darüber“, sagt Vera. „Brauchen kann ich es nicht.“"],
  torben4603: ["Torben sucht ein Formular dafür, dann fällt ihm ein, wo er ist. „Nein. Danke.“"],
  setsuko4603: [
    "„Ein Geschenk?“, fragt Setsuko. „Dann müssten Sie es mir geben und weggehen.“ Layard behält es.",
  ],
  officers4603: ["Die beiden sehen auf seine Hände. Besser, er lässt alles in der Tasche."],
  sasse: ["„Nummer?“, fragt die Sachbearbeiterin. Es hat keine. Damit ist es erledigt."],
  zvsReceptionDesk: ["„Fundstelle, Erdgeschoss links, dienstags“, sagt der Empfang."],
  setsuko: ["Setsuko hält den Kopf schräg. „Hübsch“, sagt sie. „Aber ohne Punkte.“"],
  walter: [
    "Walter wiegt es in der Hand und hält es ans Ohr. „Strahlt nicht“, sagt er. „Uninteressant.“",
  ],
  hanne: ["„Werkzeug oder Kram?“, fragt Hanne. Sie dreht es einmal um. „Kram. Aber schöner.“"],
  herbert: ["„Dafür habe ich keine Signatur“, sagt Herbert. Es tut ihm leid."],
  korr: ["Korr sieht es an, dann seine erdigen Hände. „Besser nicht.“"],
  officeDoor: ["Er hält es vor die Tür. Dahinter ist niemand, der es ansehen könnte."],
  courtGate: ["„In die Schale“, sagt der Wachtmeister. „Oder in die Tasche. Nicht dazwischen.“"],
  courtReception: [
    "„Beweismittel reicht das Gericht ein“, heißt es am Empfang. „Nicht der Zeuge.“",
  ],
  courtHanne: ["„Steck das ein“, sagt Hanne leise. „Hier wird alles aufgeschrieben.“"],
  sunKorr: ["„Legen Sie’s zu den Äpfeln“, sagt Korr. Layard behält es dann doch."],
  sunKora: ["Kora schüttelt den Kopf. Sie hat beide Hände um den Becher gelegt."],
  sunPhilippe: ["„Heute nicht, Layard“, sagt Philippe. „Heute ist Sonntag.“"],
  sunSetsuko: ["„Später“, sagt Setsuko. „Erst das Brot, dann die Dinge.“"],
  sunNeighbor: ["Er sieht es an und lächelt. „Stellen Sie es irgendwo hin. Hier stört nichts.“"],
  bram: ["Bram schüttelt den Kopf und wischt weiter."],
};
for (const id of ["philippeSpot36", "philippeSpot46", "philippeSpot56", "philippeLobbySpot"])
  SHRUGS[id] = SHRUGS.philippeNpc;
SHRUGS.miraSpot46 = SHRUGS.miraInRoom;
SHRUGS.ralfHand = SHRUGS.ralfKnown;
SHRUGS.mikaelNpcAfter = SHRUGS.mikaelNpc;

export const reactionFor = (api: GameApi, item: InventoryItemId, target: string) => {
  const r = REACTIONS[target]?.[item];
  return typeof r === "function" ? r(api) : r;
};
export const shrugFor = (target: string): Lines | undefined => SHRUGS[target];

/** Zwei Gegenstände aneinandergehalten; Reihenfolge egal. */
const PAIRS: [InventoryItemId, InventoryItemId, Lines][] = [
  [
    "painRadio",
    "flyer",
    [
      "Eine Frage, auf die niemand antwortet, und ein Sender, den niemand gefragt hat. Layard legt beides zurück.",
    ],
  ],
  ["painRadio", "oilCan", ["Am Radio quietscht nichts."]],
  [
    "painRadio",
    "sicherungen",
    ["Alle durchgebrannt, und keine passt. Das Radio läuft mit Batterien."],
  ],
  [
    "pencilStub",
    "quittungBlankoB",
    ["Layard setzt den Stift an. Ohne Gegenzeichnung ist es nur ein ausgefüllter Zettel."],
  ],
  [
    "quittungBlankoB",
    "b3Authorization",
    ["Das dünne Carbonpapier liegt genau über dem Siegel. Jetzt fehlt nur noch etwas zum Reiben."],
  ],
  [
    "siegelAbdruck",
    "quittungBlankoB",
    ["Abdruck und Quittungsbogen. Damit kann Layard nichts anfangen. Kowalk schon."],
  ],
  ["siegelAbdruck", "pencilStub", ["Nachziehen würde man sehen. Der Abdruck ist gut, wie er ist."]],
  [
    "condom",
    "medMask",
    ["Beides aus demselben Automaten, beides zum Schutz. Mehr haben sie nicht gemeinsam."],
  ],
  [
    "condom",
    "peppermint",
    ["Der Automat hat offenbar einen Plan für den Abend. Layard hat keinen."],
  ],
  ["condom", "eilpostBuechse", ["Die Büchse ist angekommen. Sie muss nirgends mehr dicht sein."]],
  ["peppermint", "teeRalf", ["Der Tee riecht schon nach Pfefferminz. Das reicht."]],
  ["teeRalf", "bodoThermos", ["Umfüllen? Der Deckel der Kanne klemmt."]],
  [
    "oilCan",
    "bodoThermos",
    [
      "Ein Tropfen Öl am Gewinde, und der Deckel geht auf. Drinnen: kalter Tee, sehr alt. Layard macht wieder zu.",
    ],
  ],
  [
    "kantinenverordnung",
    "e67Handbook",
    [
      "Übereinandergelegt sind sie so hoch wie ein Graubrot. Nach der Kantinenverordnung darf man nur eines davon essen.",
    ],
  ],
  [
    "kantinenverordnung",
    "paragraphenNotizbuch",
    [
      "Das meiste hat Layard schon abgeschrieben. Den Rest versteht er nicht, und das steht auch im Notizbuch.",
    ],
  ],
  [
    "residentId",
    "rechercheSchreiben",
    ["Zusammen sagen sie, wer er ist und was er darf. Es ist erstaunlich wenig Papier."],
  ],
  ["residentId", "vorladung", ["Der Name stimmt auf beiden. Er hatte kurz gehofft."]],
  ["vierkantschluessel", "b3Ration", ["Der Schlüssel öffnet den Keller, keine Dose."]],
  [
    "vierkantschluessel",
    "eilpostBuechse",
    ["Die Büchse hat keinen Vierkant. Und sie ist für Helka, nicht für ihn."],
  ],
  [
    "vierkantschluessel",
    "wartungsnotiz5610",
    ["Eine Karte für oben, ein Schlüssel für unten. Beides von Bodo."],
  ],
  [
    "fullerZettel",
    "gfaManifest",
    [
      "Hannes Zettel sagt, wie man die Welt umbaut. Walters Manifest sagt, wer es verhindert. Nebeneinander sehen sie aus wie ein Briefwechsel.",
    ],
  ],
  [
    "flyer",
    "rechercheSchreiben",
    [
      "Das eine Blatt bittet um eine Definition, das andere gibt ihm das Recht zu fragen. Sie passen fast zusammen.",
    ],
  ],
  [
    "flyer",
    "e67Handbook",
    [
      "Layard sucht „Resonanz-Hygiene“ im Handbuch. Er findet das Wort neunmal. Eine Erklärung findet er nicht.",
    ],
  ],
  [
    "okwuListe",
    "paramedicsReport",
    [
      "Einer von einunddreißig. Auf dem Bericht hat er eine Uhrzeit, auf der Liste nur noch eine Dauer.",
    ],
  ],
  [
    "erhebungsmappe",
    "pencilStub",
    ["Ein Stempel lässt sich nicht mit Bleistift eintragen. Er hat kurz daran gedacht."],
  ],
  ["einkaufsnetz", "miraEinkauf", ["Die Tüte trägt sich schon selbst."]],
  [
    "einkaufsnetz",
    "sicherungen",
    ["Die Kiste passt hinein. Die Sicherungen passen auch hindurch."],
  ],
  [
    "briefAnVater",
    "pencilStub",
    [
      "Eine Adresse fehlt. Aber wenn Ennis gewusst hätte, was dort stehen soll, hätte er sie geschrieben.",
    ],
  ],
  [
    "reichsmark",
    "residentId",
    ["Auf beidem ist ein Kopf. Der auf der Münze sieht zufriedener aus."],
  ],
];
const pairKey = (a: string, b: string) => [a, b].sort().join("|");
const PAIR_LINES = new Map(PAIRS.map(([a, b, lines]) => [pairKey(a, b), lines]));
export const pairLines = (a: string, b: string): Lines | undefined => PAIR_LINES.get(pairKey(a, b));

/** Alle genannten Ziele, für den Test gegen die Szenen. */
export const REACTION_TARGETS = new Set([
  ...Object.values(AS_CLICK).flat(),
  ...Object.keys(REACTIONS),
  ...Object.keys(SHRUGS),
]);
