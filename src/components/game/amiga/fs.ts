/** Disketten der Workbench: unveränderliche Bäume, alle Änderungen geben neue zurück. */
export type Kind = "disk" | "drawer" | "trash" | "tool" | "project";

export interface Entry {
  id: number;
  name: string;
  kind: Kind;
  size: number;
  /** Lesbarer Inhalt. */
  text?: string;
  /** Programm, das beim Öffnen startet (Schlüssel in `AmigaWorkbench`). */
  run?: string;
  /** „Default Tool“ des Icons, wenn es dafür kein Programm auf der Diskette gibt. */
  tool?: string;
  comment?: string;
  icon?: string;
  children?: Entry[];
  /** Nur Disketten: Gerät und Schreibschutz. */
  device?: string;
  locked?: boolean;
  /** Vom Benutzer verschobenes Icon. */
  x?: number;
  y?: number;
}
export type Disks = Entry[];

/** 3,5 Zoll DD: 1760 Blöcke, davon 2 für den Bootblock. OFS speichert 488 Byte je Block. */
export const DISK_BLOCKS = 1758;
let nextId = 1000;
export const newId = () => ++nextId;

export const isDir = (e: Entry) => e.kind === "disk" || e.kind === "drawer" || e.kind === "trash";
export const blocks = (e: Entry): number =>
  e.children ? 1 + e.children.reduce((n, c) => n + blocks(c), 0) : 1 + Math.ceil(e.size / 488);
export const usedBlocks = (d: Entry) => Math.min(DISK_BLOCKS, blocks(d) + 1);

/** Weg von der Diskette bis zum Eintrag. */
export function trail(disks: Disks, id: number): Entry[] {
  for (const e of disks) {
    if (e.id === id) return [e];
    const sub = e.children ? trail(e.children, id) : [];
    if (sub.length) return [e, ...sub];
  }
  return [];
}
export const find = (disks: Disks, id: number): Entry | undefined => trail(disks, id).at(-1);
export const diskOf = (disks: Disks, id: number): Entry | undefined => trail(disks, id)[0];
export const parentOf = (disks: Disks, id: number): Entry | undefined => trail(disks, id).at(-2);

export function patch(disks: Disks, id: number, change: (e: Entry) => Entry | null): Disks {
  return disks.flatMap((e) => {
    if (e.id === id) return change(e) ?? [];
    if (!e.children) return e;
    const children = patch(e.children, id, change);
    return children.length === e.children.length && children.every((c, i) => c === e.children![i])
      ? e
      : { ...e, children };
  });
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
export const child = (dir: Entry | undefined, name: string) =>
  dir?.children?.find((c) => same(c.name, name));
const clone = (e: Entry): Entry => ({
  ...e,
  id: newId(),
  x: undefined,
  y: undefined,
  children: e.children?.map(clone),
});
const add = (disks: Disks, dir: number, e: Entry) =>
  patch(disks, dir, (d) => ({ ...d, children: [...(d.children ?? []), e] }));

/** Ergebnis einer Änderung: neue Disketten oder eine Fehlermeldung im Wortlaut von AmigaDOS. */
export type Change = { disks: Disks; id?: number } | { error: string };
const fail = (error: string): Change => ({ error });

function writable(disks: Disks, dir: number, need = 0): string | null {
  const disk = diskOf(disks, dir);
  if (!disk) return "object not found";
  if (disk.locked) return `Volume ${disk.name} is write protected`;
  if (disk.device !== "RAM" && usedBlocks(disk) + need > DISK_BLOCKS)
    return `Volume ${disk.name} is full`;
  return null;
}
function validName(name: string): string | null {
  if (!name.trim() || name.length > 30 || /[:/]/.test(name)) return "invalid object name";
  return null;
}

export function create(disks: Disks, dir: number, e: Omit<Entry, "id">): Change {
  const bad = validName(e.name) ?? writable(disks, dir, blocks(e as Entry));
  if (bad) return fail(bad);
  if (child(find(disks, dir), e.name)) return fail("object already exists");
  const id = newId();
  return { disks: add(disks, dir, { ...e, id }), id };
}

export function rename(disks: Disks, id: number, name: string): Change {
  const e = find(disks, id);
  if (!e) return fail("object not found");
  const bad = validName(name) ?? writable(disks, id);
  if (bad) return fail(bad);
  const twin =
    child(parentOf(disks, id), name) ??
    (e.kind === "disk" ? disks.find((d) => same(d.name, name)) : undefined);
  if (twin && twin.id !== id) return fail("object already exists");
  return { disks: patch(disks, id, (x) => ({ ...x, name })) };
}

export function remove(disks: Disks, id: number): Change {
  const e = find(disks, id);
  if (!e || e.kind === "disk" || e.kind === "trash") return fail("object not of required type");
  const bad = writable(disks, id);
  return bad && !/full/.test(bad) ? fail(bad) : { disks: patch(disks, id, () => null) };
}

/** Kopiert in einen anderen Ordner; im selben Ordner entsteht „copy of …“. */
export function copy(disks: Disks, id: number, dir: number, as?: string): Change {
  const e = find(disks, id);
  const target = find(disks, dir);
  if (!e || !target || !isDir(target)) return fail("object not found");
  if (trail(disks, dir).some((t) => t.id === id)) return fail("object is in use");
  if (e.kind === "disk" || e.kind === "trash") return fail("object not of required type");
  let name = as ?? e.name;
  if (as === undefined && child(target, name)) {
    name = `copy of ${e.name}`.slice(0, 30);
    for (let n = 2; child(target, name); n++) name = `copy ${n} of ${e.name}`.slice(0, 30);
  }
  const bad = validName(name) ?? writable(disks, dir, blocks(e));
  if (bad) return fail(bad);
  if (child(target, name)) return fail("object already exists");
  const c = { ...clone(e), name };
  return { disks: add(disks, dir, c), id: c.id };
}

/** Auf derselben Diskette wird verschoben, sonst kopiert – wie auf der Workbench. */
export function drop(disks: Disks, id: number, dir: number, at?: { x: number; y: number }): Change {
  const e = find(disks, id);
  if (!e) return fail("object not found");
  if (diskOf(disks, id)?.id !== diskOf(disks, dir)?.id) return copy(disks, id, dir);
  if (parentOf(disks, id)?.id === dir) return { disks: patch(disks, id, (x) => ({ ...x, ...at })) };
  if (e.kind === "disk" || e.kind === "trash") return fail("object not of required type");
  if (trail(disks, dir).some((t) => t.id === id)) return fail("object is in use");
  const bad = writable(disks, dir);
  if (bad && !/full/.test(bad)) return fail(bad);
  if (child(find(disks, dir), e.name)) return fail("object already exists");
  return {
    disks: add(
      patch(disks, id, () => null),
      dir,
      { ...e, x: at?.x, y: at?.y },
    ),
  };
}
