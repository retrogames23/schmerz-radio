import type { StoryFlag } from "@/game/types";
import type { Line } from "./terminalHelpers";

type HasFlag = (f: StoryFlag) => boolean;

interface Mail {
  id: string;
  /** Zeile im Posteingang: Datum, Absender, Betreff. */
  entry: string;
  /** Ohne Angabe liegt die Nachricht immer im Postfach. */
  when?: (has: HasFlag) => boolean;
  /** Trägt die Nachricht noch das ✶NEU? */
  isNew?: (has: HasFlag) => boolean;
  /** Text ohne Kopf- und Schlusslinie. */
  lines: Line[];
}

/** Ein Postfach gehört genau zu einem Rechner (siehe `machines.ts`). */
export interface Mailbox {
  mails: Mail[];
  /** Ersatzausgabe, solange das Postfach hier nicht abrufbar ist. */
  locked?: (has: HasFlag) => Line[] | null;
}

export function inboxLines(box: Mailbox, has: HasFlag): Line[] {
  const locked = box.locked?.(has);
  if (locked) return locked;
  const mails = box.mails.filter((m) => m.when?.(has) ?? true);
  return [
    { text: `POSTEINGANG (${mails.length}):`, kind: "system" },
    ...mails.map((m): Line => {
      const isNew = m.isNew?.(has) ?? false;
      return {
        text: `  [${m.id}] ${m.entry}${isNew ? "  ✶NEU" : ""}`,
        kind: isNew ? "system" : "out",
      };
    }),
  ];
}

export function mailLines(box: Mailbox, id: string, has: HasFlag): Line[] {
  const locked = box.locked?.(has);
  if (locked) return locked;
  if (!id) return [{ text: "read: Nummer fehlt. Beispiel: read 001", kind: "out" }];
  const mail = box.mails.find((m) => m.id === id.padStart(3, "0"));
  if (!mail || !(mail.when?.(has) ?? true))
    return [{ text: "FEHLER: Nachricht existiert nicht.", kind: "out" }];
  return [
    { text: `── Nachricht ${mail.id} ─────────────────────`, kind: "system" },
    ...mail.lines,
    { text: "── Ende ──────────────────────────────", kind: "system" },
  ];
}

export const MAILBOX_LAYARD: Mailbox = {
  // Ab der Umschaltung landet Layards Post bei der Leitstelle. Lesbar ist
  // sie dann nur noch dort, über Miras Zugang.
  locked: (has) =>
    has("port2611Locked") && !has("act2MailReceived")
      ? [
          { text: ">> POSTFACH NICHT VERFÜGBAR", kind: "system" },
          { text: "  Datenport 2611 auf Leitstellen-Knoten umgemeldet", kind: "out" },
          { text: "  (Wartung Korridor 46).", kind: "out" },
          { text: "  Zustellung erfolgt an: leitstelle.e67", kind: "out" },
          { text: "  Lokaler Abruf: nicht möglich.", kind: "out" },
          { text: "  Abruf nur über Anschluss im Wartungsnetz (10.67.56.x).", kind: "out" },
          { text: "", kind: "out" },
          {
            text: "[ Wartungsnetz. Davon hat Mira beim Reparieren gesprochen: Ihr Rechner hängt dort. ]",
            kind: "system",
          },
        ]
      : null,
  mails: [
    {
      id: "001",
      entry: "06.11.1997  Insa Bauerfeind — Wartungsfenster Gateway",
      lines: [
        { text: "Von:    Bauerfeind, I. (Leitstelle E67)", kind: "out" },
        { text: "Datum:  06.11.1997 14:23", kind: "out" },
        { text: "Betreff: Wartungsfenster Gateway", kind: "out" },
        { text: "", kind: "out" },
        { text: "Sehr geehrter Bewohner Worag,", kind: "out" },
        { text: "im Zeitraum vom 06.11. bis 12.11. werden am", kind: "out" },
        { text: "Sektor-Gateway E67/E71 Wartungsarbeiten durchgeführt.", kind: "out" },
        { text: "Bitte beachten Sie, dass Authentifizierungsfehler", kind: "out" },
        { text: "(ERROR 4567) auftreten können. Im Zweifel: 001.", kind: "out" },
      ],
    },
    {
      id: "002",
      entry: "04.11.1997  Pallasch (IT)    — Bitte: Störungsmeldung einreichen",
      lines: [
        { text: "Von:    Pallasch (Zentral-IT)", kind: "out" },
        { text: "Datum:  04.11.1997 09:12", kind: "out" },
        { text: "Betreff: Störungsmeldungen", kind: "out" },
        { text: "", kind: "out" },
        { text: "Bitte melden Sie Netzstörungen umgehend.", kind: "out" },
        { text: "Jede Meldung beschleunigt das Ticket-System.", kind: "out" },
      ],
    },
    {
      id: "010",
      entry: "29.10.1997  Abt. Informationsbeschaffung — Auftrag 28/1102 (erledigt)",
      lines: [
        { text: "Von:    Abt. Informationsbeschaffung", kind: "out" },
        { text: "Datum:  29.10.1997 08:04", kind: "out" },
        { text: "Betreff: Rechercheauftrag 28/1102 — Umlegung Sperrmüllplatz Q67", kind: "out" },
        { text: "", kind: "out" },
        { text: "Zur Vorbereitung der Entscheidung über den Antrag", kind: "out" },
        { text: "Q67/4412 werden die Bestände der Sektorpresse", kind: "out" },
        { text: "1974–1981 auf Erwähnungen des Sperrmüllplatzes", kind: "out" },
        { text: "hinter Block C ausgewertet.", kind: "out" },
        { text: "", kind: "out" },
        { text: "Ergebnis: 3 Fundstellen, keine mit Entscheidungs-", kind: "out" },
        { text: "relevanz. Vermerk beigefügt. Vorgang abgeschlossen.", kind: "out" },
      ],
    },
    {
      id: "011",
      entry: "21.10.1997  Abt. Informationsbeschaffung — Auftrag 28/1091 (erledigt)",
      lines: [
        { text: "Von:    Abt. Informationsbeschaffung", kind: "out" },
        { text: "Datum:  21.10.1997 08:11", kind: "out" },
        { text: "Betreff: Rechercheauftrag 28/1091 — Nutzungsdauer Aufzugsanlagen", kind: "out" },
        { text: "", kind: "out" },
        { text: "Auszuwerten: Wartungsakten E40–E54, Baujahre", kind: "out" },
        { text: "1951–1963, hinsichtlich durchschnittlicher", kind: "out" },
        { text: "Nutzungsdauer der Aufzugsanlagen.", kind: "out" },
        { text: "", kind: "out" },
        { text: "Ergebnis: Mittelwert 31,4 Jahre. Zwei Akten nicht", kind: "out" },
        { text: "auffindbar (E42, E48). Vermerk beigefügt.", kind: "out" },
        { text: "Vorgang abgeschlossen.", kind: "out" },
      ],
    },
    {
      id: "012",
      entry: "14.10.1997  Abt. Informationsbeschaffung — Auftrag 28/1077 (erledigt)",
      lines: [
        { text: "Von:    Abt. Informationsbeschaffung", kind: "out" },
        { text: "Datum:  14.10.1997 07:58", kind: "out" },
        { text: "Betreff: Rechercheauftrag 28/1077 — Begriff „Belegungsdichte“", kind: "out" },
        { text: "", kind: "out" },
        { text: "Es ist zu klären, seit wann der Begriff", kind: "out" },
        { text: "„Belegungsdichte“ in Aushängen des Mandatsrats", kind: "out" },
        { text: "verwendet wird.", kind: "out" },
        { text: "", kind: "out" },
        { text: "Ergebnis: erstmals nachweisbar 1958, Aushang", kind: "out" },
        { text: "Nr. 214. Vermerk beigefügt. Vorgang abgeschlossen.", kind: "out" },
      ],
    },
    {
      id: "013",
      entry: "07.10.1997  Abt. Informationsbeschaffung — Auftrag 28/1063 (erledigt)",
      lines: [
        { text: "Von:    Abt. Informationsbeschaffung", kind: "out" },
        { text: "Datum:  07.10.1997 08:20", kind: "out" },
        { text: "Betreff: Rechercheauftrag 28/1063 — Zählweise Korridore Etage 3", kind: "out" },
        { text: "", kind: "out" },
        { text: "Zu prüfen: ob die Korridornummerierung der Etage 3", kind: "out" },
        { text: "in E67 der Verordnung von 1983 entspricht.", kind: "out" },
        { text: "", kind: "out" },
        { text: "Ergebnis: entspricht ihr nicht; die Abweichung", kind: "out" },
        { text: "besteht seit der Inbetriebnahme 1965 und ist Praxis.", kind: "out" },
        { text: "Keine Maßnahme veranlasst. Vorgang abgeschlossen.", kind: "out" },
      ],
    },
    {
      id: "014",
      entry: "30.09.1997  Sachgebietsleitung — Hinweis: Zitierweise Zeitungsbestände",
      lines: [
        { text: "Von:    Sachgebietsleitung 28/IB", kind: "out" },
        { text: "Datum:  30.09.1997 16:40", kind: "out" },
        { text: "Betreff: Hinweis: Zitierweise Zeitungsbestände", kind: "out" },
        { text: "", kind: "out" },
        { text: "Sehr geehrter Herr Worag,", kind: "out" },
        { text: "bei Auswertungen der Sektorpresse ist künftig", kind: "out" },
        { text: "die Blattnummer VOR dem Datum anzugeben.", kind: "out" },
        { text: "Ihre bisherigen Vermerke sind nicht zu berichtigen.", kind: "out" },
        { text: "", kind: "out" },
        { text: "Mit vorzüglicher Hochachtung", kind: "out" },
        { text: "Sachgebietsleitung 28/IB", kind: "out" },
      ],
    },
    {
      id: "020",
      entry: "07.11.1997  Abt. Informationsbeschaffung — Rechercheauftrag 28/1194",
      when: (has) => has("act2MailReceived"),
      isNew: (has) => !has("act3Started"),
      lines: [
        { text: "Von:    Abt. Informationsbeschaffung, Sektor 28", kind: "out" },
        { text: "Datum:  07.11.1997 07:02", kind: "out" },
        { text: "Betreff: Rechercheauftrag 28/1194", kind: "out" },
        { text: "", kind: "out" },
        { text: "Für den Sektor 28 liegt eine statistisch", kind: "out" },
        { text: "auffällige Häufung ärztlich festgestellter", kind: "out" },
        { text: "Resonanz-Überlastungen vor. Sie werden mit der", kind: "out" },
        { text: "Aufklärung der Ursachen beauftragt.", kind: "out" },
        { text: "", kind: "out" },
        { text: "Abweichend von der üblichen Verfahrensweise ist", kind: "out" },
        { text: "eine Auswertung von Akten- und Zeitungsbeständen", kind: "out" },
        { text: "nicht ausreichend. Die Erhebung ist vor Ort", kind: "out" },
        { text: "durchzuführen. Befragen Sie Anwohner, ärztliches", kind: "out" },
        { text: "Personal und sonstige sachkundige Personen.", kind: "out" },
        { text: "", kind: "out" },
        { text: "Erster Erhebungsort: Gebäude E71.", kind: "out" },
        { text: "Legitimationsschreiben zur Abholung:", kind: "out" },
        { text: "Kantinenverwaltung, Zimmer 3603.", kind: "out" },
        { text: "Ohne dieses Schreiben ist keine Befragung zulässig.", kind: "out" },
        { text: "", kind: "out" },
        { text: "Frist: unverzüglich.", kind: "out" },
      ],
    },
    {
      id: "021",
      entry: "07.11.1997  Leitstelle E67   — Vorgang 5245: zugewiesen",
      when: (has) => has("insaAct2BriefingDone"),
      isNew: (has) => !has("act3Started"),
      lines: [
        { text: "Von:    Bauerfeind, I. (Leitstelle E67)", kind: "out" },
        { text: "Datum:  07.11.1997 08:50", kind: "out" },
        { text: "Betreff: Vorgang 5245 — zugewiesen", kind: "out" },
        { text: "", kind: "out" },
        { text: "Herr Worag,", kind: "out" },
        { text: "der Vorgang hat eine Nummer, eine Frist und einen", kind: "out" },
        { text: "Namen. Es ist nicht Ihrer.", kind: "out" },
        { text: "Diese Nachricht müsste ich nicht schreiben. Die", kind: "out" },
        { text: "meisten erfahren es nicht.", kind: "out" },
        { text: "I. B.", kind: "out" },
      ],
    },
    {
      id: "022",
      entry: "07.11.1997  ZENTRAL.NETZ     — Ticket #E67-19971106-0042 geschlossen",
      when: (has) => has("act2MailReceived") && has("troubleReported"),
      isNew: (has) => !has("act3Started"),
      lines: [
        { text: "Von:    ZENTRAL.NETZ — Ticket-System", kind: "out" },
        { text: "Datum:  07.11.1997 06:00", kind: "out" },
        { text: "Betreff: Ticket #E67-19971106-0042 geschlossen", kind: "out" },
        { text: "", kind: "out" },
        { text: "Ihr Ticket wurde geschlossen.", kind: "out" },
        { text: "Ergebnis: Die Störung besteht weiterhin.", kind: "out" },
        { text: "Bewerten Sie unsere Bearbeitung auf einer Skala", kind: "out" },
        { text: "von 3 bis 5.", kind: "out" },
      ],
    },
    {
      id: "023",
      entry: "08.11.1997  Poststelle 28    — Eingangsbestätigung 28/1194",
      when: (has) => has("act3Started") && has("reportFiled"),
      isNew: () => true,
      lines: [
        { text: "Von:    Poststelle Sektor 28", kind: "out" },
        { text: "Datum:  08.11.1997 00:01", kind: "out" },
        { text: "Betreff: Eingangsbestätigung 28/1194", kind: "out" },
        { text: "", kind: "out" },
        { text: "Ihr Bericht ist eingegangen.", kind: "out" },
        { text: "Gelesen wird er ab Montag.", kind: "out" },
        { text: "", kind: "out" },
        { text: "Dieses Schreiben wurde automatisch erstellt. Am", kind: "out" },
        { text: "Wochenende ist hier niemand.", kind: "out" },
      ],
    },
    {
      id: "004",
      entry: "06.11.1997  Leitstelle E67   — Ausgangsmeldung: Standardprotokoll",
      when: (has) => has("calledInsa2") && !has("reportedExit") && !has("calledStegmann"),
      isNew: () => true,
      lines: [
        { text: "Von:    Bauerfeind, I. (Leitstelle E67)", kind: "out" },
        { text: "Datum:  06.11.1997 16:32", kind: "out" },
        { text: "Betreff: Ausgangsmeldung — Standardprotokoll", kind: "out" },
        { text: "", kind: "out" },
        { text: "Bitte melden Sie Ihren Ausgang aus E67 elektronisch:", kind: "out" },
        { text: "  > report exit", kind: "system" },
        { text: "Adressat: LEITSTELLE28@ZENTRAL.NETZ.", kind: "out" },
      ],
    },
    {
      id: "003",
      entry: "06.11.1997  Insa Bauerfeind — Quadrantenschleuse: Manueller Code",
      when: (has) => has("calledForCode"),
      isNew: (has) => !has("act2Started"),
      lines: [
        { text: "Von:    Bauerfeind, I.", kind: "out" },
        { text: "Datum:  06.11.1997 16:48", kind: "out" },
        { text: "Betreff: Quadrantenschleuse — Manueller Code", kind: "out" },
        { text: "", kind: "out" },
        {
          text: "Herr Vossbeck hat freigegeben. Ich habe den Code extra für Sie geändert.",
          kind: "out",
        },
        { text: "Sie kennen das Datum. Tippen Sie es am Keypad ein —", kind: "out" },
        { text: "ohne Punkte. Acht Ziffern.", kind: "out" },
        { text: "(Es steht auf dem Bogen, den Sie heute bekommen haben.)", kind: "out" },
        { text: "I. B.", kind: "out" },
      ],
    },
    {
      id: "005",
      entry: "06.11.1997  Pallasch (IT)    — Anweisung: sysupdate + trouble net",
      when: (has) => has("calledStegmann"),
      isNew: (has) => !(has("centralOsUpdated") && has("troubleReported")),
      lines: [
        { text: "Von:    Pallasch (Zentral-IT)", kind: "out" },
        { text: "Datum:  06.11.1997 16:36", kind: "out" },
        { text: "Betreff: Anweisung — CentralOS aktualisieren & Störung melden", kind: "out" },
        { text: "", kind: "out" },
        { text: "Sehr geehrter Bewohner Worag,", kind: "out" },
        { text: "wie telefonisch besprochen, führen Sie bitte aus:", kind: "out" },
        { text: "", kind: "out" },
        { text: "  1.  sysupdate        — CentralOS-Aktualisierung (E67-Netz)", kind: "system" },
        { text: "  2.  trouble net      — Netzwerkproblem an Leitstelle E67", kind: "system" },
        { text: "", kind: "out" },
        { text: "Bitte in dieser Reihenfolge. Erst nach beiden Schritten", kind: "out" },
        { text: "wird die Ausgangsmeldung (»report exit«) zugestellt.", kind: "out" },
        { text: "", kind: "out" },
        { text: "Hinweis (intern): Die Aktualisierung kann mit dem Schalter", kind: "out" },
        { text: "»--fast« beschleunigt werden, wenn Sie sie wiederholen müssen.", kind: "out" },
        { text: "Pallasch", kind: "out" },
      ],
    },
    {
      id: "006",
      entry: "06.11.1997  ZENTRAL.NETZ     — Ticket #E67-19971106-0042 angenommen",
      when: (has) => has("troubleReported"),
      lines: [
        { text: "Von:    ZENTRAL.NETZ — Ticket-System", kind: "out" },
        { text: "Datum:  06.11.1997 16:41", kind: "out" },
        { text: "Betreff: Ticket #E67-19971106-0042 angenommen", kind: "out" },
        { text: "", kind: "out" },
        { text: "Ihr Ticket wurde aufgenommen.", kind: "out" },
        { text: "Klassifizierung: ROUTING (Code 4567).", kind: "out" },
        { text: "Bearbeitungszeit: unbestimmt.", kind: "out" },
        { text: "Vielen Dank für Ihre Mitarbeit.", kind: "out" },
      ],
    },
  ],
};

export const MAILBOX_BODO: Mailbox = {
  mails: [
    {
      id: "001",
      entry: "06.11.1997  ZENTRAL.NETZ     — Erinnerung Nr. 1.247: Aktualisierung CentralOS",
      lines: [
        { text: "Von:    ZENTRAL.NETZ — Systempflege", kind: "out" },
        { text: "Datum:  06.11.1997 00:00", kind: "out" },
        { text: "Betreff: Erinnerung Nr. 1.247", kind: "out" },
        { text: "", kind: "out" },
        { text: "Sehr geehrter Bewohner Marschke,", kind: "out" },
        { text: "auf Ihrem Anschluss 2612 lief zuletzt CentralOS v2.0.", kind: "out" },
        { text: "Bitte führen Sie die Aktualisierung durch:", kind: "out" },
        { text: "  > sysupdate", kind: "system" },
        { text: "Falls bereits erledigt, betrachten Sie dieses", kind: "out" },
        { text: "Schreiben als gegenstandslos. Es wird dennoch", kind: "out" },
        { text: "weiter zugestellt.", kind: "out" },
      ],
    },
  ],
};
