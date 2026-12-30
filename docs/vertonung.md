# Vertonung

- Das Spiel spielt nur gespeicherte Aufnahmen ab (Speicher `tts-cache`, Datei `<Schlüssel>.mp3`). Fehlt eine, spricht die Stimme des Browsers. Spielen kostet nie Tokens.
- Aufnahmen entstehen nur auf der Seite `/vertonung`. Sie ist nirgends verlinkt und nur für Konten in `voice_admins` offen.
- Die Liste der Zeilen kommt direkt aus Dialogen, Sanitäter-Szene und Fernsehmeldungen (`src/audio/voiceLines.ts`). Neue und geänderte Sätze stehen dort von selbst als fehlend.
- Der Schlüssel hängt an Stimme, Einstellungen und gesprochenem Text (`src/audio/voices.ts`, `src/audio/germanNumbers.ts`). Wer daran etwas ändert, macht die betroffenen Aufnahmen ungültig und muss sie neu bezahlen.
- Jede Zeile trägt sich vor dem Auftrag in `voice_lines` ein (`src/audio/voiceStudio.ts`). Bei unklarem Ausgang bleibt sie gesperrt. Einträge nie löschen.

## Konto freischalten

Einmal nach dem Veröffentlichen, im SQL-Editor der Datenbank:

```sql
INSERT INTO public.voice_admins (user_id)
SELECT id FROM auth.users WHERE email = 'ADRESSE DES KONTOS';
```
