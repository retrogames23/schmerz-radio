import { useState } from "react";
import { createPortal } from "react-dom";
import { useBackToClose } from "@/hooks/useBackButton";
import { useAuth } from "./AuthContext";
import { useT } from "@/i18n";

interface Props {
  open: boolean;
  onClose: () => void;
}

type Mode = "signin" | "signup" | "forgot";

const TITLE: Record<Mode, string> = {
  signin: "Anmelden",
  signup: "Account anlegen",
  forgot: "Passwort vergessen",
};

export function AuthDialog({ open, onClose }: Props) {
  const t = useT();
  const { signInEmail, signUpEmail, signInGoogle, requestPasswordReset } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useBackToClose(onClose, open);

  if (!open) return null;

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setInfo(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (mode === "forgot") {
      setBusy(true);
      const sent = await requestPasswordReset(email);
      setBusy(false);
      if (sent.error) setError(translateError(sent.error));
      else
        setInfo(
          "Gibt es zu dieser Adresse ein Konto, ist jetzt eine E-Mail unterwegs. Klicke darin auf „Neues Passwort festlegen“. Nichts da? Sieh auch im Spam-Ordner nach.",
        );
      return;
    }
    if (!email || !password) {
      setError("Bitte E-Mail und Passwort eingeben.");
      return;
    }
    if (mode === "signup" && password.length < 6) {
      setError("Passwort muss mindestens 6 Zeichen haben.");
      return;
    }
    setBusy(true);
    const result =
      mode === "signin" ? await signInEmail(email, password) : await signUpEmail(email, password);
    setBusy(false);
    if (result.error) {
      setError(translateError(result.error));
      return;
    }
    if (mode === "signup") {
      setInfo(
        "Fast geschafft: Wir haben dir eine E-Mail geschickt. Klicke darin auf „E-Mail bestätigen“, dann kannst du dich anmelden. Nichts da? Sieh auch im Spam-Ordner nach.",
      );
    } else {
      onClose();
    }
  };

  const google = async () => {
    setError(null);
    setBusy(true);
    const result = await signInGoogle();
    setBusy(false);
    if (result.error) setError(translateError(result.error));
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[10000] grid min-h-dvh place-items-center overflow-y-auto bg-black/90 px-4 py-6">
      <div className="fade-in w-full max-w-md rounded-sm border border-amber-glow/50 bg-background p-6 shadow-[0_0_60px_rgba(0,0,0,0.85)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg uppercase tracking-[0.3em] text-amber-glow amber-glow">
            {t(TITLE[mode])}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground"
          >
            ✕
          </button>
        </div>

        <p className="mb-4 text-xs italic text-muted-foreground">
          {mode === "forgot"
            ? t("Gib deine E-Mail-Adresse ein. Wir schicken dir einen Link, mit dem du ein neues Passwort festlegst.")
            : t("Speicherstände werden sicher in der Cloud gespeichert.")}
        </p>

        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">
              {t("E-Mail")}
            </span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-sm border border-border bg-black/60 px-3 py-2 font-mono-crt text-sm text-foreground outline-none focus:border-amber-glow"
              required
            />
          </label>
          {mode !== "forgot" && (
            <label className="block">
              <span className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">
                {t("Passwort")}
              </span>
              <input
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-sm border border-border bg-black/60 px-3 py-2 font-mono-crt text-sm text-foreground outline-none focus:border-amber-glow"
                required
                minLength={mode === "signup" ? 6 : 1}
              />
            </label>
          )}
          {mode === "signin" && (
            <button
              type="button"
              className="tap text-xs text-muted-foreground underline-offset-4 hover:text-amber-glow hover:underline"
              onClick={() => switchMode("forgot")}
            >
              {t("Passwort vergessen?")}
            </button>
          )}
          {mode === "signup" && (
            <p className="rounded-sm border border-amber-glow/30 bg-amber-glow/5 px-3 py-2 text-[11px] leading-relaxed text-amber-glow/90">
              {t("Achtung: Bitte benutze ein Passwort, das du nirgendwo anders benutzt — und auf keinen Fall das Passwort deines E-Mail-Diensts.")}
            </p>
          )}

          {error && (
            <div className="rounded-sm border border-destructive/60 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {t(error)}
            </div>
          )}
          {info && (
            <div className="rounded-sm border border-amber-glow/40 bg-amber-glow/10 px-3 py-2 text-xs text-amber-glow">
              {t(info)}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-sm border border-amber-glow bg-amber-glow/10 px-4 py-2 text-xs uppercase tracking-widest text-amber-glow transition hover:bg-amber-glow/20 disabled:opacity-50"
          >
            {busy ? "…" : mode === "forgot" ? t("Link schicken") : t(TITLE[mode])}
          </button>
        </form>

        {mode !== "forgot" && (
          <>
            <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-widest text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              {t("oder")}
              <div className="h-px flex-1 bg-border" />
            </div>

            <button
              type="button"
              onClick={google}
              disabled={busy}
              className="w-full rounded-sm border border-border bg-black/40 px-4 py-2 text-xs uppercase tracking-widest text-foreground transition hover:border-amber-glow/60 hover:text-amber-glow disabled:opacity-50"
            >
              {t("Mit Google anmelden")}
            </button>
          </>
        )}

        <div className="mt-5 text-center text-xs text-muted-foreground">
          {mode === "signin" ? (
            <>
              {t("Noch kein Account?")}{" "}
              <button
                type="button"
                className="text-amber-glow underline-offset-4 hover:underline"
                onClick={() => switchMode("signup")}
              >
                {t("Registrieren")}
              </button>
            </>
          ) : (
            <>
              {mode === "forgot" ? t("Wieder eingefallen?") : t("Schon registriert?")}{" "}
              <button
                type="button"
                className="text-amber-glow underline-offset-4 hover:underline"
                onClick={() => switchMode("signin")}
              >
                {t("Anmelden")}
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function translateError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login")) return "E-Mail oder Passwort falsch.";
  if (m.includes("already registered") || m.includes("user already"))
    return "Diese E-Mail ist bereits registriert.";
  if (m.includes("rate limit")) return "Zu viele Versuche — bitte kurz warten.";
  if (m.includes("for security purposes"))
    return "Gerade wurde schon eine E-Mail verschickt. Bitte warte eine Minute.";
  if (m.includes("different from the old"))
    return "Das ist dein bisheriges Passwort. Bitte wähle ein anderes.";
  if (m.includes("weak") || m.includes("pwned"))
    return "Dieses Passwort ist zu leicht zu erraten. Bitte wähle ein anderes.";
  if (m.includes("session missing") || m.includes("session_not_found"))
    return "Der Link gilt nicht mehr. Bitte fordere einen neuen an.";
  if (m.includes("password")) return `Passwort wird nicht akzeptiert: ${msg}`;
  return msg;
}
