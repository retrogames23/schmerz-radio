/**
 * Rechnerprofile: Alles, worin sich die Rechner von Layard, Bodo und Mira
 * unterscheiden, steht hier an einer Stelle — Benutzer, Dateien, Post,
 * Befehle, Begrüßung. `Terminal.tsx` fragt nur das Profil des Rechners ab,
 * der gerade bedient wird.
 *
 * Regel: Ein neues Programm oder eine neue Datei gehört in genau das Profil
 * (bzw. den Dateibaum) des Rechners, auf dem sie liegen soll. Was in keinem
 * Profil steht, gibt es dort nicht: weder als Befehl noch in der Hilfe noch
 * in der Tab-Vervollständigung. `machines.test.ts` prüft das.
 */
import type { StoryFlag } from "@/game/types";
import { FILESYSTEM_BODO, HOME_PATH_BODO } from "@/game/filesystemBodo";
import { FILESYSTEM_MIRA, HOME_PATH_MIRA } from "@/game/filesystemMira";
import { FILESYSTEM_WORAG, HOME_PATH_WORAG, type FsDir } from "@/game/filesystemWorag";
import { MAILBOX_BODO, MAILBOX_LAYARD, type Mailbox } from "./mail";
import { osVersion, type Line } from "./terminalHelpers";

type HasFlag = (f: StoryFlag) => boolean;
export type MachineId = "layard" | "bodo" | "mira";
export type Tone = "phosphor" | "sepia" | "destructive";

/** Programme, die nicht auf jedem Rechner liegen. */
export type Program =
  | "inbox"
  | "read"
  | "report"
  | "adventure"
  | "blockfall"
  | "lotti"
  | "sysupdate"
  | "trouble"
  | "maint"
  | "forge";

export interface Machine {
  id: MachineId;
  user: string;
  /** Rechnername im Prompt, wenn man davor sitzt. */
  host: string;
  /** Host, über den `telnet` eine vollwertige Sitzung auf diesem Rechner öffnet. */
  telnet?: { host: string; prompt: string };
  root: FsDir;
  homePath: string[];
  tone: Tone;
  title: (has: HasFlag) => string;
  banner: (has: HasFlag) => Line[];
  /** Eigene Programme; fehlt eines, meldet das Terminal „nicht gefunden“. */
  programs: (has: HasFlag) => Program[];
  /** Abschnitt „PROGRAMME“ der Hilfe. */
  programHelp: Line[];
  /** Zusätzliche Hilfe, abhängig vom Spielstand. */
  storyHelp?: (has: HasFlag) => Line[];
  /** Ohne Postfach gibt es weder `inbox` noch `read`. */
  mailbox?: Mailbox;
  /** Merkt sich, ob das CentralOS dieses Rechners aktualisiert ist. */
  updateFlag?: StoryFlag;
  status: (has: HasFlag) => Line[];
  uname: (has: HasFlag) => Record<"s" | "n" | "r" | "v" | "m" | "o", string>;
  /** Ausgabe von `id`. */
  identity: string;
  sudo: string;
  processes: string[];
}

const sys = (text: string): Line => ({ text, kind: "system" });
const out = (text: string): Line => ({ text, kind: "out" });

/** Zustand des Sektornetzes, von jedem Rechner aus gleich. */
const networkStatus = (has: HasFlag): Line[] => [
  out("  E67.NETZ          [ STABIL ]"),
  out(
    `  ZENTRAL.NETZ      [ ${
      has("centralOsUpdated") || has("calledForCode") ? "WARTUNG" : "STÖRUNG: ERROR 4567"
    } ]`,
  ),
  out("  GATEWAY E67/E71   [ MANUELLER CODE ERFORDERLICH ]"),
];

const centralOs = (node: string, flag: StoryFlag, old: boolean) => ({
  updateFlag: flag,
  uname: (has: HasFlag) => ({
    s: "CentralOS",
    n: node,
    r: `${osVersion(has(flag), old)}-resonance`,
    v: has(flag) ? "#15 Thu Nov 6 16:04:22 1997" : "#14 Tue Nov 4 11:04:22 1997",
    m: "syn33",
    o: "CentralOS",
  }),
});

const LAYARD: Machine = {
  id: "layard",
  user: "layard",
  host: "e67",
  root: FILESYSTEM_WORAG,
  homePath: HOME_PATH_WORAG,
  tone: "phosphor",
  ...centralOs("e67-2611", "centralOsUpdated", false),
  title: (has) => `CentralOS v${osVersion(has("centralOsUpdated"))}`,
  banner: (has) => [
    sys(`>> CENTRALOS v${osVersion(has("centralOsUpdated"))} — Terminal Gebäude E67`),
    sys(">> Benutzer: WORAG, L. (Zimmer 2611)"),
    sys(">> Persönliches Verzeichnis bereit (siehe 'help' › DATEISYSTEM)"),
    sys(">> Tippe 'help' für Befehle."),
    out(""),
  ],
  // `maint` meldet sich hier erst, wenn der Aufzug gesperrt ist — und kann
  // dann nur die Liste zeigen, nichts stornieren.
  programs: (has) => [
    "inbox",
    "read",
    "report",
    "adventure",
    "blockfall",
    "sysupdate",
    "trouble",
    ...(has("elevatorMaintBlocked") ? (["maint"] as const) : []),
  ],
  programHelp: [
    out("  adventure     — »Ein freier Dienstag« (Textadventure)"),
    out("  blockfall     — ASCII-BLOCKFALL, 99 Stufen"),
    out(""),
  ],
  storyHelp: (has) => {
    const lines: Line[] = [];
    const updated = has("centralOsUpdated");
    const reported = has("troubleReported");
    if (has("calledInsa2") && !has("calledStegmann"))
      lines.push(out(""), out("  report exit  — Ausgangsmeldung an Leitstelle übermitteln"));
    if (has("calledStegmann") && !(updated && reported))
      lines.push(
        out(""),
        sys("WARTUNG (Anweisung Pallasch):"),
        out(
          `  sysupdate     — CentralOS-Aktualisierung (E67-Netz)        ${updated ? "" : "✶ERFORDERLICH"}`.trimEnd(),
        ),
        out(
          `  trouble net   — Netzwerkproblem an Leitstelle E67 melden  ${updated && !reported ? "✶ERFORDERLICH" : ""}`.trimEnd(),
        ),
      );
    return lines;
  },
  mailbox: MAILBOX_LAYARD,
  status: (has) => [
    sys("SYSTEMSTATUS:"),
    out(`  CENTRALOS         [ v${osVersion(has("centralOsUpdated"))} ]`),
    ...networkStatus(has),
    ...(has("port2611Locked") && !has("act2MailReceived")
      ? [out("  POSTFACH 2611     [ UMGEMELDET → leitstelle.e67 ]")]
      : []),
  ],
  identity: "uid=2611(layard) gid=100(bewohner) groups=100(bewohner),104(radio-rx)",
  sudo: "sudo: layard ist nicht in der sudoers-Datei. Dieser Vorfall wird gemeldet.",
  processes: [
    "  142 layard      0.0  0.1  -sh",
    "  143 layard      0.5  0.3  /home/layard/adventure.bin (idle)",
  ],
};

const BODO: Machine = {
  id: "bodo",
  user: "bodo",
  host: "e67",
  telnet: { host: "bodo.e67", prompt: "bodo" },
  root: FILESYSTEM_BODO,
  homePath: HOME_PATH_BODO,
  tone: "sepia",
  ...centralOs("e67-2612", "centralOsUpdatedBodo", true),
  title: (has) => `CentralOS v${osVersion(has("centralOsUpdatedBodo"), true)} — 2612`,
  banner: (has) => {
    const updated = has("centralOsUpdatedBodo");
    return [
      sys(`>> CENTRALOS v${osVersion(updated, true)} — Terminal 2612`),
      sys(">> Benutzer: BODO (eingeloggt — keine Sperre aktiv)"),
      sys(">> Letzte Anmeldung: 06.11.1997 09:11"),
      out(""),
      ...(updated
        ? []
        : [
            sys("╔════════════════════════════════════════════════╗"),
            sys("║  AKTUALISIERUNG VERFÜGBAR — DRINGEND EMPFOHLEN ║"),
            sys("║  Ihr System: CentralOS v2.0  →  v2.3.1         ║"),
            sys("║  Tippen Sie:  sysupdate                        ║"),
            sys("║  (Sie wurden 1.247 Mal daran erinnert.)        ║"),
            sys("╚════════════════════════════════════════════════╝"),
            out(""),
          ]),
      sys(">> Tippe 'help' für Befehle."),
      out(""),
    ];
  },
  programs: () => ["inbox", "read", "lotti", "maint", "sysupdate", "forge"],
  programHelp: [
    out("  lotti         — Fütterungskalender (Eigenbau, für Lotti)"),
    out(""),
    sys("WARTUNG (nur Hausmeister):"),
    out("  maint list                — offene Wartungsanfragen anzeigen"),
    out("  maint cancel <id>         — Anfrage stornieren"),
    out(""),
  ],
  mailbox: MAILBOX_BODO,
  status: (has) => [
    sys("SYSTEMSTATUS:"),
    out(`  CENTRALOS         [ v${osVersion(has("centralOsUpdatedBodo"), true)} ]`),
    ...networkStatus(has),
  ],
  identity: "uid=2612(bodo) gid=200(hausmeister) groups=100(bewohner),200(hausmeister)",
  sudo: "sudo: Für bodo ist nur »maint« freigegeben. Tippe 'maint list'.",
  processes: [
    "  142 bodo        0.0  0.1  -sh",
    "  143 bodo        0.2  0.2  /usr/bin/pneumatik-log --tail",
  ],
};

const MIRA: Machine = {
  id: "mira",
  user: "root",
  host: "miranet",
  root: FILESYSTEM_MIRA,
  homePath: HOME_PATH_MIRA,
  tone: "destructive",
  title: () => "FuckTheSystemOS 0.2 — root@miranet",
  banner: () => [
    sys(">> FuckTheSystemOS 0.2 — root tunnel via 5601"),
    sys(">> Benutzer: root  (kein Login. das Logfile lese nur ich.)"),
    sys(">> Letzter Boot: gestern 23:11. Uptime: zu lang."),
    out(""),
    out("  »wenn du das hier liest, bist du in meinem zimmer."),
    out("   sei freundlich. — m.«"),
    out(""),
    sys(">> NETZWERK: root tunnel. telnet fragt im Haus kein Passwort ab."),
    sys(">> Tippe 'help' oder 'cat manifest.txt'."),
    out(""),
  ],
  programs: () => [],
  programHelp: [],
  status: (has) => [
    sys("SYSTEMSTATUS:"),
    out("  FUCKTHESYSTEMOS   [ v0.2 ]"),
    out("  ROOT-TUNNEL       [ OFFEN ]"),
    ...networkStatus(has),
  ],
  uname: () => ({
    s: "FuckTheSystemOS",
    n: "miranet",
    r: "0.2",
    v: "#1",
    m: "syn33",
    o: "FuckTheSystemOS",
  }),
  identity: "uid=0(root) gid=0(root) groups=0(root)",
  sudo: "sudo: wozu? du bist schon root.",
  processes: [
    "  142 root        0.0  0.1  -sh",
    "  143 root        0.4  0.6  /opt/wartung/portscan --slow",
  ],
};

export const MACHINES: Record<MachineId, Machine> = { layard: LAYARD, bodo: BODO, mira: MIRA };

/** Rechner, auf dem `telnet <host>` eine vollwertige Sitzung öffnet. */
export function machineByTelnetHost(host: string): Machine | null {
  return Object.values(MACHINES).find((m) => m.telnet?.host === host) ?? null;
}

/** Aliasse und Schreibweisen, unter denen ein Befehl ebenfalls läuft. */
const ALIASES: Record<string, string> = {
  "?": "help",
  hilfe: "help",
  dir: "ls",
  more: "cat",
  type: "cat",
  logout: "exit",
  quit: "exit",
  "./adventure.bin": "adventure",
  "adventure.bin": "adventure",
  "./blockfall.bin": "blockfall",
  "blockfall.bin": "blockfall",
  "./lotti": "lotti",
  "lotti.bin": "lotti",
  "./auskunft.bin": "auskunft",
  "auskunft.bin": "auskunft",
};

export const canonicalCommand = (word: string): string => {
  const w = word.toLowerCase();
  return Object.hasOwn(ALIASES, w) ? ALIASES[w] : w;
};

/** Auf jedem Rechner vorhanden und in der Hilfe genannt. */
const COMMON = [
  "help",
  "status",
  "clear",
  "exit",
  "pwd",
  "ls",
  "cd",
  "cat",
  "tree",
  "auskunft",
  "./auskunft.bin",
  "net",
  "telnet",
];

/** Startbare Dateinamen, die Tab zusätzlich zum Programm anbietet. */
const PROGRAM_FILES: Partial<Record<Program, string>> = {
  adventure: "./adventure.bin",
  blockfall: "./blockfall.bin",
  lotti: "./lotti",
};

const PROGRAMS = new Set<string>([
  "inbox",
  "read",
  "report",
  "adventure",
  "blockfall",
  "lotti",
  "sysupdate",
  "trouble",
  "maint",
  "forge",
] satisfies Program[]);

/** In einer Telnet-Sitzung laufen nur Datei- und Auskunftsbefehle. */
const REMOTE = [
  "help",
  "clear",
  "exit",
  "pwd",
  "ls",
  "cd",
  "cat",
  "tree",
  "whoami",
  "id",
  "date",
  "uptime",
  "history",
  "echo",
  "man",
  "uname",
  "ps",
];

/** Befehle für die Tab-Vervollständigung an diesem Rechner. */
export function completableCommands(m: Machine, has: HasFlag, remote: boolean): string[] {
  if (remote) return REMOTE;
  const own = m.programs(has);
  return [...COMMON, ...own, ...own.flatMap((p) => PROGRAM_FILES[p] ?? [])];
}

/** Fehlermeldung, wenn es den Befehl hier nicht gibt, sonst null. */
export function missingCommand(
  m: Machine,
  command: string,
  has: HasFlag,
  remote: boolean,
): string | null {
  if (remote)
    return REMOTE.includes(command) ? null : `${command}: Befehl in Sitzung nicht verfügbar.`;
  if (PROGRAMS.has(command) && !(m.programs(has) as string[]).includes(command))
    return `bash: ${command}: Befehl nicht gefunden.`;
  return null;
}

/** Hilfetext: nennt nur, was es auf diesem Rechner gibt. */
export function helpLines(m: Machine, has: HasFlag, remote: boolean): Line[] {
  const files = [
    sys("DATEISYSTEM:"),
    out("  pwd           — Aktuelles Verzeichnis"),
    out("  ls [-a]       — Inhalt auflisten (-a: versteckte Dateien)"),
    out("  cd <pfad>     — Verzeichnis wechseln (.. = aufwärts, / = root)"),
    out("  cat <datei>   — Datei lesen"),
    out("  tree          — Baumansicht ab aktuellem Pfad"),
    out(""),
  ];
  if (remote)
    return [
      sys("VERFÜGBAR IN DIESER SITZUNG:"),
      out("  help          — Diese Liste anzeigen"),
      out(""),
      ...files,
      out("  clear         — Bildschirm leeren"),
      out("  exit          — Verbindung schließen"),
    ];
  return [
    sys("VERFÜGBARE BEFEHLE:"),
    out("  help          — Diese Liste anzeigen"),
    ...(m.mailbox
      ? [out("  inbox         — Posteingang anzeigen"), out("  read <id>     — Nachricht öffnen")]
      : []),
    out("  status        — Systemstatus"),
    out(""),
    ...files,
    sys("NETZWERK:"),
    out("  net           — Bekannte Hosts im Sektornetz auflisten"),
    out("  telnet <host> — Verbindungsversuch zu einem Host"),
    out(""),
    sys("PROGRAMME:"),
    ...m.programHelp,
    out("  auskunft      — Amtliches Auskunftssystem (Verwaltung)"),
    out(""),
    sys("TAB-VERVOLLSTÄNDIGUNG:"),
    out("  <Tab>         — Aktuelles Wort vervollständigen"),
    out("                  (Befehle, Verzeichnisse, Dateinamen)"),
    out("  <Tab><Tab>    — Bei mehreren Treffern: Liste anzeigen"),
    out(
      m.programs(has).includes("adventure")
        ? "  Funktioniert auch im Adventure und in Telnet-Sitzungen."
        : "  Funktioniert auch in Telnet-Sitzungen.",
    ),
    out("  ↑ / ↓         — Im Befehlsverlauf navigieren"),
    out(""),
    out("  clear         — Bildschirm leeren"),
    out("  exit          — Terminal schließen"),
    ...(m.storyHelp?.(has) ?? []),
  ];
}

/** Kalendertag und Laufzeit des Netzes, passend zum Stand der Geschichte. */
export function gameDay(has: (f: StoryFlag) => boolean): {
  date: string;
  up: number;
  time: string;
} {
  if (has("act3Started"))
    return {
      date: "Sam 08 Nov",
      up: 4014,
      time: has("act3StudioEntered") ? "20:14:42" : "11:14:42",
    };
  if (has("act2Started"))
    return {
      date: "Fre 07 Nov",
      up: 4013,
      // Mit dem Bericht ist der Arbeitstag vorbei, zu Hause ist es Abend.
      time: has("reportFiled") ? "19:36:42" : "09:14:42",
    };
  // Wer schon in einem Konbini stand, hat die Nachtsperre ab 19 Uhr erlebt.
  const evening = has("krollKnownAct1") || has("mindenKnownAct1") || has("sectorDoorOpen");
  const time = evening ? "19:24:42" : has("calledForCode") ? "16:52:42" : "16:14:42";
  return { date: "Don 06 Nov", up: 4012, time };
}
