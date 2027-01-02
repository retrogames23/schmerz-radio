import { SATURDAY_GREETED } from "./act2Greetings";
import { GARDEN_SATURDAY_FLAGS } from "./garten";
import { clearMeldungSaturday, meldungNight } from "./meldung";
import type { DialogTree, GameApi, StoryFlag } from "../types";
import { evidenceGiven } from "./bericht";
import { STUDIO_FLAGS, studioOver } from "./studio";
import { QUIET_FLAGS } from "./stille";
import { SEARCH_FLAGS, searching } from "./suche";
import { clearCourt } from "./gericht";

/**
 * Akt III, Etappe 1: Samstag, 8. November 1997 (docs/AKT_III_PLAN.md).
 *
 * Wer nicht sucht, erlebt einen stillen Tag: einkaufen, Mira ihre Tüte
 * bringen, schlafen gehen. Danach Ende 4 oder, nach abgegebenen Beweisen,
 * Ende 1 bis zur Vorladung. Die fünf Brote bei Kroll und das frische Brot
 * vor 4603 sind Spuren; Layard zieht an diesem Tag keinen Schluss daraus.
 */

/** Alles, was der Samstag setzt. „Ab Freitagabend neu spielen“ räumt es ab. */
export const ACT3_FLAGS: StoryFlag[] = [
  "act3Started",
  "act3LeftHome",
  "act3Shopped",
  "act3BagDelivered",
  "act3TalkedPhilippe",
  // Sperrt am Samstag den Weg in die Gärten (dialogs/garten.ts, `gardenDay`).
  "act3Ending4Seen",
];

export const isSaturday = (api: GameApi): boolean => api.hasFlag("act3Started");

/** Der Tag ist gelaufen, das Bett führt zum Ende. */
export const saturdayDone = (api: GameApi): boolean =>
  isSaturday(api) && api.hasFlag("act3BagDelivered");

/** Steht Entscheidung B fest? Ab dem ersten Verlassen der Wohnung. */
export const searchLocked = (api: GameApi): boolean => api.hasFlag("act3LeftHome");

/** Ab Freitagabend neu spielen, wie mit einem Spielstand von damals. */
export function backToFriday(api: GameApi) {
  if (api.restoreFriday()) return;
  // Ältere Spielstände haben den Freitag nicht gemerkt: einzeln aufräumen.
  [...ACT3_FLAGS, ...SATURDAY_GREETED, ...SEARCH_FLAGS, ...QUIET_FLAGS, ...STUDIO_FLAGS, ...GARDEN_SATURDAY_FLAGS].forEach((f) =>
    api.clearFlag(f),
  );
  api.clearFlag("ralfToldPaint");
  clearMeldungSaturday(api);
  clearCourt(api);
  api.removeItem("miraEinkauf");
  api.removeItem("okwuListe");
  api.removeItem("einkaufsnetz");
  api.removeItem("sicherungen");
  api.removeItem("briefAnVater");
  api.goTo("apartment");
}

/** Bett am Samstag. */
export function saturdayBed(api: GameApi) {
  // Nach Ende 2, 3 oder 5 zeigt das Bett das Ende noch einmal, samt Rückweg.
  if (studioOver(api)) {
    api.startCutscene(
      api.hasFlag("act3Broadcast")
        ? "act3Ending5"
        : api.hasFlag("act3SwitchedOff")
          ? "act3Ending2"
          : "act3Ending3",
    );
    return;
  }
  if (!saturdayDone(api) && api.hasFlag("act3Shopped") && !api.hasFlag("act3StudioEntered")) {
    api.showText(["Noch nicht.", "Miras Tüte steht noch hier, und sie wohnt in 4601."]);
    return;
  }
  if (!saturdayDone(api) && !api.hasFlag("act3StudioEntered")) {
    api.showText([
      "Er ist eben erst aufgestanden. Im Brotfach liegt nur noch die Tüte.",
      "Der Konbini unten in der Lobby hat offen.",
    ]);
    return;
  }
  if (api.hasFlag("searchPursued")) {
    api.showText([
      api.hasFlag("act3SetsukoAdmitted")
        ? api.hasFlag("act3StudioEntered")
          ? "Oben in 4603 ist noch Licht, und er ist noch nicht fertig dort."
          : "Heute Abend macht ihm jemand die Tür 4603 auf. Vorher schläft er nicht."
        : "Er hat laut gesagt, dass er der Sache nachgeht. Im Liegen geht man keiner Sache nach.",
    ]);
    return;
  }
  api.startCutscene(evidenceGiven(api) ? "act3Summons" : "act3Ending4");
}

/** Wohnungstür am Samstag, vor dem ersten Hinausgehen. `true`: abgefangen. */
export function saturdayDoor(api: GameApi): boolean {
  if (!isSaturday(api) || api.hasFlag("act3LeftHome")) return false;
  api.startDialog("act3Leave");
  return true;
}

/** Mira bekommt ihre Tüte, egal wo Layard sie antrifft. `true`: abgefangen. */
export function deliverBag(api: GameApi): boolean {
  if (!api.hasItem("miraEinkauf")) return false;
  api.startDialog("miraSamstag");
  return true;
}

export const samstagDialogs: Record<string, DialogTree> = {
  // Das Bett am Freitagabend. Ab hier geht nichts mehr nachzureichen.
  act3Sleep: {
    id: "act3Sleep",
    start: "s1",
    lines: {
      s1: {
        id: "s1",
        speaker: "SYSTEM",
        text: "Der Bericht ist abgegeben. Wenn Layard jetzt schläft, ist der Freitag vorbei. Morgen ist Samstag, dann nimmt in 5011 niemand mehr etwas an.",
        choices: [
          {
            text: "[ Schlafen. ]",
            endsDialog: true,
            action: (a) => {
              // Ältere Spielstände tragen das Ende 4 noch vom letzten Mal.
              a.clearFlag("act3Ending4Seen");
              a.markFriday();
              meldungNight(a);
              a.setFlag("act3Started");
              a.startCutscene("act3Morning");
            },
          },
          { text: "[ Noch nicht. ]", endsDialog: true },
        ],
      },
    },
  },
  act3Leave: {
    id: "act3Leave",
    start: "l0",
    lines: {
      l0: {
        id: "l0",
        speaker: "SYSTEM",
        text: "Das Brotfach ist leer. Unten im Konbini gibt es Graubrot.",
        next: "l1",
      },
      l1: {
        id: "l1",
        speaker: "SYSTEM",
        text: "Auf dem Tisch liegt der Umschlag, die Rückseite nach oben.",
        requires: ["gotWarnbrief"],
        next: "l2",
      },
      l2: {
        id: "l2",
        speaker: "SYSTEM",
        text: "Was darauf steht, gilt, sobald die Tür hinter ihm zu ist. Steht nichts darauf, sucht er nicht.",
        requires: ["gotWarnbrief"],
        hiddenWhen: ["searchPursued"],
        next: "l3",
      },
      l3: {
        id: "l3",
        speaker: "LAYARD",
        text: "Mantel, Ausweis, Bezugskarte.",
        choices: [
          {
            text: "[ Hinausgehen. ]",
            endsDialog: true,
            action: (a) => {
              a.setFlag("act3LeftHome");
              a.goTo("hallway");
            },
          },
          { text: "[ Noch einen Moment bleiben. ]", endsDialog: true },
        ],
      },
    },
  },
  krollSamstag: {
    id: "krollSamstag",
    start: "k1",
    lines: {
      k1: {
        id: "k1",
        speaker: "KROLL",
        text: "Morgen. Was darf's sein?",
        next: "k2",
      },
      k2: {
        id: "k2",
        speaker: "LAYARD",
        text: "Ein Graubrot. Und Milch.",
        next: "k3",
      },
      k3: {
        id: "k3",
        speaker: "KROLL",
        text: "Eins kann ich Ihnen geben, das ist das letzte. Vorhin hat einer fünf auf einmal genommen. Fünf. Und keine Butter dazu.",
        subtext: "Er sagt es wie eine Meldung ohne Empfänger.",
        choices: [
          { text: "Wer braucht fünf Brote?", next: "k4" },
          { text: "Vielleicht eine große Familie.", next: "k5" },
        ],
      },
      k4: {
        id: "k4",
        speaker: "KROLL",
        text: "Frage ich nicht. Grauer Kittel, Kugelschreiber in der Brusttasche. Hat sich dreimal bedankt. Einmal hätte gereicht.",
        next: "k6",
      },
      k5: {
        id: "k5",
        speaker: "KROLL",
        text: "Im Bestand steht keine mit fünfen. Aber ich tippe nur ein, was auf dem Tresen liegt.",
        next: "k6",
      },
      k6: {
        id: "k6",
        speaker: "KROLL",
        text: "Gehen Sie heute noch in den 46er? Die Kleine mit dem Werkzeuggürtel hat bezahlt, eingepackt und die Tüte stehen lassen. So müde war die. Das macht die sonst nie.",
        next: "k7",
      },
      k7: { id: "k7", speaker: "LAYARD", text: "Ich bringe sie ihr hoch.", next: "k8" },
      k8: {
        id: "k8",
        speaker: "SYSTEM",
        text: "[ Miras Einkaufstüte mitgenommen. Tür 4601, Korridor 46. ]",
        end: true,
      },
    },
    onEnd: (api) => {
      if (api.hasFlag("act3Shopped")) return;
      api.setFlag("act3Shopped");
      api.addItem({
        id: "miraEinkauf",
        name: "Miras Einkaufstüte",
        description:
          "Eine Papiertüte aus dem Konbini, oben zweimal umgeschlagen. Haltbarmilch, eine Dose mit blauem Stempel, Batterien. Mira hat sie an der Kasse vergessen.",
      });
    },
  },
  miraSamstag: {
    id: "miraSamstag",
    npcId: "mira",
    start: "m1",
    lines: {
      m1: {
        id: "m1",
        speaker: "MIRA",
        text: "Das ist meine Tüte.",
        subtext: "Sie hat Ränder unter den Augen und die Stiefel an verschiedenen Tagen gebunden.",
        next: "m2",
      },
      m2: { id: "m2", speaker: "LAYARD", text: "Du hast sie stehen lassen.", next: "m3" },
      // Wer ihr Misstrauen verdient hat, bekommt es auch samstags.
      m3: {
        id: "m3",
        speaker: "MIRA",
        text: "Und du trägst sie mir hinterher. Steht das jetzt in deiner Akte oder in meiner?",
        requires: ["miraEndSkeptical"],
        hiddenWhen: ["miraConfrontedTrespass"],
        next: "m3l",
      },
      m3l: {
        id: "m3l",
        speaker: "MIRA",
        text: "Niemand trägt mir den Einkauf hinterher. Nett von ihm.",
        requires: ["miraConfrontedTrespass"],
        hiddenWhen: ["miraTrespassAdmitted"],
        next: "m3f",
      },
      m3f: {
        id: "m3f",
        speaker: "MIRA",
        text: "Erst die Aushänge, jetzt die Milch. Du bringst Sachen zu Ende. Das fällt hier auf.",
        requires: ["miraEndFriendly"],
        next: "m4",
      },
      m4: {
        id: "m4",
        speaker: "MIRA",
        text: "Ich schlafe nicht. Seit Wochen. Es ist nicht laut, es ist gar nichts. Ich habe gemessen, da ist nichts, und ich liege trotzdem wach.",
        choices: [
          { text: "Hast du es gemeldet?", next: "m5" },
          { text: "Ich schlafe auch schlecht.", next: "m6" },
        ],
      },
      m5: {
        id: "m5",
        speaker: "MIRA",
        text: "Wem? Zuständig für den Korridor bin ich.",
        next: "m6b",
      },
      m6: {
        id: "m6",
        speaker: "MIRA",
        text: "Du siehst aus, als wäre das bei dir schon immer so. Bei mir ist es neu.",
        next: "m6b",
      },
      // Wer in Akt II nach ihr gefragt hat, kennt die Wand schon.
      m6b: {
        id: "m6b",
        speaker: "MIRA",
        text: "Wenn ich liege, brummt die Wand. Nicht zu hören, nur zu merken. Die Heizung ist es nicht, die habe ich abgedreht.",
        hiddenWhen: ["miraWallHum"],
        next: "m6c",
      },
      m6c: {
        id: "m6c",
        speaker: "MIRA",
        text: "Die Wand ist übrigens nicht leiser geworden.",
        requires: ["miraWallHum"],
        next: "m7",
      },
      m7: {
        id: "m7",
        speaker: "MIRA",
        text: "Und vor 4603 liegt ein frisches Brot. Da wohnt der Hausschwamm. Seit wann kriegt der Brot?",
        subtext: "Sie wartet kurz, ob er etwas dazu sagt.",
        choices: [
          { text: "Das wird jemand verloren haben.", next: "m8" },
          { text: "[ Nichts sagen. ]", next: "m8" },
        ],
      },
      m8: {
        id: "m8",
        speaker: "MIRA",
        text: "Klar. — Danke für die Tüte.",
        subtext:
          "Sie nimmt sie ihm ab. Es ist erst Mittag. Der Rest vom Samstag vergeht von allein.",
        hiddenWhen: ["searchPursued"],
        end: true,
        next: "m8b",
      },
      // Wer sucht, wird gleich noch aufgehalten.
      m8b: {
        id: "m8b",
        speaker: "MIRA",
        text: "Klar. — Danke für die Tüte.",
        subtext: "Sie nimmt sie ihm ab. Es ist erst Mittag.",
        requires: ["searchPursued"],
        end: true,
      },
    },
    onEnd: (api) => {
      // Von der Wand hat sie jetzt erzählt, „Du siehst müde aus“ entfällt.
      api.setFlag("miraWallHum");
      api.removeItem("miraEinkauf");
      api.setFlag("act3BagDelivered");
      // Wer sucht, wird gleich noch um etwas gebeten.
      if (searching(api)) api.startDialog("stilleMira");
    },
  },
  philippeSamstag: {
    id: "philippeSamstag",
    start: "p1",
    onEnd: (api) => api.setFlag("act3TalkedPhilippe"),
    lines: {
      p1: {
        id: "p1",
        speaker: "PHILIPPE",
        text: "Ich bin um vier aufgewacht, weil es still war. Können Sie sich das vorstellen? Ich habe gewartet, dass es klopft.",
        subtext: "Er sieht nicht zur Wand. Man merkt, dass er es lässt.",
        next: "p2",
      },
      p2: {
        id: "p2",
        speaker: "PHILIPPE",
        text: "Haben Sie eigentlich herausgefunden, was es war?",
        choices: [
          { text: "Ich habe einen Bericht abgegeben.", next: "p3" },
          { text: "Nein.", next: "p4" },
        ],
      },
      p3: {
        id: "p3",
        speaker: "PHILIPPE",
        text: "Das war nicht die Frage. Aber gut. — Kaffee ist noch da.",
        next: "p5",
      },
      p4: {
        id: "p4",
        speaker: "PHILIPPE",
        text: "Danke. Das hat mir seitdem niemand so gesagt. — Kaffee ist noch da.",
        next: "p5",
      },
      p5: {
        id: "p5",
        speaker: "PHILIPPE",
        text: "Wenn es wieder losgeht, klopfe ich bei Ihnen. Sie machen ja auf.",
        end: true,
      },
    },
  },
};
