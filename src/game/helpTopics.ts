/**
 * Inhalt der Spielehilfe (Spickzettel).
 *
 * Jede Sektion ist ein eigener Block mit Titel und Einträgen.
 * Die Einträge werden in der UI durchsuchbar dargestellt — sowohl
 * Tastatur (Desktop) als auch Touch-Bedienung (Mobile) sind hier
 * dokumentiert. Keine Story-Spoiler, nur Mechaniken.
 */

export interface HelpEntry {
  /** Kompakte Beschriftung der Aktion. */
  label: string;
  /** Verknüpfte Tasten/Gesten — Reihenfolge: Desktop, dann Mobile. */
  keys: string[];
  /** Erklärender Fließtext (1–3 Sätze). */
  description: string;
  /** Zusätzliche Schlagworte für die Suche. */
  tags?: string[];
}

export interface HelpSection {
  id: string;
  title: string;
  intro?: string;
  entries: HelpEntry[];
}

export const HELP_SECTIONS: HelpSection[] = [
  {
    id: "basics",
    title: "Grundlagen",
    intro:
      "Schmerz-Radio ist ein Point-&-Click-Adventure. Du erkundest Räume, sprichst mit Personen und kombinierst Gegenstände, um voranzukommen.",
    entries: [
      {
        label: "Hotspots hervorheben",
        keys: ["Leertaste (halten)"],
        description:
          "Im Normalbetrieb sind die Hotspots unsichtbar — der Mauszeiger verrät beim Hover, ob etwas anschaubar (Lupe), bedienbar (Hand), ansprechbar (Sprechblase) oder ein Ausgang (Pfeil) ist. Halte die Leertaste gedrückt, um alle interaktiven Stellen mit Rahmen und Beschriftung anzuzeigen.",
        tags: ["leertaste", "space", "hotspots", "highlight", "verstecken"],
      },
      {
        label: "Mit Personen / Objekten interagieren",
        keys: ["Linksklick", "Mobile: Tippen"],
        description:
          "Klicke auf ein Hotspot oder eine Person, um die Standardaktion auszulösen (anschauen, ansprechen, benutzen).",
        tags: ["klick", "tap", "interagieren", "ansprechen"],
      },
      {
        label: "Szene wechseln",
        keys: ["Klick auf Ausgang", "Mobile: Tippen"],
        description:
          "Türen und Pfeile am Bildrand wechseln den Raum. Der Cursor wird zum Ausgangs-Symbol, sobald du eine Übergangszone berührst.",
        tags: ["tür", "ausgang", "exit", "raum"],
      },
    ],
  },
  {
    id: "inventory",
    title: "Inventar & Aktentasche",
    intro:
      "Gefundene Gegenstände landen in deiner Aktentasche unten am Bildschirmrand.",
    entries: [
      {
        label: "Aktentasche öffnen",
        keys: ["Klick auf Aktentasche", "Mobile: Tippen"],
        description:
          "Die Aktentasche bleibt immer am unteren Rand sichtbar. Klicke oder tippe darauf, um alle Gegenstände einzusehen.",
        tags: ["inventar", "aktentasche", "tasche"],
      },
      {
        label: "Gegenstand verwenden / kombinieren",
        keys: ["Drag & Drop", "Mobile: Tippen → Tippen"],
        description:
          "Desktop: Ziehe einen Gegenstand aus der Aktentasche auf ein Hotspot oder eine Person. Mobile: Tippe auf den Gegenstand, dann auf „Benutzen mit …“ und danach auf das Ziel. Das Ziel kann auch ein anderer Gegenstand in der Aktentasche sein.",
        tags: ["drag", "drop", "ziehen", "tap", "kombinieren", "verwenden", "use-with"],
      },
      {
        label: "Gegenstand ansehen / lesen",
        keys: ["Rechtsklick auf Item", "Mobile: Tippen"],
        description:
          "Zeigt die ausführliche Beschreibung eines Gegenstands. Bei Briefen, Zetteln und Büchern öffnet sich der Lesemodus.",
        tags: ["ansehen", "lesen", "long press", "rechtsklick", "beschreibung"],
      },
      {
        label: "Auswahl abbrechen (Mobile)",
        keys: ["Banner oben → ✕", "Erneut auf Item tippen"],
        description:
          "Hast du auf dem Handy einen Gegenstand in die Hand genommen, erscheint oben ein Banner. Über das ✕ legst du ihn zurück in die Aktentasche.",
        tags: ["abbrechen", "cancel", "deselect", "mobile"],
      },
    ],
  },
  {
    id: "ui",
    title: "Wichtige Schaltflächen oben",
    entries: [
      {
        label: "Radio öffnen",
        keys: ["Klick auf Radio"],
        description:
          "Öffnet das Schmerz-Radio. Du kannst Sender wählen und die Lautstärke regeln.",
        tags: ["radio", "104,6", "schmerz-radio", "sender"],
      },
      {
        label: "Terminal öffnen",
        keys: ["Klick auf Terminal"],
        description:
          "Öffnet das CentralOS-Terminal. Befehle wie help, ls, cat und cd funktionieren wie in einer klassischen Konsole.",
        tags: ["terminal", "konsole", "centralos", "befehle", "kommandos"],
      },
      {
        label: "Charakterbogen (DSA)",
        keys: ["C", "Klick auf Bogen"],
        description:
          "Sobald du einen DSA-Charakter erstellt hast, kannst du seinen Bogen mit der Taste C oder über den Knopf in der Kopfzeile öffnen.",
        tags: ["dsa", "charakter", "bogen", "schwarze auge"],
      },
      {
        label: "Spielmenü / Pause",
        keys: ["ESC", "Klick auf Menü"],
        description:
          "Öffnet das Pause-Menü mit Einstellungen (Musik, Sprachausgabe), Speicherständen und der Option, ins Hauptmenü zurückzukehren.",
        tags: ["pause", "menü", "esc", "einstellungen", "speichern"],
      },
      {
        label: "Spielehilfe (dieses Fenster)",
        keys: ["Klick auf ?", "F1"],
        description:
          "Öffnet diese durchsuchbare Spielehilfe. Schließen mit ESC oder Klick außerhalb.",
        tags: ["hilfe", "help", "fragezeichen", "f1"],
      },
    ],
  },
  {
    id: "dialog",
    title: "Dialoge & Texte",
    entries: [
      {
        label: "Text weiterklicken",
        keys: ["Leertaste / Enter", "Mobile: Tippen"],
        description:
          "Erzähltexte und Dialoge gehen mit Leertaste, Enter oder einem Tipp/Klick auf den Bildschirm weiter.",
        tags: ["dialog", "text", "weiter", "enter", "leertaste"],
      },
      {
        label: "Antwort wählen",
        keys: ["Klick auf Option", "Mobile: Tippen"],
        description:
          "In Gesprächen erscheinen Antwortoptionen. Wähle eine durch Klick oder Tipp aus.",
        tags: ["antwort", "option", "dialog"],
      },
      {
        label: "Fenster schließen",
        keys: ["ESC", "Klick auf ✕"],
        description:
          "Alle Overlays (Terminal, Handbuch, Charakterbogen, Hilfe …) schließen mit ESC oder dem ✕ rechts oben.",
        tags: ["esc", "schließen", "close"],
      },
    ],
  },
  {
    id: "mobile",
    title: "Hinweise für Mobile",
    intro:
      "Auf Touch-Geräten ist die Bedienung leicht abgewandelt — alles bleibt mit einem Finger machbar.",
    entries: [
      {
        label: "Einen Raum verlassen",
        keys: ["Knopf unten links"],
        description:
          "Neben dem Auge steht immer der Weg hinaus, zum Beispiel „Zurück in den Korridor“. Die anderen Türen und Ausgänge zeigt das Auge im Bild.",
        tags: ["mobile", "ausgang", "zurück", "verlassen", "tür", "raum"],
      },
      {
        label: "Immer im Querformat",
        keys: ["Handy drehen"],
        description:
          "Das Spiel liegt immer quer, auch wenn die Ausrichtung am Handy gesperrt ist. Nur textlastige Fenster (Terminal, DSA-Abenteuer) bleiben aufrecht.",
        tags: ["mobile", "rotation", "landscape", "portrait", "querformat"],
      },
      {
        label: "Tap-to-Use statt Drag & Drop",
        keys: ["Tippen → Tippen"],
        description:
          "Statt Gegenstände zu ziehen, tippst du in der Aktentasche auf den Gegenstand, dann auf „Benutzen mit …“ und zuletzt auf das Ziel. Oben steht, was du gerade in der Hand hältst.",
        tags: ["mobile", "tap", "use-with", "drag", "drop"],
      },
      {
        label: "Ansehen statt Verwenden",
        keys: ["Tippen"],
        description:
          "Ein Tipp auf einen Gegenstand in der Aktentasche zeigt seine Beschreibung. Bücher, Ausweis und Radio öffnest du mit dem Knopf darunter.",
        tags: ["mobile", "ansehen", "lesen"],
      },
    ],
  },
];

/** Hilfsfunktion: filtert Sektionen + Einträge nach Volltext-Query. */
export function filterHelp(query: string, sections: HelpSection[] = HELP_SECTIONS): HelpSection[] {
  const q = query.trim().toLowerCase();
  if (!q) return sections;
  const tokens = q.split(/\s+/).filter(Boolean);
  const matches = (text: string) =>
    tokens.every((tok) => text.toLowerCase().includes(tok));
  return sections.map((sec) => {
    const sectionHay = `${sec.title} ${sec.intro ?? ""}`;
    const entries = sec.entries.filter((e) => {
      const hay = `${e.label} ${e.description} ${e.keys.join(" ")} ${(e.tags ?? []).join(" ")} ${sectionHay}`;
      return matches(hay);
    });
    return { ...sec, entries };
  }).filter((sec) => sec.entries.length > 0);
}
