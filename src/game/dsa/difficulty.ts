import type { MasterCheck } from "./llmAdventure";

/**
 * Feste Schwierigkeitsstufen. Der Meister wählt eine Stufe, die Zahl dazu
 * bestimmt das Spiel: Frei gewählte Aufschläge machten Proben unschaffbar.
 */
export const DIFFICULTIES = [
  { id: "leicht", modifier: -4 },
  { id: "normal", modifier: 0 },
  { id: "schwer", modifier: 3 },
  { id: "meisterlich", modifier: 6 },
] as const;

/** So viele Punkte darf eine Probe fehlen, um noch „knapp“ zu sein. */
export const NEAR_MISS = 3;

const WORDS: Record<string, number> = {
  "sehr leicht": -4,
  leicht: -4,
  einfach: -4,
  normal: 0,
  mittel: 0,
  schwer: 3,
  fordernd: 3,
  "sehr schwer": 6,
  meisterlich: 6,
  extrem: 6,
};

/** Rückt einen frei gewählten Zuschlag auf die nächste Stufe. */
export function snapModifier(n: number): number {
  if (n <= -2) return -4;
  if (n < 2) return 0;
  return n < 5 ? 3 : 6;
}

/** Zerlegt „Klettern | schwer | Einsatz“, „Klettern +2“, „Klettern (leicht)“. */
export function splitCheck(raw: string): { name: string; modifier: number; stake?: string } {
  const [head, ...rest] = raw.split("|").map((s) => s.trim());
  let name = head;
  let modifier = 0;
  let stake: string | undefined;
  const level = (s: string): number | null => {
    const key = s.toLowerCase().replace(/[().]/g, "").trim();
    if (key in WORDS) return WORDS[key];
    const num = /^([+−–-]?)\s*(\d+)$/.exec(key);
    if (!num) return null;
    return snapModifier(num[1] && num[1] !== "+" ? -Number(num[2]) : Number(num[2]));
  };
  const tail =
    /^(.*?)[\s(]+((?:sehr\s+)?(?:leicht|schwer)|einfach|normal|mittel|fordernd|meisterlich|extrem|[+−–-]\s*\d+)\)?$/i.exec(
      head,
    );
  if (tail) {
    name = tail[1].trim();
    modifier = level(tail[2]) ?? 0;
  }
  for (const part of rest) {
    const l = level(part);
    if (l !== null) modifier = l;
    else if (part && !stake) stake = part.slice(0, 120);
  }
  return { name, modifier, stake };
}

export function difficultyName(modifier: number): string {
  return DIFFICULTIES.find((d) => d.modifier === modifier)?.id ?? "";
}

/** Was der Held nie gelernt hat, wird höchstens „normal“ geprüft. */
export function fairCheck(check: MasterCheck, taw: number): MasterCheck {
  return check.talentId && taw <= 0 && check.modifier > 0 ? { ...check, modifier: 0 } : check;
}

/** Regie nach einem Wurf: Auch ein Misserfolg bringt die Geschichte weiter. */
export function checkOutcomeNote(playerText: string | undefined): string {
  const lines = (playerText ?? "").split("\n").filter((l) => l.includes("[PROBE]"));
  if (lines.length === 0) return "";
  const rules: string[] = [];
  if (lines.some((l) => /— gelungen/.test(l))) {
    rules.push(
      "- GELUNGEN: Der Held bekommt, was er wollte — ein konkreter Fortschritt, kein Abschwächen, keine zweite Probe für dieselbe Sache.",
    );
  }
  if (lines.some((l) => /— knapp misslungen/.test(l))) {
    rules.push(
      "- KNAPP MISSLUNGEN: Die Absicht GELINGT trotzdem, aber mit genau einem spürbaren Preis (Zeit verloren, Lärm, Spur hinterlassen, kleiner Schaden [LE: -1] bis [LE: -3], etwas geht kaputt, jemand wird misstrauisch).",
    );
  }
  if (lines.some((l) => /— misslungen/.test(l))) {
    rules.push(
      "- MISSLUNGEN: Es klappt nicht wie geplant, aber die Geschichte geht WEITER. Erzähle genau einen Nachteil, der die Lage verändert, und zeige sofort einen anderen gangbaren Weg. Nie „nichts passiert“, nie dieselbe Probe noch einmal, solange sich nichts geändert hat. Hängt eine nötige Spur daran, findet der Held sie später oder teurer, aber er findet sie.",
    );
  }
  if (lines.some((l) => /— widerstanden/.test(l))) {
    rules.push("- SCHWÄCHE WIDERSTANDEN: Der Held spürt den Drang, bleibt aber Herr seiner selbst. Reize dieselbe Schwäche in dieser Szene nicht noch einmal.");
  }
  if (lines.some((l) => /— nachgegeben/.test(l))) {
    rules.push(
      `- SCHWÄCHE NACHGEGEBEN: Erzähle den Drang und EINE kleine unbedachte Regung (ein Griff, ein Ausruf, ein Zurückweichen) mit einer Folge, die die Lage verwickelter macht, nie tödlich, nie eine große Entscheidung für den Helden.${
        lines.some((l) => /freiwillig — nachgegeben/.test(l))
          ? " Der Spieler hat das FREIWILLIG gewählt: Belohne ihn in derselben Antwort mit einem kleinen handfesten Vorteil (ein Hinweis, ein paar Münzen, Sympathie eines NSC)."
          : ""
      } Danach entscheidet wieder der Spieler.`,
    );
  }
  if (lines.some((l) => /Doppel-20/.test(l))) {
    rules.push("- DOPPEL-20: Der Nachteil fällt deutlich größer aus, bleibt aber überwindbar.");
  }
  if (lines.some((l) => /Doppel-1 /.test(l))) {
    rules.push("- DOPPEL-1: Leg einen kleinen unerwarteten Vorteil obendrauf.");
  }
  return `PROBENERGEBNIS DIESER WENDE — VERBINDLICH:\n${rules.join("\n")}`;
}
