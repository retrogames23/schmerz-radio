# Story-Progression & Umsetzungsstand: Schmerz-Radio

## Legende
- **[UMGESETZT]** – Im Spiel spielbar (Rätsel, Dialoge, Assets, Flags).
- **[TEILWEISE]** – Schauplatz/Dialoge existieren, Quest-Verknüpfung oder Logik fehlt.
- **[FEHLT]** – Geplant, noch nicht implementiert.

---

## Prolog & Ausgangslage
- **[UMGESETZT]** Layard, früher Autor, heute Verwaltungsangestellter, lebt 1997 in E67 (Wohnung 2611).
- **[UMGESETZT]** Das Mandatsgebiet: gedämpfte, bürokratische Realität (Provisorium seit 1946/1986), Mandatsdeutsch, Resonanz-Hygiene.
- **[UMGESETZT]** Mira (Wohnung 4601): hört 104,6 nicht, vertritt eine eigene, falsche Theorie zur Resonanz-Hygiene.

## Akt I: Haus E67
- **[UMGESETZT]** Kaputtes Telefon, Nachbarn um Telefon bitten.
- **[UMGESETZT]** Zusammenbruch des Nachbarn aus 2615, Sanitäter-Cutscene.
- **[UMGESETZT]** Nachbarn: Ralf am Fenster, Herbert (Lexikon), Kneipe, Toilettenwand, Kantine, Walter.
- **[UMGESETZT]** Leitstelle E67 mit Insa, Telefon-Umschaltung.
- **[UMGESETZT]** Miras Terminal (Pflicht), Keller E67 mit Heizungssteuerung, MARV.
- **[UMGESETZT]** Zwei Wege an Miras Rechner: fragen (sie verlangt die drei Aushänge) oder Strang 46 hochdrehen und hineingehen. Der Strang lässt sich wieder abdrehen, der Zugriff auch später noch zugeben. Woran Mira danach denkt, steht in `miraMood` (`src/game/miraState.ts`): belogen, geholfen, gestanden, vertraut, neutral. Davon hängen Begrüßung, `leute.txt`, Samstag und Abspann ab; Hilfe oder Geständnis zählen auch noch in Akt II und III.
- **[UMGESETZT]** Abschluss mit Insa-Begegnung („AKT I — ENDE").

## Akt II: Rechercheauftrag, E71 & ZVS

### Auftrag
- **[UMGESETZT]** Dienstmail: Rechercheauftrag 28/1194 zu den Resonanz-Zusammenbrüchen.
- **[UMGESETZT]** Insa → Vossbeck → Legitimationsschreiben → Sektorkarte.
- **[UMGESETZT]** Busfahrt Linie 28 (Fahrgäste, streitendes Paar).

### Akt II in E67: subtile Morgenänderungen
- **[UMGESETZT]** Nur eine Nacht vergangen. E67-Nachbarn (Philippe, Bodo, Helka, Ennis, Kowalk, Brust, Kroll) haben je eine einmalige Morgenzeile; höchstens die Mappe fällt auf.
- **[UMGESETZT]** Morgen-Beschreibungen: Korridor 26 (Siegel 2615 hängt noch), 36, 46, 56, Aufzug, Lobby, Kantine, 2613, Konbini (Regelverkauf, kein Einkauf).
- **[UMGESETZT]** Ralf: Vertrauen über kleine Gefallen (Tee aus 3602, Laufband vorlesen); Akt-II-Begrüßung; Beobachtungen im Verbindungsgang.
- **[UMGESETZT]** Ralfs Warnbrief-Beobachtung (nach `gotWarnbrief`).

### Rätsel in Akt II (`src/game/dialogs/raetselAkt2.ts`)
- **[UMGESETZT]** Eingangsstempel (Pflicht): Frau Sasse nimmt die Mappe 28/1194 nur mit Eingangsstempel. Gestempelt wird nur, was die Rohrpost gebracht hat. Layard schickt sich die Mappe in der Kantine 3602 selbst, Brust stempelt sie (`reportReceived`).
- **[UMGESETZT]** Die Kasse (optional): Layard schreibt ihren Satz nach Gehör auf, Setsuko übersetzt („Fach vier ist voll.“) und verrät sich beinahe. In Fach vier liegen ein Radio und ein Lieferschein („Stück 71 von 120“), ein Blatt für den Bericht (`sheetSlip`, führt weder zu Ort noch Person). In 4603 erkennt Layard die Schreibmaschine wieder.
- **[UMGESETZT]** Eilpost (optional, auch schon in Akt I): Rohrpostbüchse von 1991 hinter Klappe 26 im Keller. Das Kondom aus dem Automaten ersetzt den Filzring, Klappe 36 führt in die Kantine. Der Brief ist von Karsten an Helka Vint; der Abspann nimmt ihn auf (`eilpostDelivered`).

### Sektor 28 / E71
- **[UMGESETZT]** Gemeinschaftsraum, Bibliothek, Kino, Nerds.
- **[UMGESETZT]** 1102 Setsuko Arai: Künstlerin, Punkte, Scham/Ekel, Osho; nennt bei Nachbohren „Zero is Infinity" („Ein Name, kein Ort, keine Leute").
- **[UMGESETZT]** 1103 Walter: Peilung von 104,6.
- **[UMGESETZT]** 1104 Hanne Brodersen: Fuller/Mumford/WEC/Beats, Fuller-Zettel, drei Gerüchte nach Vertrauensaufbau, Plattenhüllen-Rätsel → Erfinder Konrad Elsner (Sektor 14, 014 / 30 72 19).
- **[UMGESETZT]** Flur 15: Stegmann (1534) gehört zum Ende von Akt I, Dr. Okwu (1532) zur Suche in Akt III (Liste der Erkrankten).
- **[UMGESETZT]** Tür 1531: versiegelt und bewusst nicht betretbar.

### ZVS, Zimmer 5011
- **[UMGESETZT]** Frau Sasse nimmt Wissen auf (`shared` / `withheld`). Danach verlangt sie den Bericht zu 28/1194 (Entscheidung A, s. u.).
- **[UMGESETZT]** Konrad Elsner anrufen (Telefon in 2611, Akt II, ab `hanneInventor`). Er legt auf, wenn Layard sich dienstlich meldet. Danach: Großbestellung (`elsnerOrderTold`), Wirkung, Reichweite, Zusammenbrüche; Anschluss bei Ralf (Anzahl Kartons) und Hanne (Gruß, die Bestellung verschweigt Layard ihr).

## Akt III / Finale: Zero is Infinity

Bauplan, Lücken und offene Entscheidungen: `docs/AKT_III_PLAN.md`.

### Wahrheit hinter 104,6
- **[UMGESETZT]** Zero is Infinity erzeugt 104,6 mit einem Emotions-Verstärker, um den Sektor aus der Lethargie zu wecken. Die Zusammenbrüche sind eine unbeabsichtigte Nebenwirkung, von der die Gruppe nichts weiß.
- **[UMGESETZT (Lore)]** Gerüchte: (1, wahr) Zulauf, weil Menschen wieder fühlen; (2, wahr) Sucht nach 104,6; (3, falsch) Verwaltung/fremde Macht sediert den Sektor.

### Setsukos Doppelrolle
- **[UMGESETZT]** Setsuko gehört zum inneren Zirkel; ihre bisherige Aussage war gelogen.
- **[UMGESETZT]** Konfrontiert mit den Zusammenbrüchen, deutet sie diese als Katharsis („Entzug von der Taubheit, das vergeht").
- **[UMGESETZT]** Sie ist nicht die Technikerin; der harte Kern würde eher die Leistung erhöhen als abschalten. Deshalb löst sich die Gruppe nicht vorzeitig auf.
- **[UMGESETZT]** Erst im Unterschlupf brechen harte Beweise (Okwus Liste, der Nachbar aus 2615) ihre Überzeugung: Konstruktionsfehler, keine Befreiung.

### Unterschlupf
- **[UMGESETZT]** Improvisiertes Sendestudio hinter Tür **4603 in E67** (Korridor 46, Miras Etage). Torben Heise hat die Wohnung amtlich versiegelt („Hausschwammverdacht“); das Siegel ist die Tarnung (an der Tür schon zu sehen). Die Antenne läuft über die Steigleitung zum Dach. Damit stimmt Walters Peilung (Nordwest, bis zu 500 m, E67).
- **[UMGESETZT]** Mira (4601) hört 104,6 nicht, spürt aber die Nähe der Endstufe (Brummen in der Wand, Schlaflosigkeit). Das bleibt Andeutung, keine Schuldzuweisung.
- Tür 1531 (E71) bleibt versiegelt, aber aus anderem, banalem Grund.

### Setsukos Warnbrief (Katalysator für die Nichtsuche)
- **[UMGESETZT]** Setsuko schreibt Layard einen anonymen Warnbrief (Umschlag, unter der Tür von 2611 durchgeschoben). Auslöser ist der Anruf bei Elsner; wer ihn auslässt, bekommt den Brief nach der Aufnahme in 5011, wenn er Walters Peilung und den Namen „Zero is Infinity" kennt. Spricht Layard Setsuko darauf an, gibt sie nichts zu; nur ihr Satz über die Kälte klingt nach dem Brief.
- **[UMGESETZT]** Tonfall: freundlich, fürsorglich, ohne jede Warnung im Wortlaut. Sie will ihn schützen, ohne die Gruppe zu verraten. Verräterisch sind nur Kleinigkeiten („bei uns", der Rat, sich warm anzuziehen, ausgerechnet von ihr, der genau gesetzte letzte Punkt). Keine Figur erklärt sie.
- **[UMGESETZT]** Der Brief ist der konkrete Auslöser für Entscheidung B: Layard wählt aktiv zwischen „Ich gehe der Sache auf den Grund" und „Das geht zu weit. Ich bin Rechercheur, kein Ermittler."

### Verbreitung der Schmerz-Radios (schließt das Reichweiten-Loch)
- **[UMGESETZT]** Schmerz-Radios sind obskure Einzelstücke. Elsner hat über zehn Jahre nur etwa 30–40 Geräte gelötet (Bastler, Phantomschmerz-Patienten).
- **[UMGESETZT]** Elsner-Anruf (Nummer aus Hannes Plattenhülle): Er erzählt verblüfft von einer anonymen Großbestellung über 120 Geräte vor etwa zwei Monaten, bezahlt per gedecktem Bankscheck, Lieferung an eine Laderampe in Sektor 28. Das ist eine Spur zur Gruppe.
- **[UMGESETZT]** Die 120 Geräte sind kein Neubau: Nach der Pleite der Vertriebsfirma Mitte der 80er blieben Elsner mehrere Kisten unverkaufter Restbestände und Bausätze im Schuppen. Er war froh, sie loszuwerden. Deshalb sehen alle verteilten Geräte gleich aus (80er-Gehäuse, gleiche Festquarze).
- **[UMGESETZT]** Zero is Infinity verteilt die Geräte kostenlos und anonym („Für schlaflose Nächte. Einfach einschalten."): in Postfächern, Gemeinschaftsräumen, Kantinenecken. Erst dadurch erreicht 104,6 eine relevante Zahl von Menschen; das erklärt, warum die Zusammenbrüche erst seit wenigen Wochen gehäuft auftreten.

- **[UMGESETZT]** Leise Hinweise in Akt II (optional): „Zu verschenken“-Kiste im Gemeinschaftsraum 1530 mit Gerät und Zettel (Sigi/Ruven kommentieren); Fundsache-Meldung auf dem Laufband im Konbini E67 und Krolls Bemerkung („Schon das zweite diesen Monat“); Ralf erinnert sich an einen Lieferwagen ohne Aufschrift mit gleich großen Kartons an der Rampe (nach einem Gefallen).

### Rätsel in Akt III
- **[UMGESETZT]** Eine Stunde Stille (optional, nur wer sucht; `src/game/dialogs/stille.ts`): Mira will wissen, ob die Wand brummt oder sie selbst. Als Wartung kann sie nicht fragen, dann wäre es eine Anordnung. Layard fragt auf Korridor 46: das Einkaufsnetz aus 4602 geht zu Roald (4604), dessen durchgebrannte Sicherungen (von Miras Vater Ilan) werden bei Uschi und Harald (4605) zu Schachfiguren, und die Frau aus 4602 bringt Salz und Pfeffer als Könige selbst hinüber. Was in der Stille noch läuft, steht hinter 4603 (`act3ClueQuiet`, fünfte Spur zur Tür). Mira erfährt nicht, was es ist, und meldet es nicht. Der Abspann nimmt es auf (`act3QuietDone`).
- **[UMGESETZT]** Der Takt (Pflicht für Kora; `src/game/dialogs/studio.ts`): Der Nachbar klopfte zwölfmal in der Minute, beim Ein- und beim Ausatmen. Das steht im Bericht von Philippe und auf dem Blatt in der Nachttischschublade in 1536. Der Spieler findet auf Koras Bandplan das Band dazu (Band 4, ein 5, aus 5 Sekunden). Falsch raten kostet nichts.

### Hanne als ahnungslose Geldgeberin
- **[UMGESETZT]** Hanne kam 1972 mit Ersparnissen aus den USA zurück, die sie im Mandatsalltag kaum ausgeben kann. Sie hat einem „Gemeinschaftsprojekt gegen die Entfremdung" aus Setsukos Kreis Geld gegeben, im Geist von Fuller und Whole Earth Catalog.
- **[UMGESETZT]** Sie weiß nichts von Elsners Geräten, dem Verstärker oder den Zusammenbrüchen. Konfrontiert mit Elsners Großbestellung (Scheck) erkennt sie die Verbindung, ist erschüttert und nennt Setsuko. Die Tür 4603 kennt sie nicht, die findet der Spieler selbst.

### Mitglieder von Zero is Infinity
- **[UMGESETZT]** Harter Kern (will weitermachen, eher Leistung erhöhen):
  - **Gero Malchow** (~48), ehemaliger Rundfunktechniker, strafversetzt; hat Elsners Schaltung mit einem Industrieverstärker und einer Dachantenne gekoppelt. Deutet die Zusammenbrüche als notwendiges „Erwachen".
  - **Vera Kesten** (~26), Manifest- und Textschreiberin der Gruppe (kein Bezug zu Miras Z.K.S.). Kompromisslos: „Ihr nennt es Anfall — wir nennen es Leben."
- **[UMGESETZT]** Bekehrbare (wenden sich nach den Beweisen gegen den harten Kern):
  - **Setsuko Arai**, Künstlerin, Hannes Kontakt zur Gruppe; bricht an ihrem eigenen Grundsatz.
  - **Kora Lindt** (~34), ehemalige Schulfunk-Mitarbeiterin; stellt die Tonfolgen für 104,6 zusammen (Pulse, Pausen, Atemtakt). Auf ihren Bändern ist nur Atem, nie ein Wort. Das Gerät überträgt Ton, also auch Sprache; gesprochen hat auf 104,6 aber nie jemand, bis Layard es in Ende 5 tut. Sie wollte Einsamen Gesellschaft leisten.
  - **Torben Heise** (~42), Sachbearbeiter Liegenschaften; hat 4603 (E67) amtlich versiegelt („Hausschwammverdacht") und versorgt den Strom. Kippt, weil sein eigenes Siegel in keinem Bestand steht und er es ordentlich aufheben kann.
- Abgrenzung: Z.K.S. bleibt ausschließlich Miras Kürzel (Flugblatt, Graffiti, Terminal) und hat mit Zero is Infinity nichts zu tun.

### Der harte Kern (Finale in 4603, E67)
- **[UMGESETZT]** Gero und Vera bilden den harten Kern; sie würden die Leistung eher erhöhen als abschalten und lassen sich von Layard nicht überzeugen.
- **[UMGESETZT]** Beim Auffinden der Gruppe spaltet sie sich 3 zu 2: Setsuko, Kora und Torben wenden sich nach den Beweisen gegen Gero und Vera.
- **[UMGESETZT]** Layards Schlussentscheidung: Behörden/ZVS einschalten (sichere Abschaltung, aber Verhaftung und Prozess für alle) oder außerbehördliche Lösung (das Kollektiv zerlegt das Studio selbst; die Hardliner könnten woanders neu anfangen).

### Die zwei Entscheidungen
- **[UMGESETZT] A – Beweise abgeben vs. behalten** (`src/game/dialogs/bericht.ts`)**:** Layard bringt Frau Sasse die Mappe zu 28/1194 und legt die Blätter einzeln vor. Was gestempelt ist, bleibt dort; nachreichen geht bis Akt III. Was er beim ersten Besuch nur gesagt hat, bleibt „Wahrnehmung" und zählt nicht.
  - **Regel (im Spiel nie ausgesprochen):** Die Verwaltung braucht einen Ort und eine Person. Ort: Walters Peilung. Person: Elsners Bestellung (Bankscheck) oder der Warnbrief (Handschrift). Ort und Person zusammen gelten als „Beweise abgegeben" (`evidenceGiven`).
  - Nur Ort: Termin zur Nachmessung Mitte Januar. Nur Person: höfliche Nachfrage, die Gruppe ist gewarnt. Der Name „Zero is Infinity" und der Vorgangsstreifen führen zu niemandem. All das gilt als „Beweise behalten".
  - Danach Feierabend in 2611 (Bett) als Ausklang von Akt II, je nach A und B verschieden.
- **[UMGESETZT] B – Gruppe suchen vs. nicht suchen** (`searchPursued` / `searchDropped`, am Brief auf dem Tisch änderbar, bis Layard am Samstag die Wohnung verlässt)**:** Ausgelöst durch Setsukos Warnbrief (s. o.), innerer Monolog mit expliziter Wahl:
  - „Ich gehe der Sache auf den Grund."
  - „Das geht zu weit. Ich bin Rechercheur, kein Ermittler."
  Wählt er Letzteres, wird die Spur auf dem Umschlag als „nicht weiterverfolgt" vermerkt. Kein Zeitdruck.

## Die fünf Enden

Ende 1 bis 4 folgen aus den beiden Entscheidungen. Ende 5 ist ein freiwilliger fünfter Weg für alle, die die Gruppe suchen und vorher Ennis' Vater gefunden haben.

| | Gruppe suchen & finden | Gruppe nicht suchen |
|---|---|---|
| **Beweise abgeben** | Ende 3 | Ende 1 |
| **Beweise behalten** | Ende 2 | Ende 4 |

- **[UMGESETZT] Ende 1 – Der pflichtbewusste Beamte:** Gerichtsprozess, Layard sagt als Zeuge aus; das System bleibt starr.
- **[UMGESETZT] Ende 2 – Die stille Einigung:** Layard überzeugt die Mehrheit der Gruppe in 4603; diese wendet sich gegen den harten Kern, der Sender wird freiwillig abgeschaltet, die Gruppe löst sich auf. Kein Prozess; Layard trägt das Geheimnis allein.
- **[UMGESETZT] Ende 3 – Die nüchterne Verhaftung:** Während Layard verhandelt, klopfen zwei Beamte des Ordnungsdienstes in grauen Dienstmänteln (ausgelöst durch seine Protokolle). Kein Sturm, keine Waffen: Kennkarten vorzeigen, Hände auf den Tisch, Bänder in Kartons mit Trockensiegel, ein Elektriker klemmt die Antenne ab. Torben geht still mit, Gero verweigert das Protokoll und wird förmlich hinausgeleitet. Layard erhält nur einen Durchschlag des Sicherstellungsprotokolls. Danach Prozess; Layard steht zwischen allen Stühlen.
- **[UMGESETZT] Ende 4 – Innere Emigration:** Weder Abgabe noch Suche. Layard schließt die Wohnungstür; 104,6 sendet weiter, die Zusammenbrüche häufen sich.
- **[UMGESETZT] Ende 5 – Besuch** (`src/game/dialogs/garten.ts`, `sonntag.ts`, Bauplan: `docs/GARTEN_PLAN.md`)**:** Layard findet über Ennis und die Kleingärten dessen Vater Korr in Parzelle 24. Am Samstag liest er in 4603 drei Sätze auf 104,6 vor und lädt für Sonntag um vier in die Laube ein. Danach zieht Kora den Stecker. Der Nachbar aus 2615 kommt und sagt: „Mir ist kalt." Kein Prozess.

### Der Prozess (Ende 1 und 3)
- **[UMGESETZT]** Undramatisch: holzgetäfelter Saal des Mandatsgerichts Sektor 28, drei ältere Beisitzer, ratternde Schreibmaschine, keine Geschworenen, keine Plädoyers.
- **[UMGESETZT]** Anklage auf Verwaltungstatbestände: unbefugte Frequenzbelegung und Leistungserhöhung, Zweckentfremdung und Siegelmissbrauch an Wohnung 4603, Gefährdung der Resonanz-Hygiene durch ungenehmigte Übertragung. Keine Staatsfeindlichkeit.
- **[UMGESETZT]** Layard sagt als Zeuge aus und liest ruhig aus Notizbuch und ZVS-Vermerken vor.
- **[UMGESETZT]** Urteil: Geldstrafen, Arbeitsauflagen für Gero und Vera, Versetzung für Torben. Das System wankt nicht; die Akte wird abgelegt.

### Schlussszene: Das Gerichtsgebäude (Ende 1 und 3)

**Vorgabe**
- **[UMGESETZT]** Neue Szenen: Gerichtsgebäude außen und innen. Innen Sicherheitsschleuse und Empfang wie in einem westdeutschen Gericht Ende der 80er.
- **[UMGESETZT]** Am Empfang zeigt Layard seine Vorladung und erfährt die Nummer des Gerichtssaals.
- **[UMGESETZT]** Sobald er das Gebäude betritt, läuft ein unsichtbarer Timer.
- **[UMGESETZT]** Sein eigener Prozess beginnt erst, wenn er den richtigen Saal betritt. Zu spät kommen kann er nicht.
- **[UMGESETZT]** Er kann ein halbes Dutzend andere Säle betreten: völlig andere Verfahren, völlig andere Menschen, normaler, realistischer Gerichtsalltag ohne Bezug zur Haupthandlung.
- **[UMGESETZT]** Diese Verfahren beginnen alle in der Sekunde, in der der Timer startet, und laufen weiter, egal wo Layard ist. Er kann eines ganz ansehen oder mehrere in Teilen. Alles freiwillig.

**Technik** (gebaut, siehe `src/game/court/`)
- Eine gemeinsame Uhr für das Gebäude. Jedes Verfahren ist eine Liste aus Zeitpunkt, Sprecher und Text; der Saal zeigt, was zu diesem Zeitpunkt dran ist. Wer später kommt, steigt mitten im Satz ein, Verpasstes wird nicht nachgeholt.
- Die Texte laufen von selbst weiter, ohne „Weiter"-Knopf. Der normale Dialog wartet auf Klicks und eignet sich dafür nicht; deshalb gibt es eine eigene Zuschaueranzeige.
- Vorbild ist die Uhr der Passanten auf dem Vorplatz (`src/game/ambientWalk.ts`): Sie hält bei Pause an. Dasselbe gilt hier für Menü und verdeckten Tab.
- Die abgelaufene Zeit steht im Spielstand (`courtMs`), sonst fingen nach dem Laden alle Verfahren von vorn an.

**Entschieden am 30.12.2026** (alles **[UMGESETZT]**)
- **Die sechs Verfahren**, alle öffentlich, alle gleichzeitig ab Betreten des Gebäudes:

| Saal | Fall | Stimmung | Dauer |
|---|---|---|---|
| A | Wasserschaden: ausgelaufene Waschmaschine, zwei Nachbarn streiten um die Zimmerdecke darunter. Eigentlich geht es um etwas anderes. | komisch, dann bitter | 9 Min. |
| B | Schlägerei in der Kneipe: vier Zeugen, keiner hat etwas gesehen. | trocken komisch | 8 Min. |
| C | Auffahrunfall: Ein Gutachter erklärt sehr ausführlich Bremswege. | zäh, genau | 7 Min. |
| D | Kündigung: Ein Bäcker kam elfmal zu spät. Vergleich, keiner ist zufrieden. | nüchtern | 6 Min. |
| E | Ladendiebstahl: Eine ältere Frau hat Kaffee und Batterien gestohlen. Einstellung. | leise, traurig | 5 Min. |
| F | Der Angeklagte kommt nicht: Alle warten, unterhalten sich, dann wird vertagt. | fast nichts passiert | 4 Min. |

- **Nach einem Verfahren:** Die Leute packen zusammen und gehen. Danach ist der Saal leer bis auf jemanden, der die Akten einsammelt; an der Tür steht „Sitzung beendet". Einzelne Beteiligte sitzen noch kurz im Flur (z. B. die beiden Nachbarn, jeder auf einer anderen Bank).
- **Layards eigener Prozess:** Er beginnt, wenn Layard den Saal betritt, mit Aufruf und Belehrung. Dann muss Layard hinaus, bis er als Zeuge gerufen wird; solange kann er in andere Säle gehen. Nach der Aussage darf er bleiben und hört das Urteil. Was die Gruppe gesagt hat, während er draußen war, erfährt er nie.
- **Ende 2 und 4** führen nicht ins Gericht, sondern bekommen einen kurzen, stillen Schluss im Haus:
  - Ende 2: Wochen später ist das Siegel an 4603 weg, es riecht nach frischer Farbe. Layard schaltet das Radio ein und hört auf 104,6 nur Rauschen. Er lässt es an.
  - Ende 4: Wie am Anfang des Spiels ein Zusammenbruch, Schritte, Sanitäter im Flur. Diesmal bleibt Layard hinter seiner Tür. Am Terminal liegt ein neuer Rechercheauftrag, gleicher Betreff, höhere Nummer.
- Bewusst in Kauf genommen: Die Gerichtsszene sieht nur, wer Ende 1 oder 3 erreicht.

## Abspann

- **[UMGESETZT]** Nach allen fünf Enden, vor der Endtafel: ein Abend, Dienstag, 17. März 1998 (`src/game/abspann.ts`). Zu jeder Figur, der Layard begegnet ist, ein Foto mit Datumsstempel und zwei Sätze, dazu das Lied „Almost Freedom". Je nach Ende ist es ein anderer Abend.
