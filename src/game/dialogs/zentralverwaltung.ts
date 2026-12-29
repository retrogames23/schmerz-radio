import type { DialogChoice, DialogLine, DialogTree, GameApi } from "../types";
import { KNOWLEDGE_ENTRIES, askableAt5011, deriveKnowledge } from "../knowledge";

/**
 * Zentralverwaltungsstelle Sektor 28 — Empfang und Zimmer 5011.
 *
 * In 5011 nimmt Frau Sasse auf, was Layard über die Resonanzüberlastung
 * weiß. Zu jedem Wissensstück entscheidet der Spieler: offenlegen oder
 * verschweigen. Beides wird in `disclosures` gemerkt und ist die Grundlage
 * für spätere Entscheidungen (bis hin zu „Zero is Infinity“).
 */

const receptionDialog: DialogTree = {
  id: "zvsReception",
  start: "r1",
  lines: {
    r1: {
      id: "r1",
      speaker: "ZVSEMPFANG",
      text: "Ihr Anliegen?",
      subtext:
        "Vierhundert Mal am Tag derselbe Satz. Dahinter nichts, nicht einmal Ungeduld.",
      choicesFn: (api) => {
        const out: DialogChoice[] = [];
        if (api.hasFlag("zvsSentTo5011")) {
          out.push({ text: "Ich war schon bei 5011.", next: "rBack" });
        }
        out.push(
          { text: "Ich möchte einen Hinweis abgeben.", next: "r2" },
          { text: "Es geht um eine Resonanzüberlastung in E67.", next: "r2b" },
          { text: "Ich sehe mich erst einmal um.", next: "rLeave" },
        );
        return out;
      },
    },
    r2: {
      id: "r2",
      speaker: "ZVSEMPFANG",
      text: "Hinweis. In Schriftform liegt vor?",
      choices: [
        { text: "Nicht in der Form, die Sie meinen.", next: "r3" },
        { text: "Ich habe alles im Kopf.", next: "r3" },
      ],
    },
    r2b: {
      id: "r2b",
      speaker: "ZVSEMPFANG",
      text: "Resonanz. Wohngürtel Südwest.",
      subtext:
        "Er sagt es nicht als Frage. Er hat den Ort schon eingeordnet, bevor Layard das Gebäude genannt hat.",
      next: "r3",
    },
    r3: {
      id: "r3",
      speaker: "ZVSEMPFANG",
      text: "Dann Aufnahme. Zimmer 5011, zweiter Stock, Treppe hinten. Sie klopfen, Sie warten, Sie treten ein.",
      subtext:
        "Er dreht ein Kärtchen um und schiebt es unter der Scheibe durch, ohne aufzusehen.",
      choices: [
        {
          text: "Danke. 5011.",
          next: "r4",
          action: (a: GameApi) => a.setFlag("zvsSentTo5011"),
        },
        {
          text: "Kann ich das nicht hier abgeben?",
          next: "r3b",
          action: (a: GameApi) => a.setFlag("zvsSentTo5011"),
        },
      ],
    },
    r3b: {
      id: "r3b",
      speaker: "ZVSEMPFANG",
      text: "Hier ist Zuweisung. Abgabe ist oben. Sonst hätte ich Ihnen die Nummer nicht genannt.",
      next: "r4",
    },
    r4: {
      id: "r4",
      speaker: "ZVSEMPFANG",
      text: "Der Nächste, bitte.",
      subtext: "Hinter Layard steht niemand.",
      end: true,
    },
    rBack: {
      id: "rBack",
      speaker: "ZVSEMPFANG",
      text: "Dann liegt Ihre Sache bei 5011. Zurück kommt sie nicht zu mir, sie geht weiter. Wohin, steht nicht in meiner Zuständigkeit.",
      end: true,
    },
    rLeave: {
      id: "rLeave",
      speaker: "ZVSEMPFANG",
      text: "Umsehen ist zulässig. Anfassen ist es nicht.",
      end: true,
    },
  },
};

/**
 * Baut aus dem Wissensregister die Frage-/Antwortzeilen für 5011:
 * pro Eintrag eine Frage, zwei Antworten (offenlegen / ausweichen) und
 * jeweils Sasses Reaktion. Danach zurück zum Verteiler `hub`.
 */
function knowledgeLines(): Record<string, DialogLine> {
  const lines: Record<string, DialogLine> = {};
  for (const e of KNOWLEDGE_ENTRIES) {
    if (!e.askedAt5011) continue;
    lines[`q_${e.id}`] = {
      id: `q_${e.id}`,
      speaker: "SASSE",
      text: e.question,
      choices: [
        {
          text: `Offenlegen: ${e.label}`,
          next: `s_${e.id}`,
          action: (a: GameApi) => a.setDisclosure(e.id, "shared"),
        },
        {
          text: "Für mich behalten",
          next: `w_${e.id}`,
          action: (a: GameApi) => a.setDisclosure(e.id, "withheld"),
        },
      ],
    };
    lines[`s_${e.id}`] = {
      id: `s_${e.id}`,
      speaker: "LAYARD",
      text: e.share,
      next: `n_${e.id}`,
    };
    lines[`n_${e.id}`] = {
      id: `n_${e.id}`,
      speaker: "SASSE",
      text: e.noted,
      subtext:
        e.sensitivity === "brisant"
          ? "Ihre Schrift bleibt gleichmäßig. Nur der Punkt am Satzende sitzt fester als die anderen."
          : undefined,
      next: "hub",
    };
    lines[`w_${e.id}`] = {
      id: `w_${e.id}`,
      speaker: "LAYARD",
      text: e.withhold,
      next: `nw_${e.id}`,
    };
    lines[`nw_${e.id}`] = {
      id: `nw_${e.id}`,
      speaker: "SASSE",
      text: "Gut. Dann lasse ich das Feld frei. Frei ist ehrlicher als ungefähr.",
      subtext:
        "Sie sieht ihn eine Spur zu lange an, dann schreibt sie einen Strich.",
      next: "hub",
    };
  }
  return lines;
}

/** Sasses Schlusswort hängt davon ab, wie viel Layard offengelegt hat. */
export function closingLine(api: GameApi): "close1" | "close1All" | "close1None" {
  const asked = askableAt5011(api);
  const withheld = asked.filter((e) => api.getDisclosure(e.id) === "withheld");
  if (withheld.length === 0) return "close1All";
  return withheld.length === asked.length ? "close1None" : "close1";
}

const CONTENT_END_TEXT = [
  "Was Layard gesagt hat, steht jetzt in einer Kladde. Was er nicht gesagt hat, nimmt er wieder mit.",
  "[ Hier endet der bisher spielbare Teil von Akt II. Die Geschichte wird fortgesetzt. ]",
  "[ Du kannst dich weiter frei bewegen, mit allen reden und offene Nebenaufgaben beenden. ]",
];

const sasseDialog: DialogTree = {
  id: "sasse5011",
  start: "s1",
  onStart: (api) => deriveKnowledge(api),
  onEnd: (api) => {
    // Vorläufiges Ende des spielbaren Inhalts — einmalig ansagen, sonst
    // sucht der Spieler nach einer Aufgabe, die es noch nicht gibt.
    if (!api.hasFlag("zvsIntakeDone") || api.hasFlag("sawContentEnd")) return;
    api.setFlag("sawContentEnd");
    api.showText(CONTENT_END_TEXT);
  },
  lines: {
    s1: {
      id: "s1",
      speaker: "SASSE",
      text: "Kommen Sie herein, setzen Sie sich. Sasse, Aufnahme. Ich nehme auf, was Sie wissen — nicht, was Sie vermuten. Das ist kein Vorwurf, das ist nur die Spalte.",
      hiddenWhen: ["metSasse"],
      next: "s2",
    },
    s2: {
      id: "s2",
      speaker: "SASSE",
      text: "Sie müssen mir nichts sagen. Was Sie sagen, wird aufgenommen; was Sie nicht sagen, fehlt nicht. Es steht dann eben nichts da.",
      hiddenWhen: ["metSasse"],
      // Beim Wiederkommen sind s1/s2 ausgeblendet: weiter zur Begrüßung.
      next: "sBack",
      choices: [
        {
          text: "Verstanden. Fangen wir an.",
          next: "hub",
          action: (a: GameApi) => a.setFlag("metSasse"),
        },
        {
          text: "Und was passiert mit dem, was da steht?",
          next: "s3",
          action: (a: GameApi) => a.setFlag("metSasse"),
        },
      ],
    },
    sBack: {
      id: "sBack",
      speaker: "SASSE",
      text: "Herr Worag. Setzen Sie sich. Die Kladde liegt noch da, wo sie lag.",
      requires: ["metSasse"],
      next: "hub",
    },
    s3: {
      id: "s3",
      speaker: "SASSE",
      text: "Es geht weiter. Ehrlich gesagt weiß ich nicht, wohin — ich habe die Aufnahme, nicht die Bearbeitung. Ich habe mir angewöhnt, das nicht als Mangel zu sehen. Sonst käme ich hier nicht durch den Tag.",
      next: "hub",
    },
    hub: {
      id: "hub",
      speaker: "SASSE",
      text: "Weiter.",
      subtext: "Der Stift steht auf der nächsten Zeile.",
      choicesFn: (api) => {
        const open = askableAt5011(api).filter(
          (e) => api.getDisclosure(e.id) === null,
        );
        if (open.length === 0 && api.hasFlag("zvsIntakeDone")) {
          return [{ text: "Es ist nichts dazugekommen.", next: "nothingNew" }];
        }
        if (open.length === 0) {
          return [{ text: "Mehr habe ich nicht.", next: closingLine(api) }];
        }
        const first = open[0];
        return [
          { text: "Weiter", next: `q_${first.id}` },
          { text: "Ich möchte hier abbrechen.", next: "pause" },
        ];
      },
    },
    nothingNew: {
      id: "nothingNew",
      speaker: "SASSE",
      text: "Dann steht heute nichts da. Auch das ist eine Auskunft.",
      end: true,
    },
    pause: {
      id: "pause",
      speaker: "SASSE",
      text: "Selbstverständlich. Die Kladde bleibt offen. Wenn Sie wiederkommen, machen wir dort weiter, wo der Strich steht.",
      end: true,
    },
    close1: {
      id: "close1",
      speaker: "SASSE",
      text: "Dann zähle ich zusammen.",
      subtext: "Sie fährt die Zeilen mit dem Stiftende ab, ohne zu zählen.",
      next: "close2",
    },
    // Alles offengelegt: hier wäre „weniger, als Sie wissen“ falsch.
    close1All: {
      id: "close1All",
      speaker: "SASSE",
      text: "Dann zähle ich zusammen. — Kein Strich. In keiner Zeile. Das kommt selten vor.",
      subtext: "Sie blättert einmal zurück, als müsste sich doch noch einer finden.",
      next: "close2All",
    },
    close2All: {
      id: "close2All",
      speaker: "SASSE",
      text: "Sie haben auf jede Frage geantwortet, Herr Worag. Ob das klug war, dafür habe ich keine Spalte. Ich vermerke die Vorsprache, Sie bekommen eine Bescheinigung mit Paraphe.",
      choices: [
        {
          text: "Danke, Frau Sasse.",
          next: "close4",
          action: (a: GameApi) => a.setFlag("zvsIntakeDone"),
        },
      ],
    },
    // Alles verschwiegen: es steht nichts in der Kladde.
    close1None: {
      id: "close1None",
      speaker: "SASSE",
      text: "Dann zähle ich zusammen. — Das geht schnell. Lauter Striche.",
      subtext: "Sie sagt es ohne Vorwurf. Sie zieht unter die Striche noch einen.",
      next: "close2None",
    },
    close2None: {
      id: "close2None",
      speaker: "SASSE",
      text: "Sie sind durch den halben Sektor gefahren, um mir nichts zu sagen. Auch das ist eine Vorsprache. Sie bekommen eine Bescheinigung mit Paraphe.",
      choices: [
        { text: "Woran merken Sie, dass da etwas wäre?", next: "close3" },
        {
          text: "Danke, Frau Sasse.",
          next: "close4",
          action: (a: GameApi) => a.setFlag("zvsIntakeDone"),
        },
      ],
    },
    close2: {
      id: "close2",
      speaker: "SASSE",
      text: "Sie haben mir mehr gesagt als die meisten, und weniger, als Sie wissen. Das ist die übliche Menge. Ich vermerke die Vorsprache, Sie bekommen eine Bescheinigung mit Paraphe.",
      choices: [
        { text: "Woran merken Sie das?", next: "close3" },
        {
          text: "Danke, Frau Sasse.",
          next: "close4",
          action: (a: GameApi) => a.setFlag("zvsIntakeDone"),
        },
      ],
    },
    close3: {
      id: "close3",
      speaker: "SASSE",
      text: "An den Pausen. Wer nichts weiß, antwortet sofort. Wer etwas weglässt, sortiert vorher. Ich schreibe das nicht auf. Es gibt keine Spalte dafür.",
      choices: [
        {
          text: "Danke, Frau Sasse.",
          next: "close4",
          action: (a: GameApi) => a.setFlag("zvsIntakeDone"),
        },
      ],
    },
    close4: {
      id: "close4",
      speaker: "SASSE",
      text: "Kommen Sie wieder, wenn etwas dazukommt. Und, Herr Worag: dazukommen wird etwas.",
      subtext:
        "Sie sagt es freundlich, wie eine Terminvereinbarung. Genau das macht es schlimm.",
      end: true,
    },
    ...knowledgeLines(),
  },
};

export const zentralverwaltungDialogs: Record<string, DialogTree> = {
  zvsReception: receptionDialog,
  sasse5011: sasseDialog,
};
