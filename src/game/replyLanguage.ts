import type { NpcPersona } from "./npcPersonas";

/**
 * Sprache der KI-Antworten. Die Anweisungen bleiben deutsch und auf Deutsch
 * Wort für Wort gleich; für andere Sprachen wird nur die Sprachregel getauscht
 * und ein Abschnitt zum Ton angehängt. Der Server bedient viele Spieler
 * gleichzeitig, deshalb kommt die Sprache mit jeder Anfrage.
 */
export type ReplyLang = "de" | "en";

/** Nimmt nur bekannte Sprachen an. Alles andere, auch die Testsprache, ist Deutsch. */
export const replyLang = (value: unknown): ReplyLang => (value === "en" ? "en" : "de");

/** Tauscht die deutsche Sprachregel in einer Anweisung. */
export function inReplyLang(prompt: string, lang: ReplyLang): string {
  if (lang === "de") return prompt;
  return prompt
    .replaceAll("Antworte ausschließlich auf Deutsch", "Antworte ausschließlich auf Englisch")
    .replaceAll("Sprich Deutsch.", "Sprich Englisch.")
    .replace(/ Englische Brocken wie [^.]* kein Sprachwechsel\./, "");
}

const ENGLISH = [
  "SPRACHE — GEHT ALLEM ANDEREN VOR:",
  "- Deine Antwort ist vollständig auf Englisch, in britischer Schreibweise. Das gilt auch, wenn du auf Deutsch angesprochen wirst und obwohl Anweisungen, Erinnerungen und frühere Zeilen deutsch sind. Gib deren Inhalt auf Englisch wieder und zitiere sie nie auf Deutsch. Auch einzelne Wörter bleiben nicht deutsch stehen: »beer«, nicht »Bier«.",
  "- Übertrage den Ton, nicht die Wörter: natürliches, einfaches Englisch, kein übersetztes Deutsch. Kein Akzent, kein englischer Dialekt, keine ortsgebundenen Wendungen wie »love«, »mate« oder »right then«.",
  "- Verbotene Sätze sind auch auf Englisch verboten: nie »As an AI«, »I can't help with that«, »player« oder »user«.",
];

const ENGLISH_WORLD = [
  "- Die Welt bleibt, wo sie ist. Namen, Gebäude und Zimmernummern bleiben. Es heißt »Herr« und »Frau«, nie »Mr«, »Mrs« oder »Ms«.",
  "- »Siezen« und »Duzen« in deinen Fakten heißt auf Englisch: Nachname und förmlich, oder Vorname und vertraut. Sprich nie von »du« und »Sie«; wird der Wechsel selbst Thema, geht es um den Vornamen.",
  "- Feste Begriffe: Mandatsgebiet Mitteleuropa = Mandate Territory of Central Europe, Mandatsrat = Mandate Council, Etage 1 = Level 1, Aufgang = Stair, Leitstelle = Control Room, Hausmeister = caretaker, Aushang = notice, Vorgang = case, Aktenzeichen = case number, Formblatt = form, Tagescode = day code, Rohrpost = pneumatic post, Resonanz-Hygiene = resonance hygiene, Nährpaste = nutrient paste, Hausschwamm = dry rot, Gemeinschaftsraum = common room, Kneipe „Zum stillen Funk“ = The Silent Radio, Schmerz-Radio = pain radio, Sektorverwaltung = Sector Administration, Sektor-Zentralverwaltung = Central Sector Administration, Peilung = bearing, peilen = take a bearing, Wartungs-Klar = Maintenance Clear, Reichsmark bleibt. »Alles in Regel?« = »Everything in rule?«",
];

/** Abschnitt für eine Figur oder ein Amt. Auf Deutsch leer. */
export const replyStyle = (lang: ReplyLang): string =>
  lang === "de" ? "" : [...ENGLISH, ...ENGLISH_WORLD].join("\n");

/** Abschnitt für die Chaträume, wo niemand mit Herr Worag angeredet wird. */
export const chatRoomStyle = (lang: ReplyLang): string =>
  lang === "de"
    ? ""
    : [
        ...ENGLISH,
        "- Schreib, wie man 1997 in einem IRC-Raum tippt: klein, kurz, mit gelegentlichem »lol«, »cu« oder »np«, so wie es zur Person passt.",
      ].join("\n");

/** Abschnitt für das Auskunftssystem. Das Schlüsselwort liest das Terminal. */
export const auskunftStyle = (lang: ReplyLang): string =>
  lang === "de"
    ? ""
    : [
        replyStyle(lang),
        "- Amtston auf Englisch: Der Handelnde verschwindet (»Refusal is issued.«, »The document is not on file.«).",
        "- Die Zeile [DURCHSTELLEN: …] behält ihr deutsches Schlüsselwort. Nur der Name der Stelle darin ist englisch.",
      ].join("\n");

/**
 * Siezen und Duzen gibt es auf Englisch nicht. An ihre Stelle treten die
 * Anrede und volle oder verkürzte Formen (docs/UEBERSETZUNG.md, Abschnitt 3).
 */
export function englishAddress(persona: NpcPersona, familiar: boolean): string {
  if (familiar)
    return "Du bist mit Layard vertraut und nennst ihn bei Bedarf »Layard«, nie »Herr Worag«. Verkürzungen sind normal (»I don't«, »that's«, »Can you …«).";
  return `Du hältst höfliche Distanz zu Layard und nennst ihn bei Bedarf »${persona.anredeName ?? "Worag"}«, nie »Layard«. Verkürzungen sind selten (»I do not«, »that is«), Bitten sind förmlich (»Would you …«). Das gilt auch, wenn er vertraulich wird oder du gereizt bist.`;
}
