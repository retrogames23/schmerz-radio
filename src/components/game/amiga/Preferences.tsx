import { useRef, useState, type ReactNode } from "react";
import type { Amiga, ProgramProps } from "./api";
import { css, DEFAULT_PREFS, savePrefs, loadPrefs, type Prefs } from "./prefs";
import { amigaDate, amigaTime } from "./shell";
import { Btn, Scroller, Slider } from "./ui";
import { useT } from "@/i18n";

/** Änderungen wirken sofort; „Cancel“ holt den Stand beim Öffnen zurück. */
function useDraft(amiga: Amiga, close: () => void) {
  const before = useRef(amiga.prefs);
  const p = amiga.prefs;
  return {
    p,
    set: (c: Partial<Prefs>) => amiga.setPrefs({ ...p, ...c }),
    buttons: (
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Btn onClick={() => amiga.setPrefs(loadPrefs())}>Last Saved</Btn>
        <Btn
          onClick={() => {
            savePrefs(p);
            amiga.drive(700);
            close();
          }}
        >
          Save
        </Btn>
        <Btn onClick={close}>Use</Btn>
        <Btn
          onClick={() => {
            amiga.setPrefs(before.current);
            close();
          }}
        >
          Cancel
        </Btn>
      </div>
    ),
  };
}

function Group({ label, children, w }: { label: string; children: ReactNode; w?: number }) {
  return (
    <div
      style={{
        width: w,
        border: "2px solid var(--c1)",
        padding: 6,
        display: "flex",
        flexDirection: "column",
        gap: 6,
      }}
    >
      <div style={{ color: "var(--c3)" }}>{label}</div>
      {children}
    </div>
  );
}
const Rows = ({ children }: { children: ReactNode }) => (
  <Scroller>
    <div
      style={{ padding: 8, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-start" }}
    >
      {children}
    </div>
  </Scroller>
);

export function Preferences({ amiga, close }: ProgramProps) {
  const t = useT();
  const { p, set, buttons } = useDraft(amiga, close);
  const [pen, setPen] = useState(0);
  const now = amiga.now();
  const shift = (dx: number, dy: number) =>
    set({
      shiftX: Math.max(-12, Math.min(12, p.shiftX + dx)),
      shiftY: Math.max(-8, Math.min(8, p.shiftY + dy)),
    });
  const tick = (min: number) => set({ clock: p.clock + min * 60_000 });
  const step = (label: string, min: number) => (
    <span style={{ display: "flex", flexDirection: "column" }}>
      <button
        type="button"
        className="am-gad"
        style={{ width: 26, height: 14 }}
        aria-label={t("{was} vor", { vars: { was: t(label) } })}
        onClick={() => tick(min)}
      >
        ▲
      </button>
      <button
        type="button"
        className="am-gad"
        style={{ width: 26, height: 14 }}
        aria-label={t("{was} zurück", { vars: { was: t(label) } })}
        onClick={() => tick(-min)}
      >
        ▼
      </button>
    </span>
  );
  const choice = <T,>(opts: readonly (readonly [string, T])[], value: T, pick: (v: T) => void) => (
    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
      {opts.map(([l, v]) => (
        <Btn key={l} on={v === value} onClick={() => pick(v)}>
          {l}
        </Btn>
      ))}
    </div>
  );
  return (
    <Rows>
      <Group label="Date & Time" w={250}>
        <div>
          {amigaDate(now)} {amigaTime(now)}
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          Day{step("Tag", 1440)} Hr{step("Stunde", 60)} Min{step("Minute", 1)}
        </div>
      </Group>
      <Group label="Workbench Colors" w={290}>
        <div style={{ display: "flex", gap: 4 }}>
          {p.colors.map((c, i) => (
            <button
              key={i}
              type="button"
              aria-label={t("Farbe {n}", { vars: { n: i } })}
              aria-pressed={pen === i}
              onClick={() => setPen(i)}
              style={{
                flex: 1,
                height: 24,
                background: css(c),
                border: `2px solid var(--c${pen === i ? 3 : 1})`,
                outline: pen === i ? "2px solid var(--c2)" : undefined,
              }}
            />
          ))}
        </div>
        {["R", "G", "B"].map((n, c) => (
          <div key={n} style={{ display: "flex", gap: 6 }}>
            {n}
            <Slider
              label={t(["Rot", "Grün", "Blau"][c])}
              max={15}
              value={p.colors[pen][c]}
              color={css([0, 1, 2].map((k) => (k === c ? 15 : 0)))}
              onChange={(v) =>
                set({
                  colors: p.colors.map((col, i) =>
                    i === pen ? col.map((x, k) => (k === c ? v : x)) : col,
                  ),
                })
              }
            />
            {p.colors[pen][c].toString(16).toUpperCase()}
          </div>
        ))}
        <Btn onClick={() => set({ colors: DEFAULT_PREFS.colors })}>Reset Colors</Btn>
      </Group>
      <Group label="Double-Click Delay" w={250}>
        <Slider
          label="Doppelklick"
          max={10}
          value={Math.round((p.doubleClick - 200) / 100)}
          onChange={(v) => set({ doubleClick: 200 + v * 100 })}
        />
        <div>{(p.doubleClick / 1000).toFixed(1)} seconds</div>
      </Group>
      <Group label="Mouse Speed" w={140}>
        {choice(
          [
            ["1", 1],
            ["2", 2],
            ["4", 4],
          ] as const,
          p.mouseSpeed,
          (v) => set({ mouseSpeed: v }),
        )}
      </Group>
      <Group label="Text" w={140}>
        {choice(
          [
            ["60", 60],
            ["80", 80],
          ] as const,
          p.text,
          (v) => set({ text: v }),
        )}
      </Group>
      <Group label="CLI" w={140}>
        {choice(
          [
            ["On", true],
            ["Off", false],
          ] as const,
          p.cli,
          (v) => set({ cli: v }),
        )}
      </Group>
      <Group label="Workbench Interlace" w={200}>
        {choice(
          [
            ["On", true],
            ["Off", false],
          ] as const,
          p.interlace,
          (v) => {
            set({ interlace: v });
            if (v && amiga.scale.x < 2) amiga.say("Interlace needs a bigger monitor.");
          },
        )}
      </Group>
      <Group label="Key Repeat" w={250}>
        <div style={{ display: "flex", gap: 6 }}>
          Delay
          <Slider
            label={t("Verzögerung")}
            max={5}
            value={p.keyDelay}
            onChange={(v) => set({ keyDelay: v })}
          />
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          Speed
          <Slider label={t("Tempo")} max={5} value={p.keySpeed} onChange={(v) => set({ keySpeed: v })} />
        </div>
      </Group>
      <Group label="Display Centering" w={170}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "28px 28px 28px",
            gridAutoRows: 22,
            justifyContent: "center",
          }}
        >
          {(
            [
              ["▲", 0, -2, "Bild nach oben", 2],
              ["◀", -2, 0, "Bild nach links", 4],
              ["▶", 2, 0, "Bild nach rechts", 6],
              ["▼", 0, 2, "Bild nach unten", 8],
            ] as const
          ).map(([c, dx, dy, l, at]) => (
            <button
              key={c}
              type="button"
              className="am-gad"
              aria-label={t(l)}
              style={{ gridColumn: ((at - 1) % 3) + 1, gridRow: Math.ceil(at / 3) }}
              onClick={() => shift(dx, dy)}
            >
              {c}
            </button>
          ))}
        </div>
      </Group>
      <Group label="More" w={200}>
        <Btn onClick={() => amiga.open("pointer")}>Edit Pointer</Btn>
        <Btn onClick={() => amiga.open("printerprefs")}>Change Printer</Btn>
        <Btn onClick={() => amiga.open("serial")}>Change Serial</Btn>
      </Group>
      <div style={{ width: "100%" }}>{buttons}</div>
    </Rows>
  );
}

export function EditPointer({ amiga, close }: ProgramProps) {
  const t = useT();
  const { p, set, buttons } = useDraft(amiga, close);
  const [pen, setPen] = useState(1);
  const paint = (x: number, y: number) =>
    set({ pointer: p.pointer.map((r, i) => (i === y ? r.slice(0, x) + pen + r.slice(x + 1) : r)) });
  return (
    <Rows>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(16, 14px)",
          border: "2px solid var(--c1)",
          touchAction: "none",
        }}
        onPointerDown={(e) => (e.target as HTMLElement).releasePointerCapture?.(e.pointerId)}
      >
        {p.pointer.flatMap((r, y) =>
          [...r].map((v, x) => (
            <button
              key={`${x},${y}`}
              type="button"
              aria-label={t("Punkt {x}, {y}", { vars: { x: x + 1, y: y + 1 } })}
              onPointerDown={() => paint(x, y)}
              onPointerEnter={(e) => e.buttons === 1 && paint(x, y)}
              style={{
                height: 14,
                background: v === "0" ? "var(--c0)" : css(p.pointerColors[+v]),
                borderRight: "1px solid var(--c2)",
                borderBottom: "1px solid var(--c2)",
              }}
            />
          )),
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, width: 200 }}>
        <div style={{ display: "flex", gap: 4 }}>
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={pen === i}
              aria-label={t(["Durchsichtig", "Farbe 1", "Farbe 2"][i])}
              onClick={() => setPen(i)}
              style={{
                flex: 1,
                height: 24,
                background: i ? css(p.pointerColors[i]) : "var(--c0)",
                border: `2px solid var(--c${pen === i ? 3 : 1})`,
              }}
            >
              {i ? "" : "-"}
            </button>
          ))}
        </div>
        {pen > 0 &&
          ["R", "G", "B"].map((n, c) => (
            <div key={n} style={{ display: "flex", gap: 6 }}>
              {n}
              <Slider
                label={n}
                max={15}
                value={p.pointerColors[pen][c]}
                onChange={(v) =>
                  set({
                    pointerColors: p.pointerColors.map((col, i) =>
                      i === pen ? col.map((x, k) => (k === c ? v : x)) : col,
                    ),
                  })
                }
              />
            </div>
          ))}
        <Btn onClick={() => set({ pointer: p.pointer.map(() => "0".repeat(16)) })}>Clear</Btn>
        <Btn
          onClick={() =>
            set({ pointer: DEFAULT_PREFS.pointer, pointerColors: DEFAULT_PREFS.pointerColors })
          }
        >
          Reset Pointer
        </Btn>
      </div>
      <div style={{ width: "100%" }}>{buttons}</div>
    </Rows>
  );
}

const List = ({
  items,
  value,
  pick,
}: {
  items: string[];
  value: string;
  pick: (v: string) => void;
}) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
    {items.map((i) => (
      <Btn key={i} on={i === value} onClick={() => pick(i)} style={{ textAlign: "left" }}>
        {i}
      </Btn>
    ))}
  </div>
);

export function ChangeSerial({ amiga, close }: ProgramProps) {
  const t = useT();
  const { p, set, buttons } = useDraft(amiga, close);
  return (
    <Rows>
      <Group label="Baud Rate" w={150}>
        <List
          items={["110", "300", "1200", "2400", "4800", "9600", "19200", "MIDI"]}
          value={p.baud === 31250 ? "MIDI" : String(p.baud)}
          pick={(v) => set({ baud: v === "MIDI" ? 31250 : +v })}
        />
      </Group>
      <Group label="Handshaking" w={170}>
        <List
          items={["XON/XOFF", "RTS/CTS", "NONE"]}
          value={p.handshake}
          pick={(handshake) => set({ handshake })}
        />
        <div>
          Read Bits 8<br />
          Write Bits 8<br />
          Stop Bits 1<br />
          Parity None
        </div>
      </Group>
      {p.baud !== 2400 && (
        <div style={{ width: "100%", color: "var(--c3)" }}>
          {t("Zettel am Monitor: „Modem kann nur 2400! - Ruven“")}
        </div>
      )}
      <div style={{ width: "100%" }}>{buttons}</div>
    </Rows>
  );
}

export function ChangePrinter({ amiga, close }: ProgramProps) {
  const { p, set, buttons } = useDraft(amiga, close);
  return (
    <Rows>
      <Group label="Printer" w={210}>
        <List
          items={[
            "Alphacom_Alphapro_101",
            "CBM_MPS1000",
            "Diablo_630",
            "Epson",
            "HP_LaserJet",
            "ImagewriterII",
            "Okimate_20",
          ]}
          value={p.printer}
          pick={(printer) => set({ printer })}
        />
      </Group>
      <Group label="Printer Port" w={150}>
        <List
          items={["Parallel", "Serial"]}
          value={p.port}
          pick={(v) => set({ port: v as Prefs["port"] })}
        />
      </Group>
      <div style={{ width: "100%" }}>{buttons}</div>
    </Rows>
  );
}
