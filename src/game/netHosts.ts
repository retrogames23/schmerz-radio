/**
 * Netzwerk-Hosts im Gebäude E67 (und benachbarten Sektoren), erreichbar
 * über das `telnet`-Kommando im Terminal. Enthält Zugangsdaten, MOTD-
 * Banner und das jeweilige (statische bzw. story-flag-abhängige)
 * Mini-Filesystem pro Host.
 *
 * Das ist reiner Spielinhalt — UI-Logik dazu liegt in
 * `src/components/game/Terminal.tsx`. So lassen sich Texte (perspektivisch
 * mehrsprachig) hier zentral pflegen, ohne die Komponente anzufassen.
 */
import { miraLogbuch } from "@/game/filesystemMira";
import type { StoryFlag } from "@/game/types";

export interface NetHost {
  ip: string;
  host: string;
  desc: string;
  /** Taucht in der Liste von »net« erst auf, wenn das zutrifft. */
  when?: (hasFlag: (f: StoryFlag) => boolean) => boolean;
  /** Telnet-Passwort. null = kein Telnet-Daemon / Verbindung verweigert. */
  password: string | null;
  /**
   * Nimmt nur Verbindungen aus dem Wartungsnetz an, also von Miras Rechner.
   * Ihr Tunnel reicht durch das Hausnetz von E67 (10.67.x) und nicht weiter.
   */
  tunnelOnly?: boolean;
  /** Ohne Eintrag im Verzeichnis: Nur Miras Rechner sieht den Anschluss. */
  unlisted?: boolean;
  /** Der Anschluss nimmt ab, öffnet aber keine Sitzung. */
  reply?: string[];
  /** Wenn true: Passwortvergleich ist case-insensitiv. */
  passwordCaseInsensitive?: boolean;
  motd?: string[];
  /**
   * Optional: Zeilen, die der Host nach einer FEHLGESCHLAGENEN Anmeldung
   * ausgibt. Diegetischer Hinweis darauf, wie man sonst hineinkommt.
   */
  authHint?: string[];
  files?: Record<string, string[]>;
  /**
   * Optional: zusätzliche Dateien, die abhängig vom Story-Stand entstehen.
   * Werden mit `files` gemerged. Spätere Einträge überschreiben frühere.
   */
  dynamicFiles?: (hasFlag: (f: StoryFlag) => boolean) => Record<string, string[]>;
  /**
   * Wenn gesetzt: Nach erfolgreicher Anmeldung startet statt einer
   * Datei-Sitzung ein simulierter Chatraum (siehe `fastWebChat/rooms.ts`).
   */
  chatRoom?: "gfa";
}

/** Kommt Miras Tunnel bis zu diesem Rechner? */
export const inTunnel = (h: NetHost): boolean => h.ip.startsWith("10.67.");

export const NET_HOSTS: NetHost[] = [
  {
    ip: "10.67.0.1",
    host: "gateway.e67",
    desc: "Sektor-Gateway (Routing)",
    password: null,
  },
  {
    ip: "10.67.0.2",
    host: "leitstelle.e67",
    desc: "Leitstelle 001 — I. Bauerfeind",
    // Dienstpasswort. Layard kennt es nicht und bekommt es auch nicht —
    // erreichbar ist der Host nur über Miras Root-Tunnel (mira.zks).
    password: "DISPO-001-E67",
    authHint: [
      "  Zugelassen sind: Dienstpasswort (Disposition 001)",
      "  oder Anschluss im Wartungs-IP-Bereich 10.67.56.x.",
      "  Ihr Anschluss: 10.67.26.11 — nicht freigegeben.",
    ],
    motd: [
      "── leitstelle.e67 — CentralOS v2.1 (Disposition) ─",
      "Amtlicher Verteiler. Zugriff protokolliert.",
      "Umgemeldete Datenports werden hier zwischengelagert.",
      "Tippe 'ls', 'cat <datei>' oder 'exit'.",
    ],
    files: {
      "schichtplan.txt": [
        "── Schichtplan E67, Woche 45 ─────────────────",
        "  Mo–Fr  Disposition 001  Bauerfeind, I.",
        "  Sa     Vertretung       — (offen)",
        "  So     Vertretung       — (offen)",
        "",
        "Anmerkung: Vertretung E71/1534 bis auf Weiteres",
        "kommissarisch. Zuständigkeit ungeklärt.",
      ],
    },
    dynamicFiles: (hasFlag) => ({
      // Insas Gesprächsvermerke: amtlich, mit je einem Satz zu viel.
      "vermerke_2611.txt": [
        "── Gesprächsvermerke, Anschluss 2611 (Worag) ──",
        ...(hasFlag("calledLeitstelle")
          ? [
              "",
              "Do  Meldung Klopfen in 2615, Anruf aus 2613.",
              "    Technik und Sanitäter entsandt.",
              "    Anrufer hat sich für den Nachbarn gemeldet,",
              "    nicht für sich. Das ist selten.",
            ]
          : ["", "    (keine Einträge)"]),
        ...(hasFlag("calledInsa2")
          ? [
              "",
              "Do  Fragt, wohin mit dem Protokoll. 3601 nicht",
              "    besetzt, an E71/1534 verwiesen.",
              "    Er hat nicht gefragt, warum gerade er.",
            ]
          : []),
        ...(hasFlag("calledStegmann")
          ? [
              "",
              "Do  Netzfehler 4567. An Pallasch durchgestellt.",
              "    War höflich. Ich hätte aufgelegt.",
            ]
          : []),
        ...(hasFlag("burnedAndOwned")
          ? [
              "",
              "Do  Ausfall Vorgangsknoten. Bewohner befragt.",
              "    Ergebnis: siehe Vermerk Technik.",
              "    Was er gesagt hat, steht nicht hier.",
            ]
          : hasFlag("burnedAndDodged")
            ? [
                "",
                "Do  Ausfall Vorgangsknoten. Bewohner befragt.",
                "    Ergebnis: weiß es nicht.",
                "    Ich habe zweimal überlegt, wie ich das schreibe.",
              ]
            : []),
        ...(hasFlag("calledForCode")
          ? [
              "",
              "Do  Tagescode Schleuse. Freigabe Vossbeck liegt vor.",
              "    Code auf ein Datum gelegt, das er sich merken",
              "    kann. Dafür gibt es keine Vorschrift.",
            ]
          : []),
        ...(hasFlag("calledInsaAfterE71")
          ? [
              "",
              "Do  Rückmeldung: E71/1534 nimmt nicht an.",
              "    Protokoll bleibt beim Überbringer.",
              "    Er hat es zurückgebracht. Nicht verloren gemeldet.",
            ]
          : []),
        ...(hasFlag("insaAct2BriefingDone")
          ? [
              "",
              "Fr  Protokoll 5245 persönlich abgegeben. Zugewiesen.",
              "    Zwei Becher. Der zweite ist dienstlich nicht",
              "    zu begründen.",
            ]
          : []),
      ],
      "eingang_2611.txt": hasFlag("act2MailReceived")
        ? [
            "── Zwischenlager: Datenport 2611 ─────────────",
            "Anschluss 2611 (Worag, L.) — Umleitung aufgehoben",
            "am 07.11.1997. Zustellung wieder direkt.",
            "",
            "  OFFENER VORGANG: keiner",
          ]
        : hasFlag("calledForCode")
        ? [
            "── Zwischenlager: Datenport 2611 ─────────────",
            "Anschluss 2611 (Worag, L.) — umgemeldet auf diesen",
            "Knoten (Wartung Korridor 46).",
            "",
            "  OFFENER VORGANG: 1",
            "  → Tagescode Schleuse E67/E71",
            "     abgelegt in: verteiler_tagescodes.txt",
            "",
            "Weiterleitung an den Anschluss: nicht vorgesehen.",
          ]
        : [
            "── Zwischenlager: Datenport 2611 ─────────────",
            "Anschluss 2611 (Worag, L.) — umgemeldet auf diesen",
            "Knoten (Wartung Korridor 46).",
            "",
            "  OFFENER VORGANG: keiner",
            "",
            "Eingehende Zustellungen für 2611 verbleiben hier,",
            "bis sie jemand abholt. Weiterleitung an den",
            "Anschluss: nicht vorgesehen.",
          ],
      "verteiler_tagescodes.txt": hasFlag("calledForCode")
        ? [
            "── Verteiler: Tagescodes Schleusen E67 ───────",
            "Datum: 06.11.1997",
            "",
            "  Schleuse E67/E71 (Quadrantenschleuse)   Tagescode: 06111997",
            "  Hinweis: Code auf Anforderung geändert (Kowalk/Vossbeck,",
            "  Vorgang 17/V). Acht Ziffern, ohne Punkte.",
            "",
            ...(hasFlag("act2MailReceived")
              ? ["  Zustellung an worag.2611: nachgeholt am 07.11.1997"]
              : [
                  "  Zustellung an worag.2611: NICHT ERFOLGT",
                  "  Grund: Datenport 2611 auf Leitstellen-Knoten umgemeldet",
                  "  (Wartung Korridor 46). Nachricht verbleibt im Verteiler.",
                ]),
          ]
        : [
            "── Verteiler: Tagescodes Schleusen E67 ───────",
            "Datum: 06.11.1997",
            "",
            "  (keine offenen Vorgänge)",
          ],
    }),

  },
  {
    ip: "10.67.26.11",
    host: "worag.e67",
    desc: "Sie selbst (Zimmer 2611)",
    password: null,
  },
  {
    ip: "10.67.26.13",
    host: "philippe.e67",
    desc: "Bewohner, Zimmer 2613",
    password: "Passwort123",
    passwordCaseInsensitive: true,
    motd: [
      "── philippe.e67 — CentralOS v2.1 ─────────────",
      "Letzte Anmeldung: 06.11.1997 04:11 (lokal)",
      "Du bist eingeloggt als: philippe",
      "",
      "Tippe 'ls', 'cat <datei>' oder 'exit'.",
    ],
    files: {
      "notiz.txt": [
        "einkaufen:",
        "  kaffee (echten, wenn es welchen gibt)",
        "  seife",
        "  karte für mutter. 65. diesmal rechtzeitig.",
        "",
        "béatrice zurückrufen.",
        "béatrice WIRKLICH zurückrufen.",
      ],
      "passwort.txt": [
        "ich merke mir gesichter, schuhe und was jemand",
        "vor drei wochen gesagt hat. passwörter nicht.",
        "",
        "Passwort123",
        "",
        "(die zentral-it hat gelacht. sollen sie.)",
      ],
      "tagebuch.txt": [
        "tag 4008 in E67",
        "es klopft. aus 2615. ich habe zurückgeklopft, aus",
        "höflichkeit. es hat nicht darauf geachtet.",
        "",
        "tag 4010",
        "klopft noch. ich habe gerufen. keine antwort.",
        "",
        "tag 4012",
        "über das terminal gemeldet, block-verwaltung.",
        "status: in bearbeitung.",
        "ich könnte auch bei 2611 klingeln. elf jahre",
        "nebeneinander. das müsste eigentlich reichen.",
      ],
    },
    // Beobachtungen über Layard. Eine pro geführtem Dialog.
    dynamicFiles: (hasFlag) => {
      const out: Record<string, string[]> = {};
      if (hasFlag("philippeNote1")) {
        out["beobachtung_layard_01.txt"] = [
          "── notiz, nachdem er kam ──────────────────────",
          "",
          "der nachbar aus 2611. layard worag.",
          "geöffnet hat er erst beim dritten klingeln.",
          "die augen: wach, aber zu lange nicht benutzt.",
          "",
          "er hat nicht gezögert mitzukommen.",
          "das hat mich mehr überrascht als das klopfen.",
          "in diesem korridor öffnet niemand für niemanden.",
          "",
          "vermutung: er hat sich darauf vorbereitet,",
          "ohne es selbst zu wissen.",
          "vermutung: er ist einsamer als ich.",
          "",
          "ich werde das im auge behalten.",
        ];
      }
      if (hasFlag("philippeNote2")) {
        out["beobachtung_layard_02.txt"] = [
          "── notiz, während wir gewartet haben ──────────",
          "",
          "er redet wenig. wenn, dann präzise.",
          "er sagt »B2« wie andere »ich«. ohne nachzudenken.",
          "",
          "als ich von kantine angefangen habe, hat er",
          "von seinem schreiben gesprochen. unaufgefordert.",
          "drei sätze, dann hat er sich erschrocken.",
          "",
          "diagnose (laienhaft): er hat seit jahren mit",
          "niemandem ein längeres gespräch geführt.",
          "er weiß nicht mehr, wie viel er teilen darf.",
          "",
          "soziale beziehungen, geschätzt: 0–1.",
          "die 1 ist möglicherweise insa.",
          "ich glaube nicht, dass das eine beziehung ist.",
          "",
          "ich glaube, ich mag ihn.",
        ];
      }
      if (hasFlag("philippeNote3")) {
        out["beobachtung_layard_03.txt"] = [
          "── notiz, nach den sanitätern ────────────────",
          "",
          "er ist gegangen. wirklich gegangen.",
          "vor mir hat das niemand gemacht. nicht einer.",
          "",
          "charakter: stiller mut. nicht laut. nicht performt.",
          "er hat das protokoll geholt, ohne zu fragen warum.",
          "vielleicht weil ihn das »warum« seit jahren erstickt.",
          "",
          "persönlichkeit: ein mensch, der zu lange",
          "geschwiegen hat und jetzt nicht mehr weiß,",
          "wie laut seine eigene stimme klingen darf.",
          "",
          "soziale beziehungen, korrigiert:",
          "  insa  — auftraggeberin, nicht freundin",
          "  philippe — ich. unklarer status.",
          "  sonst niemand. ich habe zweimal nachgezählt.",
          "",
          "ich hoffe, er kommt wieder. ich klopfe dann.",
        ];
      }
      if (hasFlag("philippeNote4")) {
        out["beobachtung_layard_04.txt"] = [
          "── notiz, später ─────────────────────────────",
          "",
          "wir haben heute über essen geredet.",
          "er hat gelacht. einmal, kurz.",
          "ich habe es aufgeschrieben.",
          "",
          "er ist nicht beschädigt. er ist konserviert.",
          "wie etwas, das man eingelegt hat,",
          "weil man nicht wusste, wann man es brauchen würde.",
          "",
          "wenn jemand ihn aus dem glas nimmt:",
          "ich glaube, er kann noch alles sein.",
        ];
      }
      if (hasFlag("philippeNote5")) {
        out["beobachtung_layard_05.txt"] = [
          "── notiz, nach unserem letzten gespräch ──────",
          "",
          "ich höre alles, das ist wahr.",
          "aber ihn höre ich anders.",
          "",
          "fazit, vorläufig:",
          "  charakter        — leise, lehrbarer mut",
          "  persönlichkeit   — ein autor ohne publikum",
          "  beziehungen      — bisher: keine. jetzt: zwei.",
          "                     (insa zählt nicht.)",
          "",
          "ich werde dieses dokument nicht löschen.",
          "aus 2611 kommt kein wort dazu, nur das gefühl —",
          "diese stille wärme, die keine sprache braucht.",
          "ich glaube, ich sollte es ihm geben.",
          "ich werde es ihm nicht geben.",
        ];
      }
      if (hasFlag("philippeThemaNotiz1")) {
        out["spekulation_layard_01.txt"] = [
          "── spekulation, weil die wand jetzt still ist ─",
          "",
          "frage gestellt: herkunft. eltern. geschwister.",
          "antwort erhalten: »niemand mehr«.",
          "",
          "vermutung A: er hat jemanden verloren,",
          "  und zwar nicht durch transfer.",
          "vermutung B: er hat jemanden verlassen,",
          "  und gibt sich dafür die schuld.",
          "vermutung C: beides. wahrscheinlichkeit: hoch.",
          "",
          "korrelation: er hat heute zum ersten mal",
          "  eine fremde tür geöffnet. das passt zu A.",
          "  und auch zu B. natürlich passt das zu beidem.",
          "",
          "ich habe keinerlei beleg.",
          "ich werde es trotzdem aufschreiben.",
        ];
      }
      if (hasFlag("philippeThemaNotiz2")) {
        out["spekulation_layard_02.txt"] = [
          "── spekulation, schreiben & motiv ─────────────",
          "",
          "er schreibt »über menschen, die nicht zurückkommen«.",
          "er schreibt »über räume, die zu lange leer stehen«.",
          "",
          "schlussfolgerung (ohne beweis):",
          "  jemand ist nicht zurückgekommen.",
          "  ein raum steht zu lange leer.",
          "  vermutlich beides derselbe vorgang.",
          "",
          "subtheorie: 2615 hat ihn deshalb so getroffen.",
          "  ein leerer raum, ein verschwundener mensch.",
          "  archetyp seiner eigenen erzählungen.",
          "  er ist heute in seine eigene geschichte gelaufen.",
          "",
          "literarisch interessant. menschlich besorgniserregend.",
          "(diese unterscheidung gibt es vielleicht nicht.)",
        ];
      }
      if (hasFlag("philippeThemaNotiz3")) {
        out["spekulation_layard_03.txt"] = [
          "── spekulation, 104,6 ────────────────────────",
          "",
          "selbstauskunft: »fast durchgehend«.",
          "selbstauskunft: »dann höre ich mich selbst«.",
          "",
          "diagnose, ferndiagnose, anmaßend:",
          "  abhängigkeit von 104,6: gesichert.",
          "  inhalt der eigenen stimme: angstauslösend.",
          "  ursache der eigenen stimme: unbekannt,",
          "  vermutlich kohärent mit notiz 01 und 02.",
          "",
          "hypothese: wer auch immer da sendet, weiß das.",
          "hypothese: es ist ihm egal.",
          "hypothese: ich werde diese hypothesen löschen,",
          "  bevor jemand mein terminal liest.",
          "  ich werde sie nicht löschen.",
          "",
          "(durch die wand aus 2611: 104,6, leise.)",
          "(ich höre es nicht mehr. das ist der punkt.)",
        ];
      }
      if (hasFlag("philippeThemaNotiz4")) {
        out["spekulation_layard_04.txt"] = [
          "── spekulation, insa bauerfeind ──────────────",
          "",
          "drei anrufe an einem tag. eine telefonistin",
          "stellt drei mal denselben mann durch. das",
          "passiert nicht zufällig. das passiert nicht",
          "ohne dass die telefonistin sich beteiligt.",
          "",
          "er sagt: »pausen. eine frage, die sie nicht",
          "stellen müsste.« das ist alles, was er sagt.",
          "es ist alles, was nötig ist.",
          "",
          "vermutung A: insa testet ihn.",
          "vermutung B: insa rekrutiert ihn.",
          "vermutung C: insa hofft auf etwas, das sie",
          "  selbst nicht benennen kann. dann ist sie",
          "  jetzt da, wo er war, bevor er heute aufstand.",
          "",
          "(C) ist die unwahrscheinlichste. mir gefällt sie",
          "trotzdem am besten. ich behalte sie.",
        ];
      }
      if (hasFlag("philippeThemaNotiz5")) {
        out["spekulation_layard_05.txt"] = [
          "── spekulation, der mann von nebenan ─────────",
          "",
          "frage: hat 2615 freiwillig geklopft, oder",
          "  hat ihn etwas geklopft.",
          "antwort: »ich weiß heute sehr vieles nicht«.",
          "",
          "das ist die antwort, die ich brauche.",
          "das ist die antwort, die ich nicht brauche.",
          "",
          "vermutung, große:",
          "  sein radio hat in 2615 etwas eingeklopft, das",
          "  er irgendwann zurückgegeben hat — an die wand.",
          "  er war kein opfer. er war ein lautsprecher.",
          "",
          "vermutung, kleinere, ehrlichere:",
          "  ich habe keine ahnung. niemand hat ahnung.",
          "  wir sortieren menschen nach quadranten,",
          "  damit niemand merkt, dass wir nicht sortieren können.",
          "",
          "schlussbemerkung über layard:",
          "  er kommt vielleicht wieder. vielleicht nicht.",
          "  beides ist heute zum ersten mal denkbar.",
          "  das ist, glaube ich, das wichtigste,",
          "  was ich heute aufschreiben kann.",
          "",
          "ich werde ihm das niemals zeigen.",
          "ich werde es niemals löschen.",
        ];
      }
      if (hasFlag("philippeAct2Greeted")) {
        out["notiz_freitag.txt"] = [
          "── notiz, freitag ─────────────────────────────",
          "",
          "er geht aus dem haus. mit mappe. dienstlich.",
          "ich habe gesagt, ich hätte ihn nicht gesehen.",
          "natürlich habe ich ihn gesehen.",
          "",
          "drüben ist es still. ich habe das ohr an die",
          "wand gelegt, und es war nur eine wand.",
          "",
          "ich dachte, das wäre eine erleichterung.",
        ];
      }
      if (hasFlag("gotWarnbrief")) {
        out["notiz_freitag_abend.txt"] = [
          "── notiz, freitag abend ───────────────────────",
          "",
          "jemand war im korridor. leise schuhe.",
          "nicht von hier. wir treten alle über die",
          "lose platte vor 2612, diese schuhe nicht.",
          "",
          "vor 2611: stehen geblieben. papier auf linoleum.",
          "dann zurück zum aufzug, nicht schneller als vorher.",
          "",
          "ich habe nicht aufgemacht.",
          "ich schreibe das auf, damit es wenigstens einer weiß.",
        ];
      }
      if (hasFlag("act3TalkedPhilippe")) {
        out["notiz_samstag.txt"] = [
          "── notiz, samstag ─────────────────────────────",
          "",
          "um vier wach geworden, weil es ruhig war.",
          "das muss man jemandem erst mal erklären.",
          "ich habe es ihm erklärt. er hat genickt.",
          "",
          "abgemacht: wenn es wieder losgeht, klopfe ich",
          "bei ihm. nicht an die wand. an die tür.",
          "",
          "béatrice angerufen. sie hat gefragt, was los ist.",
          "nichts, habe ich gesagt. deshalb ja.",
        ];
      }
      return out;
    },
  },
  {
    ip: "10.67.26.07",
    host: "kamenev.e67",
    desc: "Bewohnerin, Zimmer 2607",
    password: null,
    tunnelOnly: true,
    motd: [
      "── kamenev.e67 — CentralOS v2.1 ───────────────",
      "Letzte Anmeldung: 19.10.1997 15:20 (lokal)",
      "",
      "Tippe 'ls', 'cat <datei>' oder 'exit'.",
    ],
    files: {
      "an_die_verwaltung.txt": [
        "Entwurf, 4. Fassung",
        "",
        "Sehr geehrte Damen und Herren,",
        "",
        "ich habe 1986 im Beirat dafür gestimmt, dass die",
        "Schleuse nach E71 einen Code bekommt. Ich saß damals",
        "in 2503 und hatte Angst vor Leuten, die ich nicht",
        "kannte.",
        "",
        "Heute wohne ich in 2607, kenne hier auch niemanden,",
        "und meine Tochter in E71 braucht drei Tage Vorlauf,",
        "um mir Suppe zu bringen.",
        "",
        "Ich möchte meine Stimme zurückziehen. Bitte teilen",
        "Sie mir mit, welches Formblatt dafür vorgesehen ist.",
        "",
        "H. Kamenev",
      ],
    },
  },
  {
    ip: "10.67.26.10",
    host: "helka.e67",
    desc: "Bewohnerin, Zimmer 2610 (H. Vint)",
    password: "bibliothek",
    passwordCaseInsensitive: true,
    motd: [
      "── helka.e67 — CentralOS v2.1 ─────────────────",
      "Letzte Anmeldung: 06.11.1997 03:42 (lokal)",
      "Du bist eingeloggt als: helka",
      "",
      "Tippe 'ls', 'cat <datei>' oder 'exit'.",
    ],
    dynamicFiles: (hasFlag) => {
      const out: Record<string, string[]> = {};
      // Die Liste wächst mit dem, worüber sie an der Tür gesprochen haben.
      const neu = [
        ...(hasFlag("helkaToldDasein") ? ["  dasein      (nie vorgekommen. nur 'bestand')"] : []),
        ...(hasFlag("helkaToldGeworfenheit")
          ? ["  geworfen    (ersetzt durch: 'zugewiesen')"]
          : []),
        ...(hasFlag("helkaToldMan")
          ? ["  ich         (ersetzt durch: 'man')"]
          : []),
        ...(hasFlag("helkaToldTod") ? ["  sterben     (ersetzt durch: 'abgang')"] : []),
      ];
      out["wortliste.txt"] = [
        "── wörter, die in offiziellen mitteilungen ───",
        "── seit 1991 nicht mehr vorgekommen sind ─────",
        "",
        "  zärtlich",
        "  beliebig",
        "  sehnsucht",
        "  vielleicht",
        "  zuhause     (ersetzt durch: 'wohneinheit')",
        "  freund      (ersetzt durch: 'kontakt')",
        "  weiter      (gestrichen, ohne ersatz)",
        "  nachbar     (gestrichen, ohne ersatz)",
        "  einsam      (nie vorgekommen)",
        ...(neu.length ? ["", "  nachgetragen, nach gespräch an der tür:", ...neu] : []),
        "",
        "── liste geführt seit 12.07.1985 ─────────────",
      ];
      out["tagebuch_kurz.txt"] = [
        "ich führe kein tagebuch mehr.",
        "ich führe nur noch listen.",
        "das ist auch ein tagebuch.",
        ...(hasFlag("metHelka")
          ? [
              "",
              "donnerstag: ein bewohner aus 2611 hat geklopft.",
              "er hat 'nachbarschaft' gesagt.",
              "das wort steht auf der liste. ich habe es ihm",
              "nicht gesagt.",
            ]
          : []),
        ...(hasFlag("helkaHeideggerDone")
          ? [
              "",
              "ich habe über karsten gesprochen. an der tür.",
              "danach habe ich sie zugemacht und gemerkt,",
              "dass sie weiter offen gestanden hat als sonst.",
            ]
          : []),
        ...(hasFlag("helkaAct2Greeted")
          ? ["", "freitag: er war wieder da. am vormittag.", "ich habe 'ach, sie' gesagt. es klang erfreut."]
          : []),
      ];
      out["gemeldet.log"] = [
        "── meldungs-archiv, h. vint ──────────────────",
        "",
        "12.04.1989  bewohner, drei türen weiter. lötarbeiten,",
        "            kabel aus dem fenster in den lichtschacht.",
        "            status: nicht bearbeitet.",
        "            ergebnis für meldende: keine reaktion.",
        "",
        ...(hasFlag("helkaWarned")
          ? [
              "06.11.1997  bewohner 2611 (worag) — flugblatt",
              "            Z.K.S. wortgleich zu 1989, fast.",
              "            status: NICHT gemeldet.",
              "            ergebnis für meldende: ungewiss.",
              "            (zum ersten mal: bewusst nicht gemeldet.)",
            ]
          : []),
      ];
      return out;
    },
  },
  {
    ip: "10.67.26.12",
    host: "bodo.e67",
    desc: "Bewohner, Zimmer 2612 (B. Marschke)",
    password: "Lotti",
    passwordCaseInsensitive: true,
    motd: [
      "── bodo.e67 — CentralOS v2.0 ──────────────────",
      "Letzte Anmeldung: 06.11.1997 09:11 (lokal)",
      "Du bist eingeloggt als: bodo",
      "",
      "Tippe 'ls', 'cat <datei>' oder 'exit'.",
    ],
  },
  {
    ip: "10.67.26.14",
    host: "ennis.e67",
    desc: "Bewohner, Zimmer 2614 (E. Korr)",
    password: "vater",
    passwordCaseInsensitive: true,
    motd: [
      "── ennis.e67 — CentralOS v2.1 ─────────────────",
      "Letzte Anmeldung: 06.11.1997 02:14 (lokal)",
      "Du bist eingeloggt als: ennis",
      "",
      "WARNUNG: PRIVATER RECHNER. ZUGRIFF PROTOKOLLIERT.",
      "(das ist gelogen. ich protokolliere nichts.)",
      "",
      "Tippe 'ls', 'cat <datei>' oder 'exit'.",
    ],
    files: {
      "dienstplan.txt": [
        "── nachtschicht, sektor-logistik, KW 45 ──────",
        "",
        "  Mo  22:00 — 06:00   schacht 3 + 4",
        "  Di  22:00 — 06:00   schacht 3 + 4",
        "  Mi  FREI",
        "  Do  22:00 — 06:00   schacht 3 + 4 + 7",
        "  Fr  22:00 — 06:00   schacht 3 + 4 + 7",
        "  Sa  22:00 — 06:00   schacht 3 + 4 + 7",
        "  So  FREI",
        "",
        "anmerkung: drei schächte allein sind regelwidrig.",
        "ich beschwere mich nicht. linientreue zählt mehr.",
      ],
      "meldungen_offen.log": [
        "── meldungen, status: offen ──────────────────",
        "",
        "  (keine.)",
        "",
        "── meldungen, status: zurückgezogen ──────────",
        "",
        "  06.11.1997 01:12  bewohner 2611 — verdacht",
        "                    auf abweichendes verhalten",
        "                    ZURÜCKGEZOGEN um 01:14",
        "                    grund: keine angabe",
      ],
    },
    dynamicFiles: (hasFlag) => {
      const out: Record<string, string[]> = {};
      if (hasFlag("ennisCracked")) {
        out[".versteckt_presse.txt"] = [
          "── private sammlung, nicht weitergeben ───────",
          "",
          "1991  abendkurier:    'gebäude E67 hört zu'",
          "1992  morgenblatt:    'frequenzkritik wächst'",
          "1993  freie presse:   'sektor E81 — was bleibt'",
          "1994  abendkurier:    'die letzten freien funker'",
          "1995  (ab hier nachtschicht. ab hier nichts mehr.)",
          "",
          "warum ich das sammle:",
          "  weil mein vater drinsteht. einmal, kleine notiz.",
          "  '1991, korr, fernmeldetechniker, E67 → E81.'",
          "  ein satz. mein vater war ein satz.",
        ];
        out[".brief_an_vater.txt"] = [
          "── nie abgeschickt ───────────────────────────",
          "",
          "lieber vater,",
          "",
          "ich hab heute zum ersten mal seit sechs jahren",
          "wieder dein wort gesagt. laut. einem fremden.",
          "der hatte ein flugblatt. so eins wie deins.",
          "",
          "ich weiß nicht, ob du noch lebst.",
          "ich weiß nicht, ob diese frage noch erlaubt ist.",
          "",
          "ich werde diesen brief nicht abschicken.",
          "es gibt keine post nach E81.",
          "es gibt nur die schicht, die katze von nebenan,",
          "und die hoffnung, dass jemand wie heute wiederkommt.",
          "",
          "                                            — e.",
          ...(hasFlag("act2Started")
            ? [
                "",
                "freitag: nicht gelöscht. ich wollte ihn löschen.",
                "dann war die schicht zu ende, und er war noch da.",
              ]
            : []),
          ...(hasFlag("act3Started")
            ? [
                "",
                "samstag: ausgedruckt. er steckt in der jacke.",
                "in schacht 7 fährt einer, der einen kennt, der",
                "nach E81 liefert. ich habe noch nichts gesagt.",
              ]
            : []),
          ...(hasFlag("gardenLetter")
            ? ["", "samstag, später: die jacke ist leer.", "er ist unterwegs."]
            : []),
        ];
      }
      return out;
    },
  },
  {
    ip: "10.67.36.01",
    host: "abschnitt.e67",
    desc: "Abschnittsverantwortlicher (Etage 3, 3601)",
    password: null,
    tunnelOnly: true,
    motd: [
      "── abschnitt.e67 — CentralOS v2.1 ─────────────",
      "Arbeitsplatz 3601. Derzeit nicht besetzt.",
      "Vertretung: E71/1534 (Stegmann), nur Postablage.",
      "",
      "Tippe 'ls', 'cat <datei>' oder 'exit'.",
    ],
    dynamicFiles: (hasFlag) => ({
      "abwesenheit.txt": [
        "Diese Stelle ist vorübergehend nicht besetzt.",
        "Ihr Anliegen wird bearbeitet, sobald jemand da ist.",
        "",
        "(Automatische Antwort. Seit Januar 312 Mal versandt.)",
      ],
      "ruecklauf.txt": [
        "── Rücklauf: nicht angenommene Vorgänge ───────",
        "   weitergeleitet an Vertretung E71/1534,",
        "   von dort ohne Bearbeitung zurück",
        "",
        "  4871   Ruhestörung durch Ruhe, Korridor 24",
        "  4902   Antrag auf Zuordnung eines Vorgangs",
        "  5033   Bewohner meldet sich selbst als vermisst",
        "  5118   wie 4902, zweite Mahnung",
        ...(hasFlag("mikaelRejectedProtocol")
          ? [
              "  5245   Einsatzprotokoll Wohnung 2615",
              "         Vermerk: persönlich überbracht. Abgelehnt.",
              "         Überbringer hat die Tür leise geschlossen.",
            ]
          : []),
        "",
        "  Gesamt: 214. Frist abgelaufen: 214.",
        "",
        "  Wiedervorlage an: Abschnittsverantwortlicher E67",
        "  (diese Stelle)",
      ],
      ".entwurf_1534.txt": [
        "── Entwurf, Postablage der Vertretung ─────────",
        "   Verfasser: Stegmann, M. — nicht abgesendet",
        "",
        "Frau Bauerfeind,",
        "",
        "Sie schicken mir Leute mit Protokollen. Ich schicke",
        "sie zurück. Ich weiß, dass Sie wissen, dass ich sie",
        "zurückschicke.",
        "",
        "Ich glaube, wir warten beide darauf, dass einer von",
        "ihnen es nicht hinnimmt.",
        ...(hasFlag("insaAct2BriefingDone")
          ? [
              "",
              "Nachtrag Freitag: Man sagt mir, 5245 ist zugewiesen.",
              "Ich habe den Satz dreimal gelesen.",
            ]
          : ["", "(Ich sende das nicht ab. Es hat keine Nummer.)"]),
      ],
    }),
  },
  {
    // Siegelverzeichnis: Das Siegel an 4603 steht nicht darin. Stiller
    // Zusatz zur Suche in Akt III, keine eigene Spur.
    ip: "10.67.36.10",
    host: "hausverwaltung.e67",
    desc: "Hausverwaltung, Ablage (Etage 3)",
    password: null,
    tunnelOnly: true,
    motd: [
      "── hausverwaltung.e67 — CentralOS v2.1 ────────",
      "Siegel, Leerstand, Störungen. Nur Lesezugriff.",
      "",
      "Tippe 'ls', 'cat <datei>' oder 'exit'.",
    ],
    dynamicFiles: (hasFlag) => ({
      "siegelverzeichnis.txt": [
        "── Türsiegel E67, laufender Bestand ───────────",
        ...(hasFlag("wipedNode5610")
          ? [
              "   Nach Ausfall des Vorgangsknotens aus den",
              "   Durchschlägen neu abgeschrieben.",
            ]
          : []),
        "",
        "  Wohnung  Grund              Stelle",
        "  1219     Wasserschaden      Liegenschaften",
        "  2133     Nachlass, offen    Hausverwaltung",
        ...(hasFlag("paramedicsArrived")
          ? ["  2615     Resonanzvorfall    Sanitätsdienst"]
          : []),
        "  3806     Stromkreis defekt  Liegenschaften",
        "  5107     Wasserschaden      Liegenschaften",
        "",
        "  Korridor 46: kein Eintrag.",
        "",
        "  Durchschlag jeweils an: Hausmeister 2/E67,",
        "  Liegenschaften (Liste montags).",
      ],
      "leerstand.txt": [
        "── Leerstand E67, vermietbar ──────────────────",
        "",
        "  2210   besichtigt, abgelehnt (»zu still«)",
        "  3117   Maler bestellt",
        "  4603   keine Mängel gemeldet",
        "  5412   keine Mängel gemeldet",
        "",
        "  Bewerber auf Warteliste: 0",
      ],
      "stoerungen.txt": [
        "── Störungsmeldungen, Woche 45 ────────────────",
        "",
        "  Mo  Korridor 38  Lichtschalter        erledigt",
        "  Di  Korridor 24  Lüftung zu laut      geprüft",
        "  Mi  Korridor 24  Lüftung zu leise     geprüft",
        "  Do  2613         Klopfen aus 2615     " +
          (hasFlag("paramedicsArrived") ? "erledigt" : "in Bearbeitung"),
        ...(hasFlag("paramedicsArrived")
          ? ["                   (Ursache entfernt. Wohin: siehe", "                   Sanitätsdienst.)"]
          : []),
        ...(hasFlag("act2Started")
          ? ["  Fr  Korridor 46  Steigstrang warm     geprüft"]
          : []),
        ...(hasFlag("act3QuietDone")
          ? [
              "  Sa  Etage 4      kein Geräusch        offen",
              "                   (Anrufer fragt, ob das so soll.)",
            ]
          : []),
      ],
    }),
  },
  {
    // Der Datenport der versiegelten Wohnung. Kein Name, keine Anmeldung.
    ip: "10.67.46.03",
    host: "(namenlos)",
    desc: "kein Eintrag",
    password: null,
    tunnelOnly: true,
    unlisted: true,
    reply: [
      ">> Gegenstelle nimmt ab.",
      ">> Kein Name. Keine Anmeldung. Die Leitung bleibt offen.",
      ">> 5 Sekunden.",
      ">> Gegenstelle hat getrennt.",
    ],
  },
  {
    ip: "10.67.46.18",
    host: "drucker46.e67",
    desc: "Etagendrucker, Etage 4",
    password: "drucker",
    motd: [
      "── drucker46.e67 — PrintOS 1.1 ───────────────",
      "Tonerstand: 4%. Papierschacht 2: leer.",
      "Letzter Auftrag: »flugblatt_v3.ps« (412 Seiten)",
      "Tippe 'ls' oder 'exit'.",
    ],
    files: {
      "queue.log": [
        "04.11.1997 02:14  flugblatt_v3.ps  412 S.  USER: ?",
        "04.11.1997 02:51  flugblatt_v3.ps  abgebrochen (Toner)",
        "04.11.1997 03:02  flugblatt_v3.ps  WIEDER GESTARTET",
      ],
    },
  },
  {
    ip: "10.67.36.02",
    host: "kantine.e67",
    desc: "Kantinen-Terminal (Etage 3, 3602)",
    password: "B2B2B2",
    motd: [
      "── kantine.e67 — CentralOS v2.1 (Ausgabe) ───",
      "Ausgabe Mo bis Fr: Eintopf §3, B2-Tabletten, Wasser.",
      "Tippe 'ls' oder 'exit'.",
    ],
    files: {
      "speiseplan.txt": [
        "Mo  Eintopf §3 + B2",
        "Di  Eintopf §3 + B2",
        "Mi  Eintopf §3 + B2",
        "Do  Eintopf §3 + B2",
        "Fr  Eintopf §3 + B2 (Doppelration)",
        "Sa  geschlossen",
        "So  geschlossen — bitte Vorräte planen",
      ],
    },
    // Vossbeck führt Buch, auch über die Gespräche an seinem Schreibtisch.
    dynamicFiles: (hasFlag) => ({
      "vermerke_3603.txt": [
        "── Oberverwalter Vossbeck, Vermerke ───────────",
        "",
        "Mo  Löffelbestand 3602: Soll 400, Ist 371.",
        "    Aushang verfasst. Aushang ohne Wirkung.",
        "Di  Löffelbestand: 369.",
        ...(hasFlag("duelEndgameWon")
          ? [
              "Do  Worag (2611) wegen Tagescode. Drei Einwände",
              "    vorgebracht, mindestens zwei ohne Erwiderung.",
              "    Code freigegeben. Nicht gern.",
              "    Vermerk für mich: Die Sätze waren gut. Woher",
              "    hat ein Rechercheur solche Sätze?",
            ]
          : hasFlag("duelEndgameLost")
            ? [
                "Do  Worag (2611) wegen Tagescode. Abgewiesen.",
                "    Ihm fehlt es nicht am Anliegen. Ihm fehlen die",
                "    richtigen Sätze. Das ist erlernbar.",
              ]
            : []),
        ...(hasFlag("usedForgeryRoute")
          ? [
              "Do  Quittung 4317-K eingegangen, per Rohrpost.",
              "    Siegel in Ordnung, Gegenzeichnung in Ordnung.",
              "    Etwas zu sehr in Ordnung. Abgelegt.",
            ]
          : []),
        ...(hasFlag("act2LetterPickedUp")
          ? [
              "Fr  Legitimation 28/1194 an Worag ausgegeben.",
              "    Ein Rechercheur, der vor die Tür geht. Den",
              "    Rücklauf des Schreibens habe ich vorgemerkt.",
              "Fr  Löffelbestand: 366.",
            ]
          : []),
        ...(hasFlag("act3Started") ? ["Sa  Dienstfrei. Löffel trotzdem gezählt: 366."] : []),
      ],
    }),
  },
  {
    ip: "10.71.0.1",
    host: "gateway.e71",
    desc: "Gateway Nachbargebäude E71 (Quadrant 71)",
    password: null,
  },
  {
    ip: "10.71.15.34",
    host: "stegmann.e71",
    desc: "Sachbearbeitung, Zimmer 1534 (M. Stegmann)",
    password: null,
  },
  {
    // Chat-Knoten der Global Future Alliance. Läuft auf einer geliehenen
    // Leitung außerhalb des Amtsnetzes; Adresse und Passwort stehen im
    // Manifest, das Walter Grewe verteilt.
    ip: "10.71.11.03",
    host: "chat.globalfuture.net",
    desc: "Chat-Knoten (nicht amtlich verzeichnet)",
    when: (has) => has("gfaManifestTaken"),
    password: "xodox",
    passwordCaseInsensitive: true,
    chatRoom: "gfa",
    motd: [
      "── chat.globalfuture.net — GFA-Knoten ────────",
      "Kein amtlicher Dienst. Leitung geliehen, Zeit knapp.",
      "Betreten von #globalfuture …",
    ],
  },
  {
    // Miras Rechner — kein offizieller Eintrag, taucht aber im Routing auf,
    // weil sie sich an einen freien Port am Etagendrucker geklemmt hat.
    // Der Bereich 10.67.56.x ist eigentlich der Wartung vorbehalten.
    ip: "10.67.56.16",
    host: "mira.zks",
    desc: "Unbekannt — kein Eintrag im Bewohnerverzeichnis",
    when: (has) => has("metMira"),
    password: "ZENTRUMKAEFIGSTILLE",
    passwordCaseInsensitive: true,
    motd: [
      "── mira.zks — kein offizielles system ────────",
      "wenn du das hier liest, bist du entweder",
      "  (a) jemand, der zuhört, oder",
      "  (b) jemand, der zuhört, weil er muss.",
      "ich gehe vom ersten aus. das ist bereits eine entscheidung.",
      "",
      "Tippe 'ls' oder 'exit'. Wenn du nicht weißt, was Z.K.S.",
      "bedeutet: lies 'manifest.txt'. Wenn du es weißt: 'logbuch.txt'.",
    ],
    files: {
      "manifest.txt": [
        "── Z.K.S. — kurzfassung für besucher ─────────",
        "",
        "1. »resonanz-hygiene« ist kein begriff. es ist ein platzhalter.",
        "   elf aushänge, elf bedeutungen. ruhezeiten. lüftung.",
        "   belegungsdichte. türsiegel. was heute gebraucht wird.",
        "",
        "2. die quadranten sind keine wohnform.",
        "   die quadranten sind eine sortieranlage.",
        "   du bist nicht zuhause. du bist abgelegt.",
        "",
        "3. ein wort ohne definition ist kein wort. es ist ein hebel.",
        "   wer es auslegt, entscheidet. wer es hört, gehorcht.",
        "   frag nach der definition. schriftlich.",
        "",
        "4. der weg hinaus beginnt mit einem tag der stille:",
        "   ein tag, an dem keine wand dir etwas sagt.",
        "   du wirst dich erschrecken. das ist der punkt.",
        "",
        "5. wir sind keine bewegung. wir sind eine vermutung.",
        "   eine vermutung, die sich weitergibt.",
        "",
        "                                              — Z.K.S.",
      ],
      "verteiler.txt": [
        "── verteilerliste, intern. nicht ausdrucken. ─",
        "",
        "  E67  philippe.2613   — hört zu. schreibt mit.",
        "  E67  worag.2611      — neu. zum ersten mal sichtbar.",
        "  E67  bauerfeind, I.  — komplizierter fall. siehe weiter.",
        "  E71  niemand. da reicht die leitung nicht hin.",
        "",
        "  ALLE: keine namen aussprechen. keine namen telefonieren.",
        "        keine namen ins ZENTRAL.NETZ.",
      ],
      "passwort.hint": [
        "drei worte, die du jeden tag im kopf hast,",
        "auch wenn du sie nie aussprichst.",
        "in der reihenfolge: ZENTRUM. KAEFIG. STILLE.",
        "(zusammengeschrieben. ohne umlaut. ohne punkt.)",
      ],
    },
    // Dasselbe Logbuch wie auf ihrem Rechner.
    dynamicFiles: (hasFlag): Record<string, string[]> => ({
      "logbuch.txt": miraLogbuch(hasFlag),
    }),
  },
];
