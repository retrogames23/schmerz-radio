/**
 * Miras Filesystem — FuckTheSystemOS 0.2.
 *
 * Eigenständiger, sehr kleiner Baum. Keine /etc, keine /system. Was
 * Mira hier liegen hat, ist persönlich: ein Manifest, ein paar Briefe,
 * eine Liste mit Hosts, die sie ohne Passwort erreicht. Der eigentliche
 * Trick liegt im Terminal: im Mira-Modus akzeptiert `telnet` jede
 * Verbindung ohne Authentifizierung (Root-Tunnel über Drucker 5601).
 */

import {
  type FsDir,
  type FsNode,
} from "./filesystemBodo";

import type { StoryFlag } from "./types";
import { miraMood, type MiraMood } from "./miraState";

export type { FsNode, FsDir };

export const HOME_PATH_MIRA: string[] = ["home", "mira"];

export const Z_K_S_MANIFEST: string[] = [
  "── manifest.txt ──────────────────────────────",
  "",
  "                Z. K. S.",
  "    Zentrum · Käfig · Stille (E67, intern)",
  "",
  "Dies ist keine Bewegung. Dies ist eine Vermutung,",
  "die sich weitergibt.",
  "",
  "1.  Wir glauben, dass Resonanzhygiene keine Hygiene ist,",
  "    sondern eine Dressur. Wir können das nicht beweisen.",
  "    Aber wenn wir recht haben, ist sie eine Leine.",
  "    Lang genug, dass wir uns frei fühlen.",
  "    Kurz genug, dass wir nicht wegrennen.",
  "",
  "2.  Wir wollen nichts stürzen. Stürzen ist Lärm,",
  "    und Lärm ist genau das, was sie senden.",
  "    Wir wollen Stille. Eine Etage, eine Stunde,",
  "    eines Abends — und dann der Beweis:",
  "    es ist niemand gestorben.",
  "",
  "3.  Wir nennen das den TAG DER STILLE.",
  "    Wir wissen noch nicht wann.",
  "    Wir sammeln Leute, die ihn aushalten.",
  "",
  "4.  Wer das hier liest und es nicht versteht:",
  "    leg den Zettel zurück. Du bist nicht gemeint.",
  "    Wer das hier liest und es versteht:",
  "    sag niemandem unseren Namen.",
  "    Sag ihnen den Gedanken.",
  "",
  "                              — m. (16, E67/4601)",
  "                                und zwei andere.",
];

const LAYARD_NOTE: Record<MiraMood, string[]> = {
  neutral: [
    "layard (2611):  neugierig oder kaputt. vielleicht",
    "                beides. liest. das ist selten.",
    "                kann ich vertrauen? prüfen.",
  ],
  vertraut: [
    "layard (2611):  geprüft. hat gelesen, hat hingesehen.",
    "                weiß, wo die tür ist. weiß nicht, wie",
    "                müde er aussieht.",
  ],
  geholfen: [
    "layard (2611):  hat drei aushänge für mich gelesen und",
    "                nicht gefragt, was er davon hat.",
    "                nicht mehr prüfen.",
  ],
  gestanden: [
    "layard (2611):  war an dieser maschine. hat es zugegeben.",
    "                das macht hier sonst keiner.",
    "                trotzdem: tür abschließen.",
  ],
  belogen: [
    "layard (2611):  »das war ich nicht.«",
    "                gut. dann steht hier eben:",
    "                niemand (2611).",
  ],
};

/**
 * Miras Logbuch. Liegt auf ihrem Rechner und ist auch per `telnet mira.zks`
 * zu lesen. Sie trägt nach, was jemand an ihrer Maschine getan hat.
 */
export function miraLogbuch(has: (f: StoryFlag) => boolean): string[] {
  return [
    "tag 0   ich habe einen freien port am etagendrucker gefunden.",
    "tag 0   ich habe einen rechner angeschlossen.",
    "tag 0   niemand hat es gemerkt.",
    "",
    "tag 12  flugblatt v1 — 18 seiten, zu lang. niemand liest 18 seiten.",
    "tag 19  flugblatt v2 — 6 seiten, zu höflich. niemand reagiert auf höflich.",
    "tag 27  flugblatt v3 — 1 seite. die richtige.",
    "",
    "tag 31  drucker46 hat 412 seiten ausgespuckt, bevor ihm der toner ausging.",
    "        ich war stolz. ich war auch dumm.",
    "        die putzkolonne hat 397 davon weggeworfen.",
    "        15 sind in der welt. das reicht.",
    "",
    "tag 33  ein bewohner aus E67 läuft heute durch die etagen.",
    "        keine kopfhörer, kein walkman. ungewöhnlich.",
    "        ich werde ihn ansprechen, wenn er an mir vorbeikommt.",
    ...(has("miraTerminalTrespass")
      ? [
          "tag 33  jemand war an dieser maschine, während ich im flur stand.",
          "        die heizung war es nicht von allein. das weiß ich.",
        ]
      : []),
    ...(has("readTagescodeViaMira")
      ? ["tag 33  verbindung zu leitstelle.e67, 11 minuten. nicht von mir."]
      : []),
    ...(has("act2Started")
      ? ["", "tag 34  freitag. er war wieder unterwegs. diesmal mit mappe.", "        ohne sah er besser aus."]
      : []),
    ...(has("act3QuietDone")
      ? ["", "tag 35  eine stunde still. siehe tag_der_stille.md.", "        ich habe zum ersten mal seit wochen geschlafen."]
      : []),
    ...(has("readMiraPapa")
      ? [
          "",
          "        .papa_unfall.txt wurde geöffnet. nicht von mir.",
          "        er hat nichts dazu gesagt. ich frage nicht.",
        ]
      : []),
  ];
}

const HOME_MIRA: FsDir = {
  type: "dir",
  name: "mira",
  desc: "Persönliches Verzeichnis — m. (FuckTheSystemOS)",
  children: [
    {
      type: "file",
      name: "manifest.txt",
      kind: "text",
      size: 1180,
      date: "—",
      content: Z_K_S_MANIFEST,
    },
    {
      type: "file",
      name: "tag_der_stille.md",
      kind: "text",
      size: 640,
      date: "—",
      // Nach der Stunde Stille (Akt III) gibt es eine neue Fassung.
      intro: (has) =>
        has("act3QuietDone")
          ? [
              "version 8. samstag. die erste, die schon passiert ist:",
              "",
              "  - vier wohnungen und der flur. eine stunde, eher mehr.",
              "  - 4602 ist rausgekommen. im mantel.",
              "  - in 4605 hat jemand gelacht.",
              "  - meine wand brummt. ich war das nicht.",
              "  - es ist niemand gestorben.",
              "",
              "  nächstes mal: länger. und vorher klingeln.",
              "",
              "── darunter, alt ─────────────────────────────",
              "",
            ]
          : [],
      content: [
        "── tag_der_stille.md ─────────────────────────",
        "",
        "plan, version 7 (immer noch falsch):",
        "",
        "  - eine etage. wahrscheinlich 4. ich kenne sie.",
        "  - ein tag. keine anordnung, kein aushang, kein hinweis-",
        "    blatt an keiner wand. wir nehmen sie alle ab.",
        "  - niemand meldet, niemand erfasst, niemand ermahnt.",
        "  - danach: warten. nichts erklären.",
        "",
        "fragen, an mich selbst:",
        "  - was, wenn dann wirklich chaos ausbricht? (-> dann",
        "    war das wort nötig. dann sage ich das auch.)",
        "  - was, wenn niemand mitmacht? (-> dann wars üben.)",
        "  - was, wenn ich es nicht aushalte? (-> aushalten.)",
      ],
    },
    {
      type: "file",
      name: "logbuch.txt",
      kind: "log",
      size: 980,
      date: "—",
      intro: miraLogbuch,
      content: ["── logbuch ───────────────────────────────────"],
    },
    {
      type: "file",
      name: "netz.txt",
      kind: "text",
      size: 560,
      date: "—",
      content: [
        "── netz.txt — wie weit ich komme ─────────────",
        "",
        "alles mit 10.67. das ist unser haus. ich hänge im",
        "wartungsnetz, da fragt keiner nach einem passwort.",
        "",
        "am gateway ist schluss. E71 ist ein anderes netz,",
        "mit eigener tür und eigenem schlüssel. krankenakten",
        "und so. da will ich auch gar nicht rein.",
        "",
        "  hausverwaltung.e67   siegel, leerstand, störungen",
        "  abschnitt.e67        3601. sitzt nie jemand. läuft immer",
        "  kantine.e67          vossbeck schreibt ALLES auf",
        "",
        "  10.67.46.03          antwortet, hat aber keinen namen.",
        "                       die wohnung steht leer. da hat wohl",
        "                       einer vergessen, den strom abzustellen.",
      ],
    },
    {
      type: "file",
      name: "brieffreunde.txt",
      kind: "text",
      size: 720,
      date: "—",
      content: [
        "── brieffreunde.txt ──────────────────────────",
        "",
        "drei. nie namen. nie quadrant + zimmer in einer zeile.",
        "",
        "  E54 — »kupfer«        zuletzt: vor 12 tagen",
        "                         redet zu viel über musik.",
        "                         lieb.",
        "  E72 — »wand«          zuletzt: vor 6 tagen",
        "                         schreibt nur fragen.",
        "                         keine einzige antwort.",
        "  E81 — »haar«          ZULETZT: VOR 47 TAGEN.",
        "                         entweder transferiert,",
        "                         oder hat aufgehört.",
        "                         oder schlimmer.",
        "                         ich glaube schlimmer.",
        "",
        "(wenn du das liest und du bist nicht ich:",
        " du hast einen fehler gemacht. ich auch.)",
      ],
    },
    {
      type: "file",
      name: "leute.txt",
      kind: "text",
      size: 820,
      date: "—",
      // Der Eintrag über Layard geht mit dem, was er ihr getan hat.
      intro: (has) => LAYARD_NOTE[miraMood(has)],
      content: [
        "── leute.txt — meine notizen, NICHT teilen ────",
        "",
        "philippe (2613): schreibt mit. ALLES. wem?",
        "                ich erzähle ihm nichts. nichts.",
        "",
        "bodo (2612):    hat einen anker hier. wer einen",
        "                anker hat, hat etwas zu verlieren.",
        "                das ist kein vorwurf. es ist physik.",
        "",
        "helka (2610):   schweigt aus stärke. unterschätzt.",
        "                vielleicht die einzige hier, die",
        "                den TAG schon mal gemacht hat,",
        "                allein, ohne plan, ohne uns.",
        "",
        "insa:           meint es gut. das ist genau das",
        "                problem. wer es gut meint, hört",
        "                nicht zu, wenn man nein sagt.",
        "",
        "stegmann (1534, E71): nimmt keine vorgänge mehr an,",
        "                sagt man. entweder ist er müde,",
        "                oder es ist das mutigste, was ich",
        "                kenne. nie getroffen.",
      ],
    },
    {
      type: "file",
      name: ".roald.txt",
      kind: "text",
      size: 320,
      date: "—",
      content: [
        "── nicht teilen, auch nicht mit den zwei anderen ─",
        "",
        "onkel roald, 4604. weiß bescheid. weiß ZU viel.",
        "wenn er trinkt, redet er. wenn er nicht trinkt,",
        "auch. ich liebe ihn. das macht es nicht besser.",
        "",
        "wenn die zelle hochgeht, geht sie über ihn hoch.",
        "ich kann das nicht ändern. nur planen.",
      ],
    },
    {
      type: "file",
      name: "an_mama.md",
      kind: "text",
      size: 720,
      date: "—",
      content: [
        "── an_mama.md — entwurf, nie verschickt ──────",
        "",
        "mama,",
        "",
        "ich bin 16. ich wohne allein in 4601. das",
        "wolltest du so. ich auch. wir müssen nicht",
        "drüber reden, wer wann nicht mehr konnte.",
        "",
        "in E54-2207 ist es bestimmt ruhig. hier ist",
        "es nicht ruhig, aber das wusstest du, als",
        "du mich bei roald gelassen hast.",
        "",
        "papa wäre stolz auf das, was ich mache.",
        "(ich weiß, du würdest sagen, papa wäre",
        "BESORGT. das ist dasselbe, nur höflicher.)",
        "",
        "schreib mir. nicht als brief. einfach kurz.",
        "ich brauch nicht viel.",
        "",
        "                                          — m.",
      ],
    },
    {
      type: "file",
      name: "von_roald.txt",
      kind: "text",
      size: 360,
      date: "—",
      content: [
        "── zettel von onkel roald, 4604 ──────────────",
        "",
        "mira,",
        "",
        "der schalter im 38er ist wieder durch. dein",
        "vater hätte gelacht und gesagt, »das ist die",
        "etage, die uns nicht mag«. ich habs gemeldet,",
        "marschke kommt morgen.",
        "",
        "iss mal was warmes.",
        "",
        "                                       — roald",
      ],
    },
    {
      type: "file",
      name: ".papa_unfall.txt",
      kind: "text",
      size: 760,
      date: "—",
      content: [
        "── nicht teilen. NIEMALS. ────────────────────",
        "",
        "kopie aus der komplex-akte, schacht 56,",
        "vorgang 1992-04-19. ich war 11.",
        "",
        "  »menschliches versagen. opfer ilan,",
        "   sektor-elektriker E67-3804, 39 jahre.",
        "   keine zeugen. keine wartungslogs",
        "   sekunden vor vorfall. fall geschlossen.«",
        "",
        "keine wartungslogs SEKUNDEN VORHER.",
        "der schacht hatte sensoren auf jedem meter.",
        "die haben nicht von alleine geschwiegen.",
        "",
        "ich war 11. ich bin nicht mehr 11.",
        "                                          — m.",
      ],
    },
  ],
};

/** Unix-like root für Miras gehackte Maschine. */
export const FILESYSTEM_MIRA: FsDir = {
  type: "dir",
  name: "",
  desc: "FuckTheSystemOS 0.2 — root tunnel via Drucker 5601",
  children: [
    {
      type: "dir",
      name: "home",
      desc: "Benutzerverzeichnisse.",
      children: [HOME_MIRA],
    },
  ],
};
