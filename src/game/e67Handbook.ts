/**
 * Inhalt des "E67-Handbuch (Auszug, 7. revidierte Fassung)".
 *
 * Tonfall: wohlwollend bürokratisch, mit Querverweisen auf Paragraphen,
 * die nicht alle abgedruckt sind. Wird vom HandbookOverlay als scrollbares
 * Buch mit Kapitelnavigation gerendert.
 */

export interface HandbookChapter {
  id: string;
  /** Kurzer Eintrag im Inhaltsverzeichnis. */
  shortTitle: string;
  /** Vollständige Überschrift im Lesebereich. */
  title: string;
  /**
   * Absätze des Kapitels. Inline-Markup (sehr sparsam):
   *   "**fett**" wird als <strong> gerendert, "*kursiv*" als <em>.
   *   Eine Zeile, die mit "- " beginnt, wird als Listeneintrag gerendert
   *   (mehrere aufeinanderfolgende „- “-Zeilen bilden eine Liste).
   *   Eine Zeile "> " ist ein eingerückter Hinweiskasten.
   *   Eine Zeile mit "|" am Anfang gehört zu einer einfachen Tabelle,
   *   genau drei Spalten, getrennt durch "|". Erste so beginnende Zeile in
   *   Folge ist die Kopfzeile.
   */
  body: string[];
  /** Optionale Kapitel-Illustration (Tafel), wird über dem Text gezeigt. */
  image?: string;
  /** Bildunterschrift zur Illustration. */
  imageCaption?: string;
}

export const HANDBOOK_TITLE =
  "E67-Handbuch — Auszug, 7. revidierte Fassung";

export const HANDBOOK_SUBTITLE =
  "Bewohner-Exemplar · bitte griffbereit halten · nicht im direkten Lichteinfall";

export const HANDBOOK_CHAPTERS: HandbookChapter[] = [
  {
    id: "p1",
    shortTitle: "§1 Willkommen",
    title: "§1 Willkommen in E67",
    body: [
      "Sie wohnen jetzt hier. Wir freuen uns.",
      "Bitte bewahren Sie dieses Heft griffbereit auf — am besten **sichtbar**, aber **nicht im direkten Lichteinfall** (siehe §17 Abs. 4 lit. b: Vergilbungsschutz).",
      "Dieses Heft ersetzt nicht das vollständige Bewohner-Kompendium (24 Bände, 7. rev. Fassung 1996, vergriffen), enthält aber „die für den Alltag wesentlichen 7 % der Regelungen“ (Vorwort der Leitstelle, gez. I. Bauerfeind).",
      "> Wenn Sie etwas Wichtiges nicht finden, ist es entweder in §B (Anhang) oder es war nie wichtig.",
    ],
  },
  {
    id: "p2",
    shortTitle: "§2 Bewohner-Ausweis",
    title: "§2 Der Bewohner-Ausweis",
    body: [
      "Der Bewohner-Ausweis ist Ihr wichtigstes Dokument. Bitte behandeln Sie ihn entsprechend.",
      "- Stets bei sich tragen — auch in der eigenen Wohnung („für den Fall der Fälle, den wir alle nicht herbeiwünschen“).",
      "- **Niemals knicken.** Ein geknickter Ausweis gilt nach §2 Abs. 3 als „eingeschränkt lesbar“ und führt zu einer freundlichen Erinnerung der Leitstelle.",
      "- Bei Verlust: 001 wählen, *nicht vor 09:30* und *nicht nach 16:45*. Außerhalb dieser Zeiten greift §11 (siehe dort, nicht abgedruckt).",
      "- Der Ausweis öffnet **alle Innentüren des Gebäudes E67**, mit Ausnahme von Türen, die §6 unterstehen.",
      "**§2 Abs. 7 — Bewohner-Code.**",
      "Auf der Rückseite Ihres Ausweises ist ein 4-stelliger Bewohner-Code geprägt. Dieser ist im Regelfall identisch mit Ihrer **Wohnungsnummer modulo 10 000**, ausgenommen Wohnungen mit ungerader Quersumme; in diesen Fällen gilt der Code „Wohnungsnummer minus 1000“.",
      "> Hinweis: Sie können Ihren Code jederzeit auf der Rückseite Ihres Ausweises nachlesen. Eine Übermittlung per Telefon ist aus Sicherheitsgründen ausgeschlossen — selbst durch die Leitstelle.",
    ],
  },
  {
    id: "p3",
    shortTitle: "§3 Wann 001?",
    title: "§3 Wann wähle ich 001?",
    body: [
      "Die folgende Tabelle ist nicht abschließend. Im Zweifel: lieber freundlich gar nicht wählen als falsch.",
      "| Situation | 001 wählen? | Hinweis",
      "| Es klopft nebenan, niemand öffnet | Ja, sofern es **dreimal** klopft *und* länger als 20 Sekunden anhält. Bei nur zweimal: erst eigene Tür öffnen, freundlich rufen, dann ggf. wählen. | §3.1",
      "| Ozongeruch im Treppenhaus | Erst Fenster (falls vorhanden) öffnen, dann **001**, **niemals zuerst 002** (002 existiert nicht mehr seit der Sektor-Reform 1996, vgl. §B). | §3.3",
      "| Aufzug bleibt zwischen Etagen stehen | **Nicht 001.** Dafür ist der gelbe Aufzugnotruf zuständig (gedrückt halten, nicht tippen). 001 erst, wenn der gelbe Knopf nach 4 Minuten nicht reagiert. | §3.4",
      "| Nachbar öffnet plötzlich nicht mehr | Ja, aber höflich. Bitte nicht „vermisst“ sagen — die Leitstelle bevorzugt „derzeit nicht erreichbar“. | §3.5",
      "| Sie selbst fühlen sich „nicht wie sich selbst“ | 001, ruhig sprechen, **nicht** das Wort „dringend“ verwenden — es löst eine andere Eskalationsstufe aus, die Sie vermutlich nicht möchten. | §3.6",
      "| Schleuse oder Innentür nimmt Ihren Code nicht an | **Nicht 001.** Lesen Sie §2 Abs. 7 erneut. Der Code steht auf Ihrem Ausweis. | §3.7",
      "*„Im Zweifel wählen Sie lieber gar nicht als falsch. Insa hört trotzdem zu.“*",
    ],
  },
  {
    id: "p36",
    shortTitle: "§3a Beschwerden",
    title: "§3a Beschwerdewege, Schicht-Übergaben & Vollmachten",
    body: [
      "Sollte ein Anliegen am Tresen einer Ausgabezone (Kantine 3602, Wäscherei 27, Postamt 28) **nicht direkt freigegeben** werden, beachten Sie bitte:",
      "- Bestehen Sie nicht auf einer ärztlichen Bescheinigung, wenn eine **Vollmacht mit Marteau-Vermerk** vorliegt — diese gilt nach **§5 Abs. 2 lit. b** als hinreichendes Indiz.",
      "- Bei Schichtwechsel: Eine Vollmacht der **Schicht A** kann am selben Werktag in **Schicht B** weiterbedient werden (**§3 Abs. 4 der Schichtordnung — Schichtübergangsklausel**), sofern sie vor 14:00 vorgelegt wurde.",
      "- **Carbon-Durchschläge** der Schicht A gelten nach **§7 Abs. 1 der Schichtordnung** als ausgabegleichwertig, sofern das Trockensiegel auf der dritten Lage lesbar ist.",
      "- Die **Gegenzeichnung** auf dem Trockensiegel ersetzt nach **§1 Abs. 3 der Schichtübergabeordnung** die Eintragung im Handzettel.",
      "- Bei Diskussionen über die **Sichtbarkeit eines Siegels:** Eine bloße Mattheit oder ein abgegriffener Bogen begründen keine Zurückweisung — verlangt ist nach **§1 Abs. 5** ein *vollständig fehlender* Bogen.",
      "- Eine Aufforderung zum **Rückruf bei der Leitstelle** ist nach **§6 Abs. 4 (Bringschuld)** nur zulässig, wenn dem Vorgang **kein Aktenzeichen** zugeordnet ist. Bei Vorgängen mit Aktenzeichen (z. B. 4317) entfällt die Bringschuld.",
      "> Diese Hinweise gelten ausdrücklich nicht als „Argumentationshilfe gegen Mitarbeitende der Ausgabezone“. Sie dienen ausschließlich der **Vermeidung formaler Missverständnisse**. (Anm.: Das Handbuch hat diese Formulierung bewusst gewählt.)",
      "> *„Wer ruhig bleibt, gewinnt nichts. Wer freundlich bleibt, gewinnt manchmal.“* — handschriftlicher Randvermerk, ungeklärte Hand.",
    ],
  },
  {
    id: "p4",
    shortTitle: "§4 Terminal",
    title: "§4 Terminal-Benutzung (CentralOS 2.3)",
    body: [
      "Ihr Wohnungsterminal ist ein freundliches Werkzeug. Sprechen Sie freundlich mit ihm.",
      "- Anmeldung: Bewohner-Code (siehe §2 Abs. 7), gefolgt von **Enter**, **nicht Return** (auf älteren Tastaturen identisch — bei neueren Geräten siehe §4 Abs. 9, nicht abgedruckt).",
      "- Befehle bitte **kleinschreiben**. Großbuchstaben werden „aus Höflichkeit toleriert, aber nicht garantiert ausgeführt“.",
      "- `help` ist Ihr Freund. `man` ist Ihr **älterer** Freund.",
      "- Mails der Leitstelle gelten als **gelesen, sobald sie zugestellt sind**, unabhängig davon, ob Sie sie tatsächlich gelesen haben (§4 Abs. 12 — die berühmte „Lesefiktion“).",
      "- `cancel` ist nur für Wartungsvorgänge gedacht. Verwenden Sie es **nicht** auf eigenen Kalendereinträgen — das ergäbe „eine philosophisch unklare Situation“ (§4 Abs. 17).",
      "> Bei Eingabefehlern: Drei Sekunden warten. Das Terminal verzeiht alles, was es nicht versteht.",
    ],
  },
  {
    id: "p5",
    shortTitle: "§5 Kantine 3602",
    title: "§5 Kantine 3602 — Öffnungs- und Schließzeiten",
    body: [
      "Die Kantine 3602 versorgt das Gebäude zuverlässig zu folgenden Zeiten:",
      "- Mo–Do: **11:30–13:45** und **17:30–19:00**.",
      "- Fr: **11:30–13:15** (verkürzt wegen Reinigung der B2-Linie).",
      "- Frühstücksausgabe Mo–Fr: **06:30–09:30** (nur Brei).",
      "- Sa/So: **geschlossen** (Beschluss der Bewohnerversammlung 11/1995, bestätigt 11/1996).",
      "**Ausnahmetage.** Jeder zweite Mittwoch im Monat, sofern dieser nicht auf einen Feiertag fällt — dann gilt der **darauffolgende Donnerstag** als Ausnahmetag, sofern dieser nicht selbst ein Ausnahmetag wäre, in welchem Fall §5 Abs. 6 lit. d greift (nicht abgedruckt).",
      "**Mitbringen erlaubt:** eigene Tasse („1 Stück, nicht mehr“).",
      "**Mitbringen verboten:** eigenes Besteck (aus „Resonanz-Hygiene-Gründen“, vgl. §7).",
      "> Bitte sprechen Sie an den B2-Automaten leise. Die Geräte „bevorzugen es so“.",
    ],
  },
  {
    id: "p52",
    shortTitle: "§5.2 Konbini",
    title: "§5.2 Kombinierte Binnen-Nahversorgungsstelle (Konbini, Typ K-4)",
    body: [
      "Jedes Wohngebäude des Mandatsgebiets verfügt über eine *Kombinierte Binnen-Nahversorgungsstelle*, im Volksmund **Konbini**. In E67 befindet sie sich im Erdgeschoss, **rechts neben dem Aufzug**.",
      "**Kurze Geschichte.** 1978 reiste eine Arbeitsgruppe der Ständigen Versorgungskommission nach Tokio und Osaka, um die Grundversorgung der neuen Großwohnanlagen zu verbessern. Die kleinen japanischen Nahversorgungsläden überzeugten durch geringen Raumbedarf und lückenlose Belieferung. Mit dem **Wirtschaftsabkommen von 1979** übernahm das Mandatsgebiet Kühlregale, Kassen und Münzzählwerke aus japanischer Fertigung; 1981 folgte das *Modellprogramm Dezentrale Minimalversorgung* (Richtlinie V-81/4). Den Namen übernahm man lautgetreu.",
      "**Sortiment.** Die Waren stammen aus dem Mandatsgebiet: Trockennahrung, Haltbarmilch, Brot, Sicherungselemente, Seife, Kleinbedarf. In Medizin-Quadranten (z. B. E71) führt die Stelle die Ausführung **K-4m** mit Hygiene-Sortiment: Verbandsmaterial, Masken, Kräutertees, Desinfektionsmittel.",
      "- **Regelverkauf:** täglich **06:00 bis 19:00 Uhr**.",
      "- **Nachtsperre (19:00 bis 06:00 Uhr):** Die Stelle bleibt **rund um die Uhr besetzt** (Brandschutz, Meldekopf des Flurabschnitts), Waren werden jedoch gemäß §14 der Abendruheverordnung nicht ausgegeben.",
      "- **Ausnahmen in der Nachtzeit:** nur gegen Vorlage eines **Berechtigungsscheins Gruppe S/D** (z. B. Reisende, Schichtdienst) oder eines **Dringlichkeits-Bezugsscheins der Leitstelle** (Etage 3, Aufgang 5, Zimmer 3502).",
      "- **Münzzählwerk:** arbeitet nach Festwerttoleranz. Beanstandungen sind schriftlich an das Versorgungsamt zu richten, nicht an den Versorgungswart.",
      "> Die Ansagen der Kassen- und Kühlmodule erfolgen in der Sprache des Herstellerlandes. Ein Anspruch auf Eindeutschung der Steuerungstonbänder besteht nicht (Abkommen 1979, Abschn. VII d).",
    ],
  },
  {
    id: "p6",
    shortTitle: "§6 Türen & Schleusen",
    title: "§6 Türen, Schleusen und Sektorgrenzen",
    body: [
      "Nicht jede Tür ist gleich. Bitte beachten Sie:",
      "- **Innentüren Gebäude E67:** Bewohner-Ausweis genügt.",
      "- **Quadrantenschleuse E67 → E71:** Manueller Code, 8-stellig, freigegeben durch die Kantinenverwaltung (Tür 3603), hinterlegt im Verteiler der Leitstelle (vgl. §6 Abs. 4 — *„Bringschuld der Bewohnerin/des Bewohners“*).",
      "- **Wartungstüren (5er-Etage):** Wartungskarte, **kein** Bewohnerzugang.",
      "**§6 Abs. 9 — Lobby-Schleuse Etage 1.** Im **Tagesmodus** (werktags 06:00–22:00) gilt: Bewohner-Ausweis **zusätzlich** Eingabe des Bewohner-Codes (§2 Abs. 7). Außerhalb dieser Zeit (Nachtmodus) genügt der Ausweis allein.",
      "> Die Schleuse ist freundlich, aber unnachgiebig. Sie weist Sie höflich zurück, sollten Ausweis oder Code fehlen. Sie hat keine Eile.",
      "**§6 Abs. 12 — Eskalation.** Nach **drei** fehlerhaften Eingaben innerhalb von 60 Sekunden meldet die Schleuse den Vorgang automatisch an die Leitstelle. Diese ruft Sie ggf. persönlich zurück. Bitte unterbrechen Sie diesen Rückruf nicht.",
    ],
  },
  {
    id: "p7",
    shortTitle: "§7 Resonanz-Hygiene",
    title: "§7 Resonanz-Hygiene",
    body: [
      "**Resonanz-Hygiene** meint den geordneten Umgang mit allem, was im Komplex zwischen den Wänden schwingt — bau-akustisch wie sozial. Betrifft **alle** Bewohner, nicht einzelne Geräte oder Frequenzen.",
      "Empfohlen: Ruhezeiten einhalten (22:00–06:00), Türen leise schließen, „auffällig harmonische Geräusche“ dem Gebäude überlassen, nicht dem Einzelnen. Belegungsdichte pro Wohneinheit nicht überschreiten.",
      "Wer sich privaten Hobbys widmet, die die eigene Resonanz erhöhen (Amateurfunk, Musikhören, ältere Empfangsgeräte), tut dies in Maßen. Empfehlung — keine Pflicht.",
      "> *„Hören Sie länger, hören Sie dünner.“* — Stadtwerke-Plakat, 1994.",
    ],
  },
  {
    id: "p71",
    shortTitle: "§7.1 Aushang Schicht A",
    title: "§7.1 Aushang — Bewohnervertretung E67, Schicht A",
    body: [
      "Auf der Innenseite eingeklebt: ein **vergilbtes, dünnes Aushangblatt**, an drei Stellen mit Tesafilm fixiert. Ecke oben rechts: Trockensiegel »BEWOHNERVERTRETUNG E67 / SCHICHT A«. Format: ein halbes A5, Carbon-Durchschlag (zweite Lage).",
      "**Aushang 7.1 vom 02. August 1991 — Ausgabe, Gegenzeichnung, Verlegung.**",
      "- Handschuhe sind nur bei flüssigen Rationen vorgeschrieben.",
      "- Gegenzeichnungen aus benachbarten Schichten gelten als gleichwertig, sofern Identität und Anliegen unstrittig sind.",
      "- Vor Einleitung einer Verlegung ist eine **Quittung Schicht B** auszufüllen (Code, Schichtkürzel, Gegenzeichnung).",
      "- Quittung samt Identifikator (Code-K) per **Pneumatik-Rohrpost** an Ausgabestelle E70-K übermitteln.",
      "- E70-K antwortet mit dem **Transferbogen** (Bewohnernummer der Folgeeinrichtung). Erst dieser gilt als Verlegungsnachweis.",
      "> *„Ein formal vollständiger Vorgang braucht keinen Anruf. Insa wird sich freuen.“* — handschriftlicher Randvermerk, eckig, kein Datum.",
      "Unter dem Aushang, mit Bleistift, eilig: »P. — wenn du das mal brauchst: das Original ist hier eingeklebt. Reiß es raus, wenn es sein muss. — B.«",
    ],
  },
  {
    id: "p8",
    shortTitle: "§8 Versammlung",
    title: "§8 Bewohnerversammlung",
    body: [
      "Die Bewohnerversammlung findet **bei Bedarf** statt. Bedarf wird durch die Leitstelle festgestellt.",
      "Ergebnisse werden im Schwarzen Brett der Lobby ausgehängt — sofern Aushangkapazität verfügbar ist.",
    ],
  },
  {
    id: "pB",
    shortTitle: "§B Begriffe",
    title: "Anhang B — Begriffe, die in diesem Heft nicht mehr verwendet werden",
    body: [
      "- *„Notfall“* — ersetzt durch „Anliegen erhöhter Priorität“.",
      "- *„allein“* — ersetzt durch „vorübergehend ohne sichtbare Begleitung“.",
      "- *„002“* — existiert nicht mehr.",
      "- *„Stille“* — ohne Ersatz.",
      "> Diese Liste wird laufend erweitert. Eine Erweiterung gilt rückwirkend ab dem Zeitpunkt, an dem sie hätte gelten sollen.",
    ],
  },
  {
    id: "pNote",
    shortTitle: "Letzte Seite",
    title: "Letzte Seite — handschriftlich",
    body: [
      "Auf der Innenseite des Rückumschlags hat jemand mit Bleistift, in eckiger Handschrift, notiert:",
      "> §6 Abs. 4: „Bringschuld“. Heißt: keiner schickt dir den Code. Du musst fragen. Insa fragt nie zurück.",
      "> §6 Abs. 9: Schleuse Lobby. Code steht auf der Karte. Hat sie schon damals immer vergessen.",
      "> §6 Abs. 12: Drei Mal falsch und sie ruft an. Klingt schlimmer als es ist. Sie ist freundlich.",
      "Darunter, in einer anderen, runderen Handschrift, eilig:",
      "> P. — wenn du das hier liest: §3.6 ist ernst gemeint. Sag nicht „dringend“. — B.",
    ],
  },
];
