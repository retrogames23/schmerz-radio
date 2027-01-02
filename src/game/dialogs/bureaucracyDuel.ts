/**
 * Bürokratie-Duell — komplett in Dialog-Bäumen.
 *
 * Vier Runden pro Fall:
 *
 *   Runde 1, 2, 4 — Der Gegner sagt eine Phrase, Layard antwortet.
 *   Runde 3       — Layard eröffnet.
 *
 * Die Antworten kommen aus dem Phrasenbuch: Kennt Layard die passende nicht,
 * steht sie nicht zur Wahl. Brust sagt sie ihm danach vor.
 *
 * Zwei Treffer gewinnen einen Fall. Es gibt drei feste Fälle. Ein verlorener
 * wird wiederholt, bestandene bleiben bestanden. Danach gibt Brust das
 * Formblatt 17/V heraus, und alles Weitere ist Übung.
 *
 * Bei Vossbeck: zwei Treffer → `duelEndgameWon`. Sonst zählen
 * `vossbeckAttempt1Lost` / `vossbeckAttempt2Lost` die Versuche.
 */

import type { DialogChoice, DialogLine, DialogTree, GameApi, StoryFlag } from "../types";
import {
  COUNTERS,
  OPENINGS,
  OPPONENT_NOTES,
  PHRASES,
  STARTER_COUNTERS,
  WEAK_SPOT,
  type Counter,
  type Opening,
  type Opponent,
} from "../bureaucracyDuel";

// ──────────────────────────────────────────────────────────────────
// Hilfen
// ──────────────────────────────────────────────────────────────────

const CASE_FLAGS = [
  "duelTrainingWon1",
  "duelTrainingWon2",
  "duelTrainingWon3",
] as const satisfies readonly StoryFlag[];

/** Wie viele der drei Fälle sind bestanden? */
export const passedCases = (api: GameApi): number =>
  CASE_FLAGS.filter((f) => api.hasFlag(f)).length;

/**
 * Auswertung am Ende eines Trainingsfalls. Liefert den Dialog, in dem Brust
 * das Ergebnis in seinen Block einträgt. `flag` haben nur die drei festen Fälle.
 */
function resolveTraining(api: GameApi, flag?: StoryFlag): string {
  const hadForm = api.hasFlag("vossbeckSummoned");
  const hits = api.getDuelHits();
  api.resetDuelHits();
  if (hits < 2) {
    api.clearFlag("duelJustWon");
    return hadForm ? "duelTrainingLostExtra" : "duelTrainingLost";
  }
  api.setFlag("duelJustWon");
  if (flag) api.setFlag(flag);
  if (hadForm) return "duelTrainingWonExtra";
  const passed = passedCases(api);
  if (passed < CASE_FLAGS.length) {
    return passed === 2 ? "duelTrainingWonTwo" : "duelTrainingWonOne";
  }
  api.setFlag("vossbeckSummoned");
  // Das Formblatt 17/V ist der einzige ehrliche Zugang zu Vossbeck in 3603.
  if (!api.hasFlag("gotFormblatt17V")) {
    api.setFlag("gotFormblatt17V");
    if (!api.hasItem("formblatt17V") && !api.hasItem("formblatt17VForged")) {
      api.addItem({
        id: "formblatt17V",
        name: "Formblatt 17/V auf Vorsprache",
        description:
          "Ein dünnes, beige-graues Behördenformular. Aufdruck: »FORMBLATT 17/V · ANTRAG AUF VORSPRACHE BEI OBERVERWALTER«. Unten rechts mit Tinte: »Brust, Schicht B«, sauber gegengezeichnet. Damit darf Layard Tür 3603 betreten und Vossbeck ansprechen.",
      });
    }
  }
  return "duelTrainingWonThree";
}

function resolveEndgame(api: GameApi): void {
  const hits = api.getDuelHits();
  api.resetDuelHits();
  if (hits >= 2) {
    api.setFlag("duelEndgameWon");
    api.clearFlag("duelEndgameLost");
    // Vossbeck legt den Schleusen-Code direkt ins Terminal — kein zweiter Insa-
    // Anruf nötig. `calledForCode` ist die Wahrheitsquelle für Terminal/Keypad.
    if (!api.hasFlag("vossbeckGaveCode")) {
      api.setFlag("vossbeckGaveCode");
      api.setFlag("calledForCode");
      // `port2611Locked` wird NICHT hier gesetzt: Die Umschaltung auf den
      // Leitstellen-Knoten passiert allein bei Miras Reparatur (mira.ts),
      // also immer schon vor diesem Punkt.
    }
  } else {
    // Drei Versuche bei Vossbeck zugelassen — siehe vossbeckAttempt*Lost.
    if (api.hasFlag("vossbeckAttempt2Lost")) {
      // Kein Dead End: Nach drei Fehlversuchen ist der Vorgang für heute
      // beschieden — die Versuchszähler werden aber zurückgesetzt, damit
      // Layard nach weiterem Training erneut vorsprechen kann.
      api.setFlag("duelEndgameLost");
      api.clearFlag("vossbeckAttempt1Lost");
      api.clearFlag("vossbeckAttempt2Lost");
    } else if (api.hasFlag("vossbeckAttempt1Lost")) {
      // Versuch 2 von 3 — Layard hat noch einen Versuch offen.
      api.clearFlag("duelEndgameLost");
      api.setFlag("vossbeckAttempt2Lost");
    } else {
      // Versuch 1 von 3 — eine frühere „Drei Versuche verbraucht“-Meldung
      // darf hier nicht mehr nachhallen.
      api.clearFlag("duelEndgameLost");
      api.setFlag("vossbeckAttempt1Lost");
    }
  }
}

/** Ziehe `n` zufällige Elemente aus einem Array — nicht-mutierend. */
function sample<T>(arr: readonly T[], n: number): T[] {
  const pool = [...arr];
  const out: T[] = [];
  const take = Math.min(n, pool.length);
  for (let i = 0; i < take; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]!);
  }
  return out;
}

/** Runde 3: Layard eröffnet. `opp` bestimmt, wie der Gegner antwortet. */
function openingRound(opp: Opponent): {
  choicesFn: () => DialogChoice[];
  lines: Record<string, DialogLine>;
} {
  const lines: Record<string, DialogLine> = {};
  const choice = (o: Opening): DialogChoice => {
    const reply = o[opp];
    const hit = o.kind === WEAK_SPOT[opp];
    const id = `${opp}Resp_${o.id}`;
    const point = hit ? "Worag" : opp === "brust" ? "Brust" : "Verwaltung";
    lines[id] = {
      id,
      speaker: opp === "brust" ? "BRUST" : "VOSSBECK",
      text: `${reply.text} — Punkt ${point}.`,
      subtext:
        reply.subtext ??
        (opp === "brust"
          ? "Er sagt es, ohne den Kopf zu heben."
          : "Der Bleistift bleibt senkrecht."),
      // Runde 4 heißt in jedem Baum gleich.
      next: "r4Brust",
    };
    return {
      text: o.text,
      action: hit
        ? (a) => {
            a.bumpDuelHit();
            a.learnParagraph(OPPONENT_NOTES[opp].id);
          }
        : undefined,
      next: id,
    };
  };
  const byKind = (["ort", "luecke", "regel"] as const).map((kind) =>
    OPENINGS.filter((o) => o.kind === kind).map(choice),
  );
  return {
    // Je Duell neu gezogen: eine Eröffnung von jeder Sorte, genau eine trifft.
    choicesFn: () =>
      sample(
        byKind.flatMap((c) => sample(c, 1)),
        3,
      ),
    lines,
  };
}

/** Brust hat die Antwort vorgesagt. Ins Phrasenbuch kommt sie immer. */
const writeDown =
  (c: Counter, go: Pick<DialogChoice, "next" | "nextDialog">) =>
  (api: GameApi): DialogChoice[] => [
    api.hasParagraph(c.id)
      ? { text: "[ Weiter ]", ...go }
      : {
          text: `[ ${c.shortLabel} ins Phrasenbuch schreiben ]`,
          action: (a) => a.learnParagraph(c.id),
          ...go,
        },
  ];

/**
 * Baut die Antworten einer Brust/Vossbeck-Runde dynamisch
 * aus dem Phrasenbuch (Starter-Konter + gelernte). Kennt Layard den
 * korrekten Konter nicht, sind alle vier Auswahlen falsch — Runde
 * verloren, und Brust sagt den Konter danach vor.
 */
function makeCounterChoicesFn(
  correctId: string,
  hitNext: string,
  missNext: string,
): (api: GameApi) => DialogChoice[] {
  return (api: GameApi) => {
    const correct = COUNTERS[correctId];
    if (!correct) return [];
    const known = new Set<string>(STARTER_COUNTERS);
    for (const id of Object.keys(COUNTERS)) {
      if (api.hasParagraph(id)) known.add(id);
    }
    const wrongPool = Array.from(known).filter((id) => id !== correctId);
    const wrong = sample(wrongPool, 3);
    const choices: DialogChoice[] = [];
    if (known.has(correctId)) {
      choices.push({
        text: correct.text,
        action: (a) => a.bumpDuelHit(),
        next: hitNext,
      });
    }
    for (const id of wrong) {
      const c = COUNTERS[id];
      if (!c) continue;
      choices.push({ text: c.text, next: missNext });
    }
    return sample(choices, choices.length);
  };
}

// ──────────────────────────────────────────────────────────────────
// Trainingsfall-Generator
// ──────────────────────────────────────────────────────────────────

function buildTrainingFall(
  treeId: string,
  flag: StoryFlag | undefined,
  r1PhraseId: string,
  r1CorrectId: string,
  r2PhraseId: string,
  r2CorrectId: string,
  r4PhraseId: string,
  r4CorrectId: string,
  introText: string,
): DialogTree {
  const r1Phrase = PHRASES[r1PhraseId]!;
  const r1Correct = COUNTERS[r1CorrectId]!;
  const r2Phrase = PHRASES[r2PhraseId]!;
  const r2Correct = COUNTERS[r2CorrectId]!;
  const r4Phrase = PHRASES[r4PhraseId]!;
  const r4Correct = COUNTERS[r4CorrectId]!;
  const atk = openingRound("brust");

  const lines: Record<string, DialogLine> = {
    intro: {
      id: "intro",
      speaker: "BRUST",
      text: introText,
      subtext:
        "Kowalk wischt hinter dem Tresen über eine Stelle, die längst sauber ist. Sie hört zu.",
      next: "r1Brust",
    },
    // ── Runde 1 — Brust greift an ────────────────────────────────
    r1Brust: {
      id: "r1Brust",
      speaker: "BRUST",
      text: r1Phrase.text,
      choicesFn: makeCounterChoicesFn(r1CorrectId, "r1Hit", "r1Miss"),
    },
    r1Hit: {
      id: "r1Hit",
      speaker: "BRUST",
      text: r1Correct.brust,
      subtext: "Kowalk, kaum hörbar von der Theke her: „Sitzt.“",
      next: "r2Brust",
    },
    r1Miss: {
      id: "r1Miss",
      speaker: "BRUST",
      text: `Falsche Antwort, Bewohner Worag. Korrekt wäre gewesen: »${r1Correct.text}« — notieren Sie sich das. — Punkt Brust.`,
      subtext:
        "Er sagt den Satz gegen sich selbst, langsam, zum Mitschreiben.",
      choicesFn: writeDown(r1Correct, { next: "r2Brust" }),
    },
    // ── Runde 2 — Brust greift an ────────────────────────────────
    r2Brust: {
      id: "r2Brust",
      speaker: "BRUST",
      text: r2Phrase.text,
      choicesFn: makeCounterChoicesFn(r2CorrectId, "r2Hit", "r2Miss"),
    },
    r2Hit: {
      id: "r2Hit",
      speaker: "BRUST",
      text: r2Correct.brust,
      subtext: "Kowalk faltet den Lappen. Sehr sorgfältig.",
      next: "r3Intro",
    },
    r2Miss: {
      id: "r2Miss",
      speaker: "BRUST",
      text: `Falsche Antwort, Bewohner Worag. Korrekt wäre gewesen: »${r2Correct.text}« — Punkt Brust.`,
      subtext: "Brust legt den Bleistift kurz quer. Kowalk hebt den Blick.",
      choicesFn: writeDown(r2Correct, { next: "r3Intro" }),
    },
    // ── Runde 3 — Layard greift an ───────────────────────────────
    r3Intro: {
      id: "r3Intro",
      speaker: "BRUST",
      text: "Ihre Eröffnung, Bewohner Worag.",
      choicesFn: atk.choicesFn,
    },
    ...atk.lines,
    // ── Runde 4 — Brust greift an ────────────────────────────────
    r4Brust: {
      id: "r4Brust",
      speaker: "BRUST",
      text: r4Phrase.text,
      choicesFn: makeCounterChoicesFn(r4CorrectId, "r4HitResolve", "r4MissResolve"),
    },
    r4HitResolve: {
      id: "r4HitResolve",
      speaker: "BRUST",
      text: r4Correct.brust,
      subtext: "Kowalk dreht den Lappen einmal um. Brust legt den Bleistift ab.",
      choices: [
        {
          text: "[ Trainingsfall abschließen ]",
          nextDialog: (a) => resolveTraining(a, flag),
        },
      ],
    },
    r4MissResolve: {
      id: "r4MissResolve",
      speaker: "BRUST",
      text: `Falsche Antwort, Bewohner Worag. Korrekt wäre gewesen: »${r4Correct.text}« — Punkt Brust.`,
      choicesFn: writeDown(r4Correct, { nextDialog: (a) => resolveTraining(a, flag) }),
    },
  };

  return {
    id: treeId,
    repeatable: true,
    start: "intro",
    onStart: (api) => {
      api.resetDuelHits();
      api.clearFlag("duelJustWon");
    },
    lines,
  };
}

// ──────────────────────────────────────────────────────────────────
// Drei feste Trainingsfälle, in dieser Reihenfolge
//
// A: alle drei Konter stehen schon im Phrasenbuch.
// B: einer fehlt (Stapel-Bluff).
// C: zwei fehlen (Sprechzeit von Helka, Vorgesetzter von Bodo). Beide
//    verlangt auch Vossbeck.
// ──────────────────────────────────────────────────────────────────

const cafeteriaTrainingA = buildTrainingFall(
  "cafeteriaTrainingA",
  "duelTrainingWon1",
  "p-immer-so",
  "c-immer-so",
  "p-termin",
  "c-termin",
  "p-nicht-zustaendig",
  "c-nicht-zustaendig",
  "Ein Fall hat vier Runden, Bewohner Worag. Dreimal spreche ich, einmal Sie. Zwei Treffer genügen. — Konstellation: Bewohner verlangt eine B3 ohne Termin.",
);

const cafeteriaTrainingB = buildTrainingFall(
  "cafeteriaTrainingB",
  "duelTrainingWon2",
  "p-stapel",
  "c-stapel",
  "p-formsache",
  "c-formsache",
  "p-termin",
  "c-termin",
  "Konstellation: Bewohner fordert Akteneinsicht. Beamter weicht aus. Ich eröffne.",
);

const cafeteriaTrainingC = buildTrainingFall(
  "cafeteriaTrainingC",
  "duelTrainingWon3",
  "p-formsache",
  "c-formsache",
  "p-sprechzeit",
  "c-sprechzeit",
  "p-vorgesetzte",
  "c-vorgesetzte",
  "Konstellation: Bewohner verlangt einen Stempel, den die Schicht nicht hat. Ich eröffne.",
);

// Weitere Varianten — werden von cafeteria.ts zufällig gezogen, sodass
// aufeinanderfolgende Trainingsfälle sich deutlich unterscheiden.
const cafeteriaTrainingD = buildTrainingFall(
  "cafeteriaTrainingD",
  undefined,
  "p-aktenzeichen",
  "c-aktenzeichen",
  "p-vordruck",
  "c-vordruck",
  "p-dienstweg",
  "c-dienstweg",
  "Konstellation: Bewohner reicht Formular ein, dessen Nummer noch nicht vergeben wurde. Beamter vergibt keine Nummern. Ich eröffne.",
);

const cafeteriaTrainingE = buildTrainingFall(
  "cafeteriaTrainingE",
  undefined,
  "p-vordruck",
  "c-vordruck",
  "p-sprechzeit",
  "c-sprechzeit",
  "p-unterschrift",
  "c-unterschrift",
  "Konstellation: Bewohner erscheint zwei Minuten vor Feierabend. Beamter erwägt die Uhr. Ich eröffne.",
);

const cafeteriaTrainingF = buildTrainingFall(
  "cafeteriaTrainingF",
  undefined,
  "p-datenschutz",
  "c-datenschutz",
  "p-termin",
  "c-termin",
  "p-quartalsende",
  "c-quartalsende",
  "Konstellation: Bewohner fragt nach dem eigenen Vorgang. Beamter bedauert. Ich eröffne.",
);

const cafeteriaTrainingG = buildTrainingFall(
  "cafeteriaTrainingG",
  undefined,
  "p-sprechzeit",
  "c-sprechzeit",
  "p-unterschrift",
  "c-unterschrift",
  "p-vorgesetzte",
  "c-vorgesetzte",
  "Konstellation: Bewohner steht drei Zentimeter zu weit vorn am Tresen. Beamter misst nach. Ich eröffne.",
);

const cafeteriaTrainingH = buildTrainingFall(
  "cafeteriaTrainingH",
  undefined,
  "p-immer-so",
  "c-immer-so",
  "p-dienstweg",
  "c-dienstweg",
  "p-stapel",
  "c-stapel",
  "Konstellation: Bewohner fragt nach dem Verbleib eines Antrags. Beamter blättert nicht. Ich eröffne.",
);

// ──────────────────────────────────────────────────────────────────
// Ergebnis-Tree (Training)
// ──────────────────────────────────────────────────────────────────

function resultTree(
  id: string,
  block: string | null,
  text: string,
  subtext?: string,
  again?: string,
): DialogTree {
  const say: DialogLine = { id: "say", speaker: "BRUST", text, subtext };
  if (again) {
    say.choices = [
      { text: again, nextDialog: (api) => pickTrainingFallId(api) },
      { text: "[ Beenden ]", endsDialog: true },
    ];
  } else say.end = true;
  const lines: Record<string, DialogLine> = { say };
  if (block) lines.block = { id: "block", speaker: "SYSTEM", text: block, next: "say" };
  return { id, start: block ? "block" : "say", repeatable: true, lines };
}

const resultDialogs: Record<string, DialogTree> = {
  duelTrainingWonOne: resultTree(
    "duelTrainingWonOne",
    "[ Brust macht einen Strich in seinen Block und dreht ihn so, dass Layard mitlesen kann: »Worag, L. — bestanden: | « Zwei fehlen. ]",
    "Trainingsfall bestanden, Bewohner Worag. Für das Formblatt Siebzehn-V brauche ich drei. Dieser ist notiert.",
    "Brust legt den Stempel zurück in die Halterung. Noch kein Formblatt.",
    "Der nächste Fall, bitte.",
  ),
  duelTrainingWonTwo: resultTree(
    "duelTrainingWonTwo",
    "[ Brust macht einen zweiten Strich und dreht den Block so, dass Layard mitlesen kann: »Worag, L. — bestanden: || « Einer fehlt. ]",
    "Zwei, Bewohner Worag. Am dritten bleiben die meisten hängen. Dann kommen sie ein paar Tage wieder, und dann nicht mehr.",
    "Er sagt es ohne Schadenfreude. Es ist Statistik.",
    "Der nächste Fall, bitte.",
  ),
  duelTrainingWonThree: resultTree(
    "duelTrainingWonThree",
    "[ Brust macht den dritten Strich. »Worag, L. — bestanden: ||| « Er zieht eine Linie darunter, mit dem Lineal. ]",
    "Drei. Korrekt notiert. — Ich beurkunde das. Hier, Bewohner Worag: Formblatt Siebzehn-V auf Vorsprache, gegengezeichnet Brust. Damit dürfen Sie bei Oberverwalter Vossbeck vorsprechen, Tür 3603 nebenan. Ohne Formblatt lässt er Sie nicht einmal auf den Stuhl.",
    "»Beurkunden« mit dem leisen Zittern eines Mannes, der das Wort lange im Spiegel geübt hat.",
  ),
  // Übung, nachdem das Formblatt schon ausgehändigt ist.
  duelTrainingWonExtra: resultTree(
    "duelTrainingWonExtra",
    null,
    "Bestanden, Bewohner Worag. Das Formblatt haben Sie bereits. Das hier war Übung.",
  ),
  duelTrainingLostExtra: resultTree(
    "duelTrainingLostExtra",
    null,
    "Verfehlt, Bewohner Worag. Das Formblatt behalten Sie trotzdem. Es ist gegengezeichnet.",
  ),
  duelTrainingLost: resultTree(
    "duelTrainingLost",
    null,
    "Trainingsfall verfehlt, Bewohner Worag. Gestrichen wird bei mir nichts. Derselbe Fall, sooft Sie wollen. Ich bin jeden Tag hier.",
    "Kowalk legt den Lappen ab. Schaut Layard kurz an. Sagt nichts.",
    "Noch einmal, bitte.",
  ),
};

/** Nachfrage am Tresen: »Wie viele Fälle habe ich bestanden?« */
const STANDING = [
  [
    "[ Brust dreht den Block so, dass Layard mitlesen kann: »Worag, L. — bestanden: keiner.« ]",
    "Noch keiner, Bewohner Worag. Drei brauche ich.",
  ],
  [
    "[ Brust dreht den Block so, dass Layard mitlesen kann: »Worag, L. — bestanden: | « ]",
    "Einer, Bewohner Worag. Es fehlen zwei.",
  ],
  [
    "[ Brust dreht den Block so, dass Layard mitlesen kann: »Worag, L. — bestanden: || « ]",
    "Zwei, Bewohner Worag. Es fehlt einer.",
  ],
] as const;
STANDING.forEach(([block, text], n) => {
  const id = `duelStanding${n}`;
  const tree = resultTree(id, block, text);
  tree.lines.say = {
    ...tree.lines.say!,
    end: undefined,
    choices: [
      { text: "Weiter im Gespräch.", nextDialog: "cafeteriaBrust" },
      { text: "[ Beenden ]", endsDialog: true },
    ],
  };
  resultDialogs[id] = tree;
});

export const standingDialogId = (api: GameApi): string =>
  `duelStanding${Math.min(2, passedCases(api))}`;

// ──────────────────────────────────────────────────────────────────
// Vossbeck-Endduell
// ──────────────────────────────────────────────────────────────────

const vossbeckDuel: DialogTree = (() => {
  const r1Phrase = PHRASES["pE-tradition"]!;
  const r2Phrase = PHRASES["pE-vorgesetzten-bluff"]!;
  const r4Phrase = PHRASES["pE-stapel-hoheit"]!;
  const atk = openingRound("vossbeck");

  return {
    id: "vossbeckDuel",
    repeatable: true,
    start: "intro",
    onStart: (api) => api.resetDuelHits(),
    lines: {
      intro: {
        id: "intro",
        speaker: "VOSSBECK",
        text: "Drei Runden eröffne ich, Bewohner Worag, eine eröffnen Sie. Beginn.",
        subtext: "Vossbeck setzt den Bleistift senkrecht. Schaut zum ersten Mal nicht in die Akte.",
        next: "r1Brust",
      },
      r1Brust: {
        id: "r1Brust",
        speaker: "VOSSBECK",
        text: r1Phrase.text,
        choicesFn: makeCounterChoicesFn("c-immer-so", "r1Hit", "r1Miss"),
      },
      r1Hit: {
        id: "r1Hit",
        speaker: "VOSSBECK",
        text: COUNTERS["c-immer-so"]!.vossbeck!,
        subtext: "Er sieht nicht zum Fenster. Den Bleistift senkt er einen Millimeter.",
        next: "r2Brust",
      },
      r1Miss: {
        id: "r1Miss",
        speaker: "VOSSBECK",
        text: "Schwach, Bewohner Worag. Ich hatte mit mehr gerechnet. — Punkt Verwaltung.",
        subtext: "Die richtige Antwort behält er für sich. Dafür ist Brust da.",
        next: "r2Brust",
      },
      r2Brust: {
        id: "r2Brust",
        speaker: "VOSSBECK",
        text: r2Phrase.text,
        choicesFn: makeCounterChoicesFn("c-vorgesetzte", "r2Hit", "r2Miss"),
      },
      r2Hit: {
        id: "r2Hit",
        speaker: "VOSSBECK",
        text: COUNTERS["c-vorgesetzte"]!.vossbeck!,
        subtext: "Der Bleistift bewegt sich zum zweiten Mal. Dann steht er wieder.",
        next: "r3Intro",
      },
      r2Miss: {
        id: "r2Miss",
        speaker: "VOSSBECK",
        text: "Zu schwach, Bewohner Worag. — Punkt Verwaltung.",
        next: "r3Intro",
      },
      r3Intro: {
        id: "r3Intro",
        speaker: "VOSSBECK",
        text: "Ihre Eröffnung.",
        choicesFn: atk.choicesFn,
      },
      ...atk.lines,
      r4Brust: {
        id: "r4Brust",
        speaker: "VOSSBECK",
        text: r4Phrase.text,
        choicesFn: makeCounterChoicesFn("c-sprechzeit", "r4HitResolve", "r4MissResolve"),
      },
      r4HitResolve: {
        id: "r4HitResolve",
        speaker: "VOSSBECK",
        text: COUNTERS["c-sprechzeit"]!.vossbeck!,
        subtext: "Vossbeck sieht zur Tür. Er steht nicht auf. Man merkt, dass er es erwogen hat.",
        choices: [
          {
            text: "[ Vorsprache abschließen ]",
            action: (a) => resolveEndgame(a),
            nextDialog: "duelEndgameResult",
          },
        ],
      },
      r4MissResolve: {
        id: "r4MissResolve",
        speaker: "VOSSBECK",
        text: "Schwach, Bewohner Worag. — Punkt Verwaltung.",
        choices: [
          {
            text: "[ Vorsprache abschließen ]",
            action: (a) => resolveEndgame(a),
            nextDialog: "duelEndgameResult",
          },
        ],
      },
    },
  };
})();

// ──────────────────────────────────────────────────────────────────
// Endduell-Ergebnis
// ──────────────────────────────────────────────────────────────────

const duelEndgameResult: DialogTree = {
  id: "duelEndgameResult",
  start: "checkWon",
  lines: {
    checkWon: {
      id: "checkWon",
      speaker: "VOSSBECK",
      text: "Bewohner Worag. Sie sind im Behörden-Ton zu Hause. — Es ergeht: Antrag auf Tagescode für Quadrantenschleuse E67/E71 bewilligt, vorbehaltlich. Der Code geht an Ihr Postfach. Mündlich gebe ich ihn nicht heraus.",
      subtext:
        "Er sagt es ohne Hohn. Der Bleistift steht nicht mehr senkrecht. Er liegt jetzt waagerecht auf der Akte.",
      requires: ["duelEndgameWon"],
      next: "checkLost",
      end: true,
    },
    checkLost: {
      id: "checkLost",
      speaker: "VOSSBECK",
      text: "Drei Versuche, drei Vermerke. Der Antrag ist abschlägig beschieden. — Üben Sie bei Herrn Brust, Bewohner Worag. Danach nehme ich Ihre Vorsprache erneut entgegen.",
      subtext: "Er schließt den Aktendeckel. Dann schlägt er ihn wieder auf.",
      requires: ["duelEndgameLost"],
      next: "tryAgain",
      end: true,
    },
    tryAgain: {
      id: "tryAgain",
      speaker: "VOSSBECK",
      text: "Nicht ausreichend, Bewohner Worag. Ihre Versuche sind noch nicht verbraucht. Üben Sie. Kommen Sie wieder.",
      end: true,
    },
  },
};

// ──────────────────────────────────────────────────────────────────
// Export
// ──────────────────────────────────────────────────────────────────

export const bureaucracyDuelDialogs: Record<string, DialogTree> = {
  cafeteriaTrainingA,
  cafeteriaTrainingB,
  cafeteriaTrainingC,
  cafeteriaTrainingD,
  cafeteriaTrainingE,
  cafeteriaTrainingF,
  cafeteriaTrainingG,
  cafeteriaTrainingH,
  ...resultDialogs,
  vossbeckDuel,
  duelEndgameResult,
};

/**
 * Fall beim Klick auf »Trainingsfall«: erst A, B, C — jeder, bis er bestanden
 * ist. Danach wird gezogen, möglichst nicht zweimal hintereinander derselbe;
 * die letzte ID liegt in `sessionStorage`.
 */
const TRAINING_IDS = [
  "cafeteriaTrainingA",
  "cafeteriaTrainingB",
  "cafeteriaTrainingC",
  "cafeteriaTrainingD",
  "cafeteriaTrainingE",
  "cafeteriaTrainingF",
  "cafeteriaTrainingG",
  "cafeteriaTrainingH",
] as const;

export function pickTrainingFallId(api: GameApi): string {
  if (!api.hasFlag("vossbeckSummoned")) {
    if (!api.hasFlag("duelTrainingWon1")) return "cafeteriaTrainingA";
    if (!api.hasFlag("duelTrainingWon2")) return "cafeteriaTrainingB";
    // Auch für ältere Spielstände, in denen drei Siege noch nicht reichten.
    return "cafeteriaTrainingC";
  }
  const key = "e67.lastTrainingId";
  let last: string | null = null;
  try {
    last = typeof window !== "undefined" ? window.sessionStorage.getItem(key) : null;
  } catch {
    /* ignore */
  }
  const pool = TRAINING_IDS.filter((id) => id !== last);
  const pick = pool[Math.floor(Math.random() * pool.length)]!;
  try {
    if (typeof window !== "undefined") window.sessionStorage.setItem(key, pick);
  } catch {
    /* ignore */
  }
  return pick;
}
