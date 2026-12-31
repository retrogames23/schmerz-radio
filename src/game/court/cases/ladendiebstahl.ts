import { hearing } from "../hearing";

const R = "RICHTER";
const S = "STAATSANWÄLTIN";
const P = "FRAU PETERSEN";
const M = "MARKTLEITER";

/** Saal 107: Kaffee und Batterien. */
export const SHOP = hearing(
  "shop",
  "107",
  "Aufruf 8.30 Uhr. Petersen, Ladendiebstahl. Öffentlich.",
  [
    [
      null,
      "Eine alte Frau sitzt sehr gerade an einem Tisch, der zu groß für sie ist. Den Mantel hat sie anbehalten, die Handtasche steht auf ihrem Schoß.",
    ],
    [
      S,
      "Ein Pfund Kaffee, gemahlen. Eine Packung Batterien, sechs Stück. Zusammen vierzehn Mark achtzig.",
    ],
    [R, "Haben Sie das verstanden, Frau Petersen?"],
    [P, "Ja. Es waren vierzehn Mark neunzig."],
    [null, "Die Staatsanwältin sieht nach. Dann ändert sie etwas mit dem Bleistift.", 3000],
    [R, "Sie müssen dazu nichts sagen."],
    [P, "Das hat mir der junge Mann draußen auch erklärt. Aber es stimmt ja."],
    [R, "Der Herr dort leitet den Markt?"],
    [M, "Ja. Ich habe sie an der Tür angesprochen. Sie hat die Sachen gleich herausgeholt."],
    [M, "Sie hat sich entschuldigt. Ich habe mich auch entschuldigt. Ich weiß nicht, warum.", 3500],
    [S, "In der Akte steht, dass Sie vierzig Mark im Portemonnaie hatten."],
    [P, "Zweiundvierzig."],
    [S, "Sie hätten also bezahlen können."],
    [P, "Ja."],
    [R, "Warum haben Sie es nicht getan?"],
    [null, "Sie überlegt. Man merkt, dass sie eine richtige Antwort geben will.", 4000],
    [P, "Es war so eine lange Schlange. Es war ein Freitag. Und um drei fängt die Besuchszeit an."],
    [R, "Wen wollten Sie besuchen?"],
    [
      P,
      "Meinen Mann. Im Pflegeheim am Kanal. Um halb fünf gibt es da Abendbrot, dann muss man gehen.",
    ],
    [P, "Wenn man den Bus um zwanzig vor nicht bekommt, hat man nur noch eine halbe Stunde.", 3500],
    [S, "Und der Kaffee?"],
    [
      P,
      "Der im Heim ist so dünn. Ich habe ihm immer eine Kanne gemacht. In der Teeküche. Die Schwestern haben nichts gesagt.",
    ],
    [R, "Und die Batterien waren für Sie?"],
    [P, "Für sein Hörgerät. Ohne die hört er mich nicht."],
    [
      P,
      "Dann nickt er nur. Er nickt sehr freundlich, wissen Sie. Aber er nickt dann auch, wenn man fragt, was er essen möchte.",
      5000,
    ],
    [null, "Die Staatsanwältin legt den Bleistift hin."],
    [R, "Haben Sie so etwas vorher schon einmal gemacht?"],
    [
      P,
      "Nein. Ich war einundvierzig Jahre bei der Post. Am Schalter. Da hat jeden Abend die Kasse gestimmt.",
    ],
    [M, "Ich hätte sie auch vorgelassen. Wenn sie gefragt hätte."],
    [P, "Das weiß ich jetzt auch.", 3500],
    [R, "Warum haben Sie das überhaupt angezeigt?"],
    [M, "Wir müssen jeden anzeigen. Das hängt bei uns an der Tür. Mit Unterstreichung."],
    [
      M,
      "Ich habe bei der Zentrale angerufen, ob man eine Ausnahme machen kann. Die haben gesagt, dafür gibt es kein Formular.",
      3500,
    ],
    [R, "Frau Petersen, haben Sie es an dem Tag noch geschafft? Zu Ihrem Mann?"],
    [P, "Nein. Wir mussten ja auf die Polizei warten. Die war sehr nett."],
    [P, "Ich bin dann am Samstag hin. Und am Sonntag."],
    [R, "Wie geht es ihm denn?"],
    [null, "Sie rückt die Handtasche gerade. Sie stand schon gerade.", 5000],
    [P, "Er ist am zweiten Advent gestorben.", 7000],
    [
      null,
      "Niemand schreibt. Draußen im Flur geht jemand vorbei und pfeift, dann hört auch das auf.",
      4000,
    ],
    [R, "Das tut mir sehr leid."],
    [P, "Danke. Er war ja schon vierundachtzig."],
    [
      P,
      "Die Batterien habe ich noch bezahlt. Und den Kaffee. Am Montag danach. Ich habe die Quittung mit.",
    ],
    [
      null,
      "Sie klappt die Tasche auf und legt einen Zettel auf den Tisch. Er ist einmal gefaltet, ganz genau in der Mitte.",
      4000,
    ],
    [M, "Das stimmt. Ich war an der Kasse."],
    [S, "Ich beantrage, das Verfahren einzustellen."],
    [R, "Eingestellt. Die Kosten trägt die Staatskasse."],
    [R, "Sie haben keine Strafe, Frau Petersen. Es wird auch nirgends eingetragen."],
    [P, "Muss ich noch etwas unterschreiben?"],
    [R, "Nein. Sie können nach Hause gehen."],
    [null, "Sie steht nicht gleich auf.", 4500],
    [P, "Was mache ich denn mit den Batterien? Es sind noch vier in der Packung."],
    [null, "Der Richter sieht zur Staatsanwältin. Die Staatsanwältin sieht zum Marktleiter.", 3500],
    [M, "Die nehme ich zurück."],
    [P, "Die Packung ist doch auf."],
    [M, "Das macht nichts."],
    [R, "Die Sitzung ist geschlossen."],
    [
      null,
      "Er hilft ihr mit dem Stuhl. Sie zählt ihm die vier Batterien in die Hand, einzeln, wie Wechselgeld.",
      5000,
    ],
  ],
);
