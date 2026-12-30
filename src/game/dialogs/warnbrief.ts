import type { DialogChoice, DialogLine, DialogTree, GameApi, StoryFlag } from "../types";
import { searchLocked } from "./samstag";

/**
 * Der Warnbrief (Akt II) und Layards Entscheidung, ob er weitersucht.
 *
 * Geschrieben hat ihn Setsuko; das Spiel sagt es nie. Der Brief ist
 * freundlich und warnt mit keinem Wort. Nur Kleinigkeiten stimmen nicht:
 * „bei uns“, der Rat zum Mantel (ausgerechnet von ihr), ein sehr genau
 * gesetzter letzter Punkt. Niemand im Spiel erklärt diese Zeichen — bitte
 * so lassen.
 */

/**
 * Liegt ein ungelesener Brief in Wohnung 2611? Regelfall ist der Anruf bei
 * Elsner. Wer ihn auslässt, bekommt den Brief nach der Aufnahme bei Sasse,
 * sofern er in E71 tief genug gefragt hat.
 * Muss zu den `requires` der Umschlag-Decals in Wohnung 2611 passen.
 */
export function warnbriefWaiting(api: GameApi): boolean {
  if (!api.hasFlag("act2Started") || api.hasFlag("gotWarnbrief")) return false;
  // Der Brief kommt am Freitag oder gar nicht.
  if (api.hasFlag("act3Started")) return false;
  return (
    api.hasFlag("elsnerOrderTold") ||
    (api.hasFlag("zvsIntakeDone") &&
      api.hasFlag("walterBearing") &&
      api.hasFlag("heardZeroIsInfinity"))
  );
}

/** Hat Layard sich entschieden? (Änderbar bis zum Samstag, siehe `searchLocked`.) */
export function searchDecided(api: GameApi): boolean {
  return api.hasFlag("searchPursued") || api.hasFlag("searchDropped");
}

const decisions: DialogChoice[] = [
  {
    text: "„Ich gehe der Sache auf den Grund.“",
    next: "go1",
    action: (a) => {
      a.clearFlag("searchDropped");
      a.setFlag("searchPursued");
    },
  },
  {
    text: "„Das geht zu weit. Ich bin Rechercheur, kein Ermittler.“",
    next: "stop1",
    action: (a) => {
      a.clearFlag("searchPursued");
      a.setFlag("searchDropped");
    },
  },
  { text: "[ Zurück auf den Tisch damit. Noch nichts entscheiden. ]", endsDialog: true },
];

const outcome: Record<string, DialogLine> = {
  go1: {
    id: "go1",
    speaker: "SYSTEM",
    text: "Er sagt es laut, in ein leeres Zimmer. Es klingt weniger nach Dienst, als er erwartet.",
    next: "go2",
  },
  go2: {
    id: "go2",
    speaker: "SYSTEM",
    text: "Auf die Rückseite des Umschlags schreibt er: „Wird weiterverfolgt.“ Darunter kein Aktenzeichen.",
    end: true,
  },
  stop1: {
    id: "stop1",
    speaker: "SYSTEM",
    text: "Der Satz passt. Er passt so gut, dass Layard ihn gleich noch einmal denkt.",
    next: "stop2",
  },
  stop2: {
    id: "stop2",
    speaker: "SYSTEM",
    text: "Auf die Rückseite des Umschlags schreibt er: „Nicht weiterverfolgt.“ Die Schrift ist ordentlich. Das ist sie immer.",
    end: true,
  },
};

/** Der Brief in zwei Absätzen: `<id>` und `<id>b`. */
const letter = (
  id: string,
  next: string,
  hiddenWhen?: StoryFlag[],
): Record<string, DialogLine> => ({
  [id]: {
    id,
    speaker: "SYSTEM",
    text: "„Lieber Herr Worag, man hat Ihnen heute viele Türen aufgemacht. Das kommt bei uns nicht oft vor, und an Ihrem Schreiben hat es nicht gelegen. Manches hört auf, sobald es jemand aufschreibt.“",
    next: `${id}b`,
    hiddenWhen,
  },
  [`${id}b`]: {
    id: `${id}b`,
    speaker: "SYSTEM",
    text: "„Für einen Bericht haben Sie längst genug. Bleiben Sie heute Abend zu Hause. Und ziehen Sie sich warm an, es wird kalt.“",
    next,
    hiddenWhen,
  },
});

export const warnbriefDialogs: Record<string, DialogTree> = {
  warnbrief: {
    id: "warnbrief",
    start: "w1",
    onStart: (api) => api.setFlag("gotWarnbrief"),
    lines: {
      w1: {
        id: "w1",
        speaker: "SYSTEM",
        text: "Ein Umschlag, unter der Tür durchgerutscht bis fast vors Bett. Kein Stempel, kein Absender. Das Papier darin ist kein Vordruck.",
        next: "w2",
      },
      ...letter("w2", "w3"),
      w3: {
        id: "w3",
        speaker: "SYSTEM",
        text: "Darunter steht kein Name. Die Schrift ist schnell, nur der letzte Punkt nicht. Der ist sehr genau gesetzt.",
        next: "w4",
      },
      w4: {
        id: "w4",
        speaker: "LAYARD",
        text: "Zu Hause bleiben und sich warm anziehen. Eins von beiden braucht man nicht.",
        choices: decisions,
      },
      ...outcome,
    },
  },
  warnbriefAgain: {
    id: "warnbriefAgain",
    start: "a0",
    lines: {
      // Liegt der Brief bei Frau Sasse, ist nur der Umschlag noch da.
      a0: {
        id: "a0",
        speaker: "SYSTEM",
        text: "Nur noch der Umschlag. Den Brief hat Frau Sasse gestempelt. Was darin steht, weiß Layard auch so.",
        requires: ["sheetLetter"],
        next: "a1",
      },
      ...letter("a1", "a2", ["sheetLetter"]),
      a2: {
        id: "a2",
        speaker: "LAYARD",
        text: "Suchen oder nicht. Es drängt niemand. Das macht es nicht leichter.",
        choicesFn: (api) =>
          searchLocked(api)
            ? [{ text: "[ Es bleibt, wie es ist. Zurück auf den Tisch damit. ]", endsDialog: true }]
            : decisions,
      },
      ...outcome,
    },
  },
};

/**
 * Setsuko auf den Brief ansprechen. Sie gibt nichts zu, und Layard hakt
 * nicht nach. Wer aufpasst, hört den Rat aus dem Brief wieder — und merkt,
 * dass sie ihn zum ersten Mal nicht auffordert, sich weniger zu bedecken.
 */
export function setsukoLetterChoice(api: GameApi): DialogChoice[] {
  if (!api.hasFlag("gotWarnbrief") || api.hasFlag("setsukoAskedLetter")) return [];
  return [
    {
      text: "Jemand hat mir einen Brief geschrieben. Ohne Namen.",
      next: "wb1",
      action: (a) => a.setFlag("setsukoAskedLetter"),
    },
  ];
}

export function setsukoLetterLines(hub: string): Record<string, DialogLine> {
  return {
    wb1: { id: "wb1", speaker: "SETSUKO", text: "Ohne Namen! Das ist die ehrlichste Sorte. Da hat niemand etwas davon.", next: "wb2" },
    wb2: { id: "wb2", speaker: "LAYARD", text: "Ich weiß nicht, ob ich ihn verstanden habe.", next: "wb3" },
    wb3: {
      id: "wb3",
      speaker: "SETSUKO",
      text: "Dann lesen Sie ihn noch mal. — Und bei der Kälte laufen Sie trotzdem durch den halben Sektor.",
      next: "wb4",
    },
    wb4: {
      id: "wb4",
      speaker: "SYSTEM",
      text: "Layards Mantel ist bis oben zugeknöpft. Sie sieht es. Diesmal sagt sie nichts dazu.",
      next: hub,
    },
  };
}
