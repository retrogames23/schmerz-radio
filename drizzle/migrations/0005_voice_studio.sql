-- Vertonung: merkt sich jede Zeile, die bei ElevenLabs in Auftrag ging, damit
-- keine zweimal bezahlt wird. Nur der Server (service_role) liest und schreibt.
-- Löschen darf auch er nicht: Ein gelöschter Eintrag hieße „noch nie bezahlt“.
CREATE TABLE public.voice_lines (
  key text PRIMARY KEY,
  speaker text NOT NULL,
  spoken text NOT NULL,
  status text NOT NULL CHECK (status IN ('laeuft', 'fertig', 'abgelehnt', 'unklar')),
  history_id text,
  note text,
  claimed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.voice_lines ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.voice_lines FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE ON public.voice_lines TO service_role;

-- Konten, die vertonen dürfen. Bleibt hier leer; der Eintrag erfolgt von Hand.
CREATE TABLE public.voice_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
ALTER TABLE public.voice_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.voice_admins FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.voice_admins TO service_role;
