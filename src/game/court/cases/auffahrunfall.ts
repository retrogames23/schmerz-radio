import { hearing } from "../hearing";

const R = "RICHTER";
const O = "GUTACHTER";
const K = "FRAU REIMANN";
const V = "HERR VOGT";

/**
 * Saal 104: ein Gutachter über Bremswege. Die Zahlen stimmen: Nässe mit 6 m/s²,
 * elfeinhalb Meter Spur, zehn km/h Restgeschwindigkeit ergeben rund 43 km/h.
 */
export const CRASH = hearing(
  "crash",
  "104",
  "Aufruf 8.30 Uhr. Reimann gegen Vogt, Auffahrunfall. Öffentlich.",
  [
    [
      null,
      "Ein hagerer Mann im Strickjackett steht neben einer Tafel. Vor ihm auf dem Tisch stehen zwei Spielzeugautos. Er rückt das hintere zurecht.",
    ],
    [O, "Ich beginne am besten mit dem Begriff des Weges."],
    [R, "Herr Osterkamp, es geht um eine Stoßstange."],
    [O, "Es geht immer um den Weg, Herr Vorsitzender. Die Stoßstange ist nur das Ende davon."],
    [null, "Der Richter macht eine Handbewegung, die alles bedeuten kann.", 2000],
    [O, "Der Anhalteweg besteht aus zwei Teilen. Aus dem Reaktionsweg und dem Bremsweg."],
    [O, "Den Reaktionsweg legt man zurück, während man noch gar nichts tut."],
    [V, "Ich habe sofort gebremst!"],
    [O, "Sofort ist etwa eine Sekunde, Herr Vogt. Bei den meisten Menschen. Bei gutem Schlaf."],
    [K, "Er hat sich eine Zigarette angezündet. Ich habe es im Spiegel gesehen."],
    [V, "Ich habe sie gesucht. Das ist etwas anderes."],
    [O, "Für den Weg ist es dasselbe.", 3000],
    [
      null,
      "Der Gutachter schreibt eine Zahl an die Tafel. Dann noch eine darunter, sehr ordentlich.",
    ],
    [
      O,
      "Bei fünfzig Kilometern in der Stunde fährt ein Wagen vierzehn Meter in der Sekunde. Genau sind es dreizehn Komma neun.",
    ],
    [R, "Nehmen wir vierzehn."],
    [O, "Ich würde gern bei dreizehn Komma neun bleiben."],
    [R, "Bitte.", 2500],
    [O, "Dazu kommt der Bremsweg. Er hängt von der Fahrbahn ab. An dem Morgen war sie nass."],
    [K, "Es hat geregnet, seit ich losgefahren war."],
    [O, "Auf nasser Straße rechne ich mit sechs Metern je Sekunde zum Quadrat."],
    [V, "Was für ein Quadrat?"],
    [O, "Die Sekunde. Die Sekunde ist zum Quadrat."],
    [null, "Herr Vogt sieht zum Richter. Der Richter sieht aus dem Fenster.", 3500],
    [O, "Macht noch einmal sechzehn Meter. Zusammen dreißig. Das ist länger als dieser Flur."],
    [R, "Haben Sie den Flur gemessen?"],
    [O, "Ich war früh da.", 3000],
    [
      O,
      "Nun zu den Spuren. Vor der Kreuzung hat die Polizei elf Meter fünfzig Bremsspur gefunden.",
    ],
    [O, "Am Ende dieser Spur stand Herr Vogt nicht. Am Ende dieser Spur stand Frau Reimann."],
    [K, "Ich stand da schon eine ganze Weile."],
    [O, "Zwei Sekunden. Aber ja, Sie standen."],
    [null, "Er schiebt das hintere Auto langsam gegen das vordere. Es klickt leise.", 3500],
    [O, "Aus den Dellen schließe ich auf ungefähr zehn Kilometer in der Stunde beim Aufprall."],
    [K, "Es war viel lauter als zehn."],
    [O, "Laut ist keine Einheit, Frau Reimann. Leider."],
    [
      O,
      "Rechnet man das zurück, war Herr Vogt zu Beginn der Spur dreiundvierzig Kilometer in der Stunde schnell.",
    ],
    [V, "Na also! Erlaubt sind fünfzig!"],
    [O, "Das ist richtig. Zu schnell waren Sie nicht."],
    [V, "Dann kann ich ja gehen."],
    [O, "Sie waren zu nah.", 4000],
    [
      null,
      "Der Gutachter nimmt ein Maßband aus der Tasche, legt es hin und lässt es dann doch zu.",
    ],
    [R, "Wie nah denn, Herr Osterkamp? In einem Satz, wenn es geht."],
    [O, "Zwölf Meter."],
    [R, "Danke."],
    [O, "Das war der Satz. Jetzt würde ich ihn gern erklären."],
    [
      null,
      "Der Richter schreibt etwas auf seinen Block. Von hinten sieht es aus wie Kreise.",
      3000,
    ],
    [
      O,
      "Zwölf Meter sind bei diesem Tempo eine Sekunde. Und eine Sekunde hatten wir vorhin schon.",
    ],
    [K, "Die, in der man gar nichts tut."],
    [O, "Sehr richtig. Genau die."],
    [
      null,
      "Der Gutachter strahlt Frau Reimann an. Vermutlich hat ihm lange niemand so gut zugehört.",
      2500,
    ],
    [O, "Als Herr Vogt zu bremsen begann, war sein Abstand also bereits verbraucht."],
    [V, "Und warum hat sie überhaupt gebremst? Die Ampel war grün!"],
    [K, "Da war eine Taube."],
    [V, "Eine Taube!"],
    [K, "Die ging über die Straße. Zu Fuß."],
    [R, "Herr Osterkamp, ist die Taube in Ihrem Gutachten?"],
    [O, "Seite vierzehn. Ich habe sie als gegeben angenommen.", 3500],
    [
      V,
      "Und mein Motor? Der Wagen hat einen Wankel. Der bremst ja nicht von selbst, wenn man vom Gas geht.",
    ],
    [O, "Das ist ein schöner Einwand."],
    [R, "Bitte nicht."],
    [
      O,
      "Ein Wankelmotor hat tatsächlich kaum Bremswirkung im Schub. Der Fahrer merkt das. Er merkt es seit dreißig Jahren.",
    ],
    [
      O,
      "Fast jeder Wagen auf der Straße hat einen. Man hält deshalb Abstand. Damit sind wir wieder beim Weg.",
    ],
    [null, "Es klopft in der Heizung. Der Gutachter wartet höflich, bis sie fertig ist.", 3000],
    [
      R,
      "Ich fasse zusammen. Herr Vogt war nicht zu schnell, aber zu nah. Frau Reimann hat für eine Taube gebremst.",
    ],
    [O, "Darf ich noch die Reibung erwähnen?"],
    [R, "Haben Sie die nicht schon erwähnt?"],
    [O, "Nur die der Reifen."],
    [R, "Nein, Herr Osterkamp."],
    [
      null,
      "Der Gutachter nickt und wischt eine der Zahlen wieder von der Tafel. Es fällt ihm schwer.",
      3000,
    ],
    [
      R,
      "Herr Vogt zahlt vier Fünftel. Ein Fünftel trägt Frau Reimann. Für eine Taube bremst man, aber nicht bis zum Stand.",
    ],
    [K, "Und was macht man stattdessen?"],
    [R, "Man hofft.", 2500],
    [O, "Dazu hätte ich eine Formel."],
    [R, "Die Sitzung ist geschlossen."],
    [
      null,
      "Der Gutachter packt die beiden Autos in Zeitungspapier, jedes für sich. Frau Reimann fragt ihn etwas, und er setzt sich wieder hin.",
      3000,
    ],
  ],
);
