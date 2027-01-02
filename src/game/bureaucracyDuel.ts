/**
 * Bürokratie-Duell — „Phrasen-Dreschen" (Akt I, Kantine 3602).
 *
 * Reines Daten-Modul: enthält den Korpus aller Phrasen und Konter, die
 * an Brusts Tresen und in Vossbecks Endrunde verwendet werden. Die
 * Mechanik des Duells (Runden, Tally, Lernen) lebt in den Dialog-Bäumen
 * `cafeteriaTrainingA/B/C` und `vossbeckDuel` — KEIN eigenes Overlay.
 *
 * Mechanik (umgesetzt in Dialog-Bäumen):
 *  - Brust greift mit einer Phrase an → Spieler wählt aus 4 Kontern.
 *    Treffer = Punkt für Layard. Fehler = Brust liefert den richtigen
 *    Konter NACH, und der Spieler kann ihn ins Phrasenbuch aufnehmen
 *    (EINZIGE Lernquelle im Duell — durch falsches Raten lernt Layard
 *    NICHTS).
 *  - In Layards Angriffsrunde wirft er selbst eine Phrase. Kennt der
 *    Gegner sie nicht → er kommt ins Stocken (Treffer). Sonst
 *    kontert er souverän (Fehler).
 *
 * Jeder Konter muss grammatisch und logisch auf seine Phrase passen, auch auf
 * die von Vossbeck. Angriffe müssen ohne Vorgeschichte funktionieren: Layard
 * eröffnet damit, niemand hat vorher etwas behauptet.
 *
 * Alle Strings sind ganze Sätze, i18n-konform.
 */

import type { StoryFlag } from "./types";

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
  /** Optionaler Lernhinweis fürs Phrasenbuch. */
  learnHint?: string;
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
    text: "Der Dienstweg führt über Sektor Vier, nicht über meinen Tresen.",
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
  },
  "c-stapel": {
    id: "c-stapel",
    shortLabel: "„Stapel umdrehen“",
    text: "Dann drehen Sie den Stapel um.",
    beats: ["p-stapel"],
    learnHint: "Ganz unten ist ganz oben, von der anderen Seite. Darauf kommt hier keiner.",
  },
  "c-nicht-zustaendig": {
    id: "c-nicht-zustaendig",
    shortLabel: "„Auf dem Schild steht das Gegenteil“",
    text: "Erstaunlich. Auf Ihrem Schild steht das Gegenteil.",
    beats: ["p-nicht-zustaendig"],
    learnHint: "Er müsste nachsehen, um zu widersprechen. Das Schild hängt auf meiner Seite.",
  },
  "c-termin": {
    id: "c-termin",
    shortLabel: "„Haben wir gerade“",
    text: "Den haben wir doch gerade.",
    beats: ["p-termin"],
    learnHint: "Ich bin da, er ist da, es ist eine Uhrzeit. Mehr ist ein Termin nicht.",
  },
  "c-formsache": {
    id: "c-formsache",
    shortLabel: "„Der Form halber genehmigen“",
    text: "Dann genehmigen Sie ihn. Rein der Form halber.",
    beats: ["p-formsache"],
    learnHint: "Wenn die Ablehnung nur eine Formsache ist, ist die Genehmigung auch nur eine.",
  },
  "c-vorgesetzte": {
    id: "c-vorgesetzte",
    shortLabel: "„Holen Sie ihn. Ich warte“",
    text: "Wunderbar. Holen Sie ihn. Ich warte.",
    beats: ["p-vorgesetzte", "pE-vorgesetzten-bluff"],
    learnHint: "Niemand will den Vorgesetzten wirklich holen. Der Vorgesetzte will es auch nicht.",
  },
  "c-aktenzeichen": {
    id: "c-aktenzeichen",
    shortLabel: "„Vergeben Sie eins“",
    text: "Dann vergeben Sie eins. Der Stempel liegt vor Ihnen.",
    beats: ["p-aktenzeichen"],
    learnHint: "Irgendjemand vergibt die Nummern ja. Meistens der, der danach fragt.",
  },
  "c-dienstweg": {
    id: "c-dienstweg",
    shortLabel: "„Abkürzung“",
    text: "Dann nehme ich die Abkürzung. Ich stehe gerade davor.",
    beats: ["p-dienstweg"],
    learnHint: "Der Dienstweg ist lang. Der Tresen ist sechzig Zentimeter tief.",
  },
  "c-vordruck": {
    id: "c-vordruck",
    shortLabel: "„Der richtige liegt griffbereit“",
    text: "So schnell erkannt? Dann liegt der richtige ja griffbereit.",
    beats: ["p-vordruck"],
    learnHint: "Wer den falschen auf einen Blick erkennt, kennt auch den richtigen.",
  },
  "c-sprechzeit": {
    id: "c-sprechzeit",
    shortLabel: "„Überstunden“",
    text: "Dann machen Sie gerade Überstunden. Ich verrate nichts.",
    beats: ["p-sprechzeit", "pE-stapel-hoheit"],
    learnHint: "Solange er mir sagt, dass die Sprechzeit vorbei ist, spricht er.",
  },
  "c-unterschrift": {
    id: "c-unterschrift",
    shortLabel: "„Sie sind der Zweite“",
    text: "Dann sind Sie der Zweite. Hier unten, bitte.",
    beats: ["p-unterschrift"],
    learnHint: "Die erste ist von mir. Für die zweite kommt jeder infrage, der einen Stift hält.",
  },
  "c-datenschutz": {
    id: "c-datenschutz",
    shortLabel: "„Ich behalte es für mich“",
    text: "Es geht um mich. Ich behalte es für mich.",
    beats: ["p-datenschutz"],
    learnHint: "Geschützt werde ich. Ich darf mir also alles sagen lassen.",
  },
  "c-quartalsende": {
    id: "c-quartalsende",
    shortLabel: "„In welchem Jahr?“",
    text: "Quartalsende, gut. In welchem Jahr?",
    beats: ["p-quartalsende"],
    learnHint: "Ein Quartal endet viermal im Jahr. Hier fragt nur keiner nach.",
  },
};

/**
 * Konter, die Layard von Anfang an im Phrasenbuch hat — sein Grundstock
 * aus zwei Jahrzehnten Aktenumlauf. Alle anderen Konter müssen im Spiel
 * verdient werden: Brust reicht sie nach einer verlorenen Runde nach.
 */
export const STARTER_COUNTERS: ReadonlySet<string> = new Set<string>([
  "c-immer-so",
  "c-nicht-zustaendig",
  "c-termin",
  "c-formsache",
]);

// ──────────────────────────────────────────────────────────────────
// ANGRIFFE (Layard eröffnet — Runde 3)
// ──────────────────────────────────────────────────────────────────

/** Was der Gegner auf einen Angriff erwidert. */
export interface AttackReply {
  /** Der Gegner kennt den Satz nicht und kommt ins Stocken: Punkt für Layard. */
  hit?: true;
  text: string;
  subtext?: string;
}

export interface AttackPhrase {
  id: string;
  text: string;
  brust: AttackReply;
  vossbeck: AttackReply;
}

/** Sätze, mit denen Bodo und Helka selbst gegen Brust gewonnen haben. Sie treffen immer. */
export interface LearnedAttack extends AttackPhrase {
  shortLabel: string;
  learnHint: string;
  /** Gesetzt, sobald Layard den Satz übernommen hat. */
  flag: StoryFlag;
}

export const LEARNED_ATTACKS: readonly LearnedAttack[] = [
  {
    id: "a-vorgesetzten-bodo",
    text: "Holen Sie doch bitte gleich Ihren Vorgesetzten. Ich warte hier — ich habe Zeit.",
    shortLabel: "„Holen Sie Ihren Vorgesetzten“",
    flag: "learnedAttackVorgesetzten",
    learnHint: "Von Bodo. Ohne Lächeln sagen. Danach nichts mehr sagen.",
    brust: {
      hit: true,
      text: "Den Vorgesetzten. Ja. Den könnte ich … Der ist sehr … Heute eher nicht.",
      subtext: "Brust sieht zum Hochregal, als könnte der Vorgesetzte dahinterstehen.",
    },
    vossbeck: {
      hit: true,
      text: "Meinen Vorgesetzten. — Das wird nicht nötig sein.",
      subtext: "Vossbeck setzt den Bleistift ab. Zum ersten Mal.",
    },
  },
  {
    id: "a-tuerschild-helka",
    text: "Lesen Sie mir bitte einmal Ihr eigenes Schild vor. Laut.",
    shortLabel: "„Lesen Sie Ihr Schild vor“",
    flag: "learnedAttackTuerschild",
    learnHint:
      "Von Helka. Die meisten haben ihr eigenes Schild nie gelesen. Es hängt ja auf unserer Seite.",
    brust: {
      hit: true,
      text: "Mein Schild. Da steht … Da steht im Wesentlichen … Das ist eine andere Frage.",
      subtext:
        "Brust beugt sich über den Tresen. Das Schild hängt immer noch auf der anderen Seite.",
    },
    vossbeck: {
      hit: true,
      text: "Mein Schild hängt außen. — Es ist sicher richtig.",
      subtext: "Vossbeck sieht zur Tür. Er steht nicht auf. Man merkt, dass er es erwogen hat.",
    },
  },
];

/**
 * Layards eigene Versuche: Er dreht den Behörden-Ton um. Je nach Gegner
 * treffen nur einige davon.
 */
export const OWN_ATTACKS: readonly AttackPhrase[] = [
  {
    id: "fa-hausflur",
    text: "Stehen Sie nicht eigentlich auf der Liste für die Hausflurreinigung?",
    brust: {
      hit: true,
      text: "Die Liste hängt … die hing letzte Woche noch … Welcher Tag ist heute?",
      subtext: "Brust sieht auf seine Hände. Dann auf den Boden. Der Boden ist nicht sauber.",
    },
    vossbeck: {
      text: "Ich stehe auf keiner Liste. Ich führe sie.",
    },
  },
  {
    id: "fa-anlage3",
    text: "Ihnen fehlt Anlage 3. Ohne die darf ich gar nicht mit Ihnen sprechen.",
    brust: {
      text: "Anlage 3 ist seit 94 außer Kraft, Bewohner Worag. Das hätten Sie nachschlagen können. In Anlage 3.",
    },
    vossbeck: {
      text: "Anlage 3 habe ich abgeschafft. Es hat sich niemand beschwert. Dafür war Anlage 3 da.",
    },
  },
  {
    id: "fa-sechs-wochen",
    text: "Das hätten Sie mich vor sechs Wochen fragen müssen.",
    brust: {
      text: "Habe ich. Sie haben nicht geantwortet. Das gilt als Zustimmung.",
    },
    vossbeck: {
      hit: true,
      text: "Vor sechs Wochen. Da war ich … Das lässt sich nicht ausschließen.",
      subtext: "Vossbeck blättert zurück. Sechs Wochen. Dann zur Sicherheit sieben.",
    },
  },
  {
    id: "fa-protokoll",
    text: "Das haben Sie in der letzten Sitzung selbst zu Protokoll gegeben.",
    brust: {
      text: "Das Protokoll führe ich, Bewohner Worag. Ich komme nie darin vor.",
    },
    vossbeck: {
      text: "Dann legen Sie es vor. — Eben.",
    },
  },
  {
    id: "fa-vorlauf",
    text: "Ich hatte mich angekündigt. Schriftlich, mit drei Wochen Vorlauf.",
    brust: {
      hit: true,
      text: "Schriftlich. Drei Wochen. Dann müsste das ja hier … oder hier …",
      subtext: "Brust hebt nacheinander drei Stapel an. Unter dem dritten liegt ein Löffel.",
    },
    vossbeck: {
      text: "Das ist richtig. Ich habe es nicht gelesen.",
    },
  },
  {
    id: "fa-akte",
    text: "Sehen Sie in meine Akte. Rückseite, unten links.",
    brust: {
      text: "Unten links ist der Kaffeefleck, Bewohner Worag. Den kenne ich. Der ist von mir.",
    },
    vossbeck: {
      hit: true,
      text: "Da steht nichts. — Warum steht da nichts?",
      subtext: "Vossbeck hat das Blatt umgedreht. Er hält es gegen das Licht.",
    },
  },
  {
    id: "fa-rundschreiben",
    text: "Laut Rundschreiben zwölf sind Sie dafür zuständig.",
    brust: {
      hit: true,
      text: "Zwölf? Ich habe elf. Und dreizehn. Dazwischen müsste doch …",
      subtext: "Brust zählt die Mappe durch. Er zählt sie noch einmal durch, diesmal von hinten.",
    },
    vossbeck: {
      text: "Rundschreiben zwölf ist nie erschienen. Ich habe es zurückgehalten.",
    },
  },
  {
    id: "fa-tarif",
    text: "Nach Tarif 3a sind Sie dazu verpflichtet.",
    brust: {
      text: "Tarif 3a ist das Graubrot, Bewohner Worag. Wie viele Scheiben?",
    },
    vossbeck: {
      text: "Tarif 3a ist der Speiseplan. Ich stehe nicht darauf.",
    },
  },
  {
    id: "fa-fussnote",
    text: "Haben Sie die Fußnote auf Seite acht gelesen?",
    brust: {
      hit: true,
      text: "Die Fußnote. Selbstverständlich. Die auf Seite …",
      subtext: "Brust blättert. Das Heft hat sieben Seiten.",
    },
    vossbeck: {
      text: "Fußnoten sind in meiner Verordnung nicht vorgesehen. Sie lenken vom Text ab.",
    },
  },
];
