import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/i18n";
import type { Program, ProgramProps } from "./api";
import { blocks, create, diskOf, find, parentOf, patch, type Entry } from "./fs";
import { ChangePrinter, ChangeSerial, EditPointer, Preferences } from "./Preferences";
import { amigaDate, pathOf, runLine } from "./shell";
import { Btn, Scroller } from "./ui";

const two = (n: number) => String(n).padStart(2, "0");

function Clock({ amiga, setMenus }: ProgramProps) {
  const [digital, setDigital] = useState(false);
  const [h12, setH12] = useState(false);
  const [sec, setSec] = useState(true);
  const [date, setDate] = useState(true);
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(
    () =>
      setMenus([
        {
          title: "Type",
          items: [
            { label: "Analog", checked: !digital, run: () => setDigital(false) },
            { label: "Digital", checked: digital, run: () => setDigital(true) },
          ],
        },
        {
          title: "Mode",
          items: [
            { label: "12 Hour", checked: h12, run: () => setH12(true) },
            { label: "24 Hour", checked: !h12, run: () => setH12(false) },
          ],
        },
        {
          title: "Seconds",
          items: [
            { label: "On", checked: sec, run: () => setSec(true) },
            { label: "Off", checked: !sec, run: () => setSec(false) },
          ],
        },
        {
          title: "Date",
          items: [
            { label: "On", checked: date, run: () => setDate(true) },
            { label: "Off", checked: !date, run: () => setDate(false) },
          ],
        },
      ]),
    [digital, h12, sec, date, setMenus],
  );
  const now = amiga.now();
  const [h, m, s] = [now.getHours(), now.getMinutes(), now.getSeconds()];
  const at = (deg: number, r: number) =>
    `${50 + Math.sin((deg * Math.PI) / 180) * r},${50 - Math.cos((deg * Math.PI) / 180) * r}`;
  const hand = (deg: number, r: number) =>
    `${at(deg, r)} ${at(deg + 90, 4)} ${at(deg + 180, 8)} ${at(deg - 90, 4)}`;
  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 4,
        gap: 4,
      }}
    >
      {digital ? (
        <div style={{ fontSize: 32, lineHeight: "36px" }}>
          {two(h12 ? h % 12 || 12 : h)}:{two(m)}
          {sec && `:${two(s)}`}
          {h12 && (h < 12 ? " AM" : " PM")}
        </div>
      ) : (
        <svg
          viewBox="0 0 100 100"
          shapeRendering="crispEdges"
          style={{ flex: 1, minHeight: 0, width: "100%" }}
          role="img"
          aria-label={`${h}:${two(m)}`}
        >
          <circle cx="50" cy="50" r="48" fill="var(--c1)" />
          {Array.from({ length: 60 }, (_, i) => (
            <polygon
              key={i}
              points={
                i % 5
                  ? `${at(i * 6, 45)} ${at(i * 6 + 1.5, 45)} ${at(i * 6 + 1.5, 43)} ${at(i * 6, 43)}`
                  : `${at(i * 6 - 2, 46)} ${at(i * 6 + 2, 46)} ${at(i * 6 + 2, 39)} ${at(i * 6 - 2, 39)}`
              }
              fill="var(--c2)"
            />
          ))}
          <polygon points={hand((h % 12) * 30 + m / 2, 26)} fill="var(--c2)" />
          <polygon points={hand(m * 6, 38)} fill="var(--c2)" />
          {sec && (
            <polygon
              points={`${at(s * 6 - 1, 42)} ${at(s * 6 + 1, 42)} 50,50`}
              fill="var(--c3)"
              stroke="var(--c3)"
            />
          )}
        </svg>
      )}
      {date && <div>{amigaDate(now)}</div>}
    </div>
  );
}

function Calculator(_: ProgramProps) {
  const [disp, setDisp] = useState("0");
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(true);
  const calc = (a: number, b: number, o: string) =>
    o === "+" ? a + b : o === "-" ? a - b : o === "×" ? a * b : b === 0 ? NaN : a / b;
  const show = (n: number) => setDisp(Number.isFinite(n) ? String(+n.toPrecision(10)) : "Error");
  const press = (k: string) => {
    if (/^\d$/.test(k)) {
      setDisp(fresh || disp === "0" ? k : (disp + k).slice(0, 14));
      setFresh(false);
      return;
    }
    if (k === ".") {
      if (fresh) setDisp("0.");
      else if (!disp.includes(".")) setDisp(disp + ".");
      setFresh(false);
      return;
    }
    if (k === "CA") {
      setAcc(null);
      setOp(null);
    }
    if (k === "CA" || k === "CE") {
      setDisp("0");
      setFresh(true);
      return;
    }
    if (k === "←") {
      if (!fresh) setDisp(disp.slice(0, -1) || "0");
      return;
    }
    const cur = parseFloat(disp) || 0;
    if (k === "±") {
      show(-cur);
      return;
    }
    const res = op !== null && acc !== null && (k === "=" || !fresh) ? calc(acc, cur, op) : cur;
    show(res);
    setFresh(true);
    setAcc(k === "=" ? null : res);
    setOp(k === "=" ? null : k);
  };
  const map: Record<string, string> = {
    "*": "×",
    "/": "÷",
    Enter: "=",
    ",": ".",
    Backspace: "←",
    Escape: "CA",
  };
  const keys = [
    "7",
    "8",
    "9",
    "CA",
    "CE",
    "4",
    "5",
    "6",
    "×",
    "÷",
    "1",
    "2",
    "3",
    "+",
    "-",
    ".",
    "0",
    "←",
    "±",
    "=",
  ];
  return (
    <div
      style={{ padding: 8, display: "flex", flexDirection: "column", gap: 8, outline: "none" }}
      tabIndex={0}
      autoFocus
      onKeyDown={(e) => {
        const k = map[e.key] ?? e.key;
        if (keys.includes(k)) {
          e.preventDefault();
          press(k);
        }
      }}
    >
      <div style={{ border: "2px solid var(--c1)", padding: 4, textAlign: "right" }}>{disp}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 4 }}>
        {keys.map((k) => (
          <Btn key={k} onClick={() => press(k)} style={{ padding: "4px 0" }}>
            {k}
          </Btn>
        ))}
      </div>
    </div>
  );
}

const texts = (e: Entry, path = ""): { entry: Entry; path: string }[] =>
  e.children
    ? e.children.flatMap((c) => texts(c, `${path}${e.name}${e.kind === "disk" ? ":" : "/"}`))
    : e.text !== undefined
      ? [{ entry: e, path: path + e.name }]
      : [];

/** Dateiauswahl für Programme, die ohne Text gestartet wurden. */
function PickText({ amiga, onPick }: Pick<ProgramProps, "amiga"> & { onPick: (e: Entry) => void }) {
  return (
    <Scroller>
      <div style={{ padding: 8, display: "flex", flexDirection: "column", gap: 2 }}>
        <div style={{ color: "var(--c3)", marginBottom: 4 }}>Select a file:</div>
        {amiga.disks
          .flatMap((d) => texts(d))
          .map((t) => (
            <button
              key={t.entry.id}
              type="button"
              className="am-item"
              style={{ color: "var(--c1)" }}
              onClick={() => onPick(t.entry)}
            >
              {t.path}
            </button>
          ))}
      </div>
    </Scroller>
  );
}

function More({ amiga, entry, active, setTitle, close }: ProgramProps) {
  const t = useT();
  const [file, setFile] = useState(entry);
  const [pct, setPct] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const upd = useCallback(() => {
    const e = box.current;
    if (e)
      setPct(Math.min(100, Math.round(((e.scrollTop + e.clientHeight) / e.scrollHeight) * 100)));
  }, []);
  const page = useCallback((d: number) => {
    const e = box.current;
    e?.scrollBy({ top: d * (e.clientHeight - 16) });
  }, []);
  useEffect(() => {
    if (file) setTitle(`More 1.5: ${file.name}`);
    upd();
  }, [file, setTitle, upd]);
  useEffect(() => {
    if (!active || !file) return;
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === " ") {
        e.preventDefault();
        if (pct >= 100) close();
        else page(1);
      }
      if (e.key === "Backspace") page(-1);
      if (e.key === "q") close();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [active, file, pct, page, close]);
  if (!file) return <PickText amiga={amiga} onPick={setFile} />;
  return (
    <>
      <Scroller innerRef={box}>
        <pre
          onWheel={() => requestAnimationFrame(upd)}
          style={{
            margin: 0,
            padding: 4,
            font: "inherit",
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
          }}
        >
          {t(find(amiga.disks, file.id)?.text ?? file.text ?? "")}
        </pre>
      </Scroller>
      <button
        type="button"
        onClick={() => {
          if (pct >= 100) close();
          else {
            page(1);
            requestAnimationFrame(upd);
          }
        }}
        style={{
          flex: "none",
          textAlign: "left",
          background: "var(--c1)",
          color: "var(--c0)",
          padding: "2px 4px",
        }}
      >
        {pct >= 100
          ? "-- End of file --  (SPACE = quit)"
          : `-- More -- (${pct}%)  SPACE = next page`}
      </button>
    </>
  );
}

function Notepad({ amiga, entry, setMenus, setTitle, close }: ProgramProps) {
  const t = useT();
  const [file, setFile] = useState(entry?.text !== undefined ? entry : undefined);
  const [body, setBody] = useState(t(entry?.text ?? ""));
  const last = useRef({ amiga, body, file });
  useEffect(() => {
    last.current = { amiga, body, file };
  });
  useEffect(() => setTitle(`Notepad - ${file?.name ?? "Untitled"}`), [file, setTitle]);
  useEffect(() => {
    const saveAs = async () => {
      const { amiga: a, body: b, file: f } = last.current;
      const name = await a.ask({
        lines: ["Save as (goes to Ram Disk:)"],
        input: f?.name ?? "Notiz",
        yes: "OK",
        no: "Cancel",
      });
      if (!name) return;
      // Die Rückfrage dauert: danach zählt der neueste Stand der Disketten.
      const now = last.current.amiga;
      const ram = now.disks.find((d) => d.device === "RAM")!;
      const c = create(now.disks, ram.id, {
        name,
        kind: "project",
        size: b.length,
        text: b,
        run: "notepad",
        tool: "SYS:Utilities/Notepad",
        icon: "text",
      });
      if (now.apply(c) && "id" in c && c.id) setFile(find(c.disks, c.id));
    };
    const save = () => {
      const { amiga: a, body: b, file: f } = last.current;
      const dir = f && parentOf(a.disks, f.id);
      if (!f || !dir) return void saveAs();
      const disk = diskOf(a.disks, f.id);
      if (disk?.locked) return void a.apply({ error: `Volume ${disk.name} is write protected` });
      a.setDisks(patch(a.disks, f.id, (e) => ({ ...e, text: b, size: b.length })));
      if (disk?.device !== "RAM") a.drive();
    };
    setMenus([
      {
        title: "Project",
        items: [
          {
            label: "New",
            run: () => {
              setFile(undefined);
              setBody("");
            },
          },
          { label: "Save", run: save },
          { label: "Save As...", run: () => void saveAs() },
          { label: "Quit", run: close },
        ],
      },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setMenus]);
  return (
    <textarea
      value={body}
      onChange={(e) => setBody(e.target.value)}
      autoFocus
      spellCheck={false}
      aria-label="Text"
      style={{ flex: 1, minHeight: 0, resize: "none", border: 0, padding: 4 }}
    />
  );
}

/** SAY von 1985: hier leiht sich der Amiga die Stimme des Browsers. */
export function robotSay(text: string) {
  const ss = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!ss || !text.trim()) return;
  ss.cancel();
  const u = new SpeechSynthesisUtterance(text.slice(0, 200));
  u.lang = "en-US";
  u.pitch = 0.2;
  u.rate = 0.85;
  ss.speak(u);
}
function Say({ amiga, arg }: ProgramProps) {
  const tr = useT();
  const [t, setT] = useState("");
  const [said, setSaid] = useState<string[]>([]);
  const speak = (s: string) => {
    if (!s.trim()) return;
    robotSay(s);
    setSaid((o) => [...o.slice(-5), s]);
    setT("");
  };
  useEffect(() => {
    if (arg) speak(arg);
    return () =>
      window.speechSynthesis?.cancel(); /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, []);
  return (
    <form
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        padding: 8,
      }}
      onSubmit={(e) => {
        e.preventDefault();
        speak(t);
      }}
    >
      <Scroller>
        <div style={{ padding: 4 }}>
          {said.map((s, i) => (
            <div key={i}>{s}</div>
          ))}
          <div style={{ color: "var(--c3)" }}>Type a sentence and press RETURN.</div>
        </div>
      </Scroller>
      <input
        value={t}
        onChange={(e) => setT(e.target.value)}
        autoFocus
        aria-label={tr("Satz")}
        maxLength={200}
        style={{ padding: 4 }}
      />
    </form>
  );
}

function Shell({ amiga, active, close }: ProgramProps) {
  const t = useT();
  const [state, setState] = useState(() => ({
    cwd: amiga.disks.find((d) => d.device === "DF0")?.id ?? amiga.disks[0].id,
    fault: 0,
  }));
  const [out, setOut] = useState<string[]>(["New Shell process 2"]);
  const [line, setLine] = useState("");
  const [hist, setHist] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // Das Verzeichnis kann in der Workbench verschwunden sein.
  const cwd = find(amiga.disks, state.cwd) ? state.cwd : amiga.disks[0].id;
  const prompt = `2.${pathOf(amiga.disks, cwd)}> `;
  useEffect(() => {
    box.current?.scrollTo({ top: 1e6 });
  }, [out, line]);
  useEffect(() => {
    if (active) input.current?.focus({ preventScroll: true });
  }, [active]);
  const enter = () => {
    const r = runLine(
      line,
      { disks: amiga.disks, ...state, cwd },
      { now: amiga.now(), chipFree: amiga.free.chip, fastFree: amiga.free.fast },
    );
    setOut((o) => (r.clear ? [] : [...o, prompt + line, ...r.out].slice(-400)));
    setState({ cwd: r.cwd, fault: r.fault });
    if (r.disks !== amiga.disks) {
      amiga.setDisks(r.disks);
      amiga.drive();
    }
    if (line.trim())
      setHist((h) => {
        setAt(h.length + 1);
        return [...h, line];
      });
    setLine("");
    if (r.run?.program === "say") robotSay(r.run.arg ?? "");
    else if (r.run) amiga.open(r.run.program, r.run.entry, r.run.arg);
    if (r.close) setTimeout(close, 400);
  };
  const walk = (d: number) => {
    const n = Math.max(0, Math.min(hist.length, at + d));
    setAt(n);
    setLine(hist[n] ?? "");
  };
  return (
    <div
      style={{ flex: 1, minHeight: 0, display: "flex", position: "relative" }}
      onClick={() => input.current?.focus({ preventScroll: true })}
    >
      <div
        ref={box}
        className="am-scroll"
        style={{ flex: 1, padding: 4, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
      >
        {out.map((l, i) => (
          <div key={i}>{l || "\u00a0"}</div>
        ))}
        <div>
          {prompt}
          {line}
          <span
            style={{
              display: "inline-block",
              width: "1ch",
              height: "1em",
              verticalAlign: "bottom",
              background: active ? "var(--c3)" : "var(--c1)",
            }}
          />
        </div>
      </div>
      <input
        ref={input}
        value={line}
        onChange={(e) => {
          setLine(e.target.value);
          const n = e.target.value.length;
          e.target.setSelectionRange(n, n);
        }}
        aria-label={t("Befehl")}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        onKeyDown={(e) => {
          if (e.key === "Enter") enter();
          else if (e.key === "ArrowUp") {
            e.preventDefault();
            walk(-1);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            walk(1);
          } else if (/^Arrow|Home/.test(e.key)) e.preventDefault();
        }}
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          width: 1,
          height: 16,
          opacity: 0,
          border: 0,
          padding: 0,
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

/** Format und DiskCopy laufen im CLI-Fenster: Rückfrage, Zylinder zählen, dann greift Detlef ein. */
function DiskJob({ amiga, close, copy }: ProgramProps & { copy?: boolean }) {
  const [cyl, setCyl] = useState<number | null>(null);
  const stop = cyl !== null && cyl >= 7;
  useEffect(() => {
    if (cyl === null) return;
    if (stop) {
      void amiga
        .ask({
          lines: [
            "Please replace volume",
            "Workbench1.3",
            "in any drive",
            "",
            "(Detlef hält die Diskette in",
            "der Hand und atmet schwer.)",
          ],
          yes: "Retry",
          no: "Cancel",
        })
        .then(close);
      return;
    }
    const t = setTimeout(() => {
      amiga.drive(400);
      setCyl(cyl + 1);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cyl]);
  return (
    <div style={{ padding: 8, display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ whiteSpace: "pre-wrap" }}>
        {copy
          ? "Put the SOURCE disk (FROM disk) in drive DF0:\nPut the DESTINATION disk (TO disk) in drive DF0:"
          : "OK to initialize disk in drive DF0: ?\n(all data will be erased)"}
      </div>
      {cyl === null ? (
        <div style={{ display: "flex", gap: 8 }}>
          <Btn onClick={() => setCyl(0)}>Continue</Btn>
          <Btn onClick={close}>Cancel</Btn>
        </div>
      ) : (
        <div>
          {copy ? "Reading" : "Formatting"} cylinder {cyl}, {79 - cyl} to go
        </div>
      )}
    </div>
  );
}

function Lines() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext("2d")!;
    const p = [
      [20, 10, 3, 2],
      [150, 80, -2, 3],
    ];
    const trail: number[][] = [];
    const t = setInterval(() => {
      for (const q of p)
        for (const k of [0, 1]) {
          q[k] += q[k + 2];
          const max = k ? c.height : c.width;
          if (q[k] < 0 || q[k] > max) {
            q[k + 2] *= -1;
            q[k] = Math.max(0, Math.min(max, q[k]));
          }
        }
      trail.push([p[0][0], p[0][1], p[1][0], p[1][1]]);
      if (trail.length > 24) trail.shift();
      const col = getComputedStyle(c);
      g.fillStyle = col.getPropertyValue("--c2");
      g.fillRect(0, 0, c.width, c.height);
      trail.forEach((l, i) => {
        g.strokeStyle = col.getPropertyValue(`--c${[0, 3, 1][i % 3]}`);
        g.beginPath();
        g.moveTo(l[0], l[1]);
        g.lineTo(l[2], l[3]);
        g.stroke();
      });
    }, 50);
    return () => clearInterval(t);
  }, []);
  return (
    <canvas
      ref={ref}
      width={200}
      height={100}
      style={{ width: "100%", flex: 1, minHeight: 0, imageRendering: "pixelated" }}
    />
  );
}

function Info({ amiga, entry, close }: ProgramProps) {
  const e = entry && find(amiga.disks, entry.id);
  const t = useT();
  const [comment, setComment] = useState(t(e?.comment ?? ""));
  if (!e) return <div style={{ padding: 8 }}>object not found</div>;
  const n = blocks(e);
  const locked = diskOf(amiga.disks, e.id)?.locked;
  const rows: [string, string][] = [
    ["NAME", e.name],
    [
      "TYPE",
      { disk: "Disk", drawer: "Drawer", trash: "Garbage", tool: "Tool", project: "Project" }[
        e.kind
      ],
    ],
    ["SIZE", e.children ? `${n} blocks` : `${e.size} bytes, ${n} blocks`],
    ...(e.kind === "tool" ? [["STACK", "4096"] as [string, string]] : []),
    [
      "STATUS",
      locked ? "Not writeable, not deleteable" : "Archived, readable, writeable, deleteable",
    ],
    ...(e.tool ? [["DEFAULT TOOL", e.tool] as [string, string]] : []),
  ];
  return (
    <Scroller>
      <div style={{ padding: 8, display: "grid", gridTemplateColumns: "104px 1fr", rowGap: 6 }}>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: "contents" }}>
            <span style={{ color: "var(--c3)" }}>{k}</span>
            <span style={{ overflowWrap: "anywhere" }}>{v}</span>
          </div>
        ))}
        <span style={{ color: "var(--c3)" }}>COMMENT</span>
        <textarea
          value={comment}
          rows={3}
          readOnly={locked}
          onChange={(x) => setComment(x.target.value.slice(0, 79))}
          aria-label={t("Kommentar")}
          style={{ resize: "none", padding: 2 }}
        />
        <span style={{ gridColumn: "span 2", display: "flex", gap: 8 }}>
          {!locked && (
            <Btn
              onClick={() => {
                amiga.setDisks(
                  patch(amiga.disks, e.id, (x) => ({ ...x, comment: comment || undefined })),
                );
                amiga.drive();
                close();
              }}
            >
              SAVE
            </Btn>
          )}
          <Btn onClick={close}>QUIT</Btn>
        </span>
      </div>
    </Scroller>
  );
}

export const PROGRAMS: Record<string, Program> = {
  clock: { title: "Clock", w: 170, h: 190, view: Clock, resizable: true },
  calculator: { title: "Calculator", w: 210, h: 180, view: Calculator },
  more: { title: "More 1.5", w: 470, h: 290, view: More, resizable: true },
  notepad: { title: "Notepad", w: 420, h: 240, view: Notepad, resizable: true },
  say: { title: "Say", w: 360, h: 190, view: Say, resizable: true },
  cli: { title: "AmigaShell", w: 560, h: 240, view: Shell, resizable: true },
  format: { title: "Format", w: 400, h: 110, view: DiskJob },
  diskcopy: { title: "DiskCopy", w: 400, h: 110, view: (p) => <DiskJob {...p} copy /> },
  lines: { title: "Lines", w: 240, h: 170, view: Lines, resizable: true },
  info: { title: "Info", w: 400, h: 270, view: Info },
  prefs: { title: "Preferences", w: 590, h: 330, view: Preferences, resizable: true },
  pointer: { title: "Edit Pointer", w: 490, h: 310, view: EditPointer, resizable: true },
  serial: { title: "Change Serial", w: 400, h: 310, view: ChangeSerial, resizable: true },
  printerprefs: { title: "Change Printer", w: 440, h: 280, view: ChangePrinter, resizable: true },
};
