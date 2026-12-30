import { AMIGA_WITZE_TXT } from "./amigaWitze";
import { ATARI_WITZE_TXT } from "./atariWitze";
import { SPEICHER_TXT } from "./speicherTxt";
import { newId, type Disks, type Entry } from "./fs";

const README = `Workbench 1.3 - Schmerz-Edition (34.20)

Hallo Pirat. Diese Boot-Diskette ist gepatcht:
 - SetPatch r in der Startup-Sequence
 - PowerPacker-Entpacker in C:
 - FastWeb v0.9 auf eigener Diskette

Bedienung fuer Leute von drueben:
 - Linke Maustaste: anklicken. Zweimal: oeffnen.
 - Rechte Maustaste halten: Menue oben im Balken.
 - Farben, Schrift, Mauszeiger: Preferences.
 - Titelbalken vom Schirm anfassen und runterziehen:
   dahinter laeuft der naechste.

Wenn der Cursor blinkt, lebt die Maschine.
Wenn nicht: Reset (Strg + Amiga + Amiga).

- H.
`;
const STARTUP = `; S:Startup-Sequence
c:SetPatch >NIL: r
Addbuffers df0: 10
cd c:
echo "A500/A2000 Workbench disk. Release 1.3 version 34.20*N"
Sys:System/FastMemFirst
BindDrivers
SetClock >NIL: Opt load
FF >NIL: -0
resident CLI L:Shell-Seg SYSTEM pure add
mount newcon:
assign FastWeb: FASTWEB:
LoadWB delay
endcli >NIL:
`;
const NOTIZ = `14.06.97

Wenn jemand das hier liest: die Antenne auf dem Dach
ist NICHT vom Hausmeister. Bitte stehen lassen.

Frequenz steht im Block. Block ist im Block.

- D.
`;
const BOOKMARKS = `start.fastweb.us
amiga-zone.us
freie-presse.us
gaestebuch.fastweb.us
weltzeit.us
radio.untergrund.us
`;

type Seed = Omit<Entry, "id" | "children"> & { children?: Seed[] };
const drawer = (name: string, children: Seed[], icon?: string): Seed => ({
  name,
  kind: "drawer",
  size: 0,
  children,
  icon,
});
const tool = (name: string, size: number, run: string, icon = "tool", comment?: string): Seed => ({
  name,
  kind: "tool",
  size,
  run,
  icon,
  comment,
});
const text = (name: string, body: string, comment?: string): Seed => ({
  name,
  kind: "project",
  size: body.length,
  text: body,
  run: "more",
  tool: "SYS:Utilities/More",
  icon: "text",
  comment,
});
const data = (name: string, size: number, needs: string, comment: string): Seed => ({
  name,
  kind: "project",
  size,
  tool: needs,
  icon: "pack",
  comment,
});
const trash = (): Seed => ({
  name: "Trashcan",
  kind: "trash",
  size: 0,
  children: [],
  icon: "trash",
});

const SEEDS: Seed[] = [
  { name: "Ram Disk", kind: "disk", device: "RAM", size: 0, icon: "ram", children: [] },
  {
    name: "Workbench1.3",
    kind: "disk",
    device: "DF0",
    size: 0,
    icon: "disk",
    children: [
      drawer("Utilities", [
        tool("Calculator", 7208, "calculator", "calc"),
        tool("ClockPtr", 1744, "clockptr", "clock"),
        tool("InstallPrinter", 1020, "printer", "printer"),
        tool("More", 11304, "more", "more"),
        tool("Notepad", 45932, "notepad", "notepad"),
        tool("Say", 6424, "say", "say"),
      ]),
      drawer("System", [
        tool("CLI", 2152, "cli", "cli"),
        tool("DiskCopy", 1688, "diskcopy", "copy"),
        tool("FastMemFirst", 612, "fastmem", "tool"),
        tool("FixFonts", 1040, "fixfonts", "tool"),
        tool("Format", 13620, "format", "copy"),
        tool("NoFastMem", 708, "nofastmem", "tool"),
      ]),
      drawer("Prefs", [
        tool("Preferences", 57200, "prefs", "prefs"),
        tool("Pointer", 1160, "pointer", "pointer"),
        tool("Serial", 1160, "serial", "serial"),
        tool("Printer", 1160, "printerprefs", "printer"),
      ]),
      drawer("Demos", [
        tool("Boing", 25336, "boing", "boing", "Von der CES 1984. Laut machen."),
        tool("Lines", 1784, "lines", "tool"),
        text("Amiga-Witze.txt", AMIGA_WITZE_TXT),
        text("Atari-Witze.txt", ATARI_WITZE_TXT),
      ]),
      tool("Clock", 23120, "clock", "clock"),
      tool("Shell", 2152, "cli", "cli"),
      text("ReadMe.txt", README),
      text("Speicher.txt", SPEICHER_TXT),
      text("Notiz.txt", NOTIZ),
      trash(),
      // Ohne Icon: nur in der Shell zu sehen, wie im Original.
      {
        name: "S",
        kind: "drawer",
        size: 0,
        icon: "",
        children: [{ ...text("Startup-Sequence", STARTUP), icon: "" }],
      },
      ...[
        ["C", 218000],
        ["Devs", 96000],
        ["L", 41000],
        ["Libs", 62000],
        ["Fonts", 71000],
      ].map(([name, size]): Seed => ({
        name: name as string,
        kind: "drawer",
        size: 0,
        icon: "",
        children: [{ name: "system.data", kind: "project", size: size as number, icon: "" }],
      })),
    ],
  },
  {
    name: "FastWeb",
    kind: "disk",
    device: "DF1",
    size: 0,
    icon: "disk",
    locked: true,
    comment: "BOOTBAR - NICHT MITNEHMEN",
    children: [
      tool("FastWeb", 184320, "fastweb", "globe"),
      drawer("Cache", [
        data("index.cache", 88200, "FastWeb:FastWeb", "Nicht löschen, sonst lädt alles neu. - R."),
        data("cookies.dat", 240, "FastWeb:FastWeb", "3 Cookies: start.fastweb.us, amiga-zone.us"),
      ]),
      drawer("Bookmarks", [text("Bookmarks.txt", BOOKMARKS)]),
      drawer("Downloads", [
        data("turrican2.lzh", 262400, "C:LhArc", "Entpackt braucht das 1 MB Chip-RAM."),
        data("mod.spaceDeb", 124400, "Work:ProTracker", "Laut Ruven das beste Modul der Welt."),
        data("deluxe-paint.lzh", 98300, "C:LhArc", "Original von Sigis Cousin. Nicht weitergeben."),
      ]),
      trash(),
    ],
  },
  {
    name: "HC-Tycoon",
    kind: "disk",
    device: "DF2",
    size: 0,
    icon: "disk",
    locked: true,
    children: [tool("HC-Tycoon", 612000, "tycoon", "game"), trash()],
  },
  {
    name: "Samenland",
    kind: "disk",
    device: "DF3",
    size: 0,
    icon: "disk",
    locked: true,
    children: [tool("Samenland", 748000, "samenland", "game"), trash()],
  },
];

const grow = (s: Seed): Entry => ({ ...s, id: newId(), children: s.children?.map(grow) });
/** Frisch eingelegte Disketten. */
export const freshDisks = (): Disks => SEEDS.map(grow);
