import { Link } from "@tanstack/react-router";
import ambientWalkSource from "@/game/ambientWalk.ts?raw";
import rainPolicySource from "@/game/rainPolicy.ts?raw";
import { useEffect, useRef, useState } from "react";
import { LogIn, LogOut, Volume2, VolumeX } from "lucide-react";
import { AuthDialog } from "@/auth/AuthDialog";
import { registeredUser, useAuth } from "@/auth/AuthContext";
import titleTrackAsset from "@/assets/the-glass-hour.mp3.asset.json";
import { formatSaveDate, readAutosaveMeta, type AutosaveMeta } from "@/game/autosave";
import { ImpressumOverlay } from "./ImpressumOverlay";
import { OpenSourceOverlay } from "./OpenSourceOverlay";
import { CreditsOverlay } from "./CreditsOverlay";
import { DonationModal } from "@/components/donation/DonationModal";
import titleArtwork from "@/assets/title/schmerz-radio-v1.jpg";
import { RainOverlay } from "./RainOverlay";
import { useRainEnabled } from "./useRainEnabled";
import { isDevMode } from "@/dev/devMode";
import { useInstallApp } from "@/hooks/useInstallApp";
import { InstallAppHelp } from "./InstallAppHelp";
import { LangSwitch } from "@/components/LangSwitch";
import { useT } from "@/i18n";

const titleTrack = titleTrackAsset.url;

// Echter Quelltext dieses Spiels läuft über den gemalten Monitor.
const TITLE_CRT_LINES = [
  "// src/game/ambientWalk.ts",
  ...ambientWalkSource.split("\n"),
  "",
  "// src/game/rainPolicy.ts",
  ...rainPolicySource.split("\n"),
  "",
].map((line) => line.replace(/\t/g, "  "));
const TITLE_CRT_DURATION_S = Math.round(TITLE_CRT_LINES.length * 1.4);

const PRE_ALPHA_WARNING_UI_TEXT = {
  title: "Bevor es losgeht",
  body: "Schmerz-Radio ist ein Hobbyprojekt und wird weiterentwickelt. Wenn dir ein Fehler auffällt, schreib mir gern.",
  acknowledge: "Spiel starten",
  cancel: "Abbrechen",
} as const;

const OVERWRITE_NOTICE =
  "Dein automatischer Spielstand wird überschrieben, sobald du im neuen Spiel vorankommst.";

interface Props {
  onStart: (mode: "new" | "resume") => void;
}

export function TitleScreen({ onStart }: Props) {
  const t = useT();
  const rainEnabled = useRainEnabled();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startedRef = useRef(false);
  const [musicOn, setMusicOn] = useState(false);
  const [impressumOpen, setImpressumOpen] = useState(false);
  const [ossOpen, setOssOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [warningOpen, setWarningOpen] = useState(false);
  const [donationOpen, setDonationOpen] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const { user: authUser, loading: authLoading, signOut } = useAuth();
  const user = registeredUser(authUser);
  const installApp = useInstallApp();
  // Auf dem Handy stehen die übrigen Links erst hinter „Mehr“.
  const [moreOpen, setMoreOpen] = useState(false);
  const extra = moreOpen ? "" : "phone:hidden";
  // Erst nach dem Mounten lesen: Der Server kennt den Browserspeicher nicht.
  const [autosave, setAutosave] = useState<AutosaveMeta | null>(null);
  useEffect(() => setAutosave(readAutosaveMeta()), []);
  useEffect(() => {
    // Im Dev-Modus (?dev=1) startet die Titelmusik nicht automatisch.
    if (isDevMode()) return;
    const a = new Audio(titleTrack);
    a.loop = true;
    a.volume = 0.45;
    audioRef.current = a;

    // Try to autoplay; if the browser blocks it, start on the first user interaction.
    const tryPlay = () => {
      a.play()
        .then(() => setMusicOn(true))
        .catch(() => setMusicOn(false));
    };
    tryPlay();

    const onFirstInteract = () => {
      if (startedRef.current) return;
      if (a.paused) {
        a.play()
          .then(() => setMusicOn(true))
          .catch(() => {});
      }
      window.removeEventListener("pointerdown", onFirstInteract);
      window.removeEventListener("keydown", onFirstInteract);
    };
    window.addEventListener("pointerdown", onFirstInteract);
    window.addEventListener("keydown", onFirstInteract);

    return () => {
      a.pause();
      audioRef.current = null;
      window.removeEventListener("pointerdown", onFirstInteract);
      window.removeEventListener("keydown", onFirstInteract);
    };
  }, []);

  // Hinweis: Das lokale WebLLM-Modell wird NICHT mehr vom Titelbildschirm
  // vorgeladen. Stattdessen startet das Vorladen erst, wenn der Spieler
  // erstmals die Cloud-Soft-Limit-Spendenaufforderung sieht (siehe
  // DonationGate). Spieler, die nie an dieses Limit kommen, müssen die
  // GB-große Modelldatei nie herunterladen.

  const toggleMusic = () => {
    let a = audioRef.current;
    if (!a) {
      // Dev-Modus: Audio wird erst beim manuellen Einschalten erzeugt.
      a = new Audio(titleTrack);
      a.loop = true;
      a.volume = 0.45;
      audioRef.current = a;
    }
    if (musicOn) {
      a.pause();
      setMusicOn(false);
    } else {
      void a
        .play()
        .then(() => setMusicOn(true))
        .catch(() => setMusicOn(false));
    }
  };

  const handleStartRequest = () => {
    setWarningOpen(true);
  };

  const handleConfirmStart = (mode: "new" | "resume") => {
    // Stop title music before entering the game (game has its own playlist).
    startedRef.current = true;
    const a = audioRef.current;
    if (a) {
      a.pause();
      a.currentTime = 0;
      a.src = "";
      audioRef.current = null;
    }
    setMusicOn(false);
    setWarningOpen(false);
    onStart(mode);
  };

  return (
    <div className="relative flex h-full min-h-full flex-col items-center overflow-hidden bg-black px-6 text-center phone:px-[max(1rem,var(--safe-left),var(--safe-right))]">
      {/* Painted key art as the backdrop. */}
      <img
        src={titleArtwork}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        width={1920}
        height={1280}
        fetchPriority="high"
        decoding="async"
      />
      {/* Animated rain on top of the painted artwork — desktop only. */}
      {rainEnabled && <RainOverlay />}

      {/* Slowly scrolling phosphor text on the painted CRT monitor. */}
      <div className="title-art-frame" aria-hidden="true">
        <div className="title-art-cover">
          <div className="title-crt-screen">
            <div
              className="title-crt-scroll"
              style={{ animationDuration: `${TITLE_CRT_DURATION_S}s` }}
            >
              {[0, 1].map((copy) => (
                <div key={copy}>
                  {TITLE_CRT_LINES.map((line, i) => (
                    <div key={i}>{line || "\u00a0"}</div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Vignette + darken so foreground text stays readable on top of the art. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.25) 35%, rgba(0,0,0,0.55) 70%, rgba(0,0,0,0.85) 100%)",
        }}
      />
      <div className="scanlines pointer-events-none absolute inset-0 opacity-25" />
      <div className="amber-vignette pointer-events-none opacity-25" />

      <button
        type="button"
        onClick={toggleMusic}
        aria-label={musicOn ? t("Musik ausschalten") : t("Musik einschalten")}
        className="tap absolute right-4 top-4 z-30 flex phone:right-[max(0.75rem,var(--safe-right))] phone:top-3 phone:justify-center phone:p-0 items-center gap-2 rounded-sm border border-amber-glow/50 bg-background/70 px-3 py-2 font-mono-crt text-xs uppercase tracking-widest text-amber-glow transition hover:bg-amber-glow/15"
      >
        {musicOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        <span className="phone:hidden">{musicOn ? t("Musik AN") : t("Musik AUS")}</span>
      </button>

      <LangSwitch className="absolute right-4 top-16 z-30 phone:right-[calc(max(0.75rem,var(--safe-right))+3.25rem)] phone:top-3" />

      {!authLoading && (
        <div className="absolute left-4 top-4 z-30 flex items-center gap-3 font-mono-crt text-xs text-amber-glow phone:left-[max(0.75rem,var(--safe-left))] phone:top-3">
          <button
            type="button"
            onClick={() => (user ? void signOut() : setAuthOpen(true))}
            className="tap flex items-center gap-2 rounded-sm border border-amber-glow/50 bg-background/70 px-3 py-2 uppercase tracking-widest transition hover:bg-amber-glow/15"
          >
            {user ? <LogOut className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
            {user ? t("Abmelden") : t("Anmelden")}
          </button>
          {user?.email && (
            <span className="max-w-[14rem] truncate text-foreground/80 text-shadow-hard phone:hidden">
              {user.email}
            </span>
          )}
        </div>
      )}

      {/* Title + tagline pinned in the upper third (where the artwork has sky). */}
      <div className="relative z-20 mt-[8vh] w-full phone:landscape:mt-[4vh]">
        <p className="font-mono-crt text-xs uppercase tracking-[0.5em] text-amber-glow/70 phone:tracking-[0.25em] phone:landscape:hidden">
          {t("Gebäude E67 · Sektor 28")}
        </p>

        <h1 className="mt-4 font-display uppercase tracking-[0.18em] text-foreground text-shadow-hard -mr-[0.18em] whitespace-nowrap text-4xl sm:text-[min(6rem,8.6vw)] phone:portrait:text-[min(2.25rem,8vw)] phone:landscape:mt-0 phone:landscape:text-4xl">
          <span aria-hidden="true">
            SCHMERZ
            <span className="mx-3 phone:mx-1.5 amber-glow text-amber-glow">·</span>
            RADIO
          </span>
          <span className="sr-only">{t("SCHMERZ·RADIO – Ein Cozypunk-Point-&-Click-Adventure")}</span>
        </h1>

        <div className="mt-3 font-mono-crt text-xl text-amber-glow amber-glow sm:text-2xl phone:landscape:mt-0">
          {t("auf 104,6")}
        </div>

        <p className="mx-auto mt-6 max-w-xl phone:landscape:mt-1 font-display text-base italic leading-relaxed text-foreground/85 sm:text-lg font-semibold phone:text-sm">
          {t("Ein klassisches Cozypunk-Point-&-Click-Adventure")}
        </p>

        <div
          className={`relative z-30 flex flex-col items-center gap-3 phone:mt-[7vh] phone:landscape:mt-4 phone:landscape:flex-row phone:landscape:items-stretch phone:landscape:justify-center ${
            autosave ? "mt-14 sm:mt-28" : "mt-40"
          }`}
        >
          {autosave && (
            <button
              type="button"
              onClick={() => handleConfirmStart("resume")}
              className="pointer-events-auto relative z-30 rounded-sm border border-amber-glow bg-background/85 px-4 py-3 sm:px-8 phone:landscape:px-5 font-display text-amber-glow backdrop-blur-sm transition hover:bg-amber-glow/15"
            >
              <span className="block whitespace-nowrap text-base uppercase tracking-[0.4em] phone:tracking-[0.2em] amber-glow">
                {t("▸ Weiterspielen")}
              </span>
              <span className="mt-1 block font-mono-crt text-xs text-foreground/80">
                {[t(autosave.sceneTitle ?? ""), formatSaveDate(autosave.savedAt)]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={handleStartRequest}
            className="pointer-events-auto relative z-30 rounded-sm border border-amber-glow/70 bg-background/80 px-8 phone:landscape:px-5 py-3 font-display text-base uppercase tracking-[0.4em] phone:tracking-[0.2em] text-amber-glow backdrop-blur-sm transition hover:bg-amber-glow/15 amber-glow whitespace-nowrap"
          >
            {autosave ? t("▸ Neues Spiel") : t("▸ Spiel beginnen")}
          </button>
        </div>
      </div>

      {/* Spacer pushes the footer to the bottom. */}
      <div className="flex-1" />

      {/* Fußzeile: zwei Reihen; auf dem Handy nur das Wichtigste und „Mehr“. */}
      <div
        className={`relative z-10 mb-6 w-full max-w-4xl phone:mb-[max(0.5rem,var(--safe-bottom))] ${
          moreOpen
            ? "phone:absolute phone:inset-x-0 phone:bottom-0 phone:z-40 phone:mx-auto phone:max-h-full phone:w-[calc(100%-2rem)] phone:overflow-y-auto phone:bg-background"
            : ""
        }`}
      >
        <div className="rounded-sm border border-amber-glow/25 bg-background/65 px-5 py-3 backdrop-blur-sm phone:px-2 phone:py-0">
          <div
            className={`flex flex-wrap items-center justify-center gap-x-6 gap-y-2 phone:gap-y-0 font-mono-crt text-sm uppercase tracking-[0.22em] text-amber-glow/85 phone:tracking-[0.08em] ${
              installApp.mode ? "" : extra
            }`}
          >
            {installApp.mode && (
              <button
                type="button"
                onClick={() =>
                  installApp.mode === "prompt" ? void installApp.prompt() : setInstallHelpOpen(true)
                }
                className="tap transition hover:text-amber-glow"
              >
                {t("Als App installieren")}
              </button>
            )}
            <button
              type="button"
              onClick={() => setDonationOpen(true)}
              className={`tap transition hover:text-amber-glow ${extra}`}
            >
              {t("☕ Buy me a coffee")}
            </button>
            <FooterDot />
            <a
              href="https://lovable.dev/invite/LN0I260"
              target="_blank"
              rel="noopener noreferrer"
              className={`tap inline-flex items-center gap-1.5 transition hover:text-amber-glow ${extra}`}
            >
              <span className="text-base leading-none">♥</span>
              <span>{t("Built with Lovable")}</span>
            </a>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono-crt text-sm uppercase tracking-[0.22em] text-muted-foreground phone:mt-0 phone:gap-x-5 phone:gap-y-0 phone:tracking-[0.08em]">
            <button
              type="button"
              onClick={() => setImpressumOpen(true)}
              className="tap transition hover:text-amber-glow"
            >
              {t("Impressum")}
            </button>
            <FooterDot />
            <button
              type="button"
              onClick={() => setCreditsOpen(true)}
              className={`tap transition hover:text-amber-glow ${extra}`}
            >
              {t("Inspirationen & Dank")}
            </button>
            <FooterDot />
            <Link
              to="/dsa"
              className="tap inline-flex items-center justify-center transition hover:text-amber-glow"
            >
              <span className="phone:hidden">{t("Direkt zum DSA-Soloabenteuer")}</span>
              <span className="hidden phone:inline">{t("DSA-Soloabenteuer")}</span>
            </Link>
            <FooterDot />
            <a
              href="mailto:stephan.doerner@posteo.de"
              className={`tap inline-flex items-center justify-center transition hover:text-amber-glow ${extra}`}
            >
              {t("Kontakt: stephan.doerner@posteo.de")}
            </a>
            <FooterDot />
            <button
              type="button"
              onClick={() => setOssOpen(true)}
              className={`tap transition hover:text-amber-glow ${extra}`}
            >
              {t("Freie-Software-Komponenten & Lizenzen")}
            </button>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className="tap hidden text-amber-glow phone:block"
            >
              {moreOpen ? t("Weniger") : t("Mehr")}
            </button>
          </div>
        </div>
      </div>

      {installHelpOpen && <InstallAppHelp onClose={() => setInstallHelpOpen(false)} />}
      <ImpressumOverlay open={impressumOpen} onClose={() => setImpressumOpen(false)} />
      <OpenSourceOverlay open={ossOpen} onClose={() => setOssOpen(false)} />
      <CreditsOverlay
        open={creditsOpen}
        onClose={() => setCreditsOpen(false)}
        onOpenOss={() => setOssOpen(true)}
      />
      <AuthDialog open={authOpen && !user} onClose={() => setAuthOpen(false)} />
      <DonationModal open={donationOpen} onClose={() => setDonationOpen(false)} variant="manual" />

      {warningOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4 phone:py-2"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pre-alpha-warning-title"
        >
          <div className="scanlines pointer-events-none absolute inset-0 opacity-30" />
          <div className="relative max-h-full w-full max-w-lg overflow-y-auto rounded-sm border border-amber-glow/60 bg-background/95 p-6 text-left phone:p-4 shadow-[0_0_40px_rgba(255,170,60,0.25)]">
            <h2
              id="pre-alpha-warning-title"
              className="font-display text-xl uppercase tracking-[0.25em] text-amber-glow amber-glow"
            >
              {t(PRE_ALPHA_WARNING_UI_TEXT.title)}
            </h2>
            <p className="mt-4 font-mono-crt text-sm leading-relaxed text-foreground">
              {t(PRE_ALPHA_WARNING_UI_TEXT.body)}
            </p>
            {autosave && (
              <p className="mt-3 font-mono-crt text-sm leading-relaxed text-amber-glow">
                {t(OVERWRITE_NOTICE)}
              </p>
            )}
            <div className="mt-6 flex flex-col gap-2 phone:mt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setWarningOpen(false)}
                className="tap rounded-sm border border-muted-foreground/40 bg-transparent px-4 py-2 font-mono-crt text-xs uppercase tracking-[0.3em] text-muted-foreground transition hover:border-muted-foreground hover:text-foreground"
              >
                {t(PRE_ALPHA_WARNING_UI_TEXT.cancel)}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmStart("new")}
                autoFocus
                className="tap rounded-sm border border-amber-glow/70 bg-amber-glow/10 px-4 py-2 font-mono-crt text-xs uppercase tracking-[0.3em] text-amber-glow transition hover:bg-amber-glow/20 amber-glow"
              >
                {t(PRE_ALPHA_WARNING_UI_TEXT.acknowledge)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Trennpunkt der Fußzeile; auf dem Handy trennt schon der Abstand. */
function FooterDot() {
  return (
    <span aria-hidden="true" className="text-muted-foreground/50 phone:hidden">
      ·
    </span>
  );
}
