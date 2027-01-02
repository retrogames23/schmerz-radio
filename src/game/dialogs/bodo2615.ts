import type { DialogChoice, DialogTree, GameApi } from "../types";
import { l, tree } from "./zeilen";

/**
 * Der ehrliche Weg bei Bodo (docs/BODO_PLAN.md): Statt ihn wegzuschicken,
 * erzählt Layard ihm, was in 2615 war, und Bodo gibt den Aufzug selbst frei.
 * Seine Dateien bleiben dann zu. Was er hier zugibt, steht auch in seiner
 * mieterliste.txt (filesystemBodo.ts).
 */

/** Steht in jedem Gespräch zur Wahl, sobald Layard das Siegel gesehen hat. */
export const bodo2615Choices: DialogChoice[] = [
  {
    text: "Die 2615 ist versiegelt.",
    requires: ["saw2615Seal"],
    hiddenWhen: ["bodo2615Evaded", "bodo2615Told", "act2Started"],
    nextDialog: "bodo2615",
  },
  {
    text: "Wegen der 2615. Ich war doch dabei.",
    requires: ["bodo2615Evaded"],
    hiddenWhen: ["bodo2615Told", "act2Started"],
    nextDialog: "bodo2615",
  },
];

/** Bodos Karte für 5610. Philippe vergibt dieselbe, doppelt gibt es sie nicht. */
export function giveWartungskarte(api: GameApi) {
  if (!api.hasItem("wartungsnotiz5610")) {
    api.addItem({
      id: "wartungsnotiz5610",
      name: "Wartungskarte (E67 · Korridor 56)",
      description:
        "Eine abgegriffene blaue Plastikkarte. Auf der Rückseite mit Bleistift: »5610 · nur Bodo«. Bodo hat sie Layard ohne Aufhebens in die Hand gedrückt — als Gefälligkeit, mit Auftrag: Thermoskanne aus dem Tech-Knoten 5610 holen.",
    });
  }
  api.setFlag("bodoGaveWartungskarte");
}

const CLEARED = { hiddenWhen: ["elevatorMaintCleared" as const] };
const CARD = { hiddenWhen: ["bodoGaveWartungskarte" as const, "gaveBodoThermos" as const] };

export const bodo2615Dialogs: Record<string, DialogTree> = {
  bodo2615: tree("bodo2615", [
    // Wer schon einmal ausgewichen ist, fängt bei n1 an.
    l(
      "a1",
      "BODO",
      "Ich weiß. Ich kriege von jedem Siegel einen Durchschlag. »Resonanz-Überlastung«. Mehr steht nicht drauf.",
      "a2",
      { hiddenWhen: ["bodo2615Evaded"] },
    ),
    l("a2", "BODO", "Waren Sie dabei?", "n1", {
      subtext: "Er sieht dabei in sein Buch.",
      hiddenWhen: ["bodo2615Evaded"],
      choices: [
        { text: "Ich habe die Sanitäter gerufen.", next: "h1" },
        {
          text: "Nein. Ich habe nur das Siegel gesehen.",
          action: (api) => api.setFlag("bodo2615Evaded"),
          next: "e1",
        },
      ],
    }),
    l("n1", "BODO", "Ich weiß. Von meiner Tür aus sieht man die 2615.", "n2"),
    l("n2", "BODO", "Sie haben neben der Trage gestanden. — Erzählen Sie.", "h2"),
    l("e1", "BODO", "Dann wissen Sie so viel wie ich.", undefined, {
      subtext: "Er liest weiter. Er blättert nicht um.",
    }),

    l("h1", "BODO", "Erzählen Sie.", "h2", { subtext: "Er legt das Buch auf die Lehne." }),
    l(
      "h2",
      "LAYARD",
      "Ein Mann um die vierzig. Abgemagert. Er hat gegen die Wand geschlagen, immer im selben Takt. Auch als die Tür schon offen war.",
      "h3",
    ),
    l("h3", "BODO", "Hat er etwas gesagt?", "h4"),
    l("h4", "LAYARD", "Nein. Ich habe ihm in die Augen gesehen. Er war ganz klar.", "h5"),
    l(
      "h5",
      "SYSTEM",
      "[ Bodo sagt lange nichts. Lotti hebt den Kopf und legt ihn wieder hin. ]",
      "h6",
    ),
    l(
      "h6",
      "BODO",
      "Ich habe es gehört. Drei Türen weiter. Ich dachte, der hängt Bilder auf.",
      "h7",
    ),
    l("h7", "LAYARD", "Tagelang?", "h8"),
    l("h8", "BODO", "Man denkt nicht jeden Tag neu darüber nach.", undefined, {
      end: undefined,
      choices: [
        { text: "Ich wohne vier Türen weiter und habe gar nichts gehört.", next: "r1" },
        { text: "Sie hätten klingeln können.", next: "r2" },
        { text: "[ Nichts sagen. ]", next: "r3" },
      ],
    }),
    l("r1", "BODO", "Das ist auch nicht besser.", "k1"),
    l("r2", "BODO", "Ja.", "k1"),
    l("r3", "SYSTEM", "[ Bodo nickt, als hätte Layard etwas gesagt. ]", "k1"),

    // Der Aufzug. Ist er schon frei, hat Layard ihn heimlich freigegeben.
    l(
      "k1",
      "LAYARD",
      "Ich soll das Protokoll heute noch nach E71 bringen. Und der Aufzug ist gesperrt. Auf der Anzeige stehen Sie.",
      "k2",
      { requires: ["elevatorMaintSeen"], ...CLEARED },
    ),
    l("k2", "LAYARD", "Ich soll das Protokoll heute noch nach E71 bringen.", "k3", {
      hiddenWhen: ["elevatorMaintSeen", "elevatorMaintCleared"],
    }),
    l(
      "k3",
      "BODO",
      "Dann haben Sie den Aufzug noch nicht gesehen. Gesperrt. Und auf der Anzeige stehe ich.",
      "k4",
      { hiddenWhen: ["elevatorMaintSeen", "elevatorMaintCleared"] },
    ),
    l(
      "k4",
      "BODO",
      "Das setzt der Kasten, wenn im Haus etwas ist. Und schreibt mich drunter. Gefragt hat er mich nie.",
      "k5",
      CLEARED,
    ),
    l(
      "k5",
      "SYSTEM",
      "[ Bodo steht auf. Er setzt sich ans Terminal und tippt drei Zeilen. ]",
      "k6",
      CLEARED,
    ),
    l("k6", "BODO", "Storniert. Mein Name bleibt stehen. Diesmal war ich es.", "k7", CLEARED),
    l("k7", "BODO", "Der Aufzug geht ja wieder.", "c1", {
      subtext: "Er sagt es, ohne zum Terminal zu sehen.",
      requires: ["elevatorMaintCleared"],
    }),

    l(
      "c1",
      "SYSTEM",
      "[ Er zieht die Schublade auf, kramt kurz und legt eine abgegriffene blaue Plastikkarte auf den Tisch. Auf der Rückseite mit Bleistift: »5610 · nur Bodo«. ]",
      "c2",
      CARD,
    ),
    l(
      "c2",
      "BODO",
      "Wenn Sie schon unterwegs sind: 5610, Tech-Knoten, Korridor 56. Ich habe am Sonntag meine Thermoskanne stehenlassen. Grün, mit Delle.",
      "c3",
      CARD,
    ),
    l(
      "c3",
      "BODO",
      "Karte können Sie behalten. Von dem Raum weiß eh keiner mehr, dass es ihn gibt.",
      "z1",
      {
        ...CARD,
        choices: [{ text: "[ Karte einstecken ]", action: giveWartungskarte, next: "z1" }],
      },
    ),
    l("z1", "BODO", "Und Worag. — Gut, dass einer angerufen hat.", undefined, {
      subtext: "Er hat das Buch wieder in der Hand, aber er schlägt es nicht auf.",
      choices: [
        {
          text: "[ Nicken. ]",
          endsDialog: true,
          action: (api) => {
            api.setFlag("bodo2615Told");
            api.setFlag("elevatorMaintCleared");
          },
        },
      ],
    }),
  ]),
};
