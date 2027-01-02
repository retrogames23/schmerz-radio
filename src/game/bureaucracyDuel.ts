/**
 * Bürokratie-Duell (Akt I, Kantine 3602 und Zimmer 3603).
 *
 * Reines Daten-Modul: alle Phrasen, Antworten und Eröffnungen. Der Ablauf
 * steht in den Dialog-Bäumen (`dialogs/bureaucracyDuel.ts`).
 *
 *  - Der Gegner sagt eine Phrase, Layard wählt eine Antwort aus dem
 *    Phrasenbuch. Trifft sie, reagiert der Gegner mit einem eigenen Satz.
 *    Trifft sie nicht, sagt Brust die richtige vor, und sie steht danach im
 *    Phrasenbuch. Vossbeck sagt nichts vor.
 *  - Einmal je Fall eröffnet Layard. Brust kennt jede Vorschrift, weiß aber
 *    nie, wo etwas liegt. Vossbeck findet alles, verträgt aber keine Lücke.
 *
 * Jede Antwort passt nur auf ihre eigene Phrase: Liest sich eine falsche
 * genauso gut, ist die Runde unfair. Eröffnungen funktionieren ohne
 * Vorgeschichte, niemand hat vorher etwas behauptet.
 *
 * Alle Strings sind ganze Sätze, i18n-konform.
 */

/** Eine Behörden-Phrase, mit der ein Gegner angreift. */
export interface Phrase {
  id: string;
  shortLabel: string;
  text: string;
}

/** Ein Konter — Layards schlagfertige Antwort. Landet im Phrasenbuch. */
export interface Counter {
  id: string;
  shortLabel: string;
  text: string;
  /** Phrasen-IDs, die dieser Konter humorvoll erledigt. */
  beats: string[];
  /** Layards Notiz im Phrasenbuch. */
  learnHint: string;
  /** Was Brust sagt, wenn die Antwort sitzt, mit dem Punkt für Layard. */
  brust: string;
  /** Dasselbe für Vossbeck, wo er die Phrase verwendet. */
  vossbeck?: string;
}

// ──────────────────────────────────────────────────────────────────
// PHRASEN-KORPUS (Brust- + Vossbeck-Angriffe)
// ──────────────────────────────────────────────────────────────────

export const PHRASES: Record<string, Phrase> = {
  // Trainingsphrasen — Brust feuert sie an seinem Tresen.
  "p-immer-so": {
    id: "p-immer-so",
    shortLabel: "Tradition",
    text: "Das haben wir hier schon immer so gemacht.",
  },
  "p-stapel": {
    id: "p-stapel",
    shortLabel: "Stapel-Bluff",
    text: "Ihr Vorgang liegt im Stapel ganz unten.",
  },
  "p-nicht-zustaendig": {
    id: "p-nicht-zustaendig",
    shortLabel: "Nicht-Zuständigkeit",
    text: "Dafür bin ich nicht zuständig.",
  },
  "p-termin": {
    id: "p-termin",
    shortLabel: "Terminzwang",
    text: "Dafür bräuchten Sie einen Termin.",
  },
  "p-formsache": {
    id: "p-formsache",
    shortLabel: "Reine Formsache",
    text: "Ihr Antrag ist abgelehnt. Eine reine Formsache.",
  },
  "p-vorgesetzte": {
    id: "p-vorgesetzte",
    shortLabel: "Vorgesetzten-Drohung",
    text: "Das müsste ich erst meinem Vorgesetzten vorlegen.",
  },
  "p-aktenzeichen": {
    id: "p-aktenzeichen",
    shortLabel: "Aktenzeichen fehlt",
    text: "Ohne Aktenzeichen nehme ich das gar nicht erst an, Bewohner.",
  },
  "p-dienstweg": {
    id: "p-dienstweg",
    shortLabel: "Dienstweg",
    text: "Das geht nur über den Dienstweg.",
  },
  "p-vordruck": {
    id: "p-vordruck",
    shortLabel: "Falscher Vordruck",
    text: "Sie verwenden den falschen Vordruck. So kann das nichts werden.",
  },
  "p-sprechzeit": {
    id: "p-sprechzeit",
    shortLabel: "Sprechzeit vorbei",
    text: "Die Sprechzeit ist vorbei. Kommen Sie morgen. Vielleicht.",
  },
  "p-unterschrift": {
    id: "p-unterschrift",
    shortLabel: "Unterschrift fehlt",
    text: "Ohne zweite Unterschrift ist das nur Papier.",
  },
  "p-datenschutz": {
    id: "p-datenschutz",
    shortLabel: "Datenschutz-Bluff",
    text: "Aus Datenschutzgründen darf ich Ihnen dazu nichts sagen.",
  },
  "p-quartalsende": {
    id: "p-quartalsende",
    shortLabel: "Quartalsende",
    text: "Vor Quartalsende wird das ohnehin nichts, Bewohner.",
  },

  // Endgame-Phrasen (Vossbeck) — kühler, distanzierter, derselbe Bautyp.
  "pE-tradition": {
    id: "pE-tradition",
    shortLabel: "Vossbeck: Verfahren",
    text: "Bewohner Worag. Wir halten uns hier an Verfahren, die sich seit Jahrzehnten bewährt haben.",
  },
  "pE-stapel-hoheit": {
    id: "pE-stapel-hoheit",
    shortLabel: "Vossbeck: Sprechzeit",
    text: "Meine Sprechzeit ist seit vier Minuten beendet, Bewohner.",
  },
  "pE-vorgesetzten-bluff": {
    id: "pE-vorgesetzten-bluff",
    shortLabel: "Vossbeck: Vorgesetzter",
    text: "Einen Vorgang dieser Tragweite entscheidet allein mein Vorgesetzter.",
  },
};

// ──────────────────────────────────────────────────────────────────
// KONTER-KORPUS (Layards Antworten — landen im Phrasenbuch)
// ──────────────────────────────────────────────────────────────────

export const COUNTERS: Record<string, Counter> = {
  "c-immer-so": {
    id: "c-immer-so",
    shortLabel: "„Sieht man dem Sektor an“",
    text: "Das sieht man dem Sektor auch an.",
    beats: ["p-immer-so", "pE-tradition"],
    learnHint:
      "Gegen alles, was „schon immer“ so war. Widerlegen kann es niemand. Man muss nur aus dem Fenster sehen.",
    brust: "Ich weiß. Ich gehe jeden Morgen hindurch. — Punkt Worag.",
    vossbeck: "Deshalb sind die Jalousien unten. — Punkt Worag.",
  },
  "c-stapel": {
    id: "c-stapel",
    shortLabel: "„Stapel umdrehen“",
    text: "Dann drehen Sie den Stapel um.",
    beats: ["p-stapel"],
    learnHint: "Ganz unten ist ganz oben, von der anderen Seite. Darauf kommt hier keiner.",
    brust: "Dann läge mein eigener oben. — Punkt Worag.",
  },
  "c-nicht-zustaendig": {
    id: "c-nicht-zustaendig",
    shortLabel: "„Wofür sind Sie zuständig?“",
    text: "Wofür sind Sie denn zuständig? Dann nehme ich das.",
    beats: ["p-nicht-zustaendig"],
    learnHint: "Für irgendetwas muss er da sein. Es fragt nur nie jemand.",
    brust: "Das hat noch niemand gefragt. — Punkt Worag.",
  },
  "c-termin": {
    id: "c-termin",
    shortLabel: "„Haben wir gerade“",
    text: "Den haben wir doch gerade.",
    beats: ["p-termin"],
    learnHint: "Ich bin da, er ist da, es ist eine Uhrzeit. Mehr ist ein Termin nicht.",
    brust: "Dann ist es mein erster heute. — Punkt Worag.",
  },
  "c-formsache": {
    id: "c-formsache",
    shortLabel: "„Der Form halber genehmigen“",
    text: "Dann genehmigen Sie ihn. Rein der Form halber.",
    beats: ["p-formsache"],
    learnHint: "Wenn die Ablehnung nur eine Formsache ist, ist die Genehmigung auch nur eine.",
    brust: "Genehmigt. — Das Wort habe ich lange nicht benutzt. — Punkt Worag.",
  },
  "c-vorgesetzte": {
    id: "c-vorgesetzte",
    shortLabel: "„Holen Sie ihn. Ich warte“",
    text: "Wunderbar. Holen Sie ihn. Ich warte.",
    beats: ["p-vorgesetzte", "pE-vorgesetzten-bluff"],
    learnHint: "Ohne Lächeln sagen. Danach nichts mehr sagen.",
    brust: "Der sitzt nebenan. Er war seit dem Frühjahr nicht hier. Ich lege ihm trotzdem alles hin. — Punkt Worag.",
    vossbeck: "Das wird nicht nötig sein. Ich schreibe ihm seit Jahren. Er antwortet nicht. — Punkt Worag.",
  },
  "c-aktenzeichen": {
    id: "c-aktenzeichen",
    shortLabel: "„Vergeben Sie eins“",
    text: "Dann vergeben Sie eins. Der Stempel liegt vor Ihnen.",
    beats: ["p-aktenzeichen"],
    learnHint: "Irgendjemand vergibt die Nummern ja. Meistens der, der danach fragt.",
    brust: "Ich habe noch nie eines vergeben. Nehmen Sie die Sieben. — Punkt Worag.",
  },
  "c-dienstweg": {
    id: "c-dienstweg",
    shortLabel: "„Er endet hier“",
    text: "Auf dem bin ich gekommen. Er endet an Ihrem Tresen.",
    beats: ["p-dienstweg"],
    learnHint: "Zwei Korridore und ein Aufzug. Länger ist er nicht.",
    brust: "Hier kommt selten jemand an. — Punkt Worag.",
  },
  "c-vordruck": {
    id: "c-vordruck",
    shortLabel: "„Der richtige liegt griffbereit“",
    text: "So schnell erkannt? Dann liegt der richtige ja griffbereit.",
    beats: ["p-vordruck"],
    learnHint: "Wer den falschen auf einen Blick erkennt, kennt auch den richtigen.",
    brust: "Es ist der letzte. Ich hatte ihn aufgehoben. — Punkt Worag.",
  },
  "c-sprechzeit": {
    id: "c-sprechzeit",
    shortLabel: "„Lesen Sie die Zeiten vor“",
    text: "Lesen Sie mir bitte einmal die Zeiten auf Ihrem Schild vor. Laut.",
    beats: ["p-sprechzeit", "pE-stapel-hoheit"],
    learnHint: "Kaum einer kennt das eigene Schild. Es hängt ja auf unserer Seite.",
    brust: "Da steht eine Stunde länger. Ich weiß. Ich hoffe jeden Tag, dass es keiner liest. — Punkt Worag.",
    vossbeck: "Mein Schild hängt außen. — Es ist sicher richtig. — Punkt Worag.",
  },
  "c-unterschrift": {
    id: "c-unterschrift",
    shortLabel: "„Sie sind der Zweite“",
    text: "Dann sind Sie der Zweite. Hier unten, bitte.",
    beats: ["p-unterschrift"],
    learnHint: "Die erste ist von mir. Für die zweite kommt jeder infrage, der einen Stift hält.",
    brust: "Sonst werde ich immer nur als Zeuge gebraucht. — Punkt Worag.",
  },
  "c-datenschutz": {
    id: "c-datenschutz",
    shortLabel: "„Ich behalte es für mich“",
    text: "Es geht um mich. Ich behalte es für mich.",
    beats: ["p-datenschutz"],
    learnHint: "Geschützt werde ich. Ich darf mir also alles sagen lassen.",
    brust: "Dann sage ich es Ihnen leise. Es steht nichts drin. — Punkt Worag.",
  },
  "c-quartalsende": {
    id: "c-quartalsende",
    shortLabel: "„In welchem Jahr?“",
    text: "Quartalsende, gut. In welchem Jahr?",
    beats: ["p-quartalsende"],
    learnHint: "Ein Quartal endet viermal im Jahr. Hier fragt nur keiner nach.",
    brust: "Das hat man mir nicht gesagt. Ich warte auch. — Punkt Worag.",
  },
};

/**
 * Konter, die Layard von Anfang an im Phrasenbuch hat — sein Grundstock
 * aus zwei Jahrzehnten Aktenumlauf. Die anderen sagt Brust ihm nach einer
 * verlorenen Runde vor. Zwei davon kennen auch Bodo und Helka.
 */
export const STARTER_COUNTERS: ReadonlySet<string> = new Set<string>([
  "c-immer-so",
  "c-nicht-zustaendig",
  "c-termin",
  "c-formsache",
]);

// ──────────────────────────────────────────────────────────────────
// ERÖFFNUNGEN (Layard beginnt — Runde 3)
// ──────────────────────────────────────────────────────────────────

/**
 * Worauf die Eröffnung zielt:
 *  - `ort`: Der Gegner muss etwas suchen. Damit kommt Brust ins Stocken.
 *  - `luecke`: Dem Gegner ist etwas entgangen. Damit kommt Vossbeck ins Stocken.
 *  - `regel`: Eine Vorschrift. Die kennen beide besser als Layard.
 */
export type OpeningKind = "ort" | "luecke" | "regel";

export const WEAK_SPOT = { brust: "ort", vossbeck: "luecke" } as const satisfies Record<
  string,
  OpeningKind
>;

export type Opponent = keyof typeof WEAK_SPOT;

/** Was der Gegner erwidert. Regie nur, wo er ins Stocken kommt. */
export interface OpeningReply {
  text: string;
  subtext?: string;
}

export interface Opening {
  id: string;
  kind: OpeningKind;
  text: string;
  brust: OpeningReply;
  vossbeck: OpeningReply;
}

export const OPENINGS: readonly Opening[] = [
  {
    id: "fa-hausflur",
    kind: "ort",
    text: "Wo hängt eigentlich die Liste für die Hausflurreinigung?",
    brust: {
      text: "Die Liste hängt … die hing letzte Woche noch … Welcher Tag ist heute?",
      subtext: "Brust sieht zur Wand. Dort ist ein helles Rechteck. Eine Liste ist dort nicht.",
    },
    vossbeck: { text: "In der zweiten Schublade. Ich stehe nicht darauf. Ich führe sie." },
  },
  {
    id: "fa-vorlauf",
    kind: "ort",
    text: "Mein Schreiben müsste bei Ihnen liegen. Seit drei Wochen.",
    brust: {
      text: "Seit drei Wochen. Dann müsste es ja hier … oder hier …",
      subtext: "Brust hebt nacheinander drei Stapel an. Unter dem dritten liegt ein Löffel.",
    },
    vossbeck: { text: "Da liegt es. Ich habe es nicht gelesen." },
  },
  {
    id: "fa-rundschreiben",
    kind: "ort",
    text: "Wo haben Sie eigentlich das Rundschreiben zwölf?",
    brust: {
      text: "Zwölf? Ich habe elf. Und dreizehn. Dazwischen müsste doch …",
      subtext: "Brust zählt die Mappe durch. Er zählt sie noch einmal durch, diesmal von hinten.",
    },
    vossbeck: { text: "Hier. Es ist nie erschienen. Ich habe es zurückgehalten." },
  },
  {
    id: "fa-fussnote",
    kind: "ort",
    text: "Zeigen Sie mir bitte die Fußnote auf Seite acht.",
    brust: {
      text: "Die Fußnote. Selbstverständlich. Die auf Seite …",
      subtext: "Brust blättert. Das Heft hat sieben Seiten.",
    },
    vossbeck: {
      text: "Fußnoten sind in meiner Verordnung nicht vorgesehen. Sie lenken vom Text ab.",
    },
  },
  {
    id: "fa-anlage3",
    kind: "regel",
    text: "Nach Anlage 3 darf ich gar nicht mit Ihnen sprechen.",
    brust: {
      text: "Anlage 3 ist seit 94 außer Kraft, Bewohner Worag. Das hätten Sie nachschlagen können. In Anlage 3.",
    },
    vossbeck: {
      text: "Anlage 3 habe ich abgeschafft. Es hat sich niemand beschwert. Dafür war Anlage 3 da.",
    },
  },
  {
    id: "fa-tarif",
    kind: "regel",
    text: "Nach Tarif 3a sind Sie dazu verpflichtet.",
    brust: { text: "Tarif 3a ist das Graubrot, Bewohner Worag. Wie viele Scheiben?" },
    vossbeck: { text: "Tarif 3a ist der Speiseplan. Ich stehe nicht darauf." },
  },
  {
    id: "fa-sechs-wochen",
    kind: "luecke",
    text: "Das hätten Sie mich vor sechs Wochen fragen müssen.",
    brust: { text: "Habe ich. Sie haben nicht geantwortet. Das gilt als Zustimmung." },
    vossbeck: {
      text: "Vor sechs Wochen. Da war ich … Das lässt sich nicht ausschließen.",
      subtext: "Vossbeck blättert zurück. Sechs Wochen. Dann zur Sicherheit sieben.",
    },
  },
  {
    id: "fa-letzte-woche",
    kind: "luecke",
    text: "Letzte Woche haben Sie mir etwas anderes gesagt.",
    brust: {
      text: "Letzte Woche hatte ich dieselbe Antwort, Bewohner Worag. Ich habe nur die eine.",
    },
    vossbeck: {
      text: "Etwas anderes. — Dann fehlt mir ein Vermerk.",
      subtext: "Er schreibt das Datum auf einen leeren Zettel. Dahinter schreibt er nichts.",
    },
  },
  {
    id: "fa-akte",
    kind: "luecke",
    text: "In meiner Akte fehlt Ihr Vermerk.",
    brust: { text: "Der fehlt bei allen, Bewohner Worag. Ich vermerke nicht. Ich lege vor." },
    vossbeck: {
      text: "Da steht nichts. — Warum steht da nichts?",
      subtext: "Vossbeck hat das Blatt umgedreht. Er hält es gegen das Licht.",
    },
  },
];

/**
 * Was Layard sich über seine Gegner notiert, sobald eine Eröffnung gesessen hat.
 * Liegt mit den Antworten zusammen in `learnedParagraphs`.
 */
export const OPPONENT_NOTES: Record<Opponent, { id: string; shortLabel: string; text: string }> = {
  brust: {
    id: "n-brust",
    shortLabel: "Herr Brust",
    text: "Er kennt jede Vorschrift auswendig. Er weiß nur nie, wo etwas liegt.",
  },
  vossbeck: {
    id: "n-vossbeck",
    shortLabel: "Oberverwalter Vossbeck",
    text: "Er findet alles sofort. Er erträgt nur nicht, dass ihm etwas entgangen ist.",
  },
};
