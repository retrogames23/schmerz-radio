import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { getLang } from "@/i18n";

/** Rücksprung nach einer Konto-Mail. Die Sprache darin bestimmt auch die der Mail (auth-mail.tsx). */
const mailReturn = () =>
  window.location.origin + (getLang() === "en" ? "/?lang=en" : "");

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signInEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signInGoogle: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  /** Schickt den Link zum Zurücksetzen des Passworts. */
  requestPasswordReset: (email: string) => Promise<{ error?: string }>;
  setNewPassword: (password: string) => Promise<{ error?: string }>;
  /** Womit der Link aus einer Konto-Mail geendet hat, falls es etwas zu tun gibt. */
  mailLink: MailLinkState;
  clearMailLink: () => void;
}

/** "recovery": neues Passwort festlegen. "expired": Link abgelaufen oder benutzt. */
export type MailLinkState = "recovery" | "expired" | null;

/** Abgelaufene Links kommen mit einem Fehler in der Adresse hinter „#“ zurück. */
export function isExpiredMailLink(hash: string): boolean {
  return new URLSearchParams(hash.replace(/^#/, "")).get("error_code") === "otp_expired";
}

/**
 * Das übergebene Konto, wenn es ein echtes ist. Anonyme Konten entstehen
 * still in der Kneipe und dürfen den Anmelde-Knopf nicht verdecken.
 */
export function registeredUser(user: User | null): User | null {
  return user && !user.is_anonymous ? user : null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mailLink, setMailLink] = useState<MailLinkState>(null);

  useEffect(() => {
    if (isExpiredMailLink(window.location.hash)) {
      setMailLink("expired");
      const { pathname, search } = window.location;
      window.history.replaceState(window.history.state, "", pathname + search);
    }
    // 1. Subscribe FIRST so we don't miss the initial event.
    const { data: sub } = supabase.auth.onAuthStateChange((event, sess) => {
      if (event === "PASSWORD_RECOVERY") setMailLink("recovery");
      setSession(sess);
      // Token-Refresh liefert ein neues user-Objekt für dasselbe Konto —
      // Referenz stabil halten, damit Abhängige nicht neu laden.
      setUser((prev) => {
        const next = sess?.user ?? null;
        if (prev && next && prev.id === next.id && prev.updated_at === next.updated_at) return prev;
        return next;
      });
    });
    // 2. Then load any persisted session.
    supabase.auth
      .getSession()
      .then(({ data }) => {
        setSession(data.session);
        setUser(data.session?.user ?? null);
      })
      .finally(() => setLoading(false));
    return () => sub.subscription.unsubscribe();
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return error ? { error: error.message } : {};
  }, []);

  const signUpEmail = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: mailReturn(),
      },
    });
    return error ? { error: error.message } : {};
  }, []);

  const signInGoogle = useCallback(async () => {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      return {
        error:
          result.error instanceof Error
            ? result.error.message
            : String(result.error),
      };
    }
    return {};
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: mailReturn(),
    });
    return error ? { error: error.message } : {};
  }, []);

  const setNewPassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    return error ? { error: error.message } : {};
  }, []);

  const clearMailLink = useCallback(() => setMailLink(null), []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading,
      signInEmail,
      signUpEmail,
      signInGoogle,
      signOut,
      requestPasswordReset,
      setNewPassword,
      mailLink,
      clearMailLink,
    }),
    [
      user,
      session,
      loading,
      signInEmail,
      signUpEmail,
      signInGoogle,
      signOut,
      requestPasswordReset,
      setNewPassword,
      mailLink,
      clearMailLink,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}