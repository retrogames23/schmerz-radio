import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { FsNode } from "@/game/filesystemWorag";
import { inTunnel, NET_HOSTS } from "@/game/netHosts";
import type { StoryFlag } from "@/game/types";
import { MACHINES } from "./machines";

type Has = (f: StoryFlag) => boolean;
const none: Has = () => false;
const all: Has = () => true;
const only =
  (...set: StoryFlag[]): Has =>
  (f) =>
    set.includes(f);

const host = (name: string) => {
  const h = NET_HOSTS.find((x) => x.host === name);
  assert.ok(h, name);
  return h;
};
const read = (name: string, file: string, has: Has) => {
  const h = host(name);
  const lines = { ...h.files, ...h.dynamicFiles?.(has) }[file];
  assert.ok(lines, `${name}:${file}`);
  return lines.join("\n");
};
const walk = (n: FsNode, has: Has): string[] =>
  n.type === "file" ? [...n.content, ...(n.intro?.(has) ?? [])] : n.children.flatMap((c) => walk(c, has));
const node = (n: FsNode, name: string): FsNode | undefined =>
  n.name === name ? n : n.type === "dir" ? n.children.map((c) => node(c, name)).find(Boolean) : undefined;
const local = (id: keyof typeof MACHINES, file: string, has: Has) =>
  walk(node(MACHINES[id].root, file)!, has).join("\n");

const everything = (has: Has) =>
  [
    ...Object.values(MACHINES).flatMap((m) => walk(m.root, has)),
    ...NET_HOSTS.flatMap((h) => [
      ...(h.motd ?? []),
      ...Object.values({ ...h.files, ...h.dynamicFiles?.(has) }).flat(),
    ]),
  ].join("\n");

describe("Inhalte der Rechner passen zur Welt", () => {
  it("kein Rest der alten Geschichte", () => {
    for (const has of [none, all])
      assert.doesNotMatch(
        everything(has),
        /Pain-Channel|MealNet|MHz|104\.6|Insas Vater|carrier-fall|extra-akte|wand antwortet|Philippes Schreien|leitstelle-tools\/trace/,
      );
  });
  it("niemand in Miras Dateien erwähnt das Schmerz-Radio", () => {
    assert.doesNotMatch(walk(MACHINES.mira.root, all).join("\n"), /104,6|schmerz-radio/i);
  });
  it("die Leitstelle überwacht keinen Anschluss", () => {
    assert.doesNotMatch(local("layard", "auth.log", all), /leitstelle/);
    assert.doesNotMatch(local("layard", "1996-12-24.txt", all), /Insa|Sie wusste/);
  });
  it("Helka erwähnt Layards Besuch erst danach", () => {
    assert.doesNotMatch(read("helka.e67", "tagebuch_kurz.txt", none), /2611/);
    assert.match(read("helka.e67", "tagebuch_kurz.txt", only("metHelka")), /2611/);
  });
});

describe("Miras Zugang endet am Gateway", () => {
  it("jeder Rechner im Haus liegt im Tunnel, E71 nicht", () => {
    for (const h of NET_HOSTS) assert.equal(inTunnel(h), !h.ip.startsWith("10.71."), h.host);
    for (const h of NET_HOSTS) if (h.tunnelOnly) assert.ok(inTunnel(h), h.host);
  });
  it("aus E71 ist nichts zu lesen", () => {
    for (const h of NET_HOSTS.filter((x) => !inTunnel(x) && !x.chatRoom)) {
      assert.equal(h.password, null);
      assert.equal(h.files ?? h.dynamicFiles, undefined);
    }
  });
  it("nur aus dem Wartungsnetz Erreichbares hat Inhalt oder nimmt ab", () => {
    for (const h of NET_HOSTS.filter((x) => x.tunnelOnly)) {
      assert.equal(h.password, null);
      assert.ok(h.reply || Object.keys({ ...h.files, ...h.dynamicFiles?.(none) }).length, h.host);
    }
  });
});

describe("Dateien wachsen mit der Geschichte", () => {
  it("das Siegel an 4603 steht nie im Verzeichnis", () => {
    for (const has of [none, all]) {
      const list = read("hausverwaltung.e67", "siegelverzeichnis.txt", has);
      assert.doesNotMatch(list, /4603/);
      assert.match(list, /Korridor 46: kein Eintrag/);
    }
    assert.match(read("hausverwaltung.e67", "siegelverzeichnis.txt", all), /2615/);
    assert.doesNotMatch(read("hausverwaltung.e67", "siegelverzeichnis.txt", none), /2615/);
  });
  it("jede Person schreibt nach einem Gespräch weiter", () => {
    const grows: [string, string, StoryFlag][] = [
      ["leitstelle.e67", "vermerke_2611.txt", "insaAct2BriefingDone"],
      ["helka.e67", "wortliste.txt", "helkaToldMan"],
      ["abschnitt.e67", "ruecklauf.txt", "mikaelRejectedProtocol"],
      ["kantine.e67", "vermerke_3603.txt", "duelEndgameWon"],
      ["kantine.e67", "vermerke_3603.txt", "duelEndgameLost"],
      ["mira.zks", "logbuch.txt", "readMiraPapa"],
    ];
    for (const [h, f, flag] of grows)
      assert.ok(read(h, f, only(flag)).length > read(h, f, none).length, `${h}:${f}`);
    for (const [file, flag] of [
      ["notiz_freitag.txt", "philippeAct2Greeted"],
      ["notiz_freitag_abend.txt", "gotWarnbrief"],
      ["notiz_samstag.txt", "act3TalkedPhilippe"],
    ] as [string, StoryFlag][]) {
      assert.ok(!(file in host("philippe.e67").dynamicFiles!(none)));
      assert.ok(file in host("philippe.e67").dynamicFiles!(only(flag)));
    }
    assert.match(local("bodo", "b3_bestand.txt", only("bodoBackAfterB3")), /vierzehn minuten/);
    assert.match(local("mira", "tag_der_stille.md", only("act3QuietDone")), /version 8/);
    assert.doesNotMatch(local("mira", "tag_der_stille.md", none), /version 8/);
  });
  it("Miras Logbuch ist auf beiden Wegen dasselbe", () => {
    for (const has of [none, all])
      assert.ok(local("mira", "logbuch.txt", has).endsWith(read("mira.zks", "logbuch.txt", has)));
  });
});
