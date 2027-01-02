import { useEffect, useState } from "react";
import { useGame, type SaveSummary } from "@/game/GameContext";
import { formatSaveDate, readAutosaveMeta, type AutosaveMeta } from "@/game/autosave";
import { useSettings } from "@/audio/SettingsContext";
import { stopSpeech } from "@/audio/speech";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { registeredUser, useAuth } from "@/auth/AuthContext";
import { AuthDialog } from "@/auth/AuthDialog";
import { useFullscreen } from "@/hooks/useFullscreen";
import { useTrackSwitch } from "@/hooks/useTrackSwitch";
import { scenes } from "@/game/scenes";
import { LangSwitch } from "@/components/LangSwitch";
import { CloseButton } from "./CloseButton";
import { useT } from "@/i18n";

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Kürzer als der Titel der Szene; ohne Eintrag gilt der Titel. */
const SCENE_LABEL: Record<string, string> = {
  apartment: "Wohnung 2611",
  hallway: "Korridor 26",
  apt2612: "Wohnung 2612 — Bodo",
  apt2613: "Wohnung 2613 — Philippe",
  sectorDoor: "Quadrantenschleuse E67/E71",
  elevator: "Aufzug — E67",
  floor1Lobby: "Lobby Etage 1 — E67",
  passage: "Verbindungsgang E67↔E71",
  e71Lobby: "Gebäude E71 — Empfang",
  corridor15: "Korridor 15 — E71",
  room1534: "Zimmer 1534",
  corridor36: "Korridor 36 — E67",
  corridor46: "Korridor 46 — E67",
  corridor56: "Korridor 56 — E67",
};

export function PauseMenu({ open, onClose }: Props) {
  const t = useT();
  const { saveGame, loadGame, listSaves, deleteSave } = useGame();
  const settings = useSettings();
  const { user: session, signOut } = useAuth();
  const user = registeredUser(session);
  const track = useTrackSwitch();
  const fullscreen = useFullscreen();
  const [slots, setSlots] = useState<Array<SaveSummary | null>>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [autosave, setAutosave] = useState<AutosaveMeta | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [busySlot, setBusySlot] = useState<number | null>(null);
  /** Ein zweiter Klick löscht wirklich. */
  const [confirmSlot, setConfirmSlot] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    setConfirmSlot(null);
    setAutosave(readAutosaveMeta());
    let cancelled = false;
    listSaves().then((s) => {
      if (!cancelled) setSlots(s);
    });
    return () => {
      cancelled = true;
    };
  }, [open, listSaves, user?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 1800);
  };

  return (
    <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/85 px-4 phone:px-0">
      <div className="fade-in relative max-h-[92%] phone:h-full phone:max-h-full phone:max-w-none w-full max-w-2xl overflow-y-auto rounded-sm border border-amber-glow/50 bg-background p-6 shadow-[0_0_60px_rgba(0,0,0,0.85)]">
        <CloseButton
          onClick={onClose}
          label="Fortsetzen"
          className="sticky top-0 z-10 float-right"
        />
        <div className="mb-5 flex items-center justify-between pr-10">
          <h2 className="font-display text-xl uppercase tracking-[0.3em] text-amber-glow amber-glow">
            {t("Pause")}
          </h2>
        </div>

        <LangSwitch className="mb-4" />

        {/* Toggles */}
        <section className="mb-6 space-y-3 border border-border bg-black/40 p-4">
          <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">{t("Audio")}</div>

          <ToggleRow
            label={t("Hintergrundmusik")}
            checked={settings.musicEnabled}
            onChange={settings.toggleMusic}
          />
          <SliderRow
            label={t("Musik-Lautstärke")}
            value={settings.musicVolume}
            disabled={!settings.musicEnabled}
            onChange={(v) => settings.set({ musicVolume: v })}
          />

          {/* Auf dem Handy statt in der Kopfleiste. */}
          {track.available && settings.musicEnabled && (
            <div className="hidden items-center gap-3 phone:flex">
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                {t("Titel: {name}", { vars: { name: track.title } })}
              </span>
              <button
                type="button"
                onClick={track.prev}
                aria-label={t("Vorheriger Titel")}
                className="tap flex items-center justify-center rounded-sm border border-amber-glow/50 text-amber-glow"
              >
                <ChevronLeft aria-hidden />
              </button>
              <button
                type="button"
                onClick={track.next}
                aria-label={t("Nächster Titel")}
                className="tap flex items-center justify-center rounded-sm border border-amber-glow/50 text-amber-glow"
              >
                <ChevronRight aria-hidden />
              </button>
            </div>
          )}

          <ToggleRow
            label={t("Vertonte Dialoge")}
            checked={settings.ttsEnabled}
            onChange={() => {
              settings.toggleTts();
              if (settings.ttsEnabled) stopSpeech();
            }}
          />

          <SliderRow
            label={t("Sound-Effekte")}
            value={settings.sfxVolume}
            onChange={(v) => settings.set({ sfxVolume: v })}
          />
        </section>

        {fullscreen.supported && (
          <button
            type="button"
            onClick={fullscreen.toggle}
            className="tap mb-6 hidden w-full rounded-sm border border-amber-glow/50 px-3 text-xs uppercase tracking-widest text-amber-glow phone:block"
          >
            {fullscreen.active ? t("Vollbild verlassen") : t("Vollbild einschalten")}
          </button>
        )}

        {/* Save slots */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
              {t("Spielstände")}
            </div>
            {user ? (
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                <span className="truncate max-w-[180px]">{user.email}</span>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="tap rounded-sm border border-border px-2 py-1 hover:border-destructive hover:text-destructive"
                >
                  {t("Abmelden")}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="tap rounded-sm border border-amber-glow/60 px-2 py-1 text-[10px] uppercase tracking-widest text-amber-glow hover:bg-amber-glow/10"
              >
                {t("Anmelden")}
              </button>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            {autosave
              ? t("Automatisch gesichert in diesem Browser: {stand}", {
                  vars: {
                    stand: [autosave.sceneTitle && t(autosave.sceneTitle), formatSaveDate(autosave.savedAt)]
                      .filter(Boolean)
                      .join(" · "),
                  },
                })
              : t("Dein Fortschritt wird in diesem Browser automatisch gesichert.")}
          </p>

          {!user && (
            <p className="rounded-sm border border-amber-glow/30 bg-amber-glow/5 p-3 text-xs italic text-muted-foreground">
              {t("Für feste Spielstände in der Cloud bitte mit E-Mail oder Google anmelden. Damit spielst du auch auf anderen Geräten weiter.")}
            </p>
          )}

          {slots.map((slot, i) => (
            <div
              key={i}
              className="flex flex-col gap-2 border border-border bg-black/30 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="font-mono-crt text-xs uppercase tracking-widest text-amber-glow">
                  {t("Slot {n}", { vars: { n: i + 1 } })}
                </div>
                {slot ? (
                  <div className="mt-1 truncate text-sm text-foreground">
                    {t(SCENE_LABEL[slot.scene] ?? scenes[slot.scene]?.title ?? "Spielstand")}{" "}
                    <span className="text-muted-foreground">
                      ·{" "}
                      {t(slot.inventoryCount === 1 ? "{n} Item" : "{n} Items", {
                        vars: { n: slot.inventoryCount },
                      })}{" "}
                      · {formatSaveDate(slot.savedAt)}
                    </span>
                  </div>
                ) : (
                  <div className="mt-1 text-sm italic text-muted-foreground">{t("— leer —")}</div>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  disabled={!user || busySlot === i}
                  onClick={async () => {
                    if (!user) {
                      setAuthOpen(true);
                      return;
                    }
                    setBusySlot(i);
                    try {
                      await saveGame(i);
                      setSlots(await listSaves());
                      flash(t("Slot {n} gespeichert.", { vars: { n: i + 1 } }));
                    } catch (e) {
                      flash(t(e instanceof Error ? e.message : "Speichern fehlgeschlagen."));
                    } finally {
                      setBusySlot(null);
                    }
                  }}
                  className="tap rounded-sm border border-amber-glow/50 px-3 py-1 text-xs uppercase tracking-widest text-amber-glow transition hover:bg-amber-glow/10 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  {t("Speichern")}
                </button>
                <button
                  type="button"
                  disabled={!slot || busySlot === i}
                  onClick={async () => {
                    setBusySlot(i);
                    try {
                      const ok = await loadGame(i);
                      if (ok) {
                        flash(t("Slot {n} geladen.", { vars: { n: i + 1 } }));
                        onClose();
                      } else {
                        flash(t("Laden fehlgeschlagen."));
                      }
                    } finally {
                      setBusySlot(null);
                    }
                  }}
                  className="tap rounded-sm border border-phosphor/50 px-3 py-1 text-xs uppercase tracking-widest text-phosphor transition hover:bg-phosphor/10 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  {t("Laden")}
                </button>
                <button
                  type="button"
                  disabled={!slot || busySlot === i}
                  onBlur={() => setConfirmSlot(null)}
                  aria-label={t("Slot {n} löschen", { vars: { n: i + 1 } })}
                  onClick={async () => {
                    if (confirmSlot !== i) {
                      setConfirmSlot(i);
                      return;
                    }
                    setConfirmSlot(null);
                    setBusySlot(i);
                    try {
                      await deleteSave(i);
                      setSlots(await listSaves());
                      flash(t("Slot {n} gelöscht.", { vars: { n: i + 1 } }));
                    } catch {
                      flash(t("Löschen fehlgeschlagen."));
                    } finally {
                      setBusySlot(null);
                    }
                  }}
                  className="tap rounded-sm border border-border px-2 py-1 text-xs uppercase tracking-widest text-muted-foreground transition hover:border-destructive hover:text-destructive disabled:cursor-not-allowed disabled:opacity-30"
                >
                  {confirmSlot === i ? t("Löschen?") : "✕"}
                </button>
              </div>
            </div>
          ))}
        </section>

        {notice && (
          <div className="mt-4 text-center text-xs uppercase tracking-widest text-amber-glow amber-glow">
            {notice}
          </div>
        )}

        <p className="mt-5 text-center text-xs italic text-muted-foreground phone:hidden">
          {t("ESC schließt das Menü.")}
        </p>

        <div className="mt-3 text-center font-mono-crt text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          {t("Kontakt:")}{" "}
          <a
            href="mailto:stephan.doerner@posteo.de"
            className="text-amber-glow/80 underline-offset-4 hover:underline hover:text-amber-glow"
          >
            stephan.doerner@posteo.de
          </a>
        </div>
      </div>
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="tap flex cursor-pointer items-center justify-between gap-4">
      <span className="text-sm text-foreground">{label}</span>
      <button
        type="button"
        onClick={onChange}
        aria-pressed={checked}
        className={`relative h-6 w-12 origin-right rounded-full phone:[transform:scale(var(--tb))] border transition ${
          checked ? "border-amber-glow bg-amber-glow/30" : "border-border bg-black/40"
        }`}
      >
        <span
          className={`absolute top-[2px] h-[18px] w-[18px] rounded-full transition-all ${
            checked ? "left-[26px] bg-amber-glow" : "left-[2px] bg-muted-foreground"
          }`}
        />
      </button>
    </label>
  );
}

function SliderRow({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`flex items-center gap-3 ${disabled ? "opacity-40" : ""}`}>
      <span className="w-40 text-sm text-muted-foreground">{label}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="tap flex-1 accent-amber-glow"
      />
      <span className="w-10 text-right font-mono-crt text-xs text-amber-glow">
        {Math.round(value * 100)}
      </span>
    </div>
  );
}
