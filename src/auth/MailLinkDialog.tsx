import { useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "./AuthContext";
import { translateError } from "./AuthDialog";
import { useT } from "@/i18n";

const FIELD =
  "w-full rounded-sm border border-border bg-black/60 px-3 py-2 font-mono-crt text-sm text-foreground outline-none focus:border-amber-glow";
const BUTTON =
  "tap w-full rounded-sm border border-amber-glow bg-amber-glow/10 px-4 py-2 text-xs uppercase tracking-widest text-amber-glow transition hover:bg-amber-glow/20 disabled:opacity-50";

/** Öffnet sich nach dem Klick in einer Konto-Mail: neues Passwort oder Hinweis auf einen abgelaufenen Link. */
export function MailLinkDialog() {
  const t = useT();
  const { mailLink, clearMailLink, setNewPassword, user } = useAuth();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (!mailLink || typeof document === "undefined") return null;

  const close = () => {
    setPassword("");
    setRepeat("");
    setError(null);
    setDone(false);
    clearMailLink();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) return setError("Passwort muss mindestens 6 Zeichen haben.");
    if (password !== repeat) return setError("Die beiden Passwörter sind nicht gleich.");
    setBusy(true);
    const result = await setNewPassword(password);
    setBusy(false);
    if (result.error) setError(translateError(result.error));
    else setDone(true);
  };

  const notice =
    mailLink === "expired"
      ? "Dieser Link ist abgelaufen oder wurde schon benutzt. Melde dich an. Klappt das nicht, hilft dort „Passwort vergessen?“."
      : done
        ? "Dein neues Passwort gilt ab jetzt. Du bist angemeldet."
        : null;

  return createPortal(
    <div className="fixed inset-0 z-[10000] grid min-h-dvh place-items-center overflow-y-auto bg-black/90 px-4 py-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mail-link-title"
        className="fade-in w-full max-w-md rounded-sm border border-amber-glow/50 bg-background p-6 shadow-[0_0_60px_rgba(0,0,0,0.85)]"
      >
        <h2
          id="mail-link-title"
          className="mb-4 font-display text-lg uppercase tracking-[0.3em] text-amber-glow amber-glow phone:tracking-[0.15em]"
        >
          {mailLink === "expired" ? t("Link abgelaufen") : t("Neues Passwort")}
        </h2>
        {notice ? (
          <>
            <p className="mb-5 text-sm leading-relaxed text-foreground">{t(notice)}</p>
            <button type="button" onClick={close} className={BUTTON} autoFocus>
              {t("Weiter")}
            </button>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            {user?.email && <p className="text-xs text-muted-foreground">{t("Konto: {mail}", { vars: { mail: user.email } })}</p>}
            <PasswordField label={t("Neues Passwort")} value={password} onChange={setPassword} />
            <PasswordField label={t("Noch einmal")} value={repeat} onChange={setRepeat} />
            {error && (
              <div
                role="alert"
                className="rounded-sm border border-destructive/60 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {t(error)}
              </div>
            )}
            <button type="submit" disabled={busy} className={BUTTON}>
              {busy ? "…" : t("Passwort speichern")}
            </button>
            <button
              type="button"
              onClick={close}
              className="tap w-full text-xs text-muted-foreground hover:text-foreground"
            >
              {t("Altes Passwort behalten")}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}

function PasswordField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">
        {label}
      </span>
      <input
        type="password"
        autoComplete="new-password"
        required
        minLength={6}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={FIELD}
      />
    </label>
  );
}
