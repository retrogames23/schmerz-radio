import type { DialogChoice, DialogLine, DialogTree, GameApi } from "../types";

/**
 * Der Warnbrief (Akt II) und Layards Entscheidung, ob er weitersucht.
 *
 * Geschrieben hat ihn Setsuko; das Spiel sagt es nicht, es deutet es nur
 * an (rote Farbe, der Satz vom einzelnen Punkt, Ralfs Beobachtung, ihr
 * Versprecher). Ton: besorgt, nicht drohend. Der Brief verrät weder die
 * Gruppe noch einen Ort.
 */

/**
 * Liegt ein ungelesener Brief in Wohnung 2611? Regelfall ist der Anruf bei
 * Elsner. Wer ihn auslässt, bekommt den Brief nach der Aufnahme bei Sasse,
 * sofern er in E71 tief genug gefragt hat.
 * Muss zu den `requires` der Umschlag-Decals in Wohnung 2611 passen.
 */
export function warnbriefWaiting(api: GameApi): boolean {
  if (!api.hasFlag("act2Started") || api.hasFlag("gotWarnbrief")) return false;
  return (
    api.hasFlag("elsnerOrderTold") ||
    (api.hasFlag("zvsIntakeDone") &&
      api.hasFlag("walterBearing") &&
      api.hasFlag("heardZeroIsInfinity"))
  );
}

/** Hat Layard sich entschieden? (Vor Akt III beliebig änderbar.) */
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
  { text: "[ Den Brief auf den Tisch legen. Noch nichts entscheiden. ]", endsDialog: true },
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

const letter = (id: string, next: string): DialogLine => ({
  id,
  speaker: "SYSTEM",
  text: "„Herr Worag. Hören Sie auf zu fragen, bevor jemand anfängt, Ihnen zuzuhören. Einer allein fällt auf wie ein Fleck an der Wand, und Flecken werden gemeldet. Das ist keine Drohung. Es wäre nur schade um Sie.“",
  next,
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
        text: "Der Umschlag ist unter der Tür durchgerutscht, bis fast vors Bett. Kein Stempel, kein Absender, keine Rohrpostnummer. Jemand ist selbst hier gewesen.",
        next: "w2",
      },
      w2: letter("w2", "w3"),
      w3: {
        id: "w3",
        speaker: "SYSTEM",
        text: "Keine Unterschrift. Unten auf dem Papier sitzt ein roter Fingerabdruck, sauber rund, aus Farbe, die noch nicht ganz trocken ist.",
        next: "w4",
      },
      w4: {
        id: "w4",
        speaker: "LAYARD",
        text: "Der Auftrag heißt: erheben und zusammenfassen. Von Suchen steht da nichts.",
        choices: decisions,
      },
      ...outcome,
    },
  },
  warnbriefAgain: {
    id: "warnbriefAgain",
    start: "a1",
    lines: {
      a1: letter("a1", "a2"),
      a2: {
        id: "a2",
        speaker: "LAYARD",
        text: "Suchen oder nicht. Es drängt niemand. Das macht es nicht leichter.",
        choices: decisions,
      },
      ...outcome,
    },
  },
};

/**
 * Setsuko auf den Brief ansprechen. Sie gibt nichts zu — aber sie kennt
 * seinen Inhalt, bevor Layard ihn nennt.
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
    wb1: { id: "wb1", speaker: "SETSUKO", text: "Und? Hören Sie auf?", next: "wb2" },
    wb2: { id: "wb2", speaker: "LAYARD", text: "Ich habe noch nicht gesagt, was darin steht.", next: "wb3" },
    wb3: {
      id: "wb3",
      speaker: "SETSUKO",
      text: "Nein. Haben Sie nicht. — In Briefen ohne Namen steht immer dasselbe, Herr Mantel. Sonst könnte man ja unterschreiben.",
      next: "wb4",
    },
    wb4: {
      id: "wb4",
      speaker: "SYSTEM",
      text: "Sie wäscht einen Pinsel aus, der schon sauber ist. Das Wasser bleibt klar.",
      next: hub,
    },
  };
}
