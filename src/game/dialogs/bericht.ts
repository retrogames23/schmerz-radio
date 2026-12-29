import type { DialogChoice, DialogLine, GameApi, StoryFlag } from "../types";
import { warnbriefWaiting } from "./warnbrief";

/**
 * Entscheidung A (Akt II): der Bericht zu 28/1194 und seine Belege.
 *
 * Gesagt hat Layard Frau Sasse beim ersten Besuch schon manches; das blieb
 * „Wahrnehmung“. Erst Papier macht einen Vorgang daraus. Er legt die
 * Blätter einzeln vor. Was gestempelt ist, bleibt dort.
 *
 * Regel: Die Verwaltung kommt der Gruppe nur auf die Spur, wenn sie einen
 * ORT und eine PERSON hat. Das Spiel spricht die Regel nicht aus.
 */
type Sheet = {
  id: string;
  flag: StoryFlag;
  leads?: "place" | "person";
  has: (api: GameApi) => boolean;
  label: string;
  /** Was das Blatt verrät und wen es trifft. */
  thought: string;
  /** Sasse, nachdem sie gestempelt hat. */
  stamped: string;
};

export const SHEETS: Sheet[] = [
  {
    id: "bearing",
    flag: "sheetBearing",
    leads: "place",
    has: (a) => a.hasFlag("walterBearing"),
    label: "Die Peilung aus 1103",
    thought:
      "Nordwest, dreihundert bis fünfhundert Meter. Darunter steht, wer gemessen hat und womit. Walter hat Kaffee gekocht und alles zweimal erklärt. Angemeldet ist davon kein einziges Gerät.",
    stamped:
      "Eine Richtung und eine Entfernung. Das hat hier noch niemand mitgebracht. — Das Gerät von Herrn Grewe wird gesondert geführt.",
  },
  {
    id: "order",
    flag: "sheetOrder",
    leads: "person",
    has: (a) => a.hasFlag("elsnerOrderTold"),
    label: "Das Telefonat mit Konrad Elsner",
    thought:
      "Hundertzwanzig Geräte, ein Bankscheck, eine Laderampe. Die Bank weiß, wer bezahlt hat. Layard würde sie es nicht sagen. Elsner hat geredet, weil er dachte, es ruft jemand an, der etwas gehört hat.",
    stamped:
      "Ein Bankscheck. Banken antworten uns, Herr Worag. Nicht gern, aber binnen einer Woche.",
  },
  {
    id: "letter",
    flag: "sheetLetter",
    leads: "person",
    has: (a) => a.hasFlag("gotWarnbrief"),
    label: "Der Brief ohne Absender",
    thought:
      "Eine schnelle Schrift und ein sehr genauer Punkt. Wer so schreibt, hat sicher schon einmal ein Formblatt ausgefüllt. Irgendwo liegt es und wartet auf einen Vergleich.",
    stamped:
      "Handschriftlich. Das ist gut, Handschriften haben wir. — Den Umschlag nehmen Sie bitte wieder mit. Umschläge führen wir nicht.",
  },
  {
    id: "name",
    flag: "sheetName",
    has: (a) => a.hasFlag("heardZeroIsInfinity"),
    label: "Ein Name: „Zero is Infinity“",
    thought: "Drei Wörter. Kein Ort, keine Leute. Er hat zweimal fragen müssen, um sie zu bekommen.",
    stamped:
      "Englisch. Ich lege es unter Z ab. Da liegt schon etwas, aber das ist eine Wäscherei.",
  },
  {
    id: "strip",
    flag: "sheetStrip",
    has: (a) => a.hasItem("vorgangsstreifen5610"),
    label: "Der Vorgangsstreifen aus E67",
    thought:
      "Vierunddreißigmal „nicht vorgesehen“, immer dieselbe Paraphe. Das ist das Blatt, für das er am meisten riskiert hat.",
    stamped:
      "Das sind ja unsere. — Bestandsauszüge gehen zurück an die Stelle, die sie betreffen. Die Stelle legt sie ab.",
  },
];

/** Blätter, die Layard hat und noch nicht abgegeben hat. */
export const openSheets = (api: GameApi) =>
  SHEETS.filter((s) => !api.hasFlag(s.flag) && s.has(api));

export type EvidenceResult = "solved" | "place" | "person" | "none";

/** Was die Verwaltung mit den gestempelten Blättern anfangen kann. */
export function evidenceResult(api: GameApi): EvidenceResult {
  const given = (l: "place" | "person") =>
    SHEETS.some((s) => s.leads === l && api.hasFlag(s.flag));
  if (given("place") && given("person")) return "solved";
  return given("place") ? "place" : given("person") ? "person" : "none";
}

/**
 * Für die vier Enden: gelten die Beweise als abgegeben? Nur wenn sie zur
 * Gruppe führen und der Bericht abgeschlossen ist.
 */
export const evidenceGiven = (api: GameApi): boolean =>
  api.hasFlag("reportFiled") && evidenceResult(api) === "solved";

/** Liegt die Mappe noch in Wohnung 2611? Muss zum Decal dort passen. */
export const folderWaiting = (api: GameApi): boolean =>
  api.hasFlag("act2Started") &&
  api.hasFlag("zvsIntakeDone") &&
  !api.hasFlag("tookReportFolder");

export function takeFolder(api: GameApi) {
  api.setFlag("tookReportFolder");
  api.addItem({
    id: "erhebungsmappe",
    name: "Mappe 28/1194",
    description:
      "Eine graue Dienstmappe. „Rechercheauftrag 28/1194, Erhebungsbericht, fällig 07.11.1997“. Darin liegt, was Layard herausgefunden und aufgeschrieben hat. Der Bericht selbst ist eine Seite lang und lässt viel Platz.",
  });
  const sheets = openSheets(api);
  api.showText([
    "Die Mappe zu 28/1194. Der Bericht ist heute fällig. Das Deckblatt hat Layard schon ausgefüllt, das kann er im Schlaf.",
    sheets.length
      ? `Was er dazulegen könnte: ${sheets.map((s) => s.label).join(" · ")}`
      : "Dazulegen könnte er nichts. Er hat nur, was er gesagt hat.",
    "[ Mappe 28/1194 eingesteckt. Ob etwas davon auf den Tisch in 5011 kommt, entscheidet er dort. ]",
  ]);
}

/** Zusätzliche Einträge in Sasses Verteiler. */
export function reportChoices(api: GameApi): DialogChoice[] {
  if (!api.hasItem("erhebungsmappe")) return [];
  if (!api.hasFlag("reportFiled"))
    return [{ text: "Ich bringe den Bericht zu 28/1194.", next: "m0" }];
  return openSheets(api).length
    ? [{ text: "Ich möchte zu 28/1194 etwas nachreichen.", next: "mMore" }]
    : [];
}

const file = (api: GameApi) => {
  api.setFlag("reportFiled");
  if (evidenceResult(api) === "solved") api.removeItem("erhebungsmappe");
};

const end = (id: string, speaker: DialogLine["speaker"], text: string): DialogLine => ({
  id,
  speaker,
  text,
  end: true,
});

function sheetLines(): Record<string, DialogLine> {
  const out: Record<string, DialogLine> = {};
  for (const s of SHEETS) {
    out[`t_${s.id}`] = {
      id: `t_${s.id}`,
      speaker: "SYSTEM",
      text: s.thought,
      choices: [
        {
          text: "[ Auf den Tisch legen. ]",
          next: `r_${s.id}`,
          action: (a) => {
            a.setFlag(s.flag);
            if (s.id === "strip") a.removeItem("vorgangsstreifen5610");
          },
        },
        { text: "[ In der Mappe lassen. ]", next: "mHub" },
      ],
    };
    out[`r_${s.id}`] = { id: `r_${s.id}`, speaker: "SASSE", text: s.stamped, next: "mHub" };
  }
  return out;
}

export const reportLines: Record<string, DialogLine> = {
  m0: {
    id: "m0",
    speaker: "SASSE",
    text: "28/1194. Auf Papier. — Was Sie mir gesagt haben, war Ihre Wahrnehmung. Was Sie mir hinlegen, wird gestempelt. Gestempeltes bleibt hier.",
    next: "mHub",
  },
  mMore: {
    id: "mMore",
    speaker: "SASSE",
    text: "Nachreichen ist zulässig. Dafür ist der Rand da.",
    next: "mHub",
  },
  mHub: {
    id: "mHub",
    speaker: "SASSE",
    text: "Was gehört dazu?",
    choicesFn: (api) => [
      ...openSheets(api).map((s) => ({ text: s.label, next: `t_${s.id}` })),
      { text: "Das ist alles.", next: "mAsk" },
      // Liegen Ort und Person gestempelt da, gibt es kein Zurück mehr.
      ...(evidenceResult(api) === "solved"
        ? []
        : [{ text: "Ich nehme die Mappe noch einmal mit.", next: "mLater" }]),
    ],
  },
  mLater: end(
    "mLater",
    "SASSE",
    "Fällig ist heute. Heute ist lang, Herr Worag.",
  ),
  mAsk: {
    id: "mAsk",
    speaker: "SASSE",
    text: "Ist das vollständig?",
    choicesFn: (api) => [
      {
        text: "Ja. Das ist vollständig.",
        next: `${openSheets(api).length ? "rest" : "end"}_${evidenceResult(api)}`,
        action: file,
      },
      { text: "Einen Moment noch.", next: "mHub" },
    ],
  },
  ...Object.fromEntries(
    (["solved", "place", "person", "none"] as const).map((r) => [
      `rest_${r}`,
      {
        id: `rest_${r}`,
        speaker: "SYSTEM",
        text: "Die Mappe unter seinem Arm ist nicht leer. Frau Sasse sieht es. Sie setzt den Haken trotzdem bei „vollständig“.",
        next: `end_${r}`,
      } satisfies DialogLine,
    ]),
  ),
  ...sheetLines(),

  end_solved: {
    id: "end_solved",
    speaker: "SYSTEM",
    text: "Sie legt zwei Blätter nebeneinander und liest sie noch einmal, erst das eine, dann das andere. Dann zieht sie das Telefon heran. Auf dem Gehäuse stehen vier Nummern. Sie wählt die, die nicht durchgestrichen ist.",
    next: "end_solved2",
  },
  end_solved2: {
    id: "end_solved2",
    speaker: "SASSE",
    text: "Sasse, Aufnahme. Ich habe hier einen Vorgang. — Nein. Einen richtigen.",
    next: "end_solved3",
  },
  end_solved3: end(
    "end_solved3",
    "SYSTEM",
    "Die Mappe kommt in die unterste Schublade, die ohne Kärtchen. Der Schlüssel dreht sich leicht. Layard bekommt einen Durchschlag und wird nicht gefragt, ob er ihn möchte.",
  ),
  end_place: end(
    "end_place",
    "SASSE",
    "Eine Privatmessung begründet einen Termin zur Nachmessung. Der nächste freie ist Mitte Januar. Bis dahin gilt sie als Richtung.",
  ),
  end_person: end(
    "end_person",
    "SASSE",
    "Dann wird man nachfragen, höflich. Einkaufen ist erlaubt, Briefe schreiben auch. Und wer höflich gefragt wird, weiß danach, dass gefragt wird.",
  ),
  end_none: end(
    "end_none",
    "SASSE",
    "Erhebung ohne Befund. — Das ist keine Schande, Herr Worag. Das ist die häufigste Sorte.",
  ),
};

/** Feierabend in 2611: Bett, sobald der Bericht abgegeben ist. */
export function evening(api: GameApi) {
  if (warnbriefWaiting(api)) {
    api.showText(["Nicht, solange da ein Umschlag auf dem Boden liegt."]);
    return;
  }
  api.setFlag("sawContentEnd");
  api.showText([
    evidenceGiven(api)
      ? "Es wird Abend. Auf dem Tisch liegt der Durchschlag, blass, aber gut lesbar. Irgendwo in Sektor 28 liegt jetzt dasselbe Blatt auf einem anderen Schreibtisch, und dort brennt noch Licht."
      : "Es wird Abend. Der Bericht ist abgegeben, geklärt hat er nichts. Morgen heftet ihn jemand ab, der ihn nicht liest.",
    api.hasFlag("searchPursued")
      ? "Layard liegt da und hört ins Haus. Etwas brummt, sehr tief, vielleicht eine Leitung. Er zählt Stockwerke, bis er einschläft."
      : api.hasFlag("searchDropped")
        ? "Layard schließt die Tür ab und prüft es noch einmal. Draußen geht jemand vorbei, bleibt stehen, geht weiter. Es betrifft ihn nicht. Er sagt es sich ordentlich auf."
        : "Suchen oder nicht: Danach fragt ihn heute niemand mehr. Er fragt sich selbst auch nicht.",
    "[ Hier endet der bisher spielbare Teil von Akt II. Die Geschichte wird fortgesetzt. ]",
    `[ ${[
      "Du kannst dich weiter frei bewegen.",
      ...(evidenceGiven(api) ? [] : ["Belege lassen sich in 5011 noch nachreichen."]),
      ...(api.hasFlag("gotWarnbrief")
        ? ["Ob Layard weitersucht, kannst du am Brief noch ändern."]
        : []),
    ].join(" ")} ]`,
  ]);
}
