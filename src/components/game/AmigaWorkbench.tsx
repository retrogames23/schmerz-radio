import { useT } from "@/i18n";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useGame } from "@/game/GameContext";
import { gameDay } from "@/game/terminal/machines";
import { useMusic } from "@/audio/MusicPlayer";
import { useBackToClose } from "@/hooks/useBackButton";
import { setExternalGameAudio } from "@/audio/externalGameAudio";
import "./amiga/amiga.css";
import type { Amiga, Menu, Request } from "./amiga/api";
import { freshDisks } from "./amiga/disks";
import { Boing, Boot } from "./amiga/Extras";
import { FastWebBrowser } from "./amiga/FastWeb";
import {
  blocks,
  copy,
  create,
  diskOf,
  drop,
  find,
  isDir,
  parentOf,
  patch,
  remove,
  rename,
  trail,
  usedBlocks,
  DISK_BLOCKS,
  type Change,
  type Disks,
  type Entry,
} from "./amiga/fs";
import { Icon, iconSize } from "./amiga/icons";
import { amigaNow, css, loadPrefs, pointerCss, DEFAULT_PREFS } from "./amiga/prefs";
import { PROGRAMS } from "./amiga/programs";
import { AmigaScreen, AmigaWindow, toLocal, type Box, type Scale } from "./amiga/ui";

/**
 * Amiga im Gemeinschaftsraum E71 (Tür 1530): eine Workbench 1.3, passend zu
 * Detlefs Erklärung, zum Diskettenregal und zum gemalten Bildschirm.
 * FastWeb, Spiele und Demos laufen auf eigenen Schirmen.
 */
const TYCOON_URL = "https://homecomputer-tycoon.lovable.app";
const SAMENLAND_URL = "https://samenland.app/";

type ScreenId = "wb" | "fastweb" | "tycoon" | "samenland" | "boing";
const SCREENS: Record<Exclude<ScreenId, "wb">, string> = {
  fastweb: "FastWeb v0.9",
  tycoon: "Homecomputer Tycoon",
  samenland: "Samenland",
  boing: "Boing",
};
const isScreen = (p: string): p is Exclude<ScreenId, "wb"> => p in SCREENS;

interface Win {
  id: number;
  box: Box;
  dir?: number;
  cols?: number;
  program?: string;
  entry?: Entry;
  arg?: string;
  title?: string;
  menus?: Menu[];
}
let winId = 0;
const CHIP = 401_000,
  FAST = 512_000;
const vars = (colors: number[][]) =>
  Object.fromEntries(colors.map((c, i) => [`--c${i}`, css(c)])) as CSSProperties;
const BUSY = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='32' height='40' viewBox='0 0 16 20' shape-rendering='crispEdges'><path d='M3 2h4v-2h4v2h3v3h2v9h-2v3h-3v2h-5v-2h-4v-3h-2v-8h2z' fill='#d22'/><path d='M4 4h4v2h-1v2h-1v2h2v2h-5v-2h1v-2h1v-2h-1zM10 8h4v2h-1v1h-1v1h2v2h-5v-2h1v-1h1v-1h-1z' fill='#fee'/></svg>")}") 4 4, wait`;

export function AmigaWorkbench() {
  const { amigaWorkbenchOpen, closeAmigaWorkbench } = useGame();
  // Der Rechner bleibt an, solange das Spiel läuft: Fenster und Disketten überleben das Weggehen.
  const [used, setUsed] = useState(false);
  useEffect(() => {
    if (amigaWorkbenchOpen) setUsed(true);
  }, [amigaWorkbenchOpen]);
  if (!used && !amigaWorkbenchOpen) return null;
  return <Machine visible={amigaWorkbenchOpen} onLeave={closeAmigaWorkbench} />;
}

function Machine({ visible, onLeave }: { visible: boolean; onLeave: () => void }) {
  useBackToClose(onLeave, visible);
  const t = useT();
  const { flags } = useGame();
  const today = gameDay((f) => flags.has(f));
  const [disks, setDisks] = useState<Disks>(freshDisks);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  useEffect(() => setPrefs(loadPrefs()), []);
  const [wins, setWins] = useState<Win[]>([]);
  /** Stapel der Fenster, vorderstes zuletzt. */
  const [order, setOrder] = useState<number[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [screens, setScreens] = useState<ScreenId[]>(["wb"]);
  const [pulled, setPulled] = useState<Partial<Record<ScreenId, number>>>({});
  const [sel, setSel] = useState<number[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [lastError, setLastError] = useState("");
  const [req, setReq] = useState<(Request & { done: (v: string | null) => void }) | null>(null);
  const [menu, setMenu] = useState<{ open: string | null; sticky: boolean } | null>(null);
  const [state, setState] = useState<"on" | "boot">("on");
  const [busy, setBusy] = useState(0);
  const [clockPtr, setClockPtr] = useState(false);
  const [size, setSize] = useState({ w: 640, h: 400 });
  const glass = useRef<HTMLDivElement>(null);
  const music = useMusic();

  useLayoutEffect(() => {
    if (!visible || !glass.current) return;
    const el = glass.current;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [visible]);

  // 640 × 200 Bildpunkte, so groß wie sie in ganzen Schritten passen.
  const s = Math.max(1, Math.floor(Math.min(size.w / 600, size.h / 330)));
  const scale: Scale = useMemo(
    () => ({ x: s, y: prefs.interlace && s > 1 ? s / 2 : s }),
    [s, prefs.interlace],
  );
  const area = { w: Math.floor(size.w / scale.x), h: Math.floor(size.h / scale.y) };
  const cw = prefs.text === 60 ? 10 : 8;

  const external = screens.includes("tycoon") || screens.includes("samenland");
  const gameSound = visible && external;
  useEffect(() => {
    if (!gameSound) return;
    music.pause();
    setExternalGameAudio(true);
    return () => {
      setExternalGameAudio(false);
      music.resume();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameSound]);
  // Beim Weggehen enden die Spiele, sonst spielt ihr Ton im Zimmer weiter.
  useEffect(() => {
    if (!visible) setScreens((l) => l.filter((x) => x === "wb" || x === "fastweb"));
    if (!visible) window.speechSynthesis?.cancel();
  }, [visible]);

  const drive = useCallback((ms = 450) => {
    setBusy((n) => n + 1);
    setTimeout(() => setBusy((n) => n - 1), ms);
  }, []);
  const ask = useCallback(
    (r: Request) =>
      new Promise<string | null>((done) =>
        setReq((old) => {
          old?.done(null);
          return { ...r, done };
        }),
      ),
    [],
  );
  const answer = (v: string | null) => {
    req?.done(v);
    setReq(null);
  };
  const say = useCallback((t: string) => setNote(t), []);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 4000);
    return () => clearTimeout(t);
  }, [note]);

  const complain = (error: string) => {
    setLastError(error);
    const disk = /^Volume/.test(error);
    void ask({
      lines: disk ? error.replace(/ is /, "\nis ").split("\n") : ["Error:", error],
      no: disk ? "Cancel" : "OK",
    });
  };
  const apply = (c: Change) => {
    if ("error" in c) {
      complain(c.error);
      return false;
    }
    setDisks(c.disks);
    drive();
    return true;
  };

  const memory = Math.max(
    0,
    CHIP +
      FAST -
      wins.reduce((n, w) => n + (w.dir ? 18_400 : 41_200), 0) -
      (screens.length - 1) * 88_000 -
      (disks[0] ? blocks(disks[0]) * 512 : 0),
  );
  const place = (w: number, h: number): Box => {
    const i = wins.length % 6;
    const bw = Math.min(w + (w > 300 ? (cw - 8) * 20 : 0), area.w - 4),
      bh = Math.min(h, area.h - 24);
    return {
      x: Math.max(0, Math.min(8 + i * 34, area.w - bw)),
      y: Math.max(20, Math.min(26 + i * 24, area.h - bh)),
      w: bw,
      h: bh,
    };
  };
  const front = (id: number) => {
    setOrder((o) => [...o.filter((x) => x !== id), id]);
    setActive(id);
  };
  const show = (w: Omit<Win, "id">) => {
    if (memory < 45_000) {
      complain("Not enough memory. Close a window first.");
      return;
    }
    const id = ++winId;
    setWins((l) => [...l, { ...w, id }]);
    front(id);
  };
  const close = (id: number) => {
    setWins((l) => l.filter((w) => w.id !== id));
    setOrder((o) => {
      const rest = o.filter((x) => x !== id);
      setActive((a) => (a === id ? (rest.at(-1) ?? null) : a));
      return rest;
    });
  };
  const openDir = (e: Entry) => {
    const there = wins.find((w) => w.dir === e.id);
    if (there) {
      front(there.id);
      return;
    }
    drive();
    const box = place(e.kind === "disk" ? 430 : 380, e.kind === "disk" ? 280 : 210);
    show({ dir: e.id, box, cols: box.w - (e.kind === "disk" ? 46 : 30) });
  };
  const toScreen = (id: ScreenId) => setScreens((l) => [...l.filter((x) => x !== id), id]);
  const open = (program: string, entry?: Entry, arg?: string) => {
    if (program === "fastweb" && prefs.baud !== 2400) {
      void ask({
        lines: [
          "FastWeb: NO CARRIER",
          "",
          `serial.device: ${prefs.baud} baud`,
          "Modem answers at 2400 only.",
        ],
        yes: "Use 2400",
        no: "Cancel",
      }).then((a) => {
        if (a === null) return;
        setPrefs((p) => ({ ...p, baud: 2400 }));
        setPulled((p) => ({ ...p, fastweb: 0 }));
        toScreen("fastweb");
      });
      return;
    }
    if (isScreen(program)) {
      drive(900);
      setPulled((p) => ({ ...p, [program]: 0 }));
      toScreen(program);
      return;
    }
    if (program === "clockptr") {
      setClockPtr((c) => !c);
      return;
    }
    if (program === "printer") {
      void ask({
        lines: [
          "Printer Trouble:",
          "Check printer and",
          "cabling",
          "",
          `${prefs.printer} / ${prefs.port}`,
        ],
        yes: "Resume",
        no: "Cancel",
      });
      return;
    }
    if (program === "fastmem" || program === "nofastmem" || program === "fixfonts") {
      drive(900);
      say(
        program === "fixfonts"
          ? "FixFonts: 7 fonts, 21 sizes ok"
          : program === "fastmem"
            ? "FastMemFirst installed"
            : "NoFastMem: chip memory only",
      );
      return;
    }
    const p = PROGRAMS[program];
    if (!p) return;
    const single =
      ["prefs", "pointer", "serial", "printerprefs"].includes(program) &&
      wins.find((w) => w.program === program);
    if (single) {
      front(single.id);
      return;
    }
    drive();
    show({ program, entry, arg, title: p.title, box: place(p.w, p.h) });
  };
  const openEntry = (e: Entry) => {
    if (isDir(e)) openDir(e);
    else if (e.kind === "tool" && e.run) open(e.run);
    else if (e.run) open(e.run, e);
    else {
      drive();
      void ask({
        lines: [
          "Unable to open your tool",
          `'${e.tool ?? "unknown"}'`,
          ...(e.comment ? ["", e.comment] : []),
        ],
        no: "Cancel",
      });
    }
  };

  const reset = useCallback(() => {
    setWins([]);
    setOrder([]);
    setActive(null);
    setSel([]);
    setScreens(["wb"]);
    setPulled({});
    setMenu(null);
    setNote(null);
    setClockPtr(false);
    setReq((r) => {
      r?.done(null);
      return null;
    });
    setDisks(freshDisks());
    setPrefs(loadPrefs());
    setState("boot");
  }, []);
  // Strg + linke Amiga + rechte Amiga; auf heutigen Tastaturen Alt oder Windows/Befehl.
  useEffect(() => {
    if (!visible) return;
    const held = new Set<string>();
    const down = (e: KeyboardEvent) => {
      held.add(e.code);
      if (
        (held.has("ControlLeft") || held.has("ControlRight")) &&
        (held.has("AltLeft") || held.has("MetaLeft")) &&
        (held.has("AltRight") || held.has("MetaRight"))
      ) {
        e.preventDefault();
        held.clear();
        reset();
      }
    };
    const up = (e: KeyboardEvent) => void held.delete(e.code);
    const blur = () => held.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [visible, reset]);

  const amiga: Amiga = {
    disks,
    setDisks,
    apply,
    prefs,
    setPrefs,
    now: () =>
      amigaNow(Number(today.date.slice(4, 6)), Number(today.time.slice(0, 2)), prefs.clock),
    free: { chip: Math.min(CHIP, memory), fast: Math.max(0, memory - CHIP) },
    scale,
    open,
    say,
    ask,
    drive,
  };

  // ── Menüs ──────────────────────────────────────────────────
  const picked = sel.map((id) => find(disks, id)).filter((e): e is Entry => !!e);
  const one = picked.length === 1 ? picked[0] : undefined;
  const plain = picked.length > 0 && picked.every((e) => e.kind !== "disk" && e.kind !== "trash");
  const chain = (ids: Entry[], f: (d: Disks, e: Entry) => Change) => {
    let d = disks;
    for (const e of ids) {
      const c = f(d, e);
      if ("error" in c) {
        if (d !== disks) setDisks(d);
        complain(c.error);
        return;
      }
      d = c.disks;
    }
    setDisks(d);
    drive();
  };
  const here = wins.find((w) => w.id === active)?.dir;
  const cleanUp = () => {
    const tidy = (e: Entry): Entry => ({ ...e, x: undefined, y: undefined });
    setDisks(
      here
        ? patch(disks, here, (d) => ({ ...d, children: d.children?.map(tidy) }))
        : disks.map(tidy),
    );
  };
  const wbMenus: Menu[] = [
    {
      title: "Workbench",
      items: [
        { label: "Open", off: !picked.length, run: () => picked.forEach(openEntry) },
        { label: "Close", off: !here, run: () => active !== null && close(active) },
        {
          label: "Duplicate",
          off: !plain,
          run: () => chain(picked, (d, e) => copy(d, e.id, parentOf(d, e.id)!.id)),
        },
        {
          label: "Rename",
          off: !one || one.kind === "trash",
          run: () =>
            one &&
            void ask({ lines: ["Rename"], input: one.name, yes: "OK", no: "Cancel" }).then((n) => {
              if (n) setDisksSafe((d) => rename(d, one.id, n));
            }),
        },
        { label: "Info", off: !one, run: () => one && open("info", one) },
        {
          label: "Discard",
          off: !plain,
          run: () =>
            void ask({
              lines: ["Warning: you cannot", "get back what you", "discard."],
              yes: "ok to discard",
              no: "forget it!",
            }).then((a) => {
              if (a !== null)
                setDisksSafe((d) =>
                  picked.reduce<Change>((c, e) => ("error" in c ? c : remove(c.disks, e.id)), {
                    disks: d,
                  }),
                );
              setSel([]);
            }),
        },
      ],
    },
    {
      title: "Disk",
      items: [
        {
          label: "Empty Trash",
          off: one?.kind !== "trash" || !one.children?.length,
          run: () =>
            one &&
            (diskOf(disks, one.id)?.locked
              ? complain(`Volume ${diskOf(disks, one.id)!.name} is write protected`)
              : (setDisks(patch(disks, one.id, (t) => ({ ...t, children: [] }))), drive())),
        },
        {
          label: "Initialize",
          off: one?.kind !== "disk",
          run: () =>
            one &&
            (one.device === "RAM"
              ? complain("object not of required type")
              : one.locked
                ? complain(`Volume ${one.name} is write protected`)
                : open("format")),
        },
      ],
    },
    {
      title: "Special",
      items: [
        { label: "Clean Up", run: cleanUp },
        {
          label: "New Drawer",
          off: !here,
          run: () =>
            here &&
            apply(
              create(disks, here, {
                name: freeName(find(disks, here)),
                kind: "drawer",
                size: 0,
                children: [],
              }),
            ),
        },
        { label: "Last Error", run: () => say(lastError || "No error") },
        { label: "Redraw", run: () => drive(200) },
        { label: "Version", run: () => say("Kickstart version 34.5. Workbench version 34.20") },
      ],
    },
  ];
  // Rückfragen dauern; danach zählt der neueste Stand der Disketten.
  const latest = useRef(disks);
  useEffect(() => {
    latest.current = disks;
  });
  function setDisksSafe(f: (d: Disks) => Change) {
    apply(f(latest.current));
  }

  const progMenus = wins.find((w) => w.id === active)?.menus;
  const menus = progMenus?.length ? progMenus : wbMenus;
  const pressed = useRef(0);
  const runItem = (i: Menu["items"][number]) => {
    setMenu(null);
    if (!i.off) i.run?.();
  };
  const strip = menu && !req && (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "var(--c1)",
        height: 20,
        color: "var(--c0)",
      }}
      role="menubar"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {menus.map((m, i) => {
        const x = menus.slice(0, i).reduce((n, o) => n + (o.title.length + 2) * cw + 8, 4);
        const on = menu.open === m.title;
        const width = (Math.max(...m.items.map((it) => it.label.length)) + 3) * cw + 16;
        return (
          <div key={m.title}>
            <button
              type="button"
              className="am-menu"
              data-on={on}
              style={{ left: x }}
              aria-expanded={on}
              onPointerEnter={() => setMenu((o) => o && { ...o, open: m.title })}
              onClick={() => setMenu({ open: m.title, sticky: true })}
            >
              {m.title}
            </button>
            {on && (
              <div
                role="menu"
                style={{
                  position: "absolute",
                  left: Math.max(0, Math.min(x, area.w - width)),
                  top: 20,
                  width,
                  background: "var(--c1)",
                  border: "2px solid var(--c0)",
                  borderTop: 0,
                }}
              >
                {m.items.map((it) => (
                  <Item key={it.label} item={it} onRun={() => runItem(it)} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  // ── Icons ──────────────────────────────────────────────────
  const lastTap = useRef({ id: 0, at: 0 });
  const [carry, setCarry] = useState<{
    dx: number;
    dy: number;
    items: { e: Entry; x: number; y: number; w: number }[];
  } | null>(null);
  const tap = (e: Entry, touch: boolean, shift: boolean) => {
    const now = Date.now();
    const twice = lastTap.current.id === e.id && now - lastTap.current.at <= prefs.doubleClick;
    lastTap.current = { id: twice ? 0 : e.id, at: now };
    if (shift) {
      setSel((l) => (l.includes(e.id) ? l.filter((x) => x !== e.id) : [...l, e.id]));
      return;
    }
    setSel([e.id]);
    if (twice || touch) openEntry(e);
  };
  const letGo = (
    e: Entry,
    x: number,
    y: number,
    at: { x: number; y: number },
    dx: number,
    dy: number,
  ) => {
    setCarry(null);
    const under = document
      .elementsFromPoint(x, y)
      .find(
        (n) =>
          n instanceof HTMLElement &&
          n.dataset.drop !== undefined &&
          !sel.includes(+n.dataset.drop),
      ) as HTMLElement | undefined;
    const target = under?.dataset.drop ? find(disks, +under.dataset.drop) : undefined;
    if (e.kind === "disk") {
      if (!under || under.dataset.drop === "desk")
        setDisks(
          patch(disks, e.id, (d) => ({
            ...d,
            x: Math.max(0, at.x + dx),
            y: Math.max(22, at.y + dy),
          })),
        );
      else if (target) complain("object not of required type");
      return;
    }
    if (!target) return;
    const moving = picked.some((p) => p.id === e.id) ? picked : [e];
    chain(moving, (d, m) => {
      const home = parentOf(d, m.id)?.id === target.id;
      const el = document.querySelector<HTMLElement>(`[data-icon="${m.id}"]`);
      return drop(
        d,
        m.id,
        target.id,
        home && el
          ? { x: Math.max(0, el.offsetLeft + dx), y: Math.max(0, el.offsetTop + dy) }
          : undefined,
      );
    });
  };
  const icon = (e: Entry, x: number, y: number, w: number) => (
    <DeskIcon
      key={e.id}
      entry={e}
      x={x}
      y={y}
      w={w}
      selected={sel.includes(e.id)}
      open={wins.some((v) => v.dir === e.id)}
      onDown={() => setSel((l) => (l.includes(e.id) ? l : [e.id]))}
      onTap={(touch, shift) => tap(e, touch, shift)}
      onOpen={() => openEntry(e)}
      onCarry={(d) =>
        setCarry(
          (c) =>
            d && {
              ...d,
              items:
                c?.items ??
                (picked.some((p) => p.id === e.id) ? picked : [e]).flatMap((p) => {
                  const at = onStage(p.id);
                  return at ? [{ e: p, ...at }] : [];
                }),
            },
        )
      }
      onDrop={(px, py, dx, dy) => letGo(e, px, py, { x, y }, dx, dy)}
    />
  );

  const deskW = 13 * cw + 8;
  const perCol = Math.max(1, Math.floor((area.h - 24) / 60));
  const cursor =
    busy > 0 ? BUSY : clockPtr ? clockCursor(amiga.now()) : pointerCss(prefs, s, s * 2);
  const [, minute] = useState(0);
  useEffect(() => {
    if (!clockPtr) return;
    const t = setInterval(() => minute((n) => n + 1), 10_000);
    return () => clearInterval(t);
  }, [clockPtr]);

  const chrome = (id: ScreenId) => ({
    z: screens.indexOf(id) + 1,
    y: Math.min(pulled[id] ?? 0, size.h - 20),
    size,
    onY: (y: number) => setPulled((p) => ({ ...p, [id]: y })),
    onBack: () => setScreens((l) => [id, ...l.filter((x) => x !== id)]),
    onFront: () => toScreen(id),
  });
  const other = { x: 1, y: 1 };

  if (!visible) return null;
  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-[#c9bfa6] p-2 pb-0 shadow-[inset_0_0_40px_rgba(60,45,20,.45)] sm:p-3 sm:pb-0">
      <div
        ref={glass}
        className="relative min-h-0 flex-1 overflow-hidden rounded-md bg-black shadow-[0_0_0_3px_#6d6450,0_0_0_5px_#a89e84]"
        onContextMenu={(e) => e.preventDefault()}
      >
        {screens.includes("wb") && (
          <AmigaScreen
            {...chrome("wb")}
            scale={scale}
            cursor={cursor}
            vars={{ ...vars(prefs.colors), fontSize: cw * 2, lineHeight: `${cw * 2}px` }}
            title={
              note ??
              (active !== null && progMenus
                ? "Workbench Screen"
                : `Workbench release 1.3.  ${memory} free memory`)
            }
            onMenu={() => {
              if (state === "on" && !req) {
                pressed.current = Date.now();
                setMenu({ open: null, sticky: false });
              }
            }}
            onTap={() => setMenu((m) => (m ? null : { open: menus[0].title, sticky: true }))}
            menus={strip}
          >
            {carry?.items.map(({ e, x, y, w }) => (
              <div
                key={e.id}
                style={{
                  position: "absolute",
                  left: x + carry.dx,
                  top: y + carry.dy,
                  width: w,
                  zIndex: 9500,
                  pointerEvents: "none",
                }}
              >
                <Icon name={e.icon} kind={e.kind} selected />
                <div className="am-label">{e.name}</div>
              </div>
            ))}
            <div
              data-drop="desk"
              style={{
                flex: 1,
                position: "relative",
                transform: `translate(${prefs.shiftX}px,${prefs.shiftY}px)`,
              }}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                if (menu) setMenu(null);
                if (e.target === e.currentTarget) {
                  setSel([]);
                  setActive(null);
                }
              }}
            >
              {disks.map((d, i) =>
                icon(
                  d,
                  d.x ?? area.w - deskW * (Math.floor(i / perCol) + 1),
                  d.y ?? 6 + (i % perCol) * 60,
                  deskW,
                ),
              )}
            </div>
            {wins.map((w) => {
              const dir = w.dir ? find(disks, w.dir) : undefined;
              if (w.dir && !dir) return null;
              const prog = w.program ? PROGRAMS[w.program] : undefined;
              const View = prog?.view;
              return (
                <AmigaWindow
                  key={w.id}
                  title={dir ? dir.name : (w.title ?? "")}
                  box={fit(w.box, area)}
                  area={area}
                  z={10 + order.indexOf(w.id)}
                  active={active === w.id}
                  resizable={!!dir || prog?.resizable}
                  scroll={!!dir}
                  dropId={dir?.id}
                  gauge={
                    dir?.kind === "disk"
                      ? dir.device === "RAM"
                        ? 1
                        : usedBlocks(dir) / DISK_BLOCKS
                      : undefined
                  }
                  onBox={(box) => setWins((l) => l.map((x) => (x.id === w.id ? { ...x, box } : x)))}
                  onActivate={() => {
                    setActive(w.id);
                    if (menu) setMenu(null);
                  }}
                  onClose={() => close(w.id)}
                  onBack={() => setOrder((o) => [w.id, ...o.filter((x) => x !== w.id)])}
                  onFront={() => front(w.id)}
                >
                  {dir ? (
                    <Folder
                      dir={dir}
                      width={w.cols ?? 360}
                      cw={cw}
                      hideCli={!prefs.cli}
                      icon={icon}
                      onEmpty={() => setSel([])}
                    />
                  ) : (
                    View && (
                      <ProgramHost
                        win={w}
                        amiga={amiga}
                        active={active === w.id}
                        view={View}
                        setWins={setWins}
                        onClose={close}
                      />
                    )
                  )}
                </AmigaWindow>
              );
            })}
            {req && <Requester key={req.lines.join()} req={req} onAnswer={answer} />}
          </AmigaScreen>
        )}
        {screens
          .filter((x) => x !== "wb")
          .map((id) => (
            <AmigaScreen
              key={id}
              {...chrome(id)}
              scale={other}
              vars={vars(DEFAULT_PREFS.colors)}
              cursor={busy > 0 ? BUSY : pointerCss(prefs, 1, 2)}
              title={SCREENS[id as Exclude<ScreenId, "wb">]}
              onClose={() => setScreens((l) => l.filter((x) => x !== id))}
            >
              {id === "fastweb" && (
                <div className="am-web" style={{ flex: 1, minHeight: 0 }}>
                  <FastWebBrowser />
                </div>
              )}
              {id === "boing" && <Boing />}
              {(id === "tycoon" || id === "samenland") && (
                <iframe
                  src={id === "samenland" ? SAMENLAND_URL : TYCOON_URL}
                  title={SCREENS[id]}
                  style={{ border: 0, flex: 1, width: "100%", background: "#000" }}
                  allow="autoplay; fullscreen"
                />
              )}
            </AmigaScreen>
          ))}
        {state !== "on" && (
          <div
            className="amiga"
            style={{
              ...vars(DEFAULT_PREFS.colors),
              color: "#fff",
              position: "absolute",
              left: 0,
              top: 0,
              width: size.w / s,
              height: size.h / s,
              transform: `scale(${s})`,
              transformOrigin: "0 0",
              zIndex: 99,
            }}
          >
            <Boot onDone={() => setState("on")} />
          </div>
        )}
        {/* Rechte Taste losgelassen: auf einem Eintrag startet er, sonst bleibt das Menü nach kurzem Druck stehen. */}
        {menu && !menu.sticky && (
          <Release
            onUp={() =>
              setMenu((m) =>
                m && !m.sticky
                  ? Date.now() - pressed.current < 280
                    ? { open: menus[0].title, sticky: true }
                    : null
                  : m,
              )
            }
          />
        )}
        <div
          className="pointer-events-none absolute inset-0 z-[60] rounded-md"
          style={{
            background:
              "repeating-linear-gradient(to bottom, rgba(0,0,0,.09) 0 1px, transparent 1px 3px)",
            boxShadow: "inset 0 0 60px rgba(0,0,10,.28)",
          }}
        />
      </div>
      <div className="flex h-11 flex-none items-center gap-4 px-2 font-sans text-xs text-[#4a4332]">
        <span className="hidden font-bold tracking-widest sm:inline">1084S</span>
        <Led label="POWER" on color="#e33" />
        <Led label="DRIVE" on={busy > 0 || state === "boot"} color="#3d3" />
        <button
          type="button"
          onClick={onLeave}
          className="ml-auto min-h-9 rounded border border-[#6d6450] bg-[#e2dac4] px-3 font-bold text-[#3a3324] shadow-[inset_0_1px_0_#fff] hover:bg-[#f0e9d6]"
        >
          {t("Aufstehen")} ✕
        </button>
      </div>
    </div>
  );
}

/** Fenster bleiben erreichbar, auch wenn der Schirm kleiner wird. */
const fit = (b: Box, a: { w: number; h: number }): Box => {
  const w = Math.min(b.w, a.w),
    h = Math.min(b.h, Math.max(90, a.h - 20));
  return { w, h, x: Math.max(0, Math.min(b.x, a.w - w)), y: Math.max(20, Math.min(b.y, a.h - h)) };
};
const freeName = (dir?: Entry) => {
  for (let n = 1; ; n++) {
    const name = n === 1 ? "Empty" : `Empty ${n}`;
    if (!dir?.children?.some((c) => c.name.toLowerCase() === name.toLowerCase())) return name;
  }
};
const clockCursor = (d: Date) => {
  const t = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='56' height='30'><path d='M0 0h14l-5 5 8 8-4 4-8-8-5 5z' fill='#d22' stroke='#000'/><text x='12' y='28' font-family='monospace' font-weight='bold' font-size='14' fill='#fff' stroke='#000' stroke-width='.4'>${t}</text></svg>`)}") 0 0, default`;
};

function Led({ label, on, color }: { label: string; on?: boolean; color: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[10px] tracking-wider">
      <i
        className="h-1.5 w-4 rounded-sm border border-black/40"
        style={{
          background: on ? color : "#5a5a4a",
          boxShadow: on ? `0 0 6px ${color}` : undefined,
        }}
      />
      {label}
    </span>
  );
}

function Release({ onUp }: { onUp: () => void }) {
  const f = useRef(onUp);
  useEffect(() => {
    f.current = onUp;
  });
  useEffect(() => {
    const up = (e: PointerEvent) => {
      if (e.button === 2) setTimeout(() => f.current());
    };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, []);
  return null;
}

function Item({ item, onRun }: { item: Menu["items"][number]; onRun: () => void }) {
  const [on, setOn] = useState(false);
  return (
    <button
      type="button"
      role="menuitem"
      className={`am-item${item.off ? " am-ghost" : ""}`}
      data-on={on && !item.off}
      aria-disabled={item.off}
      onPointerEnter={() => setOn(true)}
      onPointerLeave={() => setOn(false)}
      onPointerUp={(e) => {
        if (e.button === 2) {
          e.stopPropagation();
          onRun();
        }
      }}
      onClick={onRun}
    >
      {item.checked === undefined ? "" : item.checked ? "√ " : "  "}
      {item.label}
    </button>
  );
}

/** Lage eines Icons auf dem Schirm, unabhängig von Drehung und Vergrößerung. */
function onStage(id: number) {
  const el = document.querySelector<HTMLElement>(`[data-icon="${id}"]`);
  if (!el) return null;
  let [x, y] = [el.offsetLeft, el.offsetTop];
  for (
    let n = el.offsetParent as HTMLElement | null;
    n && !n.classList.contains("amiga");
    n = n.offsetParent as HTMLElement | null
  ) {
    x += n.offsetLeft + n.clientLeft - n.scrollLeft;
    y += n.offsetTop + n.clientTop - n.scrollTop;
  }
  return { x, y, w: el.offsetWidth };
}

function DeskIcon({
  entry,
  x,
  y,
  w,
  selected,
  open,
  onDown,
  onTap,
  onOpen,
  onCarry,
  onDrop,
}: {
  entry: Entry;
  x: number;
  y: number;
  w: number;
  selected: boolean;
  open: boolean;
  onDown: () => void;
  onTap: (touch: boolean, shift: boolean) => void;
  onOpen: () => void;
  onCarry: (d: { dx: number; dy: number } | null) => void;
  onDrop: (px: number, py: number, dx: number, dy: number) => void;
}) {
  const at = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const t = useT();
  return (
    <button
      type="button"
      data-icon={entry.id}
      data-drop={isDir(entry) ? entry.id : undefined}
      aria-label={t("{name} öffnen", { vars: { name: entry.name } })}
      aria-pressed={selected}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        at.current = { x: e.clientX, y: e.clientY, moved: false };
        if (!e.shiftKey) onDown();
      }}
      onPointerMove={(e) => {
        const a = at.current;
        if (!a) return;
        if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > (e.pointerType === "touch" ? 10 : 4))
          a.moved = true;
        if (a.moved) onCarry(toLocal(e.currentTarget, e.clientX - a.x, e.clientY - a.y));
      }}
      onPointerUp={(e) => {
        const a = at.current;
        at.current = null;
        if (!a) return;
        if (a.moved) {
          const d = toLocal(e.currentTarget, e.clientX - a.x, e.clientY - a.y);
          onDrop(e.clientX, e.clientY, Math.round(d.dx), Math.round(d.dy));
        } else onTap(e.pointerType !== "mouse", e.shiftKey);
      }}
      onPointerCancel={() => {
        at.current = null;
        onCarry(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onOpen();
        }
      }}
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        touchAction: "none",
        outline: "none",
      }}
    >
      <Icon name={entry.icon} kind={entry.kind} selected={selected} open={open} />
      <div className="am-label">{entry.name}</div>
    </button>
  );
}

/** Schublade: Icons ohne feste Lage stehen in Reihen, höhere Icons fluchten unten. */
function Folder({
  dir,
  width,
  cw,
  hideCli,
  icon,
  onEmpty,
}: {
  dir: Entry;
  width: number;
  cw: number;
  hideCli: boolean;
  icon: (e: Entry, x: number, y: number, w: number) => ReactNode;
  onEmpty: () => void;
}) {
  const list = (dir.children ?? []).filter(
    (e) => e.icon !== "" && !(hideCli && e.name === "CLI" && e.kind === "tool"),
  );
  const free = list.filter((e) => e.x === undefined);
  const cell =
    Math.max(72, ...free.map((e) => Math.max(e.name.length * cw, iconSize(e.icon, e.kind).w))) + 14;
  const cols = Math.max(1, Math.floor(width / cell));
  const at = (e: Entry) => {
    const w = Math.max(e.name.length * cw, iconSize(e.icon, e.kind).w) + 4;
    if (e.x !== undefined && e.y !== undefined) return { x: e.x, y: e.y, w };
    const i = free.indexOf(e);
    return {
      x: (i % cols) * cell + (cell - w) / 2,
      y: Math.floor(i / cols) * 68 + 6 + (44 - iconSize(e.icon, e.kind).h),
      w,
    };
  };
  const pos = list.map((e) => ({ e, ...at(e) }));
  return (
    <div
      style={{
        position: "relative",
        minHeight: "100%",
        width: Math.max(1, ...pos.map((p) => p.x + p.w)),
        minWidth: "100%",
        height: Math.max(1, ...pos.map((p) => p.y + 68)),
      }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget && e.button === 0) onEmpty();
      }}
    >
      {pos.map((p) => icon(p.e, p.x, p.y, p.w))}
    </div>
  );
}

function ProgramHost({
  win,
  amiga,
  active,
  view: View,
  setWins,
  onClose,
}: {
  win: Win;
  amiga: Amiga;
  active: boolean;
  view: (typeof PROGRAMS)[string]["view"];
  setWins: React.Dispatch<React.SetStateAction<Win[]>>;
  onClose: (id: number) => void;
}) {
  const { id } = win;
  const setMenus = useCallback(
    (menus: Menu[]) => setWins((l) => l.map((w) => (w.id === id ? { ...w, menus } : w))),
    [id, setWins],
  );
  const setTitle = useCallback(
    (title: string) => setWins((l) => l.map((w) => (w.id === id ? { ...w, title } : w))),
    [id, setWins],
  );
  const end = useRef(onClose);
  useEffect(() => {
    end.current = onClose;
  });
  const close = useCallback(() => end.current(id), [id]);
  return (
    <View
      amiga={amiga}
      entry={win.entry}
      arg={win.arg}
      active={active}
      close={close}
      setMenus={setMenus}
      setTitle={setTitle}
    />
  );
}

function Requester({ req, onAnswer }: { req: Request; onAnswer: (v: string | null) => void }) {
  const t = useT();
  const [text, setText] = useState(req.input ?? "");
  return (
    <form
      className="am-win am-req"
      role="alertdialog"
      aria-label={req.lines.map((l) => t(l)).join(" ")}
      style={{ left: 8, top: 26, minWidth: 260, maxWidth: "calc(100% - 16px)", zIndex: 9900 }}
      onSubmit={(e) => {
        e.preventDefault();
        onAnswer(text);
      }}
    >
      <div className="am-bar" style={{ borderBottom: "2px solid var(--c0)" }}>
        <span style={{ padding: "2px 6px", whiteSpace: "pre" }}>System Request</span>
        <span className="am-stripes" />
      </div>
      <div style={{ padding: "10px 12px", whiteSpace: "pre-wrap" }}>
        {req.lines.map((l, i) => (
          <div key={i}>{t(l) || "\u00a0"}</div>
        ))}
      </div>
      {req.input !== undefined && (
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={30}
          autoFocus
          aria-label={t(req.lines[0])}
          style={{ margin: "0 12px 10px", padding: 2 }}
        />
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 24,
          padding: "0 12px 12px",
        }}
      >
        {req.yes ? (
          <button type="submit" className="am-btn" autoFocus={req.input === undefined}>
            {req.yes}
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          className="am-btn"
          autoFocus={!req.yes}
          onClick={() => onAnswer(null)}
        >
          {req.no}
        </button>
      </div>
    </form>
  );
}
