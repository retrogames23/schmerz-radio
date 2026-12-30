import {
  blocks,
  child,
  copy,
  create,
  diskOf,
  find,
  isDir,
  parentOf,
  remove,
  rename,
  trail,
  usedBlocks,
  DISK_BLOCKS,
  type Change,
  type Disks,
  type Entry,
} from "./fs";

/** AmigaDOS 1.3 als reine Funktion: Zeile rein, Ausgabe und neue Disketten raus. */
export interface ShellState {
  disks: Disks;
  cwd: number;
  /** Fehlernummer des letzten Befehls, für WHY. */
  fault: number;
}
export interface ShellResult extends ShellState {
  out: string[];
  /** Programmstart oder Sonderwirkung außerhalb der Shell. */
  run?: { program: string; entry?: Entry; arg?: string };
  close?: boolean;
  clear?: boolean;
}
export interface ShellEnv {
  now: Date;
  chipFree: number;
  fastFree: number;
}

const ASSIGNS: Record<string, string[]> = {
  sys: [],
  c: ["C"],
  s: ["S"],
  l: ["L"],
  libs: ["Libs"],
  devs: ["Devs"],
  fonts: ["Fonts"],
};
const FAULTS: Record<number, string> = {
  103: "insufficient free store",
  202: "object in use",
  203: "object already exists",
  205: "object not found",
  210: "invalid stream component name",
  212: "object not of required type",
  214: "disk write-protected",
  216: "directory not empty",
  221: "disk full",
};
const code = (e: string) =>
  /protected/.test(e)
    ? 214
    : /full/.test(e)
      ? 221
      : /exists/.test(e)
        ? 203
        : /invalid/.test(e)
          ? 210
          : /required/.test(e)
            ? 212
            : /in use/.test(e)
              ? 202
              : 205;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const two = (n: number) => String(n).padStart(2, "0");
export const amigaDate = (d: Date) =>
  `${two(d.getDate())}-${MONTHS[d.getMonth()]}-${two(d.getFullYear() % 100)}`;
export const amigaTime = (d: Date) =>
  `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;

const volume = (disks: Disks, name: string) => {
  const n = name.toLowerCase();
  if (n in ASSIGNS || n === "ram") {
    const disk = disks.find((d) => d.device === (n === "ram" ? "RAM" : "DF0"));
    return (ASSIGNS[n] ?? []).reduce<Entry | undefined>((d, seg) => child(d, seg), disk);
  }
  return disks.find((d) => d.device?.toLowerCase() === n || d.name.toLowerCase() === n);
};

/** Löst einen Pfad auf. `rest` ist der letzte Teil, falls es ihn noch nicht gibt. */
export function resolve(
  disks: Disks,
  cwd: number,
  raw: string,
): { entry?: Entry; dir?: Entry; rest?: string } {
  let path = raw.replace(/^"|"$/g, "");
  let at: Entry | undefined = find(disks, cwd);
  const colon = path.indexOf(":");
  if (colon >= 0) {
    at = colon === 0 ? diskOf(disks, cwd) : volume(disks, path.slice(0, colon));
    path = path.slice(colon + 1);
  }
  while (at && path.startsWith("/")) {
    at = parentOf(disks, at.id);
    path = path.slice(1);
  }
  const segs = path.split("/").filter(Boolean);
  for (const [i, seg] of segs.entries()) {
    const next = child(at, seg);
    if (!next) return i === segs.length - 1 && at && isDir(at) ? { dir: at, rest: seg } : {};
    at = next;
  }
  return { entry: at, dir: at && parentOf(disks, at.id) };
}

export function pathOf(disks: Disks, id: number): string {
  const [disk, ...rest] = trail(disks, id);
  return disk ? `${disk.name}:${rest.map((e) => e.name).join("/")}` : "";
}

const COMMANDS =
  "Assign Avail CD Copy Date Delete Dir Echo EndCLI Info List LoadWB MakeDir Prompt Rename Say Search Type Version Why".split(
    " ",
  );
const words = (line: string) => line.match(/"[^"]*"|\S+/g) ?? [];

export function runLine(line: string, s: ShellState, env: ShellEnv): ShellResult {
  const [cmd = "", ...rawArgs] = words(line.replace(/;.*$/, "").trim());
  const args = rawArgs.map((a) => a.replace(/^"|"$/g, ""));
  const arg = args.join(" ");
  const ok = (out: string[] = [], more: Partial<ShellResult> = {}): ShellResult => ({
    ...s,
    fault: 0,
    out,
    ...more,
  });
  const err = (out: string, fault = 205): ShellResult => ({ ...s, fault, out: [out] });
  const change = (c: Change, what: string): ShellResult =>
    "error" in c
      ? err(`${what} - ${FAULTS[code(c.error)]}`, code(c.error))
      : ok([], { disks: c.disks });
  if (!cmd) return ok();
  const sizeText = (e: Entry) => (isDir(e) ? "Dir" : e.size ? String(e.size) : "empty");

  switch (cmd.toLowerCase()) {
    case "help":
    case "?":
      return ok([
        "AmigaDOS commands on this disk:",
        ...[0, 7, 14].map(
          (i) =>
            "  " +
            COMMANDS.slice(i, i + 7)
              .map((c) => c.padEnd(9))
              .join(""),
        ),
        "Programs start by name, e.g. SYS:Clock",
      ]);
    case "cd": {
      if (!arg) return ok([pathOf(s.disks, s.cwd)]);
      const { entry } = resolve(s.disks, s.cwd, arg);
      if (!entry) return err(`Can't find ${arg}`);
      return isDir(entry) ? ok([], { cwd: entry.id }) : err(`${arg} is not a directory`, 212);
    }
    case "dir":
    case "list": {
      const { entry } = arg ? resolve(s.disks, s.cwd, arg) : { entry: find(s.disks, s.cwd) };
      if (!entry) return err(`Could not get information for ${arg}`);
      if (!isDir(entry))
        return cmd.toLowerCase() === "dir"
          ? err(`${arg} is not a directory`, 212)
          : ok([`${entry.name}  ${entry.size}`]);
      const kids = [...(entry.children ?? [])].sort((a, b) => a.name.localeCompare(b.name, "en"));
      const dirs = kids.filter(isDir);
      const files = kids.filter((k) => !isDir(k));
      if (cmd.toLowerCase() === "dir") {
        const rows: string[] = [];
        for (let i = 0; i < files.length; i += 2)
          rows.push(`  ${files[i].name.padEnd(28)} ${files[i + 1]?.name ?? ""}`.trimEnd());
        return ok([...dirs.map((d) => `     ${d.name} (dir)`), ...rows]);
      }
      if (!kids.length) return ok(["Directory is empty"]);
      const n = kids.reduce((k, c) => k + blocks(c), 0);
      return ok([
        `Directory "${arg || entry.name}" on ${DAYS[env.now.getDay()]} ${amigaDate(env.now)}`,
        ...kids.flatMap((k) => [
          `${k.name.padEnd(20)} ${sizeText(k).padStart(7)} ----rwed 14-Jun-97 22:00:00`,
          ...(k.comment ? [`: ${k.comment}`] : []),
        ]),
        `${files.length} files - ${dirs.length} directories - ${n} blocks used`,
      ]);
    }
    case "type":
    case "more": {
      if (!arg) return err("Required argument missing", 205);
      const { entry } = resolve(s.disks, s.cwd, args[0]);
      if (!entry) return err(`TYPE can't open ${args[0]}`);
      if (isDir(entry)) return err(`TYPE can't open ${args[0]}`, 212);
      if (entry.text !== undefined) return ok(entry.text.replace(/\n$/, "").split("\n"));
      // Programme beginnen mit dem Hunk-Kopf $3F3.
      return ok([
        "0000: 000003F3 00000000 00000001 00000000    ................",
        "      *** binary, not shown",
      ]);
    }
    case "copy": {
      const [from, to] = args.filter((a) => !/^(from|to|all|quiet)$/i.test(a));
      if (!from || !to) return err("Bad arguments", 205);
      const src = resolve(s.disks, s.cwd, from).entry;
      if (!src) return err(`Can't find ${from}`);
      const dst = resolve(s.disks, s.cwd, to);
      if (dst.entry && isDir(dst.entry))
        return change(copy(s.disks, src.id, dst.entry.id, src.name), `Can't copy ${from}`);
      return dst.dir
        ? change(
            copy(s.disks, src.id, dst.dir.id, dst.rest ?? dst.entry?.name),
            `Can't copy ${from}`,
          )
        : err(`Can't open ${to} for output`);
    }
    case "delete": {
      if (!arg) return err("Bad arguments");
      const { entry } = resolve(s.disks, s.cwd, args[0]);
      if (!entry) return err(`${args[0]}  Not Deleted: object not found`);
      if (entry.children?.length && !/^all$/i.test(args[1] ?? ""))
        return err(`${args[0]}  Not Deleted: directory not empty`, 216);
      if (trail(s.disks, s.cwd).some((t) => t.id === entry.id))
        return err(`${args[0]}  Not Deleted: object in use`, 202);
      const c = remove(s.disks, entry.id);
      return "error" in c
        ? err(`${args[0]}  Not Deleted: ${FAULTS[code(c.error)]}`, code(c.error))
        : ok([`${args[0]}  Deleted`], { disks: c.disks });
    }
    case "rename": {
      const [from, to] = args.filter((a) => !/^(from|to|as)$/i.test(a));
      const src = from && resolve(s.disks, s.cwd, from).entry;
      if (!src || !to) return err(`Can't rename ${from ?? ""} as ${to ?? ""}`);
      return change(rename(s.disks, src.id, to), `Can't rename ${from} as ${to}`);
    }
    case "makedir": {
      const t = arg ? resolve(s.disks, s.cwd, arg) : {};
      if (t.entry) return err(`${arg} already exists`, 203);
      if (!t.dir || !t.rest) return err(`Can't create directory ${arg}`);
      return change(
        create(s.disks, t.dir.id, {
          name: t.rest,
          kind: "drawer",
          size: 0,
          children: [],
          icon: "",
        }),
        `Can't create directory ${arg}`,
      );
    }
    case "info": {
      const rows = s.disks.map((d) => {
        const used = usedBlocks(d);
        const ram = d.device === "RAM";
        return `${`${d.device}:`.padEnd(5)} ${(ram ? `${Math.ceil(used / 2)}K` : "880K").padStart(5)} ${String(used).padStart(6)} ${String(ram ? 0 : DISK_BLOCKS - used).padStart(6)} ${String(ram ? 100 : Math.round((used / DISK_BLOCKS) * 100)).padStart(4)}%   0  ${(d.locked ? "Read Only" : "Read/Write").padEnd(10)} ${d.name}`;
      });
      return ok([
        "Mounted disks:",
        "Unit   Size   Used   Free  Full Errs  Status     Name",
        ...rows,
        "",
        "Volumes available:",
        ...s.disks.map((d) => `${d.name} [Mounted]`),
      ]);
    }
    case "avail": {
      const row = (n: string, free: number, max: number) =>
        `${n.padEnd(5)}${String(free).padStart(10)}${String(max - free).padStart(10)}${String(max).padStart(10)}${String(Math.floor(free * 0.8)).padStart(10)}`;
      return ok([
        "Type  Available    In-Use   Maximum   Largest",
        row("chip", env.chipFree, 524288),
        row("fast", env.fastFree, 524288),
        row("total", env.chipFree + env.fastFree, 1048576),
      ]);
    }
    case "assign":
      return ok([
        "Volumes:",
        ...s.disks.map((d) => `${d.name} [Mounted]`),
        "",
        "Directories:",
        ...Object.entries(ASSIGNS).map(
          ([k, v]) => `${k.toUpperCase().padEnd(12)}Workbench1.3:${v.join("/")}`,
        ),
        "",
        "Devices:",
        "DF0 DF1 DF2 DF3 RAM CON NEWCON PRT PAR SER",
      ]);
    case "date":
      return ok([`${DAYS[env.now.getDay()]} ${amigaDate(env.now)} ${amigaTime(env.now)}`]);
    case "echo":
      return ok(arg.split("*N"));
    case "version":
      return ok(["Kickstart version 34.5. Workbench version 34.20"]);
    case "why":
      return ok([
        s.fault
          ? `The last command failed because ${FAULTS[s.fault] ?? "of an unknown error"}`
          : "The last command did not set a return code",
      ]);
    case "prompt":
      return ok();
    case "search": {
      const [name, what] = args;
      const f = name && resolve(s.disks, s.cwd, name).entry;
      if (!f || !what) return err("Bad arguments");
      return ok(
        (f.text ?? "")
          .split("\n")
          .flatMap((l, i) =>
            l.toLowerCase().includes(what.toLowerCase())
              ? [`${String(i + 1).padStart(6)} ${l}`]
              : [],
          ),
      );
    }
    case "cls":
      return ok([], { clear: true });
    case "say":
      return ok([], { run: { program: "say", arg } });
    case "loadwb":
      return ok();
    case "endcli":
    case "endshell":
    case "quit":
      return ok(["CLI task 2 ending"], { close: true });
  }
  // Ein Name ohne Befehl: Verzeichnis wechseln oder Programm starten, wie die Shell von 1.3.
  const sys = s.disks.find((d) => d.device === "DF0");
  const hit =
    resolve(s.disks, s.cwd, cmd).entry ??
    [sys, child(sys, "Utilities"), child(sys, "System")]
      .map((d) => child(d, cmd))
      .find((e) => e && !isDir(e));
  if (hit && isDir(hit)) return ok([], { cwd: hit.id });
  if (hit?.kind === "tool" && hit.run)
    return ok([], {
      run: { program: hit.run, entry: arg ? resolve(s.disks, s.cwd, arg).entry : undefined, arg },
    });
  return hit ? err(`${cmd}: file is not an object module`, 212) : err(`${cmd}: Unknown command`);
}
