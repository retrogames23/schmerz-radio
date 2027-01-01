/**
 * Zentrale Sammelstelle aller narrativen Klartext-Texte für Cutscenes
 * und das Ending. Hier liegen die Untertitel/Tafel-Texte als reine Daten,
 * damit sie später leicht in eine andere Sprache übersetzt werden können
 * (z. B. `cutscenes.de.ts` / `cutscenes.en.ts`), ohne die UI-Komponenten
 * anfassen zu müssen.
 *
 * IDs / Flags / Item-Schlüssel bleiben sprach-agnostisch und liegen
 * weiterhin in `types.ts` bzw. den Spielmodulen.
 */

// ─── Paramedics-Cutscene ────────────────────────────────────────────

export type ParamedicsSpeaker = "SANITÄTER" | "LAYARD" | "SYSTEM";

export interface ParamedicsLine {
  speaker: ParamedicsSpeaker;
  /** Untertitel-Text (so wird er angezeigt). */
  text: string;
  /** Optionaler abweichender TTS-Text (für Sprach-Synthese-Aussprache). */
  speech?: string;
}

/**
 * Dialog-/System-Zeilen pro Beat. Reihenfolge entspricht den Beats in
 * `ParamedicsCutscene.tsx`. Stille Beats (z. B. die Eröffnung in 2613)
 * stehen hier als leere Liste.
 */
export const PARAMEDICS_LINES: ParamedicsLine[][] = [
  // Beat 0 — stille Vorgeschichte in Philippes Wohnung 2613.
  [],
  // Beat 1 — Sanitäter & Techniker vor 2615.
  [
    {
      speaker: "SANITÄTER",
      text: "Gehen Sie zurück. Wir brechen die Tür auf.",
    },
  ],
  // Beat 2 — Tür birst auf.
  [
    {
      speaker: "SYSTEM",
      text: "Beim dritten Schlag gibt die Tür nach. Sie schwingt auf.",
    },
  ],
  // Beat 3 — Innen: ausgemergelter Mann klopft.
  [
    {
      speaker: "SYSTEM",
      text: "Ein ausgemergelter Mann. Fahle Haut. Schlägt rhythmisch gegen die Wand.",
    },
    {
      speaker: "SYSTEM",
      text: "Layard nimmt seinen Mut zusammen und schaut ihm in die Augen.",
    },
  ],
  // Beat 4 — Close-up der grünen Augen.
  [
    {
      speaker: "SYSTEM",
      text: "Er erwartet tote, glasige Augen. Er findet eine seltsame Klarheit.",
    },
    {
      speaker: "SYSTEM",
      text: "Wie ein Portal in ein mystisches Universum. Layard wird das Bild nicht mehr los.",
    },
  ],
  // Beat 5 — Bergung & Protokoll-Übergabe.
  [
    {
      speaker: "SANITÄTER",
      text: "Kein A-, B- oder C-Problem. Transport mit Trage.",
    },
    {
      speaker: "LAYARD",
      text: "Brauchen Sie mich noch?",
    },
    {
      speaker: "SANITÄTER",
      text: "Ja. Ich drucke Ihnen das Protokoll. Verschlüsselt — für E67.",
    },
    {
      speaker: "SANITÄTER",
      text: "Wir schicken es per Rohrpost. Aber bitte reichen Sie es heute noch ein.",
    },
    {
      speaker: "LAYARD",
      text: "In Ordnung.",
    },
    {
      speaker: "SYSTEM",
      text: "Warum hat er ja gesagt? Er hätte nein sagen können.",
      speech: "Warum hat er, JA, gesagt? Er hätte auch NEIN sagen können.",
    },
  ],
];

/**
 * Beschreibung des Einsatzprotokoll-Items, das Layard am Ende der
 * Sanitäter-Cutscene ausgehändigt bekommt.
 */
export const PARAMEDICS_PROTOCOL_ITEM = {
  name: "Einsatzprotokoll (verschlüsselt)",
  description:
    "Ein versiegeltes Protokoll. Ziel: Gebäude E71, Zimmer 1534. Etikett: „Fall-ID 5245@E67@2615“.",
} as const;

// ─── Ending ────────────────────────────────────────────────────────

/** Ausgeschriebene deutsche Zahlwörter für die kleine Zahlenangabe im Ending. */
const NUM_WORDS = [
  "null",
  "einem",
  "zwei",
  "drei",
  "vier",
  "fünf",
  "sechs",
  "sieben",
  "acht",
  "neun",
  "zehn",
] as const;

function spell(n: number): string {
  return NUM_WORDS[n] ?? String(n);
}

/**
 * Erzeugt die Basis-Tafeln des Endings. `npcCount` ist die Anzahl der
 * Personen, mit denen Layard im Spielverlauf tatsächlich gesprochen hat.
 */
export function buildEndingBaseFrames(npcCount: number): string[][] {
  const peopleLine =
    npcCount === 1
      ? "Er hat heute mit einem Menschen geredet, den er gestern nicht kannte."
      : `Er hat heute mit ${spell(npcCount)} Menschen geredet, die er gestern nicht kannte.`;
  return [
    [
      "Layard legt den Hörer zurück.",
      "Auf dem Tisch: das Protokoll. Unverändert. Unzustellbar.",
      "An der Wand: das Telefon. Schwarzer Bakelit. Warm vom Hörer.",
    ],
    [
      "In seinem Kopf, langsam: Insas Stimme.",
      "„Bringen Sie es mir vorbei. Persönlich.“",
      "Und davor, leiser: „Das überrascht mich nicht.“",
    ],
    [
      "Layard tritt ans Fenster. Innenhof. Solaranlage. 48 Stunden Notstrom.",
      peopleLine,
      "Über manche von ihnen werden andere reden, sobald er das Zimmer verlässt.",
    ],
    [
      "Auf 104,6 — heute zum ersten Mal — kein Klopfen.",
      "Nur ein Rauschen. Vielleicht trägt es etwas. Vielleicht nicht.",
      "Layard nimmt das Protokoll in die Hand.",
      "Es ist leichter, als es am Nachmittag war.",
    ],
    [
      "Leitstelle E67. Etage 3, Aufgang 5, Tür 3502.",
      "Er schreibt die Nummer auf einen Zettel, obwohl er sie sich längst gemerkt hat.",
    ],
    [
      "Heute nicht mehr. Morgen.",
      "Er legt das Protokoll zurück auf den Tisch, mit dem Etikett nach oben.",
      "Zum ersten Mal seit langem gibt es jemanden, der darauf wartet.",
    ],
  ];
}

/** Zusatz-Tafeln, falls Layard den Flyer („Wer hält das andere Ende?“) hat. */
export const ENDING_FLYER_FRAMES: string[][] = [
  [
    "Neben dem Protokoll liegt ein gefaltetes Blatt.",
    "Eine junge Frau aus Korridor 46 hat es ihm in die Hand gedrückt.",
    "„Wer hält das andere Ende?“ — Z.K.S.",
  ],
  [
    "Er zerreißt das Blatt nicht. Er faltet es kleiner.",
    "Es passt jetzt unter das Protokoll.",
  ],
];

/** Statische Texte rund um den Abspann-Bildschirm. */
export const ENDING_UI_TEXT = {
  actLabel: "AKT I — ENDE",
  subtitle: "Schmerz-Radio auf 104,6 — Fortsetzung folgt",
  restart: "▸ Neu beginnen",
  continueButton: "▸ Akt II beginnen",
  coffee: "☕ Buy me a coffee",
  /** Atmosphäre-Chatter, falls eine Nachricht im Abspann „zerhackt" sein soll. */
  garbledChatter: "» … «",
} as const;

// ─── Gemeinsame Cutscene-Beat-Typen ────────────────────────────────

export type Act2BridgeBeatStyle =
  /** Schwarzer Bildschirm mit zentriertem Text (wie Ending-Tafeln). */
  | "black"
  /** Schwarzer Bildschirm mit gedämpftem Phosphor-Glow. */
  | "amber"
  /** Schwarzer Bildschirm mit dünner weißer Linie. */
  | "clinical";

export interface Act2BridgeBeat {
  /** Optionaler kleiner Header oben (Ort/Zeit), in CRT-Phosphor-Stil. */
  header?: string;
  /** Untertitel-/Erzähl-Zeilen für diesen Beat. */
  lines: string[];
  /** Visuelle Anmutung des Beats. */
  style: Act2BridgeBeatStyle;
}

// ─── Akt II · Auftragsmail (Vor-Ort-Recherche) ──────────────────────

/**
 * Tafeln der Cutscene am Morgen nach der Protokoll-Übergabe: Layard
 * schaltet das Terminal ein und findet den ersten Auftrag seiner
 * Laufbahn, der ihn aus dem Gebäude schickt.
 */
export const ACT2_ASSIGNMENT_BEATS: Act2BridgeBeat[] = [
  {
    header: "E67 · Wohnung 2611 · Freitag, 7. November 1997",
    style: "black",
    lines: [
      "Der Urlaubstag ist vorbei. Layard wacht ohne Wecker auf. Auf dem Tisch liegt das Protokoll, daneben der Zettel: Tür 3502.",
      "Er kocht Wasser, setzt sich vor das Terminal und tut, was er seit elf Jahren jeden Morgen tut: Postfach.",
    ],
  },
  {
    header: "Abteilung Informationsbeschaffung · Dienstpost",
    style: "clinical",
    lines: [
      "Betreff: Rechercheauftrag 28/1194 — Häufung Resonanz-Überlastungen, Sektor 28",
      "„Für den genannten Sektor liegt eine statistisch auffällige Häufung ärztlich festgestellter Resonanz-Überlastungen vor.“",
      "„Sie werden mit der Aufklärung der Ursachen beauftragt.“",
    ],
  },
  {
    style: "amber",
    lines: [
      "Layard liest den nächsten Absatz zweimal.",
      "„Abweichend von der üblichen Verfahrensweise ist eine Auswertung von Akten- und Zeitungsbeständen nicht ausreichend.“",
      "„Die Erhebung ist vor Ort durchzuführen. Befragen Sie Anwohner, ärztliches Personal und sonstige sachkundige Personen.“",
      "„Erster Erhebungsort: Gebäude E71.“",
      "Elf Jahre lang hat ihn niemand gebeten, mit jemandem zu reden.",
    ],
  },
  {
    style: "clinical",
    lines: [
      "„Das erforderliche Legitimationsschreiben liegt zur Abholung bereit: Kantinenverwaltung, Zimmer 3603.“",
      "„Ohne dieses Schreiben ist keine Befragung zulässig.“",
      "„Frist: unverzüglich. — Abteilung Informationsbeschaffung, Sektor 28.“",
    ],
  },
  {
    style: "black",
    lines: [
      "Layard bleibt sitzen, bis der Bildschirm dunkel wird.",
      "Dann zieht er den Mantel an.",
    ],
  },
];

/** Statische UI-Texte der Akt-II-Auftragscutscene. */
export const ACT2_ASSIGNMENT_UI_TEXT = {
  skipHint: "Esc / Enter überspringt · Klick · weiter",
} as const;

// ─── Akt III · Samstag, 8. November 1997 ────────────────────────────

/** Was die Tafeln über den Spielstand wissen müssen. */
export interface Act3Context {
  evidence: boolean;
  pursued: boolean;
  dropped: boolean;
  /** Liegt der Brief ohne Absender auf dem Tisch? */
  letter?: boolean;
  /** Hat Layard aus 4603 selbst angerufen? */
  called: boolean;
  /** Ende 3: Der Ordnungsdienst traf Layard in 4603 an. */
  arrested: boolean;
  /** Peilung und Bestellung liegen gestempelt in 5011. */
  bearing: boolean;
  order: boolean;
  /** Hat Dr. Okwu Layard ihre Liste gezeigt? */
  okwuList: boolean;
  /** Hat Layard das Urteil im Saal gehört? */
  verdict: boolean;
}

/** Freitagnacht und Samstagmorgen (früher das vorläufige Ende von Akt II). */
export const act3MorningFrames = (c: Act3Context): string[][] => [
  [
    c.evidence
      ? "Es wird Abend. Auf dem Tisch liegt der Durchschlag, blass, aber gut lesbar. Irgendwo in Sektor 28 liegt jetzt dasselbe Blatt auf einem anderen Schreibtisch, und dort brennt noch Licht."
      : "Es wird Abend. Der Bericht ist abgegeben, geklärt hat er nichts. Am Montag heftet ihn jemand ab, der ihn nicht liest.",
  ],
  [
    c.pursued
      ? "Layard liegt da und hört ins Haus. Etwas brummt, sehr tief, vielleicht eine Leitung. Er zählt Stockwerke, bis er einschläft."
      : c.dropped
        ? "Layard schließt die Tür ab und prüft es noch einmal. Draußen geht jemand vorbei, bleibt stehen, geht weiter. Es betrifft ihn nicht. Er sagt es sich ordentlich auf."
        : c.letter
          ? "Der Umschlag liegt noch auf dem Tisch. Auf der Rückseite steht nichts. Layard legt sich so hin, dass er ihn nicht sieht."
          : "Layard liegt da und hört ins Haus. Er hat heute mehr gefragt als sonst in einem Jahr. Keiner hat zurückgefragt.",
  ],
  [
    "Samstag, 8. November 1997.",
    "Es regnet, wie angekündigt. Im Haus sind mehr Leute als sonst, und man hört weniger von ihnen.",
    "Layard hat frei. Er weiß nicht genau, wovon.",
  ],
];

/** Ende 4: weder abgegeben noch gesucht. */
export const act3Ending4Frames = (c: Act3Context): string[][] => [
  [
    "Layard schließt die Wohnungstür ab.",
    "Es gibt Graubrot. Er isst zwei Scheiben im Stehen.",
    "Es schmeckt nach etwas. Er überlegt kurz, wonach, und lässt es.",
  ],
  ...(c.dropped
    ? [
        [
          "Der Umschlag liegt noch auf dem Tisch. „Nicht weiterverfolgt.“",
          "Er stellt den Becher darauf.",
        ],
      ]
    : []),
  [
    "Auf 104,6 ist alles wie immer. Niemand spricht, und es tut weh.",
    "Er dreht leiser. Nicht aus.",
  ],
  [
    "Kurz nach elf klopft es. Nicht an der Tür. In der Wand.",
    "Immer gleich schnell, ohne Pause.",
    "Er kennt das Tempo.",
  ],
  [
    "Dann klopft es doch an der Tür.",
    "„Layard? Sind Sie da? Hören Sie das auch?“",
    "Philippe wartet. Layard steht einen Schritt vor der Klinke und atmet leise.",
  ],
  [
    "Später kommen Schritte, schwer und kontrolliert. Eine Trage stößt an einen Türrahmen.",
    "Jemand sagt eine Wohnungsnummer. Layard hat sie verstanden.",
    "Er schreibt sie nicht auf.",
  ],
  [
    "Montag. Im Dienstpostfach liegt ein neuer Vorgang.",
    "„Rechercheauftrag 28/1231 — Häufung Resonanz-Überlastungen, Sektor 28“",
    "„Eine Auswertung von Akten- und Zeitungsbeständen ist ausreichend.“",
  ],
  [
    "Er muss dafür nicht einmal aus dem Haus.",
    "Layard kocht Wasser, setzt sich vor das Terminal und fängt an.",
  ],
];

const SUMMONS_LETTER = [
  "„Mandatsgericht Sektor 28. Sie werden als Zeuge geladen.“",
  "„Dienstag, 13. Januar 1998. Diese Ladung und Ihr Bewohnerausweis sind mitzuführen.“",
  "Das Wort „Zeuge“ ist unterstrichen. Mit Lineal.",
];

/** Ende 1, erster Teil: abgegeben, aber nicht gesucht. Bis zur Vorladung. */
export const act3SummonsFrames = (_c: Act3Context): string[][] => [
  [
    "Layard schließt die Wohnungstür ab.",
    "Es gibt Graubrot. Er isst zwei Scheiben im Stehen.",
  ],
  [
    "Kurz nach acht sind Schritte im Treppenhaus. Zwei Paar, gleich schnell.",
    "Layard steht hinter der Tür. Die Schritte erreichen seine Etage und gehen weiter nach oben.",
    "Er zählt mit. Eine Etage. Zwei.",
  ],
  [
    "Ein Klopfen, höflich. Eine Tür geht auf. Es wird nicht laut.",
    "Eine halbe Stunde später gehen mehr Füße hinunter, als hinaufgegangen sind.",
  ],
  [
    "Auf 104,6 ist nur noch Rauschen.",
    "Layard hört eine Weile zu. Dann schaltet er aus.",
  ],
  [
    "Zwei Monate lang fragt ihn niemand etwas.",
    "Im Januar liegt ein Brief im Postfach. Diesmal mit Absender.",
  ],
  SUMMONS_LETTER,
];

/** Ende 2: Die Gruppe hat selbst abgeschaltet. Die erste Tafel zeigt 4603. */
export const act3Ending2Frames = (c: Act3Context): string[][] => [
  [
    "Ende November.",
    "Vor 4603 liegt kein Brot mehr. Das Siegel ist weg, und es ist nicht abgeschlossen. Drinnen riecht es nach frischer Farbe.",
  ],
  [
    "Im Bestand hat die Wohnung jetzt eine Vorgangsnummer. Befund: kein Schwamm.",
    "Der Vorgang 28/1194 ist abgelegt. Es fragt niemand danach.",
  ],
  c.okwuList
    ? [
        "Dr. Okwus Liste hat für November noch zwei Zeilen. Dann keine mehr.",
        "Sie führt sie trotzdem weiter.",
      ]
    : ["Im November werden noch zwei Türen versiegelt. Dann keine mehr."],
  [
    "Samstags geht Layard nach E71, in Zimmer 1536. Manchmal sitzt Kora schon da.",
    "„Wie geht es Ihnen?“ — „Gut.“",
    "Sie glauben es ihm beide nicht. Sie kommen beide wieder.",
  ],
  [
    "Im Aufzug steht Mira. Sie hat ausgeschlafen, sagt sie, seit Wochen schon. Gemessen hat sie nichts.",
    "Layard sagt, das freue ihn. Er prüft nach, ob es stimmt.",
  ],
  [
    "Abends schaltet er das Radio ein. Auf 104,6 ist nur noch Rauschen.",
    "Er wartet, ob etwas durchkommt.",
    "Er lässt es an.",
  ],
];

/** Ende 5: nach dem Sonntag in der Laube. */
export const act3Ending5Frames = (_c: Act3Context): string[][] => [
  [
    "Ende November.",
    "Auf 104,6 ist nur noch Rauschen. An der Tür von 4603 klebt kein Siegel mehr. Befund: kein Schwamm.",
  ],
  [
    "Der Vorgang 28/1194 braucht noch ein Ergebnis. Layard schreibt: „Die Betroffenen waren allein.“",
    "Frau Sasse fragt, unter welchem Stichwort sie das ablegen soll.",
  ],
  [
    "Sonntags hält die Linie 28 jetzt an den Kleingärten, ohne dass jemand drückt.",
  ],
];

/** Ende 3, erster Teil: Der Ordnungsdienst war in 4603. Bis zur Vorladung. */
export const act3Ending3Frames = (c: Act3Context): string[][] => [
  [
    "Zwei Etagen hinunter. Layard schließt die Wohnungstür ab.",
    "Er legt den Durchschlag auf den Tisch. Blatt 3 von 3.",
  ],
  [
    c.called
      ? "Es war richtig, anzurufen. Er sagt es sich ordentlich auf. In der Manteltasche ist noch das Brot."
      : "Er hat ihnen nichts verschwiegen. Er hätte es ihnen nur früher sagen können.",
  ],
  [
    "Auf 104,6 ist nur noch Rauschen.",
    "Layard hört eine Weile zu. Dann schaltet er aus.",
  ],
  [
    "Zwei Monate lang fragt ihn niemand etwas. An der Tür von 1102 klebt ein Siegel, dahinter riecht es noch nach Farbe.",
    "Im Januar liegt ein Brief im Postfach. Diesmal mit Absender.",
  ],
  SUMMONS_LETTER,
];

/** Ende 1 und Ende 3, letzter Teil: nach dem Gericht. */
export const act3CourtEndFrames = (c: Act3Context): string[][] => [
  [
    "Vor dem Gericht liegt Streusand auf dem Schnee.",
    "Der Bus kommt pünktlich. Layard steigt hinten ein.",
  ],
  ...(c.verdict
    ? []
    : [["Das Urteil kommt mit der Post, eine Woche später. Zwei Seiten, geheftet. Er locht sie."]]),
  ...(c.bearing
    ? [
        [
          "Walters Tisch in 1103 ist leer. Man sieht auf dem Holz noch, wo die Geräte standen.",
          "„Werden gesondert geführt“, sagt Walter. Er macht trotzdem Kaffee.",
        ],
      ]
    : []),
  ...(c.order
    ? [
        [
          "Zu Weihnachten hatte Layard in Sektor 14 angerufen. Es hat lange geklingelt.",
          "Er wollte sich nur bedanken. Konrad Elsner nimmt nicht mehr ab.",
        ],
      ]
    : []),
  [
    c.okwuList
      ? "Dr. Okwus Liste ist seit November nicht länger geworden."
      : "Im Korridor 26 ist seit November niemand mehr abgeholt worden.",
    "Das ist die Wahrheit. Layard sagt sie sich manchmal vor.",
  ],
  c.arrested
    ? [
        "In der Abteilung sind sie freundlich zu ihm, freundlicher als vorher. Keiner setzt sich dazu.",
        "Im Korridor 11 grüßt ihn Setsuko. Sie grüßt jeden.",
      ]
    : [
        "Der Vorgang 28/1194 liegt im Archiv. „Vollständig“, sagt Frau Sasse. Es ist ihr höchstes Lob.",
        "Am nächsten Morgen liegt der nächste auf seinem Tisch. Ein anderer Betreff.",
      ],
  c.arrested
    ? [
        "Abends schaltet er das Radio ein. Auf 104,6 ist nur noch Rauschen.",
        "Da sendet niemand mehr. Er kennt jetzt alle fünf Namen.",
      ]
    : [
        "Abends schaltet er das Radio ein. Auf 104,6 ist nur noch Rauschen.",
        "Er hört eine halbe Stunde zu. Dann isst er.",
      ],
];

export const ACT3_UI_TEXT = {
  ending4Title: "ENDE — NICHT WEITERVERFOLGT",
  ending4Note: "Es gibt noch andere Ausgänge.",
  ending2Title: "ENDE — OHNE VORGANG",
  ending5Title: "ENDE — BESUCH",
  /** Nur unter Ende 2: was Layard noch nicht versucht hat. */
  ending2Hint: (invited: boolean) =>
    invited
      ? "In 4603 steckt noch ein leeres Blatt in der Schreibmaschine."
      : "In Korridor 26 hat jemand einen Satz nicht zu Ende gesagt.",
  ending1Title: "ENDE — VOLLSTÄNDIG",
  ending3Title: "ENDE — ALS ZEUGE",
  backToFriday: "▸ Ab Freitagabend neu spielen",
  /** Abgegebene Beweise bleiben abgegeben, und den Brief hat nicht jeder. */
  backHint: (evidence: boolean, letter: boolean) => {
    const ways = [
      ...(letter ? ["am Brief auf dem Tisch"] : []),
      ...(evidence ? [] : ["mit weiteren Belegen in Zimmer 5011"]),
    ];
    return [
      ways.length
        ? `Dann kannst du dich anders entscheiden: ${ways.join(" oder ")}.`
        : "Du kannst den Samstag noch einmal spielen und dich anders entscheiden.",
      ...(evidence ? ["Was in 5011 abgegeben ist, bleibt abgegeben."] : []),
      ...(letter
        ? []
        : ["Manches erfährst du in E71 nur, wenn du länger nachfragst, zum Beispiel bei Hanne in 1104."]),
    ].join(" ");
  },
  stay: "Am Samstag bleiben",
  stayCourt: "Noch im Gericht bleiben",
  skipHint: "Klick oder Enter · weiter",
  skip: "Überspringen ⏵⏵",
} as const;

// ─── Sektor-Schwelle-Cutscene (Klick auf entriegelte Schleuse) ───────

/**
 * Vier Tafeln in der Anmutung der Bridge-Cutscene: Layard steht vor der
 * offenen Schleusentür, ringt sich innerlich durch und tritt am Ende
 * tatsächlich hindurch. Ersetzt den früheren `feetWontMove`-Inline-Text.
 */
export const SECTOR_THRESHOLD_BEATS: Act2BridgeBeat[] = [
  {
    header: "Sektor 28 · Schleuse · E67",
    style: "black",
    lines: [
      "Und obwohl er intensiv daran denkt, durch die schwere Eisentüre zu gehen,",
      "raus aus E67 … seine Füße bewegen sich nicht.",
    ],
  },
  {
    style: "amber",
    lines: [
      "Wer bin ich, fragt sich Layard. Warum gehorcht mein Körper meinen Gedanken nicht?",
      "Vielleicht stimmt etwas nicht mit mir selbst. Die Beziehung zu ihm. Dieses Universum.",
      "Er hat es sich lange nicht mehr angesehen. Dabei ist er doch so neugierig.",
      "Vielleicht, denkt er, lassen sich die Schichten des inneren Klumpens, der sich um seine Gefühle gelegt hat, abtragen.",
      "Dafür sollte er sie sich anschauen. Gründlich und furchtlos. Wie ein Krieger in Babylon.",
      "Woher kommt jetzt dieses Bild?",
    ],
  },
  {
    style: "amber",
    lines: [
      "Was, so überlegt sich Layard, wenn ich dieses Protokoll nicht abliefere? Was ändert sich?",
      "Würde er bestraft werden?",
      "Die Idee, Freiheit zu besitzen, Handlungsfreiheit, hat fast etwas Verbotenes.",
      "Andererseits: E71. Eine andere Welt. Ein Abenteuer? Ein Grund, das Gebäude zu verlassen. Eine Aufgabe.",
    ],
  },
  {
    header: "Sektor 28 · Schleuse · jenseits",
    style: "black",
    lines: [
      "Seine Füße setzen sich in Bewegung. Layards Körper gehorcht ihm.",
      "Das Öffnen der Tür, die milde Abendkälte auf der Haut —",
      "— das fühlt sich fast nach Freiheit an.",
    ],
  },
];

/** Statische UI-Texte für die Sektor-Schwelle-Cutscene. */
export const SECTOR_THRESHOLD_UI_TEXT = {
  skipHint: "Esc / Enter überspringt · Klick · weiter",
} as const;
// ─── Mira repariert das Telefon (Akt I, Pflicht-Rätsel) ─────────────

/**
 * Bebilderte Cutscene: Mira geht mit Layard nach 2611, öffnet die
 * Anschlussdose, findet den durchgescheuerten Draht und klemmt neu.
 * Ersetzt die früheren SYSTEM-Zeilen am Anfang von `miraRepairScene`;
 * das Gespräch selbst läuft danach als Dialog weiter.
 */
export const MIRA_REPAIR_BEATS: Act2BridgeBeat[] = [
  {
    header: "E67 · Korridor 46 → 26",
    style: "black",
    lines: [
      "Mira geht zwei Schritte vor Layard. Der Werkzeuggürtel ist zwei Nummern zu groß und schlägt bei jedem Schritt gegen ihre Hüfte.",
      "Treppe, Korridor, Treppe. Sie sagt nichts. Es ist ein Dienstvorgang, kein Besuch.",
    ],
  },
  {
    header: "E67 · Wohnung 2611",
    style: "amber",
    lines: [
      "Vor der Tür klopft sie an — aus Gewohnheit, obwohl Layard den Schlüssel schon in der Hand hält.",
      "Drinnen sieht sie sich den Raum nicht an. Sie kniet sich vor die Anschlussdose und schraubt die Abdeckung ab.",
    ],
  },
  {
    style: "clinical",
    lines: [
      "Zwei Schrauben, dann liegt die Klemme frei. Staub, Kupfer, ein Geruch nach warmem Lack.",
      "Sie zieht eine Ader heraus und hält sie ins Licht: die Isolierung ist blank gescheuert.",
    ],
  },
  {
    style: "amber",
    lines: [
      "Sie klemmt neu, dreht die Dose zu und hebt ab.",
      "Ein Freizeichen. Dünn, aber da.",
    ],
  },
];

/** Statische UI-Texte für die Reparatur-Cutscene. */
export const MIRA_REPAIR_UI_TEXT = {
  skipHint: "Esc / Enter überspringt · Klick · weiter",
} as const;
