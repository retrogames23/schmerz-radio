import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NET_HOSTS } from "@/game/netHosts";
import type { StoryFlag } from "@/game/types";
import type { FsNode } from "@/game/filesystemWorag";
import { complete } from "./completion";
import {
  canonicalCommand,
  completableCommands,
  gameDay,
  helpLines,
  MACHINES,
  missingCommand,
  type MachineId,
} from "./machines";
import { inboxLines, mailLines } from "./mail";
import { resolvePath } from "./terminalHelpers";

const none = () => false;
const all = () => true;
const only =
  (...set: StoryFlag[]) =>
  (f: StoryFlag) =>
    set.includes(f);
const ids = Object.keys(MACHINES) as MachineId[];
const text = (lines: { text: string }[]) => lines.map((l) => l.text).join("\n");

/** Programme, die nur auf einem Rechner liegen. */
const OWN: Record<MachineId, string[]> = {
  layard: ["report", "adventure", "blockfall", "trouble"],
  bodo: ["lotti", "forge"],
  mira: [],
};

const files = (node: FsNode, path = ""): [string, string[]][] =>
  node.type === "file"
    ? [[`${path}/${node.name}`, node.content]]
    : node.children.flatMap((c) => files(c, node.name ? `${path}/${node.name}` : path));

const tab = (id: MachineId, input: string, has = none) => {
  const m = MACHINES[id];
  return complete(input, {
    commands: completableCommands(m, has, false),
    root: m.root,
    cwd: m.homePath,
    homePath: m.homePath,
    hostNames: NET_HOSTS.map((h) => h.host),
    hasFlag: has,
  });
};

describe("Rechner sind voneinander getrennt", () => {
  it("jeder Rechner hat unter /home nur seinen eigenen Benutzer", () => {
    for (const id of ids) {
      const home = resolvePath(MACHINES[id].root, "/home", [], [])!.node;
      assert.deepEqual(
        home.type === "dir" && home.children.map((c) => c.name),
        [id],
      );
    }
  });

  it("keine persönliche Datei liegt auf zwei Rechnern", () => {
    const seen = new Map<string, string>();
    for (const id of ids)
      for (const [path, content] of files(MACHINES[id].root)) {
        // Gleiche Systemdateien sind in Ordnung, Persönliches nicht.
        if (!/^\/(home|system|tmp|var)\//.test(path) || content.length < 3) continue;
        const key = content.join("\n");
        assert.equal(seen.get(key), undefined, `${id}:${path} liegt auch bei ${seen.get(key)}`);
        seen.set(key, `${id}:${path}`);
      }
  });

  it("fremde Programme gibt es nicht: Befehl, Hilfe und Tab", () => {
    for (const id of ids)
      for (const other of ids.filter((o) => o !== id))
        for (const program of OWN[other]) {
          const m = MACHINES[id];
          assert.match(missingCommand(m, program, all, false) ?? "", /nicht gefunden/);
          assert.ok(!text(helpLines(m, all, false)).includes(program), `${id}: Hilfe ${program}`);
          assert.ok(
            !completableCommands(m, all, false).some((c) => c.includes(program)),
            `${id}: Tab ${program}`,
          );
        }
  });

  it("eigene Programme laufen, auch über ihren Dateinamen", () => {
    for (const id of ids)
      for (const program of OWN[id])
        assert.equal(missingCommand(MACHINES[id], program, all, false), null);
    assert.equal(canonicalCommand("./adventure.bin"), "adventure");
    assert.equal(canonicalCommand("constructor"), "constructor");
  });

  it("Bodo und Mira zeigen nie Layards Post", () => {
    const layard = MACHINES.layard.mailbox!;
    assert.match(text(inboxLines(layard, only("port2611Locked"))), /POSTFACH NICHT VERFÜGBAR/);
    const bodo = text([
      ...inboxLines(MACHINES.bodo.mailbox!, all),
      ...MACHINES.bodo.mailbox!.mails.flatMap((m) => m.lines),
    ]);
    assert.doesNotMatch(bodo, /Worag|Insa|Stegmann|Rechercheauftrag|Code/);
    for (const command of ["inbox", "read", "sysupdate", "maint"])
      assert.match(missingCommand(MACHINES.mira, command, all, false) ?? "", /nicht gefunden/);
  });

  it("Benutzerauskünfte nennen den Benutzer des Rechners", () => {
    for (const id of ids) assert.ok(MACHINES[id].identity.includes(`(${MACHINES[id].user})`));
    assert.doesNotMatch(MACHINES.bodo.sudo + MACHINES.mira.sudo, /layard/);
  });
});

describe("Layards Postfach", () => {
  const box = MACHINES.layard.mailbox!;
  it("zeigt Nachrichten erst, wenn es sie gibt", () => {
    assert.match(text(inboxLines(box, none)), /POSTEINGANG \(7\)/);
    assert.match(text(mailLines(box, "003", none)), /existiert nicht/);
    assert.match(text(mailLines(box, "3", only("calledForCode"))), /Acht Ziffern/);
    assert.match(text(mailLines(box, "999", none)), /existiert nicht/);
  });
  it("ist nach der Umschaltung gesperrt", () => {
    assert.match(
      text(mailLines(box, "003", only("calledForCode", "port2611Locked"))),
      /POSTFACH NICHT VERFÜGBAR/,
    );
  });
  it("ist mit dem Auftrag am Freitag wieder offen", () => {
    const has = only("port2611Locked", "act2MailReceived");
    assert.match(text(inboxLines(box, has)), /Rechercheauftrag 28\/1194/);
  });
});

describe("Netz und Datum", () => {
  it("nennt verborgene Hosts erst, wenn Layard von ihnen weiß", () => {
    const shown = (has: Parameters<typeof gameDay>[0]) =>
      NET_HOSTS.filter((h) => !h.when || h.when(has)).map((h) => h.host);
    assert.ok(!shown(none).includes("mira.zks"));
    assert.ok(!shown(none).includes("chat.globalfuture.net"));
    assert.ok(shown(all).includes("mira.zks"));
  });
  it("zählt die Tage mit der Geschichte", () => {
    assert.match(gameDay(none).date, /Don 06/);
    assert.match(gameDay(only("act2Started")).date, /Fre 07/);
    assert.match(gameDay(only("act2Started", "act3Started")).date, /Sam 08/);
  });
});

describe("Pfade und Telnet", () => {
  it("löst Pfade auf", () => {
    const { root, homePath } = MACHINES.layard;
    const at = (p: string) => resolvePath(root, p, homePath, homePath)?.parts.join("/");
    assert.equal(at(""), "home/layard");
    assert.equal(at("/home"), "home");
    assert.equal(at("../.."), "");
    assert.equal(at("~/tagebuch"), "home/layard/tagebuch");
    assert.equal(at("tagebuch/../presse"), "home/layard/presse");
    assert.equal(at("/home/bodo"), undefined);
  });
  it("Tab ergänzt Befehle, Pfade und Hosts", () => {
    assert.equal(tab("layard", "adv").newInput, "adventure ");
    assert.equal(tab("layard", "cd /home/lay").newInput, "cd /home/layard/");
    assert.equal(tab("bodo", "cat lot").newInput, "cat lotti.txt ");
    assert.equal(tab("mira", "telnet leit").newInput, "telnet leitstelle.e67 ");
  });
  it("in einer Sitzung laufen nur Datei- und Auskunftsbefehle", () => {
    const { bodo } = MACHINES;
    assert.equal(missingCommand(bodo, "ls", none, true), null);
    for (const c of ["lotti", "maint", "sysupdate", "inbox", "telnet"]) {
      assert.match(missingCommand(bodo, c, none, true) ?? "", /nicht verfügbar/);
      assert.ok(!text(helpLines(bodo, all, true)).includes(c));
    }
  });
  it("jeder Telnet-Name eines Profils steht im Netz", () => {
    for (const id of ids) {
      const host = MACHINES[id].telnet?.host;
      if (host) assert.ok(NET_HOSTS.some((h) => h.host === host && h.password));
    }
  });
});
