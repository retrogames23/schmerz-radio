# Dialoge bearbeiten

Die Dialoge liegen in `src/game/dialogs/`, je Figur oder Schauplatz eine Datei
(zum Beispiel `hanne.ts`, `gericht.ts`). `src/game/dialogs/index.ts` führt sie
zusammen. Sie werden direkt dort bearbeitet.

- Ändern darf man frei `text`, `subtext` und die Texte in `choices`.
- `id`, `next`, `requires`, `hiddenWhen` und `action` steuern den Ablauf. Wer
  sie ändert, sollte danach `bun run quest:solve` laufen lassen.
- Flags immer als festen Text setzen (`setFlag("…")`), sonst erkennt
  `quest:check` sie nicht.
- Ein geänderter Satz verliert seine Sprachaufnahme, siehe
  `docs/vertonung.md`.
- Begriffe und Fakten richten sich nach `LORE.md`.

Danach: `bun test src` und `bun run lore:check`.

## Export und Import als YAML (außer Betrieb)

`export-dialogs.mjs` und `import-dialogs.mjs` stammen aus der Zeit, als alle
Dialoge in einer einzigen Datei standen. Der Export findet die Dialoge seit der
Aufteilung nicht mehr und bricht ab; ohne ihn ist auch der Import nicht
brauchbar.
