import type { FastWebPersonaId } from "./personas";

export const FASTWEB_BYE_LINES: ReadonlyArray<{ persona: FastWebPersonaId; text: string }> = [
  { persona: "amiga4ever", text: "so, ich mach feierabend. n8 zusammen." },
  { persona: "zak_mckracken_92", text: "ich auch, bye. morgen wieder." },
  { persona: "kassettenkind", text: "schlaft gut, leute. *winkt*" },
  { persona: "piratin42", text: "cu, ich pack mal die disks weg." },
  { persona: "nightowl_tor", text: "n8." },
];

export const FASTWEB_WAKE_LINES: ReadonlyArray<{ persona: FastWebPersonaId; text: string }> = [
  { persona: "amiga4ever", text: "guten morgen. kaffee läuft." },
  { persona: "zak_mckracken_92", text: "moin. wer ist schon da?" },
  { persona: "kassettenkind", text: "hallo wieder, raum war ja schön ruhig." },
];
