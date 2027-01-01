/**
 * Bürokratie-Duell — komplett in Dialog-Bäumen.
 *
 * Vier Runden pro Fall, davon drei Konter-Runden:
 *
 *   Runde 1 — Brust greift an, Layard kontert.
 *   Runde 2 — Brust greift an, Layard kontert.
 *   Runde 3 — Layard greift an (Layards Eröffnung, Bodo/Helka-Specials).
 *   Runde 4 — Brust greift an, Layard kontert.
 *
 * Konter-Optionen werden pro Runde dynamisch aus dem Phrasenbuch
 * (STARTER_COUNTERS ∪ gelernte Konter) gebaut — Monkey-Island-Prinzip:
 * kennt Layard den passenden Konter nicht, kann er ihn nicht wählen und
 * verliert die Runde zwangsläufig. Brust reicht ihm den korrekten Konter
 * anschließend zum Übernehmen ins Phrasenbuch nach.
 *
 * Auswertung pro Fall: ≥ 2 Treffer für Layard → gewonnen, Streak +1.
 * Sonst verloren, Streak zurück auf 0. Drei in Folge → `vossbeckSummoned`.
 *
 * Endduell-Auswertung: ≥ 2 Treffer → `duelEndgameWon`. Sonst zählt der
 * `vossbeckAttempt1Lost` / `vossbeckAttempt2Lost`-Mechanismus weiter.
 */

import type { DialogChoice, DialogLine, DialogTree, GameApi } from "../types";
import {
  ATTACK_COUNTER_LINES,
  ATTACK_PHRASES,
  COUNTERS,
  FICTIONAL_ATTACKS,
  PHRASES,
  STARTER_COUNTERS,
  opponentCounters,
} from "../bureaucracyDuel";

/** Zitat mitten im Satz: ohne eigene Zeichen und ohne Schlusspunkt. */
const ohnePunkt = (s: string) => s.replace(/^[„»]|[“«]$/g, "").replace(/\.$/, "");

// ──────────────────────────────────────────────────────────────────
// Hilfen
// ──────────────────────────────────────────────────────────────────

/**
 * Auswertung am Ende eines Trainingsfalls. Liefert den Dialog, in dem Brust
 * das Ergebnis in seinen Block einträgt.
 * `markWon` haben nur die drei festen Fälle (A, B, C): Das Flag merkt sich,
 * dass dieser Fall geschafft ist und der nächste an der Reihe ist.
 * Das Formblatt hängt allein an `brustWinStreak`.
 */
function resolveTraining(api: GameApi, markWon?: (api: GameApi) => void): string {
  const hadForm = api.hasFlag("vossbeckSummoned");
  const hits = api.getDuelHits();
  api.resetDuelHits();
  if (hits >= 2) {
    api.setFlag("duelJustWon");
    markWon?.(api);
    const streak = api.bumpBrustWinStreak();
    if (streak >= 3) {
      api.setFlag("vossbeckSummoned");
      // Brust händigt das Formblatt 17/V auf Vorsprache aus — der einzige
      // legitime Zugang zu Vossbecks Audienzraum 3603.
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
    }
    if (hadForm) return "duelTrainingWonExtra";
    if (streak >= 3) return "duelTrainingWonThree";
    return streak === 2 ? "duelTrainingWonTwo" : "duelTrainingWonOne";
  }
  api.clearFlag("duelJustWon");
  api.resetBrustWinStreak();
  return hadForm ? "duelTrainingLostExtra" : "duelTrainingLost";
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

/**
 * Baut die Angriffs-Optionen für Runde 2 (Layard greift an).
 * `opp` bestimmt, welche Konter-Texte der Gegner verwendet.
 * `stutterLineId` / `counterLineId` sind die Folge-Lines.
 */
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

const FICTIONAL_POOL = [
  "fa-hausflur",
  "fa-anlage3",
  "fa-sechs-wochen",
  "fa-protokoll",
  "fa-vorlauf",
  "fa-akte",
  "fa-rundschreiben",
  "fa-tarif",
  "fa-fussnote",
] as const;

function attackChoices(opp: "brust" | "vossbeck"): {
  choicesFn: () => DialogChoice[];
  lines: Record<string, DialogLine>;
} {
  const lines: Record<string, DialogLine> = {};
  const choices: DialogChoice[] = [];
  const own = new Map<string, DialogChoice>();

  // Eigene Angriffe: einige kann der Gegner nicht kontern.
  for (const id of FICTIONAL_POOL) {
    const atk = FICTIONAL_ATTACKS[id];
    if (!atk) continue;
    const respId = `${opp}Resp_${id}`;
    const knows = opponentCounters(opp, id);
    own.set(id, {
      text: atk.text,
      action: knows ? undefined : (a) => a.bumpDuelHit(),
      next: respId,
    });
    if (knows) {
    lines[respId] = {
      id: respId,
      speaker: opp === "brust" ? "BRUST" : "VOSSBECK",
      text:
        ATTACK_COUNTER_LINES[id]![opp] +
        (opp === "brust" ? " — Punkt Brust." : " — Punkt Verwaltung."),
      subtext:
        opp === "brust"
          ? "Brust kontert, ohne den Kopf zu heben. Punkt für ihn."
          : "Vossbecks Bleistift bleibt senkrecht. Punkt für ihn.",
      next: "r4Brust",
    };
    } else {
      lines[respId] = {
        id: respId,
        speaker: opp === "brust" ? "BRUST" : "VOSSBECK",
        text:
          opp === "brust"
            ? "Also — das … einen Moment. (Brust blättert, findet nichts.) Das müsste ich … nachschlagen. — Punkt Worag."
            : "(Vossbeck hält den Bleistift an.) Das ist … so nicht vorgesehen. Weiter. — Punkt Worag.",
        subtext:
          opp === "brust"
            ? "Brust hat die Phrase nie gehört. Sichtbarer Aussetzer — Treffer für Layard."
            : "Vossbeck kennt die Phrase nicht. Kurzer Riss in der Fassade — Treffer.",
        next: "r4Brust",
      };
    }
  }

  // Bodo-Special — gelernt bei Bodo.
  {
    const id = "a-vorgesetzten-bodo";
    const atk = ATTACK_PHRASES[id]!;
    const respId = `${opp}Resp_${id}`;
    choices.push({
      text: atk.text,
      requires: ["learnedAttackVorgesetzten"],
      action: (a) => a.bumpDuelHit(),
      next: respId,
    });
    lines[respId] = {
      id: respId,
      speaker: opp === "brust" ? "BRUST" : "VOSSBECK",
      text:
        opp === "brust"
          ? "Ich — ich, also … (Brust schaut auf den Aushang. Findet den Satz nicht. Versucht es zweimal.) Den Vorgesetzten, ja, den könnte ich … einen Moment. — Punkt Worag."
          : "(Vossbeck setzt den Bleistift ab. Zum ersten Mal.) Den Vorgesetzten. Ich. — Notiert. — Punkt Worag.",
      subtext:
        opp === "brust"
          ? "Bodo hatte recht. Brust stottert sichtbar. Treffer für Layard."
          : "Vossbeck stottert. Sehr kurz, sehr trocken — aber er stottert. Treffer.",
      next: "r4Brust",
    };
  }

  // Helka-Special — gelernt bei Helka.
  {
    const id = "a-tuerschild-helka";
    const atk = ATTACK_PHRASES[id]!;
    const respId = `${opp}Resp_${id}`;
    choices.push({
      text: atk.text,
      requires: ["learnedAttackTuerschild"],
      action: (a) => a.bumpDuelHit(),
      next: respId,
    });
    lines[respId] = {
      id: respId,
      speaker: opp === "brust" ? "BRUST" : "VOSSBECK",
      text:
        opp === "brust"
          ? "Mein Türschild — also, das Türschild — das ist der … das ist eine andere Frage. (Pause.) Weiter. — Punkt Worag."
          : "(Vossbeck schaut hoch.) Mein Türschild ist sektorintern. Nicht — also, das ist nicht hier zu klären. Weiter. — Punkt Worag.",
      subtext:
        opp === "brust"
          ? "Helkas Klassiker zieht. Brust verliert kurz die Spur. Treffer."
          : "Vossbecks Antwort verliert die Schärfe. Treffer.",
      next: "r4Brust",
    };
  }

  return {
    // Je Duell neu gezogen: vier eigene Angriffe, mindestens einer davon trifft.
    choicesFn: () => {
      const ids = [...own.keys()];
      const hit = sample(ids.filter((id) => !opponentCounters(opp, id)), 1);
      const rest = sample(ids.filter((id) => !hit.includes(id)), 4 - hit.length);
      return [...sample([...hit, ...rest], 4).map((id) => own.get(id)!), ...choices];
    },
    lines,
  };
}

// Hinweis: `next: "r4Brust"` verweist auf die vierte Runde des jeweiligen
// Trees. Sowohl Trainings-Fälle als auch das Vossbeck-Endduell definieren
// diese Line lokal.

/**
 * Baut die vier Konter-Optionen einer Brust/Vossbeck-Runde dynamisch
 * aus dem Phrasenbuch (Starter-Konter + gelernte). Kennt Layard den
 * korrekten Konter nicht, sind alle vier Auswahlen falsch — Runde
 * verloren, Konter wird auf der Miss-Line nachgereicht.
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
    while (choices.length < 3) {
      choices.push({
        text: "[ Layard stammelt eine leere Höflichkeit. ]",
        next: missNext,
      });
    }
    return sample(choices, choices.length);
  };
}

// ──────────────────────────────────────────────────────────────────
// Trainingsfall-Generator
// ──────────────────────────────────────────────────────────────────

function buildTrainingFall(
  treeId: string,
  markWon: ((api: GameApi) => void) | undefined,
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
  const atk = attackChoices("brust");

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
      speaker: "KOWALK",
      text: "Sitzt. — Punkt Worag.",
      subtext:
        "Kaum hörbar, von der Theke her. Brust kneift kurz die Augen zusammen, schweigt aber.",
      next: "r2Brust",
    },
    r1Miss: {
      id: "r1Miss",
      speaker: "BRUST",
      text: `Falsche Antwort, Bewohner Worag. Korrekt wäre gewesen: »${ohnePunkt(r1Correct.text)}« — notieren Sie sich das. — Punkt Brust.`,
      subtext:
        "Kowalk schaut nicht hoch. Aber sie hat zugehört. Brust gibt den Konter sauber preis.",
      choices: [
        {
          text: `[ »${ohnePunkt(r1Correct.shortLabel)}« ins Phrasenbuch übernehmen ]`,
          hiddenWhen: [],
          action: (a) => a.learnParagraph(r1Correct.id),
          next: "r2Brust",
        },
        {
          text: "[ Übergehen ]",
          next: "r2Brust",
        },
      ],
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
      speaker: "KOWALK",
      text: "Sitzt. — Punkt Worag.",
      subtext: "Kowalk faltet den Lappen. Sehr sorgfältig.",
      next: "r3Intro",
    },
    r2Miss: {
      id: "r2Miss",
      speaker: "BRUST",
      text: `Falsche Antwort, Bewohner Worag. Korrekt wäre gewesen: »${ohnePunkt(r2Correct.text)}«. — Punkt Brust.`,
      subtext: "Brust legt den Bleistift kurz quer. Kowalk hebt den Blick.",
      choices: [
        {
          text: `[ »${ohnePunkt(r2Correct.shortLabel)}« ins Phrasenbuch übernehmen ]`,
          action: (a) => a.learnParagraph(r2Correct.id),
          next: "r3Intro",
        },
        {
          text: "[ Übergehen ]",
          next: "r3Intro",
        },
      ],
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
      speaker: "KOWALK",
      text: "Sitzt. — Punkt Worag.",
      subtext: "Kowalk dreht den Lappen einmal um. Brust legt den Bleistift ab.",
      choices: [
        {
          text: "[ Trainingsfall abschließen ]",
          nextDialog: (a) => resolveTraining(a, markWon),
        },
      ],
    },
    r4MissResolve: {
      id: "r4MissResolve",
      speaker: "BRUST",
      text: `Falsche Antwort, Bewohner Worag. Korrekt wäre gewesen: »${ohnePunkt(r4Correct.text)}«. — Punkt Brust.`,
      choices: [
        {
          text: `[ »${ohnePunkt(r4Correct.shortLabel)}« ins Phrasenbuch übernehmen und Fall abschließen ]`,
          action: (a) => a.learnParagraph(r4Correct.id),
          nextDialog: (a) => resolveTraining(a, markWon),
        },
        {
          text: "[ Übergehen und Fall abschließen ]",
          nextDialog: (a) => resolveTraining(a, markWon),
        },
      ],
    },
  };

  return {
    id: treeId,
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
// C: zwei fehlen (Sprechzeit, Vorgesetzter) — beide verlangt auch Vossbeck.
// ──────────────────────────────────────────────────────────────────

const cafeteriaTrainingA = buildTrainingFall(
  "cafeteriaTrainingA",
  (api) => api.setFlag("duelTrainingWon1"),
  "p-immer-so",
  "c-immer-so",
  "p-termin",
  "c-termin",
  "p-nicht-zustaendig",
  "c-nicht-zustaendig",
  "Trainingsfall. Konstellation: Bewohner verlangt eine B3 ohne Termin. Bewohner argumentiert mit Hausordnung. Ich eröffne — Sie kontern.",
);

const cafeteriaTrainingB = buildTrainingFall(
  "cafeteriaTrainingB",
  (api) => api.setFlag("duelTrainingWon2"),
  "p-stapel",
  "c-stapel",
  "p-formsache",
  "c-formsache",
  "p-termin",
  "c-termin",
  "Trainingsfall. Konstellation: Bewohner fordert Akteneinsicht. Beamter weicht aus. Ich eröffne.",
);

const cafeteriaTrainingC = buildTrainingFall(
  "cafeteriaTrainingC",
  (api) => api.setFlag("duelTrainingWon3"),
  "p-formsache",
  "c-formsache",
  "p-sprechzeit",
  "c-sprechzeit",
  "p-vorgesetzte",
  "c-vorgesetzte",
  "Trainingsfall. Konstellation: Bewohner verlangt einen Stempel, den die Schicht nicht hat. Ich eröffne.",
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
  "Konstellation: Bewohner reicht Formular ein, dessen Nummer noch nicht vergeben wurde. Der Beamte verweist. Ich eröffne.",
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
  "Konstellation: Bewohner fragt nach eigenem Vorgang. Beamter beruft sich auf Vertraulichkeit, Quartalsende und Terminzwang. Ich eröffne.",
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
  "Konstellation: Bewohner steht drei Zentimeter zu weit vorn am Tresen. Beamter zieht Grenze, verweist auf Vorgesetzten und fehlende Unterschrift. Ich eröffne.",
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

/** Brusts Block, so gedreht, dass Layard mitlesen kann. */
const BLOCK_LINES = [
  "[ Brust dreht den Block so, dass Layard mitlesen kann: »Worag, L. — bestanden in Folge: keiner.« ]",
  "[ Brust macht einen Strich in seinen Block und dreht ihn so, dass Layard mitlesen kann: »Worag, L. — bestanden in Folge: | « Zwei fehlen. ]",
  "[ Brust macht einen zweiten Strich und dreht den Block so, dass Layard mitlesen kann: »Worag, L. — bestanden in Folge: || « Einer fehlt. ]",
  "[ Brust macht den dritten Strich. »Worag, L. — bestanden in Folge: ||| « Er zieht eine Linie darunter, mit dem Lineal. ]",
] as const;

function resultTree(id: string, block: string | null, text: string, subtext?: string): DialogTree {
  const lines: Record<string, DialogLine> = {
    say: { id: "say", speaker: "BRUST", text, subtext, end: true },
  };
  if (block) lines.block = { id: "block", speaker: "SYSTEM", text: block, next: "say" };
  return { id, start: block ? "block" : "say", lines };
}

const resultDialogs: Record<string, DialogTree> = {
  duelTrainingWonOne: resultTree(
    "duelTrainingWonOne",
    BLOCK_LINES[1],
    "Trainingsfall bestanden, Bewohner Worag. Für das Formblatt Siebzehn-V brauche ich drei bestandene Fälle in Folge. Dieser ist notiert. Kommen Sie wieder.",
    "Brust legt den Stempel zurück in die Halterung. Kein Formblatt heute.",
  ),
  duelTrainingWonTwo: resultTree(
    "duelTrainingWonTwo",
    BLOCK_LINES[2],
    "Zwei in Folge, Bewohner Worag. Der dritte Fall ist der, bei dem die meisten wieder von vorn anfangen.",
    "Er sagt es ohne Schadenfreude. Es ist Statistik.",
  ),
  duelTrainingWonThree: resultTree(
    "duelTrainingWonThree",
    BLOCK_LINES[3],
    "Drei in Folge. Korrekt notiert. — Ich beurkunde das. Hier, Bewohner Worag: Formblatt Siebzehn-V auf Vorsprache, gegengezeichnet Brust. Damit dürfen Sie bei Oberverwalter Vossbeck vorsprechen, Tür 3603 nebenan. Ohne Formblatt lässt er Sie nicht einmal auf den Stuhl.",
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
    "[ Brust streicht die Zeile mit dem Lineal durch und beginnt darunter eine neue: »Worag, L. — bestanden in Folge: keiner.« ]",
    "Trainingsfall verfehlt, Bewohner Worag. Zählung der bestandenen Fälle zurück auf null. Wenn Sie wollen, von vorn — beim nächsten Mal.",
    "Kowalk legt den Lappen ab. Schaut Layard kurz an. Sagt nichts.",
  ),
};

/** Nachfrage am Tresen: »Wie viele Fälle habe ich bestanden?« */
const STANDING_BLOCKS = [
  BLOCK_LINES[0],
  "[ Brust dreht den Block so, dass Layard mitlesen kann: »Worag, L. — bestanden in Folge: | « ]",
  "[ Brust dreht den Block so, dass Layard mitlesen kann: »Worag, L. — bestanden in Folge: || « ]",
] as const;
const STANDING_TEXTS = [
  "Keiner in Folge, Bewohner Worag. Drei brauche ich.",
  "Einer in Folge, Bewohner Worag. Es fehlen zwei.",
  "Zwei in Folge, Bewohner Worag. Es fehlt einer.",
] as const;
STANDING_BLOCKS.forEach((block, n) => {
  const id = `duelStanding${n}`;
  const tree = resultTree(id, block, STANDING_TEXTS[n]!);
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

export function standingDialogId(api: GameApi): string {
  return `duelStanding${Math.max(0, Math.min(2, api.getBrustWinStreak()))}`;
}

// ──────────────────────────────────────────────────────────────────
// Vossbeck-Endduell
// ──────────────────────────────────────────────────────────────────

const vossbeckDuel: DialogTree = (() => {
  const r1Phrase = PHRASES["pE-tradition"]!;
  const r2Phrase = PHRASES["pE-vorgesetzten-bluff"]!;
  const r4Phrase = PHRASES["pE-stapel-hoheit"]!;
  const atk = attackChoices("vossbeck");

  return {
    id: "vossbeckDuel",
    start: "intro",
    onStart: (api) => api.resetDuelHits(),
    lines: {
      intro: {
        id: "intro",
        speaker: "VOSSBECK",
        text: "Vier Runden, Bewohner Worag. Drei aus dem Verfahren, eine aus Ihrer Feder. Beginn.",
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
        text: "Notiert. — Punkt Worag.",
        subtext: "Sehr trocken. Aber er senkt den Bleistift einen Millimeter.",
        next: "r2Brust",
      },
      r1Miss: {
        id: "r1Miss",
        speaker: "VOSSBECK",
        text: "Schwach, Bewohner Worag. Ich hatte mit mehr gerechnet. — Punkt Verwaltung.",
        subtext: "Kein Konter wird nachgereicht. Vossbeck lehrt nicht. Brust hätte das tun sollen.",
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
        text: "Notiert. — Punkt Worag.",
        subtext: "Der Bleistift bewegt sich zum zweiten Mal.",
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
        text: "Notiert. — Punkt Worag.",
        choices: [
          {
            text: "[ Endduell abschließen ]",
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
            text: "[ Endduell abschließen ]",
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
      text: "Bewohner Worag. Sie sind im Behörden-Ton zu Hause. — Es ergeht: Antrag auf Tagescode für Quadrantenschleuse E67/E71 bewilligt, vorbehaltlich. Der Code geht an Ihr Terminal-Postfach. Mündlich gebe ich ihn nicht heraus.",
      subtext:
        "Er sagt es ohne Hohn. Der Bleistift steht nicht mehr senkrecht. Er liegt jetzt waagerecht auf der Akte.",
      requires: ["duelEndgameWon"],
      next: "codeDelivered",
      end: true,
    },
    codeDelivered: {
      id: "codeDelivered",
      speaker: "SYSTEM",
      text: "[ Der Tagescode ist verschickt. Layard sollte an seinem Terminal das Postfach öffnen. ]",
      requires: ["duelEndgameWon"],
      next: "checkLost",
      end: true,
    },
    checkLost: {
      id: "checkLost",
      speaker: "VOSSBECK",
      text: "Abschlägig beschieden. Antrag auf Tagescode bleibt — für heute — unbearbeitet. Drei Versuche verbraucht.",
      subtext: "„Der Vorgang ist damit nicht erledigt, Bewohner Worag. Üben Sie bei Herrn Brust. Danach nehme ich Ihre Vorsprache erneut entgegen.“",
      requires: ["duelEndgameLost"],
      next: "tryAgain",
      end: true,
    },
    tryAgain: {
      id: "tryAgain",
      speaker: "VOSSBECK",
      text: "Knapp daneben, Bewohner Worag. Noch sind nicht alle Versuche verbraucht. Üben Sie. Kommen Sie wieder.",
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
 * Fall beim Klick auf »Beginnen«: erst A, B, C — jeder, bis er bestanden ist.
 * Danach wird gezogen, möglichst nicht zweimal hintereinander derselbe; die
 * letzte ID liegt in `sessionStorage`.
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
    if (!api.hasFlag("duelTrainingWon3")) return "cafeteriaTrainingC";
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
