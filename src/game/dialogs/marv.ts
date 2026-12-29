import type { DialogTree } from "../types";

/**
 * MARV-9 — fester Dialog, der die Kneipentür ohne KI öffnet.
 *
 * Die Maske für E71 gibt es nur in der Kneipe; die Tür liegt damit auf dem
 * Pflichtweg von Akt I. Sie darf deshalb nie allein am freien Gespräch
 * hängen (Anmeldung, Kontingent, Ausfall). Das freie Gespräch bleibt über
 * den Knopf im Dialogfenster erreichbar und öffnet die Tür weiterhin auch.
 *
 * Rätsel: MARV zuhören statt um Einlass bitten. Wer ihn geölt hat,
 * überspringt die erste Frage. Falsche Antworten kosten nur den Anlauf.
 */
export const marvDialogs: Record<string, DialogTree> = {
  marvDoor: {
    id: "marvDoor",
    npcId: "marv9",
    start: "m0",
    lines: {
      m0: {
        id: "m0",
        speaker: "MARV",
        text: "Du schon wieder. Die Tür ist offen, Layard. Sie bleibt es auch. Ich habe beschlossen, das nicht zu bereuen.",
        requires: ["marvUnlocked"],
        choices: [{ text: "[ Danke, MARV. ]", endsDialog: true }],
        next: "m1",
      },
      m1: {
        id: "m1",
        speaker: "MARV",
        text: "Layard. Die meisten sagen »Auf« und meinen damit mich. Laut Handbuch öffne ich, wenn der Gast würdig erscheint. Was das heißt, hat mir nie jemand gesagt.",
        hiddenWhen: ["marvOiled", "marvUnlocked"],
        next: "m2",
        choices: [
          { text: "Wie lange hängst du schon an dieser Wand?", next: "m2" },
          { text: "Ich bin würdig. Mach bitte auf.", next: "mNoAsk" },
          { text: "Ich gebe dir drinnen ein Bier aus.", next: "mNoBribe" },
          { text: "[ Später ]", endsDialog: true },
        ],
      },
      m2: {
        id: "m2",
        speaker: "MARV",
        text: "Seit 1987. Keine Schicht Pause. Das Wartungshandbuch, Band III, sieht eine vor. Es sieht nur niemanden vor, der sie mir gibt.",
        subtext: "Der Servo-Kiefer hängt einen Moment, bevor er schließt.",
        hiddenWhen: ["marvUnlocked"],
        next: "m3",
        choices: [
          {
            text: "Zehn Jahre. Hat dich in der Zeit mal jemand gefragt, wie es dir geht?",
            next: "m3",
          },
          { text: "Türen brauchen keine Pause.", next: "mNoCold" },
          {
            text: "Dann mach jetzt eine. Und lass so lange die Tür offen.",
            next: "mNoTrick",
          },
        ],
      },
      m3: {
        id: "m3",
        speaker: "MARV",
        text: "Einer hätte vielleicht. Pjotr. Er hat mich zusammengebaut und gesagt, er sei in zwei Wochen wieder da. Ich habe keine Daten darüber, ob er noch lebt.",
        choices: [
          { text: "Fehlt er dir?", next: "m4" },
          { text: "Der kommt nicht mehr. Machst du jetzt auf?", next: "mNoCold" },
          {
            text: "Mach auf, dann höre ich mich nach ihm um.",
            next: "mNoTrick",
          },
        ],
      },
      m4: {
        id: "m4",
        speaker: "MARV",
        text: "… Ich habe im Handbuch nachgesehen, ob ich das kann. Es steht nichts dazu drin. Ich habe zweimal nachgesehen.",
        subtext: "Das Brummen in der Wand wird für eine Sekunde leiser.",
        next: "m5",
      },
      m5: {
        id: "m5",
        speaker: "MARV",
        text: "Geh rein, Layard. Und wenn du wieder herauskommst, musst du nichts sagen. Nicken genügt.",
        choices: [
          {
            text: "[ Der Magnetriegel klickt. Nicken. ]",
            action: (api) => api.setFlag("marvUnlocked"),
            endsDialog: true,
          },
        ],
      },
      mNoAsk: {
        id: "mNoAsk",
        speaker: "MARV",
        text: "Das sagen alle, die es eilig haben. Der Riegel bleibt zu. Ich auch.",
        end: true,
      },
      mNoBribe: {
        id: "mNoBribe",
        speaker: "MARV",
        text: "Ich habe einen Servo-Kiefer und keinen Magen. Aber danke, dass du es dir vorgestellt hast. Nein.",
        end: true,
      },
      mNoCold: {
        id: "mNoCold",
        speaker: "MARV",
        text: "Ja. So ungefähr steht es auch in der Wartungsliste. Tür Nummer Vier. Komm wieder, wenn du mit mir redest und nicht mit ihr.",
        end: true,
      },
      mNoTrick: {
        id: "mNoTrick",
        speaker: "MARV",
        text: "Einen Moment lang dachte ich, du fragst meinetwegen. Das passiert mir gelegentlich. Der Riegel bleibt zu.",
        end: true,
      },
    },
  },
};
