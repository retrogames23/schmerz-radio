# Mehrsprachigkeit: Bauplan

Stand: 2.1.2027. Nur geplant, noch nichts gebaut. Die Entscheidungen in
Abschnitt 10 sind offen.

## 1. Ziel

Das Spiel soll weitere Sprachen zeigen können, zuerst Englisch. Deutsch bleibt das
Original. Wer auf Deutsch spielt, merkt von dem Umbau nichts.

Das Rollenspiel an Tjarks Tisch wird nicht übersetzt. International bekommt es
eigene, selbst geschriebene Regel- und Welttexte (Abschnitt 6).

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
- **Passwörter:** Miras drei Wörter bekommen eine übersetzte Fassung. Beide gelten.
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

| Datei | Inhalt | Umfang |
| --- | --- | --- |
| `regeln.md` | Proben, Kampf, Wunden, Zauber, wie das Spiel sie rechnet | etwa 800 Wörter |
| `welt.md` | ein Landstrich, drei Orte, Machthaber, Glaube, Alltag | etwa 1.200 Wörter |
| `wesen.md` | die Gegner, die das Spiel schon kennt | etwa 500 Wörter |
| `helden.md` | Berufe, Brem und Yelva, Schwächen | etwa 600 Wörter |
| `namen.json` | Talente, Waffen, Zauber, Münzen mit ihren Kennungen | Liste |

- **Die Rechnung bleibt dieselbe.** Würfel, Werte, Kampf und Heldenbogen laufen
  weiter über den vorhandenen Code. `regeln.md` beschreibt, was der Code tut. Sie ist
  aus dem Code geschrieben, nicht aus dem Regelwerk abgeschrieben.
- **Die deutsche Fassung bleibt, wie sie ist.**

### Vorher im Code

Das muss für jede Variante sein und nützt auch der deutschen Fassung:

- Proben liefern ein festes Ergebnis (`gelungen`, `knapp`, `misslungen`,
  `widerstanden`, `nachgegeben`) als Wert. Der Satz entsteht erst daraus.
- Die Steuerzeichen des Spielleiters (`[CHECK: …]`, `[COMBAT: …]`) nennen Kennungen.
  Was er stattdessen in Worten schreibt, wird über `namen.json` zugeordnet.
- Kampftexte kommen je Sprache aus einem eigenen Baustein mit eigener Grammatik.
- Ein Abenteuer merkt sich Sprache und Weltpaket vom Start. Ein Wechsel mitten im
  Abenteuer gilt erst für das nächste, sonst mischen sich zwei Welten.
- Eine Gruppenrunde hat eine Sprache, die beim Öffnen feststeht.

### Im Hauptspiel

Tjark nennt in der Kantine „Das Schwarze Auge“ und Aventurien beim Namen, und auch
Figuren im Haus reden darüber. In der internationalen Ausgabe stehen dort die Namen
aus dem eigenen Weltpaket. Das ist eine Sache der Übersetzung, kein Umbau. Der
Rechtehinweis im Abspann richtet sich nach dem, was die Ausgabe wirklich enthält.

## 7. Seiten, E-Mails, Sprachwahl

- Erster Besuch: Sprache des Browsers, wenn es sie gibt, sonst Deutsch. Umschalten im
  Startbild und im Pausenmenü. Gemerkt wird sie im Browser.
- `/` bleibt Deutsch, `/en` ist die englische Startseite mit eigenem Titel und
  eigener Beschreibung für Suchmaschinen. Die Adressen verweisen aufeinander.
- Konto-Mails gehen in der Sprache hinaus, in der das Konto angelegt wurde.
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
| 6 | Sprachwahl, `/en`, Mails, Bilder durchsehen | bereit für eine zweite Sprache |
| 7 | Akt I auf Englisch als Probe, dann der Rest | Englische Ausgabe |

Nach jeder Etappe lässt sich veröffentlichen, denn auf Deutsch ändert sich nichts
Sichtbares. Die Sprachwahl erscheint erst, wenn eine Übersetzung fertig ist.

Etappe 1 bis 4 lohnen sich auch jetzt schon. Mit Etappe 7 sollte es erst losgehen,
wenn die Texte endgültig sind.

Für die Übersetzung braucht es vorher eine Wortliste aus `LORE.md`: Leitstelle,
Resonanz-Überlastung, Quadrantenschleuse, Vorgang, Konbini und so weiter. Namen von
Personen, Hausnummern und Musiktitel bleiben.

## 10. Zu entscheiden

1. **Welt des Rollenspiels international**
   a) eigener Name und eigene Welt, selbst geschrieben
   b) weiter DSA und Aventurien, nur mit eigenen kurzen Texten statt des Regelwerks
   Empfehlung: a. Die Genehmigung von Ulisses ist für dieses Fan-Projekt erteilt. Ob
   sie eine englische Ausgabe umfasst, geht aus dem Hinweis im Code nicht hervor. Bei
   b müsste man dort vorher nachfragen.
2. **Deutsche Fassung des Rollenspiels**
   a) bleibt DSA mit Regelwerk
   b) wechselt später auch auf das eigene Weltpaket
   Empfehlung: a.
3. **Schauplatz in der Übersetzung**
   a) bleibt Deutschland 1997, Schilder und Namen bleiben deutsch
   b) wird in das jeweilige Land verlegt
   Empfehlung: a. Die Bürokratie ist der Witz.
4. **Beiträge anderer Spielender** (Kneipenchat, Toilettenwand)
   a) gemeinsam, jeder in seiner Sprache
   b) getrennt nach Sprache
   Empfehlung: a, solange wenige mitspielen.
