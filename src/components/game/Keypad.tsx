import { useEffect, useState } from "react";
import { useGame } from "@/game/GameContext";
import { useSettings } from "@/audio/SettingsContext";
import { playBeep, playKeypress, playUnlock } from "@/audio/sfx";
import { CloseButton } from "./CloseButton";
import { Delete, Check } from "lucide-react";
import { useT } from "@/i18n";

type Status = "idle" | "ok" | "err";

/** Konfiguration pro Schloss. */
interface LockConfig {
  /** Anzeige im Display-Header. */
  label: string;
  /** Code-Länge. */
  length: number;
  /** Akzeptierte Codes (string, exakt). */
  codes: string[];
  /** Bereits-offen-Flag. */
  openFlag: import("@/game/types").StoryFlag;
  /** onUnlock — wird ausgeführt, wenn Code stimmt UND noch nicht offen. */
  onUnlock: (api: import("@/game/types").GameApi) => void;
  /** Erzähltext, sobald das Tastenfeld nach dem Entriegeln schließt. */
  unlockedText: string[];
  /** Steht nach zwei falschen Eingaben unter der Anzeige. */
  reminder: string;
}

export function Keypad() {
  const t = useT();
  const { keypadOpen, closeKeypad, api, flags } = useGame();
  const { sfxVolume } = useSettings();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [misses, setMisses] = useState(0);

  const config: LockConfig = {
    label: "Quadrantenschleuse · E67/E71",
    length: 8,
    codes: ["06111997"],
    openFlag: "sectorDoorOpen",
    onUnlock: (a) => {
      a.setFlag("sectorDoorOpen");
    },
    unlockedText: [
      "Die LED springt von Rot auf Grün. Ein Klacken in der Tür — die Verriegelung gibt nach.",
      "Der Code war das Datum von heute. Das hätte jeder raten können. Es hat nur niemand versucht.",
    ],
    reminder: "Acht Ziffern, ohne Punkte. Sie stehen in der Nachricht der Leitstelle.",
  };

  const MAX_LEN = config.length;
  const alreadyOpen = flags.has(config.openFlag);

  // Reset bei jedem Öffnen.
  useEffect(() => {
    if (keypadOpen) {
      setCode("");
      setStatus("idle");
      setMisses(0);
    }
  }, [keypadOpen]);

  // Tastatur-Eingabe (0–9, Backspace, Enter, Esc).
  useEffect(() => {
    if (!keypadOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeKeypad();
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        submit();
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pressDigit(e.key);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keypadOpen, code, status]);

  function pressDigit(d: string) {
    if (alreadyOpen) return;
    if (code.length >= MAX_LEN) return;
    if (status === "err") setStatus("idle");
    playKeypress(0.4 * sfxVolume);
    setCode((c) => c + d);
  }

  function backspace() {
    if (alreadyOpen) return;
    if (!code.length) return;
    playKeypress(0.3 * sfxVolume);
    if (status === "err") setStatus("idle");
    setCode((c) => c.slice(0, -1));
  }

  function submit() {
    if (status === "ok") return;
    if (alreadyOpen) {
      closeKeypad();
      return;
    }
    if (code.length !== MAX_LEN) {
      playBeep(0.4 * sfxVolume);
      setStatus("err");
      setMisses((n) => n + 1);
      return;
    }
    if (config.codes.includes(code)) {
      playUnlock(0.7 * sfxVolume);
      setStatus("ok");
      config.onUnlock(api);
      setTimeout(() => {
        closeKeypad();
        api.showText(config.unlockedText);
      }, 1400);
    } else {
      playBeep(0.5 * sfxVolume);
      setStatus("err");
      setMisses((n) => n + 1);
      setTimeout(() => {
        setCode("");
        setStatus("idle");
      }, 900);
    }
  }

  if (!keypadOpen) return null;

  const displaySlots = Array.from({ length: MAX_LEN }, (_, i) => code[i] ?? "");

  const ledClass =
    status === "ok"
      ? "bg-phosphor shadow-[0_0_12px_rgba(120,255,160,0.9)]"
      : status === "err"
        ? "bg-destructive shadow-[0_0_12px_rgba(255,80,80,0.9)] animate-pulse"
        : "bg-amber-glow/30";

  const screenText =
    alreadyOpen || status === "ok"
      ? "ENTRIEGELT"
      : status === "err"
        ? code.length < MAX_LEN
          ? "ACHT ZIFFERN"
          : "CODE UNGÜLTIG"
        : "TAGESCODE EINGEBEN";

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-background/80 backdrop-blur-sm"
      // Auf dem Handy ist die Bühne flach: dann Anzeige links, Tasten rechts.
      style={{ containerType: "size" }}
      onClick={closeKeypad}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative phone:!w-auto w-[min(360px,92%)] [@container(max-height:480px)]:flex [@container(max-height:480px)]:w-[min(600px,92%)] [@container(max-height:480px)]:items-center phone:flex phone:items-center phone:gap-5 [@container(max-height:480px)]:gap-5 rounded-md border-2 border-amber-glow/50 bg-zinc-950 p-5 shadow-[0_0_40px_rgba(240,180,80,0.25)]"
      >
        <CloseButton
          onClick={closeKeypad}
          tone="amber"
          label="Keypad schließen"
          className="absolute right-2 top-2"
        />

        <div className="[@container(max-height:480px)]:flex-1">
          {/* Kopfzeile */}
          <div className="mb-3 flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full transition-all ${ledClass}`} />
            <span className="font-mono-crt text-[0.65rem] uppercase tracking-[0.3em] text-amber-glow/80">
              {t(config.label)}
            </span>
          </div>

          {/* Display */}
          <div className="mb-4 rounded-sm border border-amber-glow/30 bg-black p-3">
            <div className="font-mono-crt text-[0.6rem] uppercase tracking-[0.3em] text-phosphor/70">
              {t(screenText)}
            </div>
            <div className="mt-2 flex justify-between gap-1">
              {displaySlots.map((d, i) => (
                <div
                  key={i}
                  className={`flex h-9 w-7 items-center justify-center rounded-sm border font-mono-crt text-lg ${
                    d
                      ? "border-amber-glow/70 bg-amber-glow/10 text-amber-glow phosphor-glow"
                      : "border-amber-glow/20 text-amber-glow/30"
                  }`}
                >
                  {d || "·"}
                </div>
              ))}
            </div>
          </div>

          {misses >= 2 && status !== "ok" && (
            <p className="mb-3 text-center text-sm italic text-foreground/80">{t(config.reminder)}</p>
          )}
        </div>

        {/* Tastatur 1–9 */}
        <div className="grid grid-cols-3 gap-2 [@container(max-height:480px)]:w-52 [@container(max-height:480px)]:pr-6 phone:mr-[calc(44px*var(--tb))] phone:!w-[calc(170px*var(--tb))] phone:!pr-0">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <KeypadButton key={n} onClick={() => pressDigit(String(n))} disabled={alreadyOpen}>
              {n}
            </KeypadButton>
          ))}
          <KeypadButton
            onClick={backspace}
            disabled={alreadyOpen}
            variant="muted"
            ariaLabel="Löschen"
          >
            <Delete className="h-5 w-5" />
          </KeypadButton>
          <KeypadButton onClick={() => pressDigit("0")} disabled={alreadyOpen}>
            0
          </KeypadButton>
          <KeypadButton onClick={submit} variant="ok" ariaLabel="Bestätigen">
            <Check className="h-5 w-5" />
          </KeypadButton>
        </div>
      </div>
    </div>
  );
}

interface BtnProps {
  children: React.ReactNode;
  onClick: () => void;
  variant?: "default" | "muted" | "ok";
  disabled?: boolean;
  ariaLabel?: string;
}

function KeypadButton({ children, onClick, variant = "default", disabled, ariaLabel }: BtnProps) {
  const t = useT();
  const base =
    "tap flex h-12 items-center justify-center rounded-sm border-2 font-mono-crt text-lg uppercase transition-all active:translate-y-[1px] active:shadow-none disabled:opacity-40 disabled:cursor-not-allowed";
  const palette =
    variant === "ok"
      ? "border-phosphor/60 bg-phosphor/10 text-phosphor shadow-[0_2px_0_rgba(120,255,160,0.35)] hover:bg-phosphor/20"
      : variant === "muted"
        ? "border-zinc-700 bg-zinc-900 text-zinc-400 shadow-[0_2px_0_rgba(255,255,255,0.05)] hover:bg-zinc-800"
        : "border-amber-glow/50 bg-zinc-900 text-amber-glow shadow-[0_2px_0_rgba(240,180,80,0.35)] hover:bg-amber-glow/15";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel && t(ariaLabel)}
      className={`${base} ${palette}`}
    >
      {children}
    </button>
  );
}
