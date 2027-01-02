# Mehrsprachigkeit: Bauplan

Stand: 2.1.2027. Etappe 1 bis 6 sind gebaut, von Etappe 7 steht Akt I (Abschnitt 9). Die Entscheidungen in
Abschnitt 10 sind getroffen. Ton und Vorgehen der Übersetzung stehen in
`docs/UEBERSETZUNG.md`.

## 1. Ziel

Das Spiel soll weitere Sprachen zeigen können, zuerst Englisch. Deutsch bleibt das
Original. Wer auf Deutsch spielt, merkt von dem Umbau nichts.

Das Rollenspiel an Tjarks Tisch bleibt auch international DSA. Es nutzt dort aber
nicht das deutsche Regelwerk, sondern eigene, selbst geschriebene Regel- und
Welttexte (Abschnitt 6).

## 2. Ausgangslage

- Grob 165.000 Wörter in knapp 290 Dateien, KI-Anweisungen eingerechnet. Davon rund
  46.000 in Dialogen, 21.000 im Rollenspiel, 17.000 in Büchern.
- Die Logik hängt an festen Kennungen (Flags, Räume, Gegenstände, Zeilen), nicht am
  deutschen Text. Ausnahme ist das Rollenspiel.
- Es gibt kein Übersetzungssystem und keine Sprachauswahl.

## 3. Der Grundgedanke

**Der deutsche Satz bleibt im Code und ist zugleich der Schlüssel.**

Die Texte ziehen also nicht in Dateien um. Erst beim Anzeigen sieht das Spiel nach,
ob es für den Satz eine Übersetzung gibt. Fehlt sie, erscheint der deutsche.

```ts
t("Karte schließen")
t("{n} Wunden", { n: 2 })
```

Warum so und nicht mit Kennungen wie `dialog.mira.q1`:

- 46.000 Wörter Dialog bleiben, wo sie sind, mit Bedingungen und Folgen daneben.
- Spielstände brauchen keinen Umbau. Sie merken sich weiter den deutschen Text von
  Gegenständen und gewählten Antworten. Übersetzt wird erst die Anzeige.
- Dasselbe gilt für Sprechernamen: „NACHBARIN“ bleibt Kennung, angezeigt wird die
  Übersetzung.
- Ändert sich ein deutscher Satz, fällt seine Übersetzung auf. Der Prüflauf meldet
  sie als veraltet.

Nachteil: Derselbe deutsche Satz kann an zwei Stellen Verschiedenes meinen („Ja.“,
„Gut.“). Dafür gibt es eine Zusatzangabe, in Dialogen den Namen des Dialogs. Gesucht
wird zuerst mit Zusatz, dann ohne.

## 4. Die Bausteine

| Baustein | Aufgabe |
| --- | --- |
| `src/i18n/index.ts` | `t()`, aktive Sprache, Ein- und Mehrzahl, Datum, Beträge |
| `src/i18n/en/*.json` | Übersetzungen nach Bereichen, geladen nur bei Bedarf |
| `scripts/i18n-check.ts` | sammelt alle Texte, meldet fehlende, veraltete und überzählige |
| Testsprache `xx` | setzt jeden Text in Klammern: Was ohne Klammern erscheint, ist noch fest verdrahtet |

Eine fertige Bibliothek ist nicht nötig. Ein- und Mehrzahl, Datum und Beträge kann
der Browser selbst (`Intl`).

Jeder Besuch hat seine eigene Sprache. Der Server bedient viele gleichzeitig und
bekommt sie mit jeder Anfrage. Dort darf sie nie als gemeinsame Variable liegen.

Feste Texte am Dateianfang werden nur einmal beim Laden berechnet. `t()` steht
deshalb nie dort, sondern an der Anzeige.

### Wo übersetzt wird

Viele Texte laufen durch wenige Stellen. Dort genügt je ein Eingriff:

- Dialogfenster: Zeile, Nebentext, Antworten, Sprecher
- Textfenster: alles aus `showText`
- Szene: Titel, Einleitung, Beschriftung der Klickzonen
- Aktentasche: Name und Beschreibung
- Tipps, Spickzettel, Zwischensequenzen, Abspann, Bücher, Fernsehen

Einzeln anzufassen sind die Bedienoberfläche, das Terminal und Sätze mit
eingesetzten Werten.

## 5. Das Hauptspiel

- **Zerschnittene Sätze:** An 29 Stellen verteilt sich ein Satz auf mehrere Zeilen.
  Sie werden zusammengefügt, der Umbruch entsteht beim Anzeigen.
- **Eingesetzte Werte:** Sätze, die aus Teilen zusammengebaut werden, werden ganze
  Sätze mit Platzhalter.
- **Meldungen vom Server:** Der Server schickt den deutschen Satz wie bisher, der
  Browser übersetzt ihn.
- **Befehle im Terminal:** Die deutschen gelten in jeder Sprache weiter. Für `vorgang`,
  `drucken`, `loeschlauf` und `zurück` kommen übersetzte dazu.
- **Passwörter:** Miras drei Wörter bleiben deutsch. Sie nennt ihre Bedeutung dazu.
- **Datum als Code:** 06111997 bleibt in jeder Sprache. Der Brief dazu muss die
  Reihenfolge Tag, Monat, Jahr nennen.
- **Gemalte Schrift:** Die Bilder müssen einmal durchgesehen werden. Schilder dürfen
  deutsch bleiben, die Geschichte spielt in Deutschland. Steht ein Hinweis nur auf
  dem Bild, sagt ihn zusätzlich der Text beim Anklicken.

### KI-Gespräche

Die Anweisungen bleiben deutsch. Nur der Satz „Antworte ausschließlich auf Deutsch“
wird zur gewählten Sprache. Der Server nimmt nur Sprachen aus einer festen Liste an.
Das Gedächtnis der Figuren bleibt intern deutsch, damit es nach einem Wechsel
weiter stimmt.

Das muss an echten Antworten geprüft werden. Deutsche Anweisungen mit englischer
Antwort können den Ton einer Figur verschieben. „Du“ und „Sie“ gibt es auf Englisch
nicht, dort braucht jede Figur einen Ersatz: Vorname oder Nachname.

### Sprachausgabe

Aufnahmen werden nach ihrem Wortlaut abgelegt. Eine übersetzte Zeile hat damit von
selbst eine eigene Aufnahme. Ohne Aufnahme spricht die Browserstimme der gewählten
Sprache. Zahlwörter bleiben eine deutsche Sonderregel. Vertont wird nichts, ohne
dass es eigens beschlossen ist.

## 6. Das Rollenspiel an Tjarks Tisch

### Was heute deutsch gebunden ist

1. **Der Spielleiter schlägt im Regelwerk nach.** `rulebook.server.ts` sucht
   Passagen aus dem deutschen Grundregelwerk.
2. **Welttexte:** Götter, Regionen, Auelfen, Bestiarium, Preise, Kalender.
3. **Ergebnisse als Wörter:** Das Spiel liest „gelungen“ oder „widerstanden“ aus dem
   Text zurück. Auch Münzen, Waffen und Schwierigkeit erkennt es am deutschen Wort.
4. **Kampftexte:** Sie beugen Namen nach deutscher Grammatik.

### Was international gilt

- **Kein Zugriff auf das Regelwerk.** Die Suche ist für andere Sprachen aus, auf dem
  Server, nicht nur in der Anzeige.
- **Selbst geschriebene Dateien.** Ein Weltpaket je Ausgabe, kurz genug, dass der
  Spielleiter es immer ganz kennt:

| Datei in `src/game/dsa/world/en/` | Inhalt |
| --- | --- |
| `rules.ts` | Proben, Kampf, Wunden, Zauber, wie das Spiel sie rechnet |
| `world.ts` | Aventurien in Kürze: Orte, Machthaber, Götter, Alltag |
| `creatures.ts` | die Gegner, die das Spiel schon kennt |
| `heroes.ts` | Berufe, Brem und Yelva |
| `settings.ts` | Hinweise zu den acht Abenteuerarten |
| `master.ts` | setzt daraus die Anweisungen für Einzelspiel und Gruppe zusammen |
| `prompts.ts` | kleine Aufträge: Ideen im Kampf, Verluste, Haushaltsbuch, Rückblick, Chronik |
| `gear.ts` | übersetzt den Heldenbogen für Tjark und wieder zurück |

Die Namen mit ihren Kennungen stehen in `src/game/dsa/names/en.json`.

- **Die Rechnung bleibt dieselbe.** Würfel, Werte, Kampf und Heldenbogen laufen
  weiter über den vorhandenen Code. `rules.ts` beschreibt, was der Code tut. Sie ist
  aus dem Code geschrieben, nicht aus dem Regelwerk abgeschrieben.
- **Die deutsche Fassung bleibt, wie sie ist.**

### Vorher im Code

Das muss für jede Variante sein und nützt auch der deutschen Fassung:

- Proben liefern ein festes Ergebnis (`gelungen`, `knapp`, `misslungen`,
  `widerstanden`, `nachgegeben`) als Wert. Der Satz entsteht erst daraus.
- Die Steuerzeichen des Spielleiters (`[CHECK: …]`, `[COMBAT: …]`) nennen Kennungen.
  Was er stattdessen in Worten schreibt, wird über `en.json` zugeordnet.
- Kampftexte kommen je Sprache aus einem eigenen Baustein mit eigener Grammatik.
- Ein Abenteuer merkt sich Sprache und Weltpaket vom Start. Ein Wechsel mitten im
  Abenteuer gilt erst für das nächste, sonst mischen sich zwei Textgrundlagen.
- Eine Gruppenrunde hat eine Sprache, die beim Öffnen feststeht.

### Im Hauptspiel

Tjark nennt in der Kantine „Das Schwarze Auge“ und Aventurien beim Namen, und auch
Figuren im Haus reden darüber. Das bleibt, auf Englisch als *The Dark Eye* und
*Aventuria*. Der Rechtehinweis im Abspann wird mit übersetzt.

## 7. Seiten, E-Mails, Sprachwahl

- Erster Besuch: Sprache des Browsers, wenn es sie gibt, sonst Deutsch. Umschalten im
  Startbild und im Pausenmenü. Gemerkt wird sie im Browser.
- `/` bleibt Deutsch, `/en` ist die englische Startseite mit eigenem Titel und
  eigener Beschreibung für Suchmaschinen. Die Adressen verweisen aufeinander.
- Konto-Mails gehen in der Sprache hinaus, in der jemand gerade spielt.
- Impressum und Datenschutz bleiben deutsch verbindlich, mit übersetzter Lesefassung.

## 8. Prüfen

- Die vorhandenen Tests prüfen viel deutschen Wortlaut. Sie laufen weiter fest auf
  Deutsch und sichern damit, dass sich dort nichts ändert.
- Die Zufallspartien laufen zusätzlich in der Testsprache und melden jeden Text, der
  an der Übersetzung vorbeigeht.
- Platzhalter müssen in Original und Übersetzung übereinstimmen.
- Rätsel bleiben in jeder Sprache lösbar: Jeder Befehl, Code und Name in einem Tipp
  muss im Spiel genauso vorkommen.
- Englisch ist oft kürzer, Französisch länger. Knöpfe und Telefonansicht werden in
  der Testsprache mit verlängerten Texten angesehen.

## 9. Etappen

| | Inhalt | Ergebnis |
| --- | --- | --- |
| 1 | `t()`, Testsprache, Prüflauf, zentrale Anzeigestellen | Dialoge, Räume und Gegenstände sind übersetzbar |
| 2 | Oberfläche, Terminal, Servermeldungen, zerschnittene Sätze, Mehrzahl, Datum | Das ganze Hauptspiel ist übersetzbar |
| 3 | KI-Gespräche und Browserstimme nach Sprache | Figuren antworten in der gewählten Sprache |
| 4 | Rollenspiel: feste Ergebnisse, Kennungen, Kampftexte | Regeln hängen nicht mehr am deutschen Wort |
| 5 | Weltpaket schreiben und anschließen | Rollenspiel läuft ohne das Regelwerk |
| 6 | Sprachwahl, `/en`, Mails, Bilder durchsehen | bereit für eine zweite Sprache, noch verborgen |
| 7 | Akt I auf Englisch als Probe, dann der Rest | Englische Ausgabe |

**Stand:** Etappe 1 bis 6 sind gebaut. Von Etappe 7 steht Akt I auf Englisch
(`src/i18n/en/geschichte.json`). Die Sprachwahl bleibt bis zum Ende von Etappe 7 verborgen.

- `?lang=en` zeigt die vorhandenen englischen Texte, `?lang=xx` die Testsprache,
  `?lang=de` stellt zurück. Der Browser merkt sich die Wahl.
- **Englisch freischalten:** `"en"` in `PUBLISHED` eintragen (`src/i18n/index.ts`). Dann
  steht die Sprachwahl im Startbild und im Pausenmenü, neue Besucher bekommen die Sprache
  ihres Browsers, und Suchmaschinen sehen `/en`. Bis dahin sieht die Wahl nur, wer schon
  auf Englisch gestellt hat.
- `/en` ist die englische Startseite (`src/lib/startseite.ts`). Sie läuft schon, trägt aber
  noch `noindex`.
- **Mails:** Konto-Mails kommen in der Sprache, in der jemand gerade spielt. Sie steckt im
  Rücksprung des Links (`?lang=en`). Bei der Dankesmail merkt sie sich die Zahlung.
- **Bilder:** Alle gemalten Aufschriften stehen mit Bedeutung in `UEBERSETZUNG.md`,
  Abschnitt 12.
- Das ganze Hauptspiel läuft durch die Übersetzung, samt Bedienoberfläche, Terminals,
  Workbench, FastWeb und Servermeldungen. Das Rollenspiel auch: Heldenbogen, Spieltisch,
  Gruppenraum und Kampf. Das Impressum hat eine Lesefassung, verbindlich bleibt
  die deutsche.
- Figuren, MARV-9, Bram, die Chaträume und `auskunft.bin` antworten auf Englisch, wenn
  Englisch gewählt ist. An echten Antworten geprüft.
- Englisch gibt es die Bedienoberfläche, das Rollenspiel, alle Gespräche und Räume von
  Akt I, die Terminals, die Tipps und das Handbuch. Es fehlen noch: die Gespräche und Räume,
  die erst in Akt II und III dazukommen, das Textadventure, Layards Manuskripte, der
  Almanach und die übrigen Bücher, das Fernsehprogramm, die Busgespräche und der Abspann.
- `bun run i18n:check` zählt je Bereich, was fehlt. Mit `--offen` nennt es fest
  verdrahtete Texte und Sätze mit eingesetzten Werten ohne Übersetzung, mit
  `--fehlend <bereich>` die einzelnen Sätze.

So funktioniert es:

- **Neue Knöpfe und Hinweise** laufen durch `t("…")`. Tests schlagen an, wenn die
  Übersetzung fehlt, ein Schlüssel nicht mehr im Spiel steht oder ein Text fest in
  einer Komponente steht. Steht im Satz etwas Fettes, hilft `<Satz>`.
- **Sätze mit eingesetzten Werten** stehen im Katalog mit Nummern: aus
  `Status: ${x}` wird `"Status: {1}"`. Eingesetztes wird mitübersetzt, auch
  Aufzählungen. Endungen gehören nicht in die Lücke („dose“ und „dosen“, nicht
  „dose“ und „n“).
- **Aufbau bleibt:** Anführungszeichen, Überschriften (`── `), Listen (`– `), eckige
  Klammern und Spalten braucht der Katalog nicht.
- **Getippte Befehle** stehen in den Zusammenhängen `eingabe` (Textadventure) und
  `befehl` (Lotti, Wartungsrechner): deutsches Wort → `"take | get"`, das erste ist das
  übliche. Die deutschen Worte gelten weiter. Die Gegenstände des Textadventures
  kommen mit dem Rest von Etappe 7 dazu, ebenso seine Texte. Im Zusammenhang `passwort`
  stehen Passwörter, die ein Gespräch verrät: „vater“ gilt auf Englisch auch als „father“. Programm- und Dateinamen bleiben.
- **KI-Gespräche:** Jede Anfrage nennt die Sprache (`lang`). `replyLanguage.ts` tauscht
  die Sprachregel und hängt Ton, Wortliste und Anrede an. Unbekannte Sprachen gelten
  als Deutsch. Die deutschen Anweisungen sind Zeichen für Zeichen gleich geblieben.
  Feste Zeilen der Figuren stehen im Katalog. Tjarks Rückblick zitiert die Chronik,
  sie bleibt in der Sprache des Abenteuers.
- **Rollenspiel:** Regeln rechnen mit Kennungen und festen Ergebnissen, nie mit dem
  deutschen Wort. Die englischen Namen stehen in `src/game/dsa/names/en.json`, die
  Sätze des Kampfs in `battleText.ts`, die übrigen Texte in
  `src/i18n/en/rollenspiel.json`. Jedes Abenteuer merkt sich seine Sprache.
- **Weltpaket (Etappe 5):** Ein Abenteuer, das auf Englisch beginnt, läuft ganz auf
  Englisch. Tjark bekommt dann nur die Texte aus `world/en/`, kein Nachschlagewerk und
  keine deutsche Anweisung. Gespeichert bleibt der Heldenbogen deutsch: `gearIn`
  übersetzt ihn für Tjark und vor dem Speichern zurück. Was Tjark selbst erfindet,
  behält seinen englischen Namen. Die Marken und die Schlüssel im JSON sind in allen
  Sprachen gleich. `world/en/world.test.ts` prüft, dass kein deutsches Wort in die
  Anweisungen gerät und dass der Bogen unverändert zurückkommt.
- **Noch eine Sprache fürs Rollenspiel:** einen Ordner wie `world/en/` schreiben, die
  Namen in `names/` ergänzen und die Sprache in `READY` eintragen.
- **Browserstimme:** Sie richtet sich nach der Sprache, auf Englisch zuerst britisch.
- **Zufallspartien:** `bun run quest:play` meldet jeden gezeigten Satz, den kein
  Katalog finden kann. Ein Test prüft dasselbe für die Textprogramme.

Nach jeder Etappe lässt sich veröffentlichen, denn auf Deutsch ändert sich nichts
Sichtbares. Die Sprachwahl erscheint erst, wenn eine Übersetzung fertig ist.

Etappe 1 bis 4 lohnen sich auch jetzt schon. Mit Etappe 7 sollte es erst losgehen,
wenn die Texte endgültig sind.

Für die Übersetzung braucht es vorher eine Wortliste aus `LORE.md`: Leitstelle,
Resonanz-Überlastung, Quadrantenschleuse, Vorgang, Konbini und so weiter. Namen von
Personen, Hausnummern und Musiktitel bleiben.

## 10. Entschieden

1. **Rollenspiel international:** bleibt DSA und Aventurien, mit eigenen kurzen Texten
   statt des Regelwerks.
   Eine neue Genehmigung wird dafür nicht eingeholt.
2. **Deutsche Fassung des Rollenspiels:** bleibt DSA mit Regelwerk.
3. **Schauplatz:** bleibt das fiktive Deutschland, Schilder und Namen bleiben deutsch.
4. **Kneipenchat und Toilettenwand:** gemeinsam für alle Sprachen.
