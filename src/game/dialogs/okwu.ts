import type { DialogTree } from "../types";
import { l, tree } from "./zeilen";

const trees: Record<string, DialogTree> = {
  receptionAfter: {
    id: "receptionAfter",
    start: "ra1",
    lines: {
      ra1: {
        id: "ra1",
        speaker: "RECEPTION",
        text: "Korridor 15, ganz nach hinten. Die Tür mit dem roten Licht.",
        subtext: "Sie sieht kurz auf und schreibt dann weiter.",
        end: true,
      },
    },
  },
  reception: {
    id: "reception",
    start: "r1",
    lines: {
      r1: {
        id: "r1",
        speaker: "RECEPTION",
        text: "Gebäude E71 — Medizin. Sie sind … Worag, korrekt? Gebäude E67. Ihr Eintritt wurde von der Leitstelle vorgemerkt.",
        subtext: "Vorgemerkt. Wie ein Paket, das man erwartet hat.",
        next: "r2",
      },
      r2: {
        id: "r2",
        speaker: "LAYARD",
        text: "Ich bringe ein Einsatzprotokoll für Herrn Stegmann. Zimmer 1534.",
        next: "r3",
      },
      r3: {
        id: "r3",
        speaker: "RECEPTION",
        text: "Korridor 15. Den langen Gang ganz nach hinten. Die Tür am Ende, mit dem roten Licht.",
        next: "r4",
      },
      r4: {
        id: "r4",
        speaker: "RECEPTION",
        text: "Herr Stegmann hat heute viel auf dem Tisch. Halten Sie es bitte kurz.",
        subtext: "Sie sagt das, ohne aufzuschauen. Es ist Standard.",
        next: "r5",
      },
      r5: {
        id: "r5",
        speaker: "SYSTEM",
        text: "[ Sie schiebt einen kleinen Besucherchip über den Tresen. Schweigend. ]",
        end: true,
      },
    },
  },
  receptionUnannounced: {
    id: "receptionUnannounced",
    start: "ru1",
    lines: {
      ru1: {
        id: "ru1",
        speaker: "RECEPTION",
        text: "Gebäude E71 — Medizin. Sie wünschen?",
        subtext: "Sie sieht ihn an, ohne zu lächeln. Die Hand bleibt auf dem Terminal.",
        next: "ru2",
      },
      ru2: {
        id: "ru2",
        speaker: "LAYARD",
        text: "Worag. E67, Wohnung 2611. Ich bringe ein Einsatzprotokoll für Herrn Stegmann. Zimmer 1534.",
        next: "ru3",
      },
      ru3: {
        id: "ru3",
        speaker: "RECEPTION",
        text: "E67. — Ihr Eintritt ist hier nicht vorgemerkt, Herr Worag.",
        subtext: "Sie tippt zweimal. Wartet. Tippt noch einmal.",
        next: "ru4",
      },
      ru4: {
        id: "ru4",
        speaker: "LAYARD",
        text: "Die Vermittlung hat mich hierher geschickt. Direkt.",
        next: "ru5",
      },
      ru5: {
        id: "ru5",
        speaker: "RECEPTION",
        text: "Üblich ist das nicht. Übertritte werden vorgemerkt. Das wissen Sie.",
        subtext: "Es klingt nicht streng. Eher müde. So, als hätte sie heute schon zwei davon gehabt.",
        next: "ru6",
      },
      ru6: {
        id: "ru6",
        speaker: "RECEPTION",
        text: "Ich notiere das nach. Halten Sie Ihren Ausweis bereit, falls jemand fragt. Korridor 15. Den langen Gang ganz nach hinten. Die Tür am Ende, rotes Licht. Herr Stegmann hat heute viel auf dem Tisch — fassen Sie sich kurz.",
        next: "ru8",
      },
      ru8: {
        id: "ru8",
        speaker: "SYSTEM",
        text: "[ Sie schiebt einen Besucherchip über den Tresen. Etwas härter, als es nötig wäre. ]",
        end: true,
      },
    },
  },
  receptionNoMask: {
    id: "receptionNoMask",
    start: "rnm1",
    lines: {
      rnm1: {
        id: "rnm1",
        speaker: "RECEPTION",
        text: "Halt — bitte einen Schritt zurück. Gebäude E71, Hygienestufe drei. Ohne medizinische Maske kommen Sie hier nicht weiter.",
        subtext: "Sie hebt eine Hand. Routinegeste, kein Ärger.",
        next: "rnm2",
      },
      rnm2: {
        id: "rnm2",
        speaker: "LAYARD",
        text: "Ich habe keine. In E67 gibt der Ausgabewagen seit zwei Wochen nur Pampe, keine Masken.",
        next: "rnm3",
      },
      rnm3: {
        id: "rnm3",
        speaker: "RECEPTION",
        text: "Weiß ich. Wir bekommen die Engpassmeldungen, wir geben sie weiter, es passiert nichts. Standardprotokoll.",
        subtext: "Ein müder, fast komplizenhafter Blick.",
        next: "rnm4",
      },
      rnm4: {
        id: "rnm4",
        speaker: "RECEPTION",
        text: "Inoffiziell: gehen Sie rüber in „Zum stillen Funk“. Der Wirt füllt seinen Kondomautomaten seit Wochen auch mit OP-Masken. Eine Reichsmark das Stück. Fragen Sie nicht, woher.",
        next: "rnm5",
      },
      rnm5: {
        id: "rnm5",
        speaker: "RECEPTION",
        text: "Mit Maske kommen Sie wieder. Vorher nicht. Es tut mir leid.",
        end: true,
      },
    },
  },
  receptionNoMaskAgain: {
    id: "receptionNoMaskAgain",
    start: "rnma1",
    lines: {
      rnma1: {
        id: "rnma1",
        speaker: "RECEPTION",
        text: "Immer noch keine Maske, Herr Worag. Kondomautomat. „Zum stillen Funk“. Reihe drei.",
        subtext: "Sie sieht nicht mal auf.",
        end: true,
      },
    },
  },
  // Ab Akt II: Den Weg kennt er.
  receptionAkt2: tree("receptionAkt2", [
    l("rk1", "RECEPTION", "Sie kennen sich ja aus. Korridor 15 ist geradeaus, der Aufzug zu den Wohnungen ist dort drüben.", undefined, {
      subtext: "Sie sieht kurz auf und schreibt dann weiter.",
    }),
  ]),
  // Akt II: der Rechercheauftrag nennt ärztliches Personal ausdrücklich.
  okwuRecherche: tree("okwuRecherche", [
    l("rq1", "OKWU", "Sie haben ein Schreiben dabei, Herr Worag. Also dienstlich.", "rq2"),
    l("rq2", "LAYARD", "Rechercheauftrag 28/1194. Im Sektor häufen sich die Resonanz-Überlastungen. Ich soll ärztliches Personal befragen.", "rq3"),
    l("rq3", "OKWU", "Dann befragen Sie mich. Antworten darf ich nicht. Die Schweigepflicht gilt auch gegenüber Schreiben.", undefined, {
      end: undefined,
      choices: [
        { text: "Keine Namen. Werden es mehr?", next: "rq4" },
        { text: "Woran liegt es Ihrer Meinung nach?", next: "rq5" },
      ],
    }),
    l("rq4", "OKWU", "Im Sommer hatte ich nachmittags Zeit für Tee. Das ist keine Zahl, Herr Worag. Schreiben Sie es trotzdem auf.", "rq5"),
    l("rq5", "OKWU", "Alle fragen nach den Leuten. Fragen Sie doch einmal, was bei ihnen auf dem Nachttisch steht.", "rq6"),
    l("rq6", "SYSTEM", "Sie nimmt den Stift wieder auf. Mehr sagt sie heute nicht, aber sie sieht ihm nach."),
  ]),
  okwu1: {
    id: "okwu1",
    start: "ok1",
    lines: {
      ok1: {
        id: "ok1",
        speaker: "OKWU",
        text: "Sie sehen ein bisschen verloren aus. Falsche Tür, oder wollen Sie wirklich zu mir?",
        subtext: "Sie schiebt die Lesebrille von der Stirn, lächelt knapp.",
        next: "ok2",
      },
      ok2: {
        id: "ok2",
        speaker: "LAYARD",
        text: "Ich bringe nur was vorbei. Zimmer 1534.",
        hiddenWhen: ["act2Started"],
        next: "ok3",
      },
      ok3: {
        id: "ok3",
        speaker: "OKWU",
        text: "Stegmann. Aha. Heute haben Sie's gut getroffen, der Korridor ist fast erstaunlich ruhig. Manchmal steh' ich zwischen zwei Visiten draußen und höre tatsächlich die Lüftung.",
        subtext: "Sie legt das Klemmbrett neben die Teetasse, ganz ruhig.",
        hiddenWhen: ["act2Started"],
        next: "okLook",
      },
      okLook: {
        id: "okLook",
        speaker: "LAYARD",
        text: "Ich sehe mich um.",
        requires: ["act2Started"],
        next: "okLook2",
      },
      okLook2: {
        id: "okLook2",
        speaker: "OKWU",
        text: "Dann haben Sie's gut getroffen. Gerade ist niemand dran, da hört man hier tatsächlich die Lüftung.",
        subtext: "Sie legt das Klemmbrett neben die Teetasse, ganz ruhig.",
        requires: ["act2Started"],
        next: "ok4",
      },
      ok4: {
        id: "ok4",
        speaker: "OKWU",
        text: "Adaeze Okwu, Sektorärztin. Und Sie sind, wenn ich raten darf, nicht von hier.",
        next: "ok5",
      },
      ok5: {
        id: "ok5",
        speaker: "LAYARD",
        text: "E67. Wohnung 2611.",
        next: "ok6",
      },
      ok6: {
        id: "ok6",
        speaker: "OKWU",
        text: "E67.",
        subtext: "Eine Augenbraue hebt sich, kaum merklich. Das Lächeln bleibt.",
        next: "ok7",
      },
      ok7: {
        id: "ok7",
        speaker: "OKWU",
        text: "Selten. Sehr selten sogar. — Nichts gegen Sie persönlich.",
        choices: [
          {
            text: "Was meinen Sie mit »selten«?",
            action: (api) => api.setFlag("okwuLayer2"),
            next: "ok_handoff",
          },
          {
            text: "Ich muss weiter.",
            endsDialog: true,
          },
        ],
      },
      ok_handoff: {
        id: "ok_handoff",
        speaker: "OKWU",
        text: "Setzen Sie sich gedanklich kurz hin. Ich erklär's Ihnen.",
        next: "ok2a",
      },

    },
  },
  okwu2: {
    id: "okwu2",
    start: "ok2a",
    lines: {
      ok2a: {
        id: "ok2a",
        speaker: "OKWU",
        text: "Also. E71 ist in dieser Gegend das Medizin-Gebäude. Vorzeige-Trakt, wenn Sie die richtigen Leute fragen. Die Geräte hier sind jünger als meine Praktikanten.",
        next: "ok2b",
      },
      ok2b: {
        id: "ok2b",
        speaker: "OKWU",
        text: "Drumherum: E68, E69, E70. Lauter Wohn- und Verwaltungs-Gebäude. Man sieht sich auf den Sektorenfesten, man kennt sich.",
        next: "ok2c",
      },
      ok2c: {
        id: "ok2c",
        speaker: "OKWU",
        text: "E68 ist Logistik. Sehr fleißige Menschen. Die heben die Hand schon, bevor du die Frage gestellt hast.",
        subtext: "Sie sagt das mit der Wärme, die man für Lieblings-Kollegen reserviert.",
        next: "ok2d",
      },
      ok2d: {
        id: "ok2d",
        speaker: "OKWU",
        text: "E69 — Wohnen, viele Familien. Lärm im Treppenhaus, aber wenn jemand Geburtstag hat, klingelt es bei mir und es steht ein Kuchen vor der Tür.",
        next: "ok2e",
      },
      ok2e: {
        id: "ok2e",
        speaker: "OKWU",
        text: "E70 ist Verwaltung. Sehr nett, sehr langsam. Wie eine warme Dusche mit niedrigem Druck.",
        subtext: "Sie lacht leise, halb in sich hinein.",
        next: "ok2f",
      },
      ok2f: {
        id: "ok2f",
        speaker: "LAYARD",
        text: "Und die Bürokratie? Ist die hier anders?",
        next: "ok2g",
      },
      ok2g: {
        id: "ok2g",
        speaker: "OKWU",
        text: "Ach. Die ist überall. Aber wir gehen lockerer damit um. Papier ist geduldig, Terminal-Daten sind die Ruhe selbst — und um sieben mache ich die Tür zu.",
        next: "ok2h",
      },
      ok2h: {
        id: "ok2h",
        speaker: "OKWU",
        text: "Ich unterschreibe, was ich unterschreiben muss, und der Rest darf bis morgen warten. Ist bisher noch keiner dran gestorben.",
        choices: [
          {
            text: "Und was sagen die anderen Gebäude über E67?",
            action: (api) => api.setFlag("okwuLayer3"),
            next: "ok2_handoff",
          },
          {
            text: "Ich muss weiter.",
            endsDialog: true,
          },
        ],
      },
      ok2_handoff: {
        id: "ok2_handoff",
        speaker: "OKWU",
        text: "Hahaaa. Okay. Dafür stelle ich kurz die Tasse ab.",
        subtext: "Sie schiebt die Brille wieder auf die Stirn, fast amüsiert.",
        next: "ok3a",
      },

    },
  },
  okwu3: {
    id: "okwu3",
    start: "ok3a",
    lines: {
      ok3a: {
        id: "ok3a",
        speaker: "OKWU",
        text: "E67. Also — wie soll ich's nett sagen. Ihr seid … speziell.",
        subtext: "Sie zieht die Brille runter, schaut über den Rand.",
        next: "ok3b",
      },
      ok3b: {
        id: "ok3b",
        speaker: "OKWU",
        text: "Bei den Sektorenfesten halten wir immer einen Tisch frei für E67. Und jedes Jahr räumen wir ihn am Abend wieder leer ab. Kein Mensch.",
        next: "ok3c",
      },
      ok3c: {
        id: "ok3c",
        speaker: "OKWU",
        text: "In E69 erzählen sie sich, dass bei euch seit Jahren niemand neu eingezogen ist. Die Aufzüge nach E67 kommen angeblich immer leer zurück, egal um welche Uhrzeit. Wahr ist das wahrscheinlich nicht. Aber es hält sich.",
        next: "ok3d",
      },
      ok3d: {
        id: "ok3d",
        speaker: "OKWU",
        text: "Eine Kollegin aus E68 schwört, sie hat mal jemanden aus eurem Gebäude am Fenster winken sehen. Sie redet seitdem nicht mehr drüber.",
        subtext: "Augenzwinkern. Ein einziges. Und sehr präzise.",
        next: "ok3e",
      },
      ok3e: {
        id: "ok3e",
        speaker: "OKWU",
        text: "Es gibt Witze, Herr Worag. Wirklich gute, alte Witze. „Wie viele E67er braucht es, um eine Glühbirne zu wechseln?“ — Antwort: Keiner weiß es, es war noch nie jemand drin, der's berichten konnte.",
        next: "ok3f",
      },
      ok3f: {
        id: "ok3f",
        speaker: "OKWU",
        text: "Ihr seid die Eigenbrötler in der Gegend. Die, die sich komplett aus der Welt rausgenommen haben. Nichts Persönliches. Eher … folkloristisch.",
        choices: [
          {
            text: "Und was glauben Sie wirklich über E67?",
            action: (api) => api.setFlag("okwuLayer4"),
            next: "ok3_handoff",
          },
          {
            text: "Ich muss jetzt wirklich weiter.",
            endsDialog: true,
          },
        ],
      },
      ok3_handoff: {
        id: "ok3_handoff",
        speaker: "OKWU",
        text: "Hm. Gute Frage. Lassen Sie mich kurz nachdenken.",
        next: "ok4a",
      },

    },
  },
  okwu4: {
    id: "okwu4",
    start: "ok4a",
    lines: {
      ok4a: {
        id: "ok4a",
        speaker: "OKWU",
        text: "Ehrlich? Ich glaube nicht, dass mit euch was nicht stimmt. Ich glaube, ihr habt euch da drüben einfach … sehr gründlich eingerichtet. Mit allem drum und dran.",
        next: "ok4b",
      },
      ok4b: {
        id: "ok4b",
        speaker: "OKWU",
        text: "Manche Leute räumen ihre Wohnung jeden Sonntag auf. Manche Gebäude räumen sich selber weg. Das ist ein Unterschied des Grades, nicht der Art.",
        subtext: "Sie sagt's leise, ohne Schärfe.",
        next: "ok4c",
      },
      ok4c: {
        id: "ok4c",
        speaker: "OKWU",
        text: "Aber Sie sind ja heute hier. Sie sind in meinem Sprechzimmer und unterhalten sich mit mir. Das ist mehr, als die meisten von euch je tun. Vielleicht ist das schon der Anfang von etwas.",
        next: "ok4d",
      },
      ok4d: {
        id: "ok4d",
        speaker: "LAYARD",
        text: "Vielleicht.",
        next: "ok4e",
      },
      ok4e: {
        id: "ok4e",
        speaker: "OKWU",
        text: "Wenn Sie zurückwollen — der Empfang weiß Bescheid, der trägt Sie nach. Wenn Sie nicht zurückwollen, auch gut. Aber dann sagen Sie's vorher jemandem. Spart Papier.",
        next: "ok4f",
      },
      ok4f: {
        id: "ok4f",
        speaker: "OKWU",
        text: "Und jetzt entschuldigen Sie mich. Frau Aldenhoff in 1538 wartet auf ihre Sprechstunde, und sie wartet ungern.",
        subtext: "Sie hebt das Klemmbrett in einer kleinen, freundlichen Geste.",
        hiddenWhen: ["act3Started"],
        next: "ok4fSa",
        end: true,
      },
      ok4fSa: {
        id: "ok4fSa",
        speaker: "OKWU",
        text: "Und jetzt entschuldigen Sie mich. Samstags ist keine Sprechstunde, da hole ich die Akten der Woche nach.",
        subtext: "Sie hebt das Klemmbrett in einer kleinen, freundlichen Geste.",
        requires: ["act3Started"],
        end: true,
      },
    },
  },
};

// Wer weiterfragt, bekommt die Antwort sofort. Die späteren Schichten bleiben
// eigene Bäume, damit ein abgebrochenes Gespräch dort weitergeht.
const { okwu1, okwu2, okwu3, okwu4 } = trees;

// Wer schon vorgestellt ist, wird nicht noch einmal vorgestellt.
const okwuWieder: DialogTree = {
  id: "okwuWieder",
  start: "ow1",
  lines: {
    ow1: {
      id: "ow1",
      speaker: "OKWU",
      text: "Wieder da, Nachbar aus E67. Ist etwas?",
      subtext: "Sie schiebt die Lesebrille hoch.",
      choices: [
        {
          text: "Sie haben gesagt, von uns kommt selten jemand. Wie meinen Sie das?",
          action: (api) => api.setFlag("okwuLayer2"),
          next: "ok_handoff",
        },
        { text: "Nein. Ich wollte nur grüßen.", endsDialog: true },
      ],
    },
    ok_handoff: okwu1.lines.ok_handoff,
    ...okwu2.lines,
    ...okwu3.lines,
    ...okwu4.lines,
  },
};

// Alles ist gesagt. Nachfragen darf man trotzdem.
const okwuSpaeter: DialogTree = {
  id: "okwuSpaeter",
  start: "os1",
  lines: {
    os1: {
      id: "os1",
      speaker: "OKWU",
      text: "Zwischen zwei Terminen habe ich immer eine Minute. Ist noch etwas, Herr Worag?",
      hiddenWhen: ["act3Started"],
      next: "os1Sa",
      choices: [
        { text: "Was Sie über E67 glauben: Sagen Sie es mir noch einmal?", next: "ok4a" },
        { text: "Nein. Ich wollte nur grüßen.", endsDialog: true },
      ],
    },
    os1Sa: {
      id: "os1Sa",
      speaker: "OKWU",
      text: "Samstags bin ich nur wegen der Akten hier. Ist etwas, Herr Worag?",
      requires: ["act3Started"],
      choices: [
        { text: "Was Sie über E67 glauben: Sagen Sie es mir noch einmal?", next: "ok4a" },
        { text: "Nein. Ich wollte nur grüßen.", endsDialog: true },
      ],
    },
    ...okwu4.lines,
  },
};
export const okwuDialogs: Record<string, DialogTree> = {
  ...trees,
  okwuWieder,
  okwuSpaeter,
  okwu1: { ...okwu1, lines: { ...okwu1.lines, ...okwu2.lines, ...okwu3.lines, ...okwu4.lines } },
  okwu2: { ...okwu2, lines: { ...okwu2.lines, ...okwu3.lines, ...okwu4.lines } },
  okwu3: { ...okwu3, lines: { ...okwu3.lines, ...okwu4.lines } },
};
