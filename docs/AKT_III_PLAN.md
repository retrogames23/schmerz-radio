# Akt III — Bauplan

Stand: 31.12.2026. Alle fünf Etappen und der Abspann sind gebaut. Die Handlung
steht in `STORY_PROGRESSION.md`; hier steht der Bauplan, nach dem der Akt
entstanden ist. Die Abschnitte 2 bis 9 zeigen die Planung, die Stand-Absätze in
Abschnitt 10 das Gebaute.
Stephan hat am 30.12.2026 alle vier Fragen aus Abschnitt 11 wie empfohlen
entschieden; was im Text noch „Vorschlag" heißt, gilt damit als beschlossen.

## 1. Was Akt II übergibt

| Aus Akt II | Woran erkennbar | Folge in Akt III |
|---|---|---|
| Beweise abgegeben (Ort **und** Person) | `evidenceGiven()` | Ende 1 oder 3 |
| Nur Ort abgegeben | `evidenceResult() === "place"` | zählt als behalten; Nachmessung erst im Januar |
| Nur Person abgegeben | `"person"` | zählt als behalten; die Gruppe ist gewarnt und kennt Layards Namen |
| Layard sucht | `searchPursued` | Ende 2 oder 3 |
| Layard sucht nicht | `searchDropped` oder nichts entschieden | Ende 1 oder 4 |
| Was er in 5011 gesagt oder verschwiegen hat | `disclosures` | wird ihm im Prozess vorgelesen |

## 2. Lücken im bisherigen Plan

1. **Hanne kann 4603 nicht verraten.** Laut Plan weiß sie nichts von Sender
   und Geräten, soll aber die Tür nennen. Vorschlag: Sie führt nur zu
   Setsuko. Die Tür findet der Spieler selbst (Abschnitt 4).
2. **Zwei Entscheidungen widersprechen sich.** Mit Entscheidung A ist schon
   festgelegt, ob die Behörde kommt. Trotzdem soll Layard das am Ende in 4603
   noch einmal entscheiden. Vorschlag: Hat er die Beweise behalten, steht in
   4603 ein Telefon. Er kann es benutzen (Ende 3) oder nicht (Ende 2). Hat er
   sie abgegeben, klopft es, egal was er sagt.
3. **Okwus Akten sind bisher nur ein Wort.** Es fehlt, was darin steht und
   warum es Setsuko überzeugt (Abschnitt 5).
4. **Wer nicht sucht, hat nichts zu spielen.** Ende 1 und 4 brauchen einen
   eigenen kurzen Tag, sonst wirkt „nicht suchen" wie ein Abbruch.
5. **Der Brief kann fehlen.** Wer Elsner nie anruft und wenig fragt, trifft
   Entscheidung B nie. Vorschlag: gilt als „nicht gesucht".
6. **LORE.md** sagt noch, Setsuko gehöre nicht zur Gruppe und Mitglieder
   dürften nicht erfunden werden. Wird mit Etappe 2 nachgezogen.

## 3. Der Tag

**Vorschlag:** Akt III beginnt am Morgen nach dem Bericht, **Samstag,
8. November 1997**. Ämter und Zimmer 5011 sind geschlossen, nachreichen geht
nicht mehr. Im Haus sind mehr Leute daheim, die Flure sind leiser.

- Auslöser: Schlafen in 2611 nach dem Bericht (`act3Started`, `dialogs/samstag.ts`).
- Am Bett liegt der Brief noch einmal bereit. Bis Layard die Wohnung verlässt,
  kann er seine Entscheidung ändern, danach nicht mehr.
- **Nicht gesucht:** Ein stiller Samstag. Einkauf, Philippe, Mira schläft
  schlecht, vor 4603 liegt frisches Brot. Layard sieht es und geht weiter.
  Abends Ende 4 oder, nach abgegebenen Beweisen, Schritte im Treppenhaus nach
  oben (nicht zu ihm). Wochen später die Vorladung: Ende 1.
- **Gesucht:** Abschnitte 4 bis 6.

## 4. Die Suche nach der Tür

Walters Peilung sagt nur: in E67. Die Tür ergibt sich aus Spuren, die es im
Spiel zum Teil schon gibt. Reihenfolge frei, **zwei von vier** genügen, damit
kein Weg an einem früheren Versäumnis scheitert.

| Spur | Wo | Schon da | Neu |
|---|---|---|---|
| Das Siegel | Tür 4603 | „Hausschwammverdacht", Brot am Boden | Heute ist das Brot frisch. Das Siegel hat keine Vorgangsnummer. |
| Der Vorgangsknoten | 5610 | verzeichnet jedes Türsiegel des Hauses | 2615 steht drin, 4603 nicht. Nach einem Löschlauf entfällt diese Spur. |
| Die Heizung | Keller, Regler vier | Strang 46 | Der Strang ist zugedreht, und im Korridor ist es trotzdem warm. |
| Jemand fragt nach | Bodo | „Einmal im Quartal fragt jemand, ob im 46er alles ruhig ist." | Der Name dazu: Heise, Liegenschaften. |

Später dazugekommen: die freiwillige Stunde Stille auf Korridor 46
(`dialogs/stille.ts`) als fünfte Spur. Es genügen weiterhin zwei.

Die Leute dahinter:

- **Hanne:** Layard nennt ihr den Bankscheck. Sie erkennt ihr eigenes Geld und
  den Namen, dem sie es gegeben hat: Setsuko.
- **Ralf** hat die Spur schon gelegt: eine Frau, „die immer zu schnell geht und
  dabei nach Farbe riecht", und an der Rampe eine, die zählt.
- **Setsuko** gibt es zu und deutet die Zusammenbrüche als „Entzug von der
  Taubheit". Sie öffnet ihm 4603. Sie will, dass er zuhört, nicht dass er
  aufhört.
- **Mira** hört nichts, schläft aber nicht. Keine Erklärung, keine Schuld.

## 5. Was die Gruppe umstimmt

Kein Punktekonto, keine Überredungsleiste. Drei Menschen, drei Dinge, die
Layard mitbringen kann:

- **Setsuko: ihr eigener Satz.** „Gefährlich leben, aber nicht rücksichtslos",
  und: „zu einem Menschen, der Nein sagen kann". Wer ein Radio geschenkt
  bekommt, kann nicht Nein sagen, weil ihm niemand sagt, was es tut.
  Voraussetzung: Der Spieler hat ihr in Akt II oder jetzt zugehört.
- **Kora: das Klopfen.** Der Nachbar aus 2615 hat tagelang geklopft, ohne dass
  sich das Tempo je änderte (steht so in Akt I). Es war ihr Atemtakt. Sie
  wollte Einsamen Gesellschaft leisten; er hat geantwortet, und niemand kam.
  Gebaut als Rätsel: Der Spieler vergleicht die zwölf Schläge je Minute aus dem
  Blatt der Sanitäter mit Koras Bandplan.
- **Torben: das fehlende Siegel.** Es steht in keinem Bestand. Er kann es
  selbst ordentlich aufheben, bevor es jemand anderes findet.

**Okwu** (1532) gibt keine Namen heraus. Sie gibt eine Liste ohne Namen: Datum,
Etage, Dauer. Neben dem Lieferdatum der 120 Geräte liest sie sich von selbst.
In Akt II sagte sie „Ist bisher noch keiner dran gestorben". Diesmal sagt sie
den Satz nicht zu Ende.

**Vorschlag: der Nachbar aus 2615.** Er liegt in E71 und kann besucht werden.
Er ist nicht aufgewacht, wie Setsuko glaubt. Er empfindet jetzt gar nichts
mehr, ganz ruhig, und Layard erkennt das. Kurze Szene, der stärkste Beleg.

Fehlt eines der drei Dinge, steht es in 4603 nicht 3 zu 2. Man bittet Layard
zu gehen, und er kann wiederkommen. **Keine Sackgasse, kein Zeitdruck.**

## 6. Zimmer 4603

Ein Studio aus Resten: Bandmaschinen, Industrieverstärker, Kartons im
Schuhkarton-Format, Eierpappe an den Wänden, das Kabel in die Steigleitung.
Fünf Menschen: Gero, Vera, Kora, Torben, Setsuko.

- Gero und Vera lassen sich nicht überzeugen. Sie haben gute Argumente und
  bekommen sie auch („Ihr nennt es Anfall, wir nennen es Leben").
- War die Gruppe durch „nur Person" gewarnt, sind die Kartons schon gepackt.
- **Ende 2:** Kora zieht den Stecker, nicht Layard.
- **Ende 3:** Es klopft. Ablauf wie in `STORY_PROGRESSION.md`.

## 7. Wen es sonst trifft (Ende 1 und 3)

Folgen dessen, was Layard gestempelt hat; je ein kurzer Moment, kein Vorwurf:

- **Peilung abgegeben:** Walters Tisch ist leer, die Geräte „werden gesondert
  geführt".
- **Elsner-Telefonat abgegeben:** Zu Weihnachten nimmt er nicht mehr ab.
- **Bankscheck:** Hanne sitzt als Zeugin im selben Flur.
- **Ende 1:** Erst im Gerichtssaal sieht Layard, dass Setsuko dabei war.

## 8. Das Gericht

Entschieden, siehe `STORY_PROGRESSION.md`. **Vorschlag** für den Termin:
Dienstag, 13. Januar 1998. Technisch gebraucht werden:

- eine Gebäudeuhr als reine, getestete Funktion (Vorbild `ambientWalk.ts`):
  hält bei Menü und verdecktem Tab an;
- ein neues Feld im Spielstand für die abgelaufene Zeit; alte Stände ohne das
  Feld beginnen bei null (`persistence.ts`);
- eine Zuschaueranzeige, die ohne „Weiter" läuft;
- je Verfahren eine Liste aus Zeitpunkt, Sprecher, Text.

## 9. Bilder

Realistischer Stil wie die übrigen Räume. Aufträge samt Beispielbildern
schreibe ich je Etappe, sobald die Entscheidungen stehen.

| Etappe | Bild |
|---|---|
| 2 | Krankenzimmer in E71 mit dem Nachbarn aus 2615 |
| 3 | Studio 4603 mit fünf Personen; dasselbe leer und frisch gestrichen (Ende 2) |
| 3 | Zwei Beamte in grauen Dienstmänteln in der Tür |
| 4 | Gericht außen; Halle mit Schleuse und Empfang; Flur mit Saaltüren |
| 4 | Layards Saal, holzgetäfelt |
| 5 | Zwei bis drei kleinere Säle, je leer und besetzt |

Etappe 1 kommt ohne neue Bilder aus. Vertonung: nichts, bis Stephan es freigibt.

## 10. Etappen

Jede Etappe ist für sich spielbar und bekommt einen eigenen Pull Request. Wo
der Akt noch nicht weitergeht, steht wie bisher ein klarer Hinweis.

1. **Der Samstag.** Tageswechsel, letzte Änderung der Entscheidung, der stille
   Tag, Ende 4 vollständig, Ende 1 bis zur Vorladung.
2. **Die Suche.** Vier Spuren, Hanne, Setsuko, Okwu, der Nachbar; LORE.md.
3. **4603.** Gespräch, Ende 2 vollständig, Ende 3 bis zur Vorladung.
4. **Das Gericht.** Gebäude, Uhr, Zuschaueranzeige, Layards Prozess, damit
   Ende 1 und 3 vollständig.
5. **Die sechs Verfahren.** Rund 390 Zeilen, Saal für Saal nachrüstbar.

Stand nach Etappe 2 (`dialogs/suche.ts`): Entscheidung B steht für alle fest,
sobald Layard die Wohnung verlässt. Wer sucht, kommt bis zu Setsukos Zusage
(`act3SetsukoAdmitted`).
Ende 1 endet bei `act3SummonsReceived`; dort setzt Etappe 4 an.

Stand nach Etappe 3 (`dialogs/studio.ts`, `scenes/studio4603.ts`): Zwang ist nur
der Besuch beim Nachbarn; die Sätze für Torben und Setsuko findet man auch in
4603 selbst. Ende 2 ist vollständig (`act3SwitchedOff`), Ende 3 endet wie Ende 1
bei `act3SummonsReceived` (`act3Arrested`). Für den Prozess: `act3Called` heißt,
Layard hat selbst angerufen; ohne das Flag kam der Ordnungsdienst durch seinen
Bericht. Gero nimmt in Ende 2 zwei Röhren mit.

Stand Etappe 4 (`dialogs/gericht.ts`, `scenes/gericht.ts`, `court/`): Beide
Vorladungen führen in den Gerichtstag (`act3CourtDay`), er endet mit
`act3CourtEnd` für Ende 1 und 3. Die Gebäudeuhr liegt in `court/clock.ts`, im
Spielstand als `courtMs`. Die sechs fremden Verfahren stehen in
`court/hearings.ts`.

Stand Etappe 5 (`court/cases/`, `scenes/gericht.ts`): Alle sechs laufen
gleichzeitig, zusammen gut 42 Minuten. 101 Wasserschaden, 102 der Angeklagte
fehlt, 103 Kneipe, 104 Auffahrunfall, 106 Bäcker, 107 Ladendiebstahl. Die Säle
101 und 104 teilen sich einen leeren Raum, ebenso 103 und 106; 107 nutzt den von
102.

Danach kam der Abspann (`abspann.ts`, `components/game/Abspann.tsx`): ein Abend
am 17. März 1998, je Figur ein Foto und zwei Sätze, dazu das Lied „Almost
Freedom“. Er läuft nach allen vier Enden, vor der Endtafel.

In jeder Etappe: Tipps in `hints.ts`, Prüfung mit alten Spielständen, Tests,
dass jedes Ende aus jeder Lage von Akt II erreichbar ist.

## 11. Entscheidungen (30.12.2026, alle wie empfohlen)

| | Frage | Entschieden |
|---|---|---|
| 1 | Findet der Spieler Tür 4603 selbst oder nennt sie ihm jemand? | selbst, zwei von vier Spuren |
| 2 | Kann Layard in 4603 noch die Behörde rufen, wenn er die Beweise behalten hat? | ja, per Telefon |
| 3 | Kommt der Nachbar aus 2615 wieder vor? | ja, kurze Szene in E71 |
| 4 | Spielt Akt III am Samstag, 8. November, und der Prozess im Januar? | ja |
