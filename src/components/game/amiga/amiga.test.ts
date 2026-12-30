import { test } from "node:test";
import assert from "node:assert/strict";
import { freshDisks } from "./disks";
import { child, drop, find, isDir, remove, usedBlocks, DISK_BLOCKS, type Entry } from "./fs";
import { PROGRAM_KEYS } from "./keys";
import { runLine, type ShellResult, type ShellState } from "./shell";

const env = { now: new Date(1997, 5, 14, 22, 0, 0), chipFree: 400_000, fastFree: 500_000 };
const at = (): ShellState => {
  const disks = freshDisks();
  return { disks, cwd: disks.find((d) => d.device === "DF0")!.id, fault: 0 };
};
const run = (s: ShellState, ...lines: string[]) =>
  lines.reduce<ShellResult>((r, l) => runLine(l, r, env), { ...s, out: [] });
const all = (e: Entry): Entry[] => [e, ...(e.children ?? []).flatMap(all)];

test("jede Diskette passt auf 880K und jedes Programm ist bekannt", () => {
  for (const d of freshDisks()) {
    if (d.device !== "RAM") assert.ok(usedBlocks(d) <= DISK_BLOCKS, d.name);
    for (const e of all(d))
      if (e.run) assert.ok(PROGRAM_KEYS.includes(e.run), `${e.name}: ${e.run}`);
  }
});

test("cd geht hinein, mit / hinauf und mit : zur Wurzel", () => {
  const s = at();
  assert.deepEqual(run(s, "cd Prefs", "cd").out, ["Workbench1.3:Prefs"]);
  assert.equal(run(s, "cd Prefs", "cd /").cwd, s.cwd);
  assert.equal(run(s, "cd utilities", "cd :").cwd, s.cwd);
  assert.equal(run(s, "cd nirgends").cwd, s.cwd);
});

test("copy, type, rename und delete in der RAM-Disk", () => {
  const s = run(at(), "copy s:Startup-Sequence to ram:test", "cd ram:");
  assert.ok(run(s, "type test").out.length > 1);
  const r = run(s, "rename test as neu");
  assert.ok(child(find(r.disks, r.cwd), "neu"));
  const d = run(r, "delete neu");
  assert.deepEqual(d.out, ["neu  Deleted"]);
  assert.equal(child(find(d.disks, d.cwd), "neu"), undefined);
});

test("schreibgeschützte Disketten bleiben, wie sie sind; why nennt den Grund", () => {
  const s = at();
  const r = run(s, "makedir FastWeb:neu");
  assert.equal(r.disks, s.disks);
  assert.match(run(r, "why").out[0], /write-protected/);
});

test("volle Verzeichnisse und das eigene Verzeichnis löscht delete nicht ungefragt", () => {
  const s = run(at(), "makedir ram:a", "makedir ram:a/b");
  assert.match(run(s, "delete ram:a").out[0], /not empty/);
  assert.match(run(s, "cd ram:a/b", "delete ram:a all").out[0], /in use/);
  assert.match(run(s, "delete ram:a all").out[0], /Deleted/);
});

test("Programme starten beim Namen, Unbekanntes wird abgelehnt", () => {
  assert.equal(run(at(), "clock").run?.program, "clock");
  assert.deepEqual(run(at(), "quatsch").out, ["quatsch: Unknown command"]);
});

test("Ziehen auf eine andere Diskette kopiert, auf derselben verschiebt es", () => {
  const disks = freshDisks();
  const [ram, wb] = [
    disks.find((d) => d.device === "RAM")!,
    disks.find((d) => d.device === "DF0")!,
  ];
  const clock = child(wb, "Clock")!;
  const c = drop(disks, clock.id, ram.id);
  assert.ok(
    "disks" in c && child(find(c.disks, ram.id), "Clock") && child(find(c.disks, wb.id), "Clock"),
  );
  const trash = wb.children!.find((e) => e.kind === "trash")!;
  const m = drop(disks, clock.id, trash.id);
  assert.ok(
    "disks" in m && !child(find(m.disks, wb.id), "Clock") && isDir(find(m.disks, trash.id)!),
  );
  assert.ok("error" in remove(disks, disks.find((d) => d.locked)!.children![0].id));
});
