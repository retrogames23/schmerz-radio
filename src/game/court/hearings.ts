/**
 * Fremde Verfahren, die Layard sich ansehen kann, ohne dass sie auf ihn warten.
 *
 * Ein Verfahren ist eine Liste aus Sprecher und Text. Die Zeitpunkte ergeben
 * sich aus der Lesezeit. Alle beginnen mit der Gebäudeuhr (`clock.ts`); wer
 * später kommt, steigt mittendrin ein.
 */
export interface Hearing {
  id: string;
  room: string;
  /** Was auf dem Zettel neben der Tür steht. */
  notice: string;
  lines: HearingLine[];
  /** Danach ist der Saal leer. */
  endsAt: number;
}

export interface HearingLine {
  at: number;
  /** Ohne Sprecher: Man sieht etwas, niemand redet. */
  speaker?: string;
  text: string;
}

type Raw = [speaker: string | null, text: string, pauseMs?: number];

/** Lesezeit einer Zeile, bis die nächste kommt. */
export const readingTime = (text: string) => 2600 + text.length * 52;

function hearing(id: string, room: string, notice: string, raw: Raw[]): Hearing {
  let at = 0;
  const lines = raw.map(([speaker, text, pause = 0]) => {
    const line: HearingLine = { at, text, ...(speaker ? { speaker } : {}) };
    at += readingTime(text) + pause;
    return line;
  });
  return { id, room, notice, lines, endsAt: at };
}

/** Index der Zeile, die gerade dran ist. -1: Die Sitzung ist beendet. */
export function lineAt(h: Hearing, ms: number): number {
  if (ms >= h.endsAt) return -1;
  let i = 0;
  while (i + 1 < h.lines.length && h.lines[i + 1].at <= ms) i++;
  return i;
}

const R = "RICHTERIN";
const S = "STAATSANWALT";
const A = "ANWÄLTIN";
const P = "PROTOKOLLFÜHRER";

/** Saal 102: Der Angeklagte kommt nicht. */
export const ABSENT = hearing(
  "absent",
  "102",
  "Aufruf 8.30 Uhr. Dombrowski, Fahren ohne Fahrerlaubnis, dritter Fall. Öffentlich.",
  [
    [
      null,
      "Vier Leute sitzen da und sehen zur Tür. Als Layard hereinkommt, setzen sich alle gerade hin. Dann sehen sie, dass er es nicht ist.",
    ],
    [R, "Herr Dombrowski?"],
    [A, "Nein. Den würde ich erkennen."],
    [P, "Haben Sie ihn denn schon einmal gesehen?"],
    [A, "Auf einem Foto. In der Akte.", 2500],
    [R, "Ist er ordnungsgemäß geladen?"],
    [P, "Zugestellt am neunten Dezember. Er hat selbst unterschrieben."],
    [S, "Beim letzten Mal war er auch geladen."],
    [R, "Beim letzten Mal war er da, Herr Kollege. Am Tag davor."],
    [S, "Stimmt. Da saß hier die Erbengemeinschaft.", 3000],
    [R, "Wir geben ihm noch eine Viertelstunde. Draußen ist es glatt."],
    [null, "Der Staatsanwalt schraubt seine Thermoskanne auf. Es riecht nach Hagebutte.", 3000],
    [S, "Möchte jemand?"],
    [A, "Darf ich das annehmen? Von Ihnen?"],
    [S, "Es ist Tee."],
    [R, "Das nehmen wir nicht ins Protokoll."],
    [null, "Der Protokollführer nimmt die Hände von der Maschine.", 2500],
    [P, "Wo wohnt er denn?"],
    [A, "Draußen am Güterbahnhof. Der Bus fährt einmal die Stunde."],
    [S, "Dann könnte er ja mit dem Auto kommen."],
    [null, "Niemand lacht sofort. Dann lacht die Richterin, sehr kurz.", 3000],
    [A, "Er fährt morgens Brot aus. Um vier. Ohne den Wagen hat er die Arbeit nicht."],
    [R, "Das sagen Sie bitte, wenn er da ist."],
    [A, "Ich wollte es nur nicht vergessen.", 4000],
    [null, "Die Heizung klopft. Alle sehen zur Tür.", 3500],
    [P, "Das ist die Heizung."],
    [R, "Ich weiß, was das ist. Ich sitze hier seit elf Jahren.", 2500],
    [S, "Was macht Ihr Sohn? Spielt er noch Trompete?"],
    [R, "Posaune. Er ist jetzt länger als vorher."],
    [S, "Der Sohn?"],
    [R, "Der Ton."],
    [null, "Eine Weile sagt keiner etwas. Es ist nicht unangenehm.", 6000],
    [R, "Wie spät haben Sie es?"],
    [P, "Dieselbe Uhr wie Sie, Frau Vorsitzende. Sie hängt hinter Ihnen.", 2500],
    [
      R,
      "Gut. Fürs Protokoll: Der Angeklagte ist nicht erschienen. Entschuldigt hat er sich nicht.",
    ],
    [A, "Ich beantrage, neu zu terminieren. Bitte nicht vor zehn. Er schläft ja nach der Arbeit."],
    [S, "Von mir aus. Zehn passt mir auch besser."],
    [R, "Zehnter Februar, zehn Uhr. Dann kann er sich das merken."],
    [null, "Der Protokollführer tippt. Es ist der längste Satz des Vormittags."],
    [R, "Die Sitzung ist geschlossen. Kommen Sie gut nach Hause."],
    [
      null,
      "Sie packen ein. Der Staatsanwalt schüttelt die Kanne und trinkt den Rest aus dem Deckel.",
      4000,
    ],
    [
      null,
      "Die Anwältin rückt den leeren Stuhl neben sich an den Tisch. Dann geht auch sie.",
      3000,
    ],
  ],
);

export const HEARINGS: Hearing[] = [ABSENT];
