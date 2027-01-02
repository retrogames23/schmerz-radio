/**
 * "Stuck?"-Hint-System nach Vorbild von Return to Monkey Island.
 *
 * Pro offene Quest existiert ein Eintrag mit bis zu drei Hinweis-Stufen:
 *   1. Andeutung — erinnert nur an das Thema.
 *   2. Richtung  — nennt Ort/Person/Item konkret.
 *   3. Lösung    — sagt exakt, was als Nächstes zu tun ist.
 * Die letzte Stufe ist immer die Lösung, auch bei kürzeren Einträgen.
 *
 * Führen mehrere Wege zum Ziel, nennt spätestens die Lösung alle.
 *
 * i18n-Hinweis: Alle Texte hier sind ganze Sätze. UI-Strings stehen in
 * `HINTS_UI_TEXT`. Keine String-Konkatenation in der Komponente.
 */

import { tagescodeRead } from "./tagescode";
import { stampMissing } from "./dialogs/raetselAkt2";
import { quietOpen } from "./dialogs/stille";
import type { GameApi } from "./types";
import { canConfrontSetsuko, doorKnown, searching, setsukoSuspected } from "./dialogs/suche";
import { courtDay } from "./dialogs/gericht";
import { allConvinced, gardenSunday, studioOver } from "./dialogs/studio";
import { searchDecided, warnbriefWaiting } from "./dialogs/warnbrief";

/** In 4603 ist entschieden, wie es ausgeht. */
const studioClosing = (a: GameApi) => a.hasFlag("act3Knock") || studioOver(a);

export interface HintQuest {
  /** Stabile ID, z.B. "act1.b3Authorization". */
  id: string;
  /** Kurzer Titel für die Quest-Auswahl. */
  title: string;
  /** 1–3 Stufen — vage → konkreter → exakte Anweisung. Wenn der erste
   *  Tipp schon eindeutig ist, reicht ein einzelner Eintrag. */
  hints: [string] | [string, string] | [string, string, string];
  /** Sortierung: kleiner = wichtiger / Default-Vorauswahl. */
  priority: number;
  /** Quest gilt als offen, wenn dieses Prädikat true ist. */
  isActive: (api: GameApi) => boolean;
  /** Quest verschwindet aus der Liste, wenn dieses Prädikat true ist. */
  isResolved: (api: GameApi) => boolean;
}

/**
 * Hilfsfunktion: Quest ist "echt offen" — aktiv und noch nicht erledigt.
 */
function open(active: boolean, resolved: boolean) {
  return active && !resolved;
}

/**
 * Quest-Inventar. Reihenfolge ist nur Lesbarkeits-Hilfe; Sortierung
 * erfolgt über `priority`. Beim Ergänzen neuer Akte: hier eintragen,
 * UI muss nicht angefasst werden.
 */
export const HINT_QUESTS: HintQuest[] = [
  // ════════════════════════════════════════════════════════════════
  // KRITISCHER PFAD AKT I — strikt in der Reihenfolge, in der
  // das Spiel die nächste Aktion erzwingt. Tipps sind kleinteilig:
  // jeder Eintrag deckt genau EINEN Story-Trigger ab. Optionale
  // Nebenpfade (B3, Mira-Vertrauen, versteckte
  // Frequenzen) stehen weiter unten mit höherer Priorität-Zahl.
  // ════════════════════════════════════════════════════════════════

  // 1) Spielstart — Radio auf 104,6, voll aufdrehen
  {
    id: "act1.tuneRadio",
    title: "Schmerz-Radio einstellen",
    priority: 1,
    isActive: (a) =>
      !a.hasFlag("doorbellRang") &&
      !a.hasFlag("knockingHeard") &&
      !a.hasFlag("metPhilippe"),
    isResolved: (a) => a.hasFlag("doorbellRang"),
    hints: [
      "Layard hat heute, am Donnerstag, einen Tag Urlaub — und einen ganz konkreten Plan, womit er anfangen will. Auf seinem Tisch steht das wichtigste Gerät seines Alltags.",
      "Klick in der Wohnung das Schmerz-Radio an, dann steckt Layard es ein. Öffnen kannst du es danach oben in der Leiste mit „Radio“. Du brauchst die richtige Frequenz UND die richtige Lautstärke — beides muss zusammenkommen.",
      "Öffne das Schmerz-Radio, drehe die Frequenz exakt auf 104,6 MHz und schiebe die Lautstärke ganz nach rechts (voll auf). Dann passiert von selbst etwas an deiner Tür.",
    ],
  },

  // 2) Es klingelt — Tür öffnen, Philippe trifft Layard
  {
    id: "act1.openDoor",
    title: "Es hat geklingelt",
    priority: 2,
    isActive: (a) => a.hasFlag("doorbellRang") && !a.hasFlag("metPhilippe"),
    isResolved: (a) => a.hasFlag("metPhilippe"),
    hints: [
      "Da war ein Geräusch — und es kam nicht aus dem Radio.",
      "Jemand steht vor deiner Tür. Du musst sie öffnen, um zu sehen, wer.",
      "Klick auf die Wohnungstür rechts im Bild und führ das Gespräch mit Philippe zu Ende.",
    ],
  },

  // 3) In 2613: das Klopfen an der Wand untersuchen
  {
    id: "act1.examineWall",
    title: "Das Klopfen aus der Nachbarwohnung",
    priority: 4,
    isActive: (a) =>
      a.hasFlag("metPhilippe") &&
      !a.hasFlag("knockingHeard"),
    isResolved: (a) => a.hasFlag("knockingHeard"),
    hints: [
      "Hör genau hin — etwas in Philippes Wohnung wiederholt sich.",
      "Das Geräusch kommt aus der Wand zur Nachbarwohnung 2615.",
      "Klick die mittlere Wand zwischen Telefon und Philippe an („Wand zur 2615“). Erst dann zählt das Klopfen als von dir wahrgenommen.",
    ],
  },

  // 5) Mit Philippe in 2613 sprechen, bevor man telefonieren kann
  {
    id: "act1.talkPhilippe2613",
    title: "Philippe in seiner Wohnung ansprechen",
    priority: 5,
    isActive: (a) =>
      a.hasFlag("knockingHeard") &&
      !a.hasFlag("talkedPhilippe2613") &&
      !a.hasFlag("calledLeitstelle"),
    isResolved: (a) =>
      a.hasFlag("talkedPhilippe2613") || a.hasFlag("calledLeitstelle"),
    hints: [
      "Du musst nicht alleine entscheiden, was zu tun ist. Frag den, der danebensteht.",
      "Sprich Philippe in 2613 an, bevor du irgendetwas anderes tust.",
      "Klick Philippe in 2613 an und führ das Gespräch durch. Erst danach gibt sein Telefon dir eine sinnvolle Option.",
    ],
  },

  // 6) Leitstelle anrufen — Sanitäter rufen
  {
    id: "act1.callLeitstelle",
    title: "Leitstelle anrufen",
    priority: 6,
    isActive: (a) =>
      a.hasFlag("talkedPhilippe2613") && !a.hasFlag("calledLeitstelle"),
    isResolved: (a) => a.hasFlag("calledLeitstelle"),
    hints: [
      "In 2615 reagiert niemand. Du selbst hast dort keine Befugnis — aber jemand anderes hat sie.",
      "Philippes Wandapparat (Telefon links) ist jetzt nutzbar. Da gibt es nur eine Stelle, die in so einem Fall zuständig ist.",
      "Klick das Wandtelefon in 2613 an und ruf die Leitstelle (Insa) an. Sie schickt Sanitäter zur 2615.",
    ],
  },

  // 7) Warten, bis die Sanitäter eintreffen
  {
    id: "act1.waitForParamedics",
    title: "Auf die Sanitäter warten",
    priority: 7,
    isActive: (a) =>
      a.hasFlag("calledLeitstelle") && !a.hasFlag("paramedicsArrived"),
    isResolved: (a) => a.hasFlag("paramedicsArrived"),
    hints: [
      "Klick in 2613 dreimal auf „Warten“. Dann treffen die Sanitäter ein.",
    ],
  },

  // 7b) Nach den Sanitätern: Zimmer verlassen
  {
    id: "act1.leaveAfterParamedics",
    title: "2613 verlassen",
    priority: 7,
    isActive: (a) =>
      a.hasFlag("paramedicsArrived") && !a.hasFlag("protocolReceived"),
    isResolved: (a) => a.hasFlag("protocolReceived"),
    hints: [
      "Verlass das Zimmer.",
    ],
  },

  // 8) Aufzug benutzen — auf Etage 3 das leere Büro entdecken
  {
    id: "act1.takeElevator",
    title: "Aufzug benutzen",
    priority: 8,
    isActive: (a) =>
      a.hasFlag("protocolReceived") &&
      !a.hasFlag("sawEmptyOffice") &&
      // Solange die Wartungssperre 4711 aktiv ist, kann der Aufzug nicht
      // benutzt werden — dann gilt der separate Hint act1.elevatorMaint.
      !(a.hasFlag("elevatorMaintBlocked") && !a.hasFlag("elevatorMaintCleared")),
    isResolved: (a) => a.hasFlag("sawEmptyOffice"),
    hints: [
      "Du hast jetzt etwas in der Hand, das du jemand anderem geben sollst. Der zuständige Mensch sitzt nicht auf deiner Etage.",
      "Geh in den Korridor, dann zum Aufzug am Ende des Gangs.",
      "Verlass 2613, geh in den Korridor 26 und nimm den Aufzug ins 3. Stockwerk. Geh dort den Korridor 36 ab bis Tür 3601 und lies den Aushang.",
    ],
  },

  // 10) Wartungssperre 4711 am Aufzug — über Bodos Terminal lösen
  {
    id: "act1.elevatorMaint",
    title: "Wartungssperre 4711 am Aufzug",
    priority: 10,
    isActive: (a) =>
      a.hasFlag("elevatorMaintBlocked") && !a.hasFlag("elevatorMaintCleared"),
    isResolved: (a) => a.hasFlag("elevatorMaintCleared"),
    hints: [
      "Der Aufzug fährt nicht mehr. Sieh dir zuerst seine Anzeige an. Dort steht ein Name, und der wohnt auf deinem Korridor.",
      "In Korridor 26 wohnt Bodo (2612). Nur sein Hausmeister-Account kann die Sperre aufheben. Entweder tut er es selbst, oder du kommst an sein Terminal, wenn er nicht da ist.",
      "Es gibt zwei Wege. Ehrlich: Sieh dir die versiegelte Tür 2615 an und erzähl Bodo, was dort war. Heimlich: Bodo geht nur für Lotti. Sieh dir in 2612 die Katze und die Rückseite des Hockers an und sag ihm, was dir aufgefallen ist. War er schon einmal weg, sieh noch einmal hinter dem Hocker nach. Sobald er fort ist, öffne sein Terminal und tipp »maint cancel 4711«.",
    ],
  },

  // 11) Insa anrufen → Vorgangs-Status klären, Code anfragen
  {
    id: "act1.callInsaFor5610",
    title: "Insa anrufen — Code für die Quadrantenschleuse",
    priority: 11,
    isActive: (a) =>
      a.hasFlag("sawEmptyOffice") &&
      a.hasFlag("protocolReceived") &&
      // Solange der Apparat tot ist, gilt „Das Telefon ist tot“.
      !(a.hasFlag("phoneBroken") && !a.hasFlag("phoneRepaired")),
    isResolved: (a) =>
      a.hasFlag("insaSentToKowalkForCode") ||
      a.hasFlag("knowsVossbeckPath") ||
      a.hasFlag("calledForCode"),
    hints: [
      "Der Abschnittsverantwortliche fehlt — also gibt es jetzt nur noch eine Stelle, die deine Sache weiterbringt.",
      "Geh zurück in deine Wohnung 2611 und ruf von deinem Telefon aus die Leitstelle an.",
      "Geh nach 2611, klick dein Telefon an und sprich mit Insa. Beim ersten Anruf geht es nur um die Ausgangsmeldung. Ruf gleich danach noch einmal an und wähle „Ich brauche einen Code für die Quadrantenschleuse“ — sie verweist dich an Oberverwalter Vossbeck (3603) und gibt einen Tipp, vorher mit Frau Kowalk zu reden.",
    ],
  },

  // 12) Optional: Serverraum 5610 — Vorgangsbestand des Hauses E67
  {
    id: "act1.serverRoom5610",
    title: "Serverraum 5610 — Vorgangsbestand E67",
    priority: 65,
    isActive: (a) =>
      a.hasFlag("saw5610Door") &&
      !a.hasFlag("tappedNode5610") &&
      !a.hasFlag("burnedNode5610"),
    isResolved: (a) =>
      a.hasFlag("tappedNode5610") || a.hasFlag("burnedNode5610"),
    hints: [
      "Optional: Hinter Tür 5610 steht der Vorgangsknoten des Hauses. Dort ist festgehalten, was aus den Meldungen aus E67 geworden ist.",
      "Die Tür öffnet sich mit Bodos Wartungskarte für 5610. Sie gibt auch ohne Karte nach, sobald die Wartungssperre 4711 am Aufzug aufgehoben ist.",
      "Geh in Korridor 56 noch einmal an Tür 5610. Am Wartungsterminal dahinter öffnet »vorgang« den Bestand, »drucken« gibt ihn als Papierstreifen aus. Den kann Layard in Zimmer 5011 vorlegen. »loeschlauf« löscht alles, schützt aber die Namen im Bestand.",
    ],
  },

  // 13a) Frau Kowalk in der Kantine ansprechen — Vossbeck-Pfad
  {
    id: "act1.kowalkBrief",
    title: "Bei Frau Kowalk vorsprechen",
    priority: 13,
    isActive: (a) =>
      a.hasFlag("insaSentToKowalkForCode") &&
      !a.hasFlag("knowsVossbeckPath"),
    isResolved: (a) => a.hasFlag("knowsVossbeckPath"),
    hints: [
      "Insa hat dir gesagt: Vossbeck (3603) gibt den Tagescode — aber geh nicht direkt rein. Sprich vorher mit Frau Kowalk.",
      "Frau Kowalk steht am linken Tresen der Kantine 3602, im Korridor 36 (Etage 3). Sie kennt die ungeschriebene Regel für Vossbeck.",
      "Fahr auf Etage 3, geh in die Kantine 3602 und sprich Frau Kowalk an. Wähle »Insa sagt, Sie wissen, wie man bei Vossbeck reinkommt«.",
    ],
  },
  // 13b) Bei Brust das Formblatt 17/V erspielen (oder Forgery-Pfad)
  {
    id: "act1.stamp4317",
    title: "Formblatt 17/V besorgen",
    priority: 13,
    isActive: (a) =>
      a.hasFlag("knowsVossbeckPath") &&
      !a.hasItem("formblatt17V") &&
      !a.hasItem("formblatt17VForged") &&
      !a.hasFlag("calledForCode"),
    isResolved: (a) => a.hasItem("formblatt17V") || a.hasItem("formblatt17VForged"),
    hints: [
      "Vossbeck nimmt keinen Bewohner an, der ohne Formblatt 17/V kommt. Das Formblatt gibt es nur an einer Stelle, und nur nach einer Prüfung.",
      "Herr Brust am rechten Tresen der Kantine 3602 prüft, ob du „satisfaktionsfähig“ bist. Bestehe drei Trainingsfälle. Verlierst du einen, nennt er dir die richtigen Antworten, und du kannst ihn sofort wiederholen.",
      "Sprich Brust an, wähle „Trainingsfall“ und bestehe drei. Zwei Antworten für den dritten kennen Bodo (2612) und Helka (2610), frag vorher Frau Kowalk danach. Darfst du selbst eröffnen, lass Brust etwas suchen. Kommst du gar nicht weiter, geh zu Frau Kowalk. Sie kennt einen anderen Weg.",
    ],
  },
  // 13b2) Kowalks anderer Weg zum Formblatt
  {
    id: "act1.forgery",
    title: "Kowalks anderer Weg zum Formblatt",
    priority: 13.5,
    isActive: (a) => a.hasFlag("kowalkOfferedForgery") && !a.hasFlag("calledForCode"),
    isResolved: (a) => a.hasItem("formblatt17V") || a.hasItem("formblatt17VForged"),
    hints: [
      "Frau Kowalk braucht drei Dinge: einen Bleistiftstummel, einen Blanko-Quittungsbogen und einen Abdruck von Philippes Vollmacht 4317. Gewinnst du doch noch bei Brust, brauchst du sie nicht.",
      "Der Stummel liegt bei Bodo in 2612 auf dem Tisch links neben dem Terminal, der Quittungsbogen bei Frau Kowalk am Tresen. Die Vollmacht hat Philippe in 2613. Hast du sie abgelehnt, sprich ihn noch einmal an.",
      "Hol alle drei und benutze im Inventar den Bleistiftstummel mit der Vollmacht. Ohne den Quittungsbogen gelingt kein Abdruck. Mit dem Abdruck gehst du zu Frau Kowalk. Sie macht daraus ein Formblatt 17/V für Vossbeck in 3603.",
    ],
  },
  // 13c) Optional: Tillas 4317-K abschicken (Nebenakte)
  {
    id: "act1.send4317K",
    title: "Tillas Quittung 4317-K abschicken (optional)",
    priority: 55,
    isActive: (a) => a.hasFlag("gotTillaTransferInfo"),
    isResolved: (a) => a.hasFlag("gaveTillaTransfer"),
    hints: [
      "Tillas Akte hängt seit einem Jahr. Frau Kowalk darf die 4317-K nicht selbst abschicken — aber du kannst.",
      "Sprich Kowalk in 3602 an und wähle »schicken wir Tillas 4317-K raus?« — sie zeichnet gegen und gibt dir die Quittung.",
      "Klick die Pneumatik-Rohrpost an der Wand der Kantine an (oder zieh die Quittung aus dem Inventar darauf). Empfänger E70-K, Code 4317-K. Die Antwort kommt zurück ans Rohr. Gib den Bogen Frau Kowalk.",
    ],
  },

  // 14) Endduell bei Vossbeck — Tagescode erstreiten
  {
    id: "act1.vossbeckDuel",
    title: "Bei Vossbeck vorsprechen — Tagescode",
    priority: 14,
    isActive: (a) =>
      (a.hasItem("formblatt17V") || a.hasItem("formblatt17VForged")) &&
      !a.hasFlag("calledForCode"),
    isResolved: (a) => a.hasFlag("calledForCode"),
    hints: [
      "Du hast das Formblatt. Jetzt zählt nur noch das eine Gespräch, bei Vossbeck nebenan in 3603.",
      "Auch bei Vossbeck gibt es vier Runden, und zwei Treffer genügen. Seine Sätze klingen anders als die von Brust, meinen aber dasselbe. Die Antworten aus dem Training passen.",
      "Geh in Tür 3603 (Kantinenverwaltung) und gib das Formblatt 17/V ab. Such in jeder Runde im Phrasenbuch die Antwort, die auf denselben Einwand passt: Tradition, Vorgesetzte oder Sprechzeit. Darfst du selbst eröffnen, sag ihm, dass ihm etwas entgangen ist. Nach zwei Treffern ist der Tagescode freigegeben.",
    ],
  },

  // 14b) Umschaltung 2611 — der Code kommt nicht an
  {
    id: "act1.pruefsperre2611",
    title: "Der Tagescode kommt nicht an",
    priority: 14,
    isActive: (a) =>
      a.hasFlag("calledForCode") &&
      a.hasFlag("port2611Locked") &&
      !tagescodeRead(a),
    isResolved: tagescodeRead,
    hints: [
      "Der Code ist raus — nur nicht bei dir. Seit Mira den Apparat repariert hat, hängen Telefon und Datenport von 2611 am Leitstellen-Knoten. Deine Post läuft dort auf ('status' im eigenen Terminal zeigt es an).",
      "Versuch es an deinem Terminal: 'telnet leitstelle.e67'. Der Knoten lässt nur das Dienstpasswort oder einen Anschluss im Wartungsnetz 10.67.56.x rein. Mira hat beim Reparieren gesagt, dass genau dort ihr Kasten hängt — Bodo (2612) erklärt es dir noch einmal.",
      "Verschaff dir Zugang zu Miras Rechner in 4601. Frag sie danach: Sie will dafür die drei Aushänge. Oder nimm den Weg über den Keller. Dort dann: 'telnet leitstelle.e67', 'ls', 'cat eingang_2611.txt' und 'cat verteiler_tagescodes.txt'.",

    ],
  },

  // 14c) Heizungspfad — Keller E67
  {
    id: "act1.kellerHeizung",
    title: "In Miras Wohnung kommen (Keller)",
    priority: 14,
    isActive: (a) =>
      a.hasFlag("calledForCode") &&
      a.hasFlag("port2611Locked") &&
      !tagescodeRead(a) &&
      !a.hasFlag("miraTerminalUnlocked"),
    isResolved: (a) => tagescodeRead(a) || a.hasFlag("miraFlatOpen"),
    hints: [
      "Fragen kannst du Mira, aber sie verlangt etwas dafür. Es geht auch ohne sie: Sie sitzt nicht in der Wohnung, wenn es darin nicht auszuhalten ist — sie hat selbst erzählt, wie sie '95 zwei Stunden im Korridor stand. Bodo (2612) sagt dasselbe über Betriebstechnik.",
      "Unter der Lobby E67 liegt die Heizungszentrale. Im Aufzug führt der Schlitz »K« dorthin. Er braucht einen Vierkantschlüssel — Bodo in 2612 hat einen, rückt ihn aber erst raus, wenn du ihm seine grüne Thermoskanne aus 5610 zurückgebracht hast.",
      "Thermoskanne zu Bodo bringen, Vierkantschlüssel holen, im Aufzug den Schlitz »K« benutzen, im Keller zuerst das Wartungsblatt an der Wand lesen und dann Steigstrang 46 (vierter Regler) aufdrehen. Mira geht in den Korridor, die Tür 4601 bleibt offen — dann an ihr Terminal.",

    ],
  },

  // 15) Quadrantenschleuse öffnen
  {
    id: "act1.sectorDoor",
    title: "Gebäude E67 verlassen",
    priority: 15,
    isActive: (a) =>
      a.hasItem("residentId") &&
      a.hasFlag("calledForCode") &&
      // Liegt der Code im Verteiler, kommt erst „Der Tagescode kommt nicht an“.
      (tagescodeRead(a) || !a.hasFlag("port2611Locked")) &&
      !a.hasFlag("sectorDoorOpen"),
    isResolved: (a) => a.hasFlag("sectorDoorOpen"),
    hints: [
      "Vossbeck hat den Code freigegeben. Jetzt muss er nur noch gelesen und eingetippt werden.",
      "Geh durch die Lobby zur Quadrantenschleuse E67 → E71. Den Code musst du vorher gelesen haben, im Postfach an deinem Terminal oder im Verteiler der Leitstelle. Achtung: Zwischen dir und der Lobby liegt tagsüber die Lobby-Schleuse — siehe eigener Tipp.",
      "Hast du die Nachricht noch nicht gelesen, tipp an deinem Terminal »read 003«. Dann geh zur Quadrantenschleuse und klick auf das Tastenfeld. Der Code ist das heutige Datum ohne Punkte: 06111997.",
    ],
  },

  // 15b) Lobby-Schleuse E67 (Tagesmodus) — kleiner Türsteher zwischen
  //      Aufzug und Quadrantenschleuse. Kein Blocker (Auto-Eskalation nach
  //      3 Fehlversuchen), aber ohne Tipp finden Spieler den Code nicht.
  {
    id: "act1.lobbyGate",
    title: "Lobby-Schleuse E67 (Bewohner-Code)",
    priority: 15,
    isActive: (a) =>
      a.hasFlag("protocolReceived") &&
      // Mit gesperrtem Aufzug kommt niemand in die Lobby.
      !(a.hasFlag("elevatorMaintBlocked") && !a.hasFlag("elevatorMaintCleared")) &&
      !a.hasFlag("lobbyClearedDay"),
    isResolved: (a) => a.hasFlag("lobbyClearedDay"),
    hints: [
      "Zwischen Aufzug und Quadrantenschleuse steht tagsüber eine kleine Bewohner-Schleuse. Sie will zweierlei: dich, und eine Zahl, die nur dich meint.",
      "Leg deinen Bewohner-Ausweis in den Schlitz und tippe den 4-stelligen Bewohner-Code. Die Hausordnung §2 Abs. 7 sagt, wie er gebildet wird: aus deiner Wohnungsnummer.",
      "Code = Wohnung mod 10 000. Layard wohnt in 2611 → Code 2611. Karte einlegen, 2611 tippen, bestätigen. Bei drei Fehlversuchen ruft Insa selbst durch und öffnet für heute.",
    ],
  },


  // 16) E71: Empfang → Maske (Kneipe, MARV-9) → Stegmann → Insa → Akt II
  {
    id: "act1.e71Reception",
    title: "In E71 nach dem Abschnittsverantwortlichen fragen",
    priority: 16,
    isActive: (a) =>
      a.hasFlag("sectorDoorOpen") && !a.hasFlag("receptionRefusedNoMask"),
    isResolved: (a) =>
      a.hasFlag("wearingMedMask") || a.hasFlag("mikaelRejectedProtocol"),
    hints: [
      "Die Schleuse ist offen. Auf der anderen Seite gibt es jemanden, der für das Protokoll zuständig sein müsste.",
      "Geh durch den Verbindungsgang nach E71 und sprich mit dem Empfang.",
    ],
  },
  {
    id: "act1.marvDoor",
    title: "An MARV-9 vorbeikommen",
    priority: 17,
    isActive: (a) =>
      a.hasFlag("receptionRefusedNoMask") && !a.hasFlag("wearingMedMask"),
    isResolved: (a) => a.hasFlag("marvUnlocked"),
    hints: [
      "Ohne Maske kein E71. Im Verbindungsgang gibt es einen Ort, an dem Leute kaufen, was sie anderswo nicht bekommen — aber die Tür dorthin hat eine eigene Meinung.",
      "Der Türsteher der Kneipe „Zum stillen Funk“ heißt MARV-9. Bitten, Bestechen und Tricksen helfen nicht. Er möchte, dass ihm jemand zuhört.",
      "Klick die bronzene Maske neben der Kneipentür an und frag nach MARV selbst: wie lange er hier hängt, wie es ihm geht, ob Pjotr ihm fehlt. Wer ihn vorher mit dem Ölkännchen aus 5610 ölt, spart sich die erste Frage.",
    ],
  },
  {
    id: "act1.medMask",
    title: "Eine Maske für E71 besorgen",
    priority: 18,
    isActive: (a) =>
      a.hasFlag("receptionRefusedNoMask") && a.hasFlag("marvUnlocked"),
    isResolved: (a) => a.hasFlag("wearingMedMask"),
    hints: [
      "Die Kneipe hat mehr im Angebot als Bier.",
      "Auf der Toilette der Kneipe hängt ein Automat. Er nimmt Reichsmark, und davon hast du ein paar.",
      "Geh in die Toilette der Kneipe, wirf am Automaten eine Reichsmark ein und zieh die OP-Maske. Danach wieder zum Empfang in E71.",
    ],
  },
  {
    id: "act1.stegmann",
    title: "Das Protokoll abgeben",
    priority: 19,
    isActive: (a) => a.hasFlag("wearingMedMask"),
    isResolved: (a) => a.hasFlag("mikaelRejectedProtocol"),
    hints: [
      "Der Empfang lässt dich durch. Jetzt fehlt noch der Mann, dem das Protokoll gehört.",
      "Mikael Stegmann, Zimmer 1534 in E71.",
      "Geh in E71 am Empfang vorbei geradeaus in den Korridor 15. Den Aufzug brauchst du nicht. Geh in Zimmer 1534 und sprich mit Mikael Stegmann.",
    ],
  },
  {
    id: "act1.callInsaAfterE71",
    title: "Insa Bescheid geben",
    priority: 19,
    isActive: (a) => a.hasFlag("mikaelRejectedProtocol"),
    isResolved: (a) =>
      a.hasFlag("calledInsaAfterE71") || a.hasFlag("act2Started"),
    hints: [
      "Stegmann hat das Protokoll nicht genommen. Es gibt jemanden, der wissen sollte, dass du es noch hast.",
      "Geh zurück in deine Wohnung 2611 und ruf Insa an.",
    ],
  },
  {
    id: "act1.toAct2",
    title: "Weiter nach Akt II",
    priority: 19,
    isActive: (a) => a.hasFlag("ending") && !a.hasFlag("act2Started"),
    isResolved: (a) => a.hasFlag("act2Started"),
    hints: [
      "Akt I ist zu Ende. Klick auf dem Abspann-Bildschirm den Button „▸ Akt II beginnen“.",
    ],
  },

  // ════════════════════════════════════════════════════════════════
  // OPTIONALE NEBENPFADE — höhere Priorität-Zahl, damit sie nicht
  // den kritischen Pfad verdecken. Werden nur angezeigt, wenn der
  // Spieler sie tatsächlich aktiv ausgelöst hat.
  // ════════════════════════════════════════════════════════════════

  // ── Optional: Vollmacht B3 für Philippe ──────────────────────────
  {
    id: "act1.b3Authorization",
    title: "B3-Ration für Philippe (optional)",
    priority: 50,
    isActive: (a) => a.hasFlag("philippeAskedFavor") && !a.hasFlag("act3Started"),
    isResolved: (a) =>
      a.hasFlag("gaveB3ToPhilippe") || a.hasFlag("refusedB3Favor"),
    hints: [
      "Philippe hat dich um seine B3-Ration gebeten und dir seine Vollmacht 4317 mitgegeben. In der Kantine 3602 ist man sich über die Zuständigkeit nicht einig. Das kann ein Vorteil sein.",
      "Leg die Vollmacht bei Frau Kowalk vor. Erst sagt Brust nein. Dann hilft entweder etwas Persönliches (frag Kowalk vorher nach ihrer Tochter) oder Brusts eigenes Regelwerk (frag ihn vorher, welcher Aushang gilt).",
      "Frag Kowalk nach ihrer Tochter oder Brust nach dem geltenden Aushang. Sag dann bei Kowalk „Ich habe eine Vollmacht“ und wähl am Ende die neue Antwort. Hast du Vossbeck schon überzeugt, hilft auch ein Besuch bei ihm in 3603. Bring die Dose anschließend zu Philippe in 2613.",
    ],
  },

  // ════════════════════════════════════════════════════════════════
  // AKT II — kritischer Pfad (Eröffnung)
  // ════════════════════════════════════════════════════════════════
  {
    id: "act2.visitInsa",
    title: "Akt II — Insa in der Leitstelle besuchen (optional)",
    priority: 24.5,
    isActive: (a) => a.hasFlag("act2Started") && !a.hasFlag("insaAct2BriefingDone"),
    isResolved: (a) => a.hasFlag("insaAct2BriefingDone"),
    hints: [
      "Insa hat dich eingeladen — auf einem Zettel steht eine Türnummer.",
      "Tür 3502. Etage 3, ein Aufgang weiter: Nimm den Aufzug auf die 3 und folge der Versorgungsachse nach links.",
      "Fahr mit dem Aufzug auf Etage 3, geh in Korridor 36 links über die Versorgungsachse nach Aufgang 5 (Korridor 35), öffne Tür 3502 und sprich Insa direkt an.",
    ],
  },
  {
    id: "act2.rechercheauftrag",
    title: "Akt II — Vor-Ort-Recherche: Schreiben abholen",
    priority: 21,
    isActive: (a) =>
      a.hasFlag("act2MailReceived") && !a.hasFlag("act2LetterPickedUp"),
    isResolved: (a) => a.hasFlag("act2LetterPickedUp"),
    hints: [
      "Im Postfach liegt ein neuer Rechercheauftrag. Lies ihn am Terminal: »inbox«, dann »read 020«.",
      "Die Abteilung schickt dich zum ersten Mal raus. Das offizielle Schreiben liegt zur Abholung bereit — nicht bei der Leitstelle, sondern bei der Kantinenverwaltung.",
      "Zimmer 3603, Vossbeck. Sprich ihn an; er händigt dir das Schreiben aus. Danach geht es damit nach E71.",
    ],
  },

  {
    id: "act2.zvs",
    title: "Akt II — Zur Zentralverwaltungsstelle",
    priority: 22,
    isActive: (a) => a.hasFlag("act2LetterPickedUp"),
    isResolved: (a) => a.hasFlag("zvsSentTo5011") || a.hasFlag("zvsIntakeDone"),
    hints: [
      "Mit dem Schreiben darfst du in E71 fragen, wen du willst. Was du herausfindest, will am Ende jemand aufnehmen.",
      "Hör dich bei den Bewohnern in E71 um. Danach geht es zur Zentralverwaltungsstelle Sektor 28 — sie steht auf deiner Karte.",
      "Öffne oben die Karte, fahr zur Zentralverwaltungsstelle Sektor 28, geh durch das Portal und melde dich am Empfang.",
    ],
  },
  {
    id: "act2.sasse",
    title: "Akt II — Aufnahme in Zimmer 5011",
    priority: 23,
    isActive: (a) => a.hasFlag("zvsSentTo5011"),
    isResolved: (a) => a.hasFlag("zvsIntakeDone"),
    hints: [
      "Der Empfang hat dir eine Zimmernummer genannt.",
      "Zimmer 5011, die Treppe hinauf. Du entscheidest bei jeder Frage, was du offenlegst. Es gibt keine falsche Antwort.",
    ],
  },
  // Ohne Brief gibt es am Samstag keine Suche (`warnbriefWaiting`).
  {
    id: "act2.askAround",
    title: "Akt II — Wer sendet da? (optional)",
    priority: 24,
    isActive: (a) => a.hasFlag("act2LetterPickedUp"),
    isResolved: (a) => warnbriefWaiting(a) || a.hasFlag("gotWarnbrief"),
    hints: [
      "Für den Bericht musst du nicht wissen, woher das Radio sendet. Wenn du es selbst wissen willst, frag heute. Am Samstag ist es zu spät, damit anzufangen.",
      "In E71, Korridor 11, wohnen drei Leute, die etwas wissen: Setsuko Arai (1102), Walter Grewe (1103) und Hanne Brodersen (1104). Frag nach, auch wenn sie ausweichen.",
      "Es gibt zwei Wege. Kurz: Frag Walter nach den Resonanz-Überlastungen und dann, was in der Richtung steht. Frag Setsuko nach den Punkten, nach Essen und Körper und danach, ob das noch andere so machen wie sie. Bleib dran, und nicht dienstlich. Lass dich außerdem in Zimmer 5011 aufnehmen. Lang: Bring Hanne zum Erzählen, bis sie vom Erfinder spricht, und ruf ihn an. Danach liegt in Wohnung 2611 Post.",
    ],
  },
  {
    id: "act2.warnbrief",
    title: "Akt II — Post ohne Absender",
    priority: 23.5,
    isActive: (a) => warnbriefWaiting(a) || a.hasFlag("gotWarnbrief"),
    isResolved: (a) => searchDecided(a),
    hints: [
      "Jemand ist an deiner Wohnungstür gewesen.",
      "Sieh dich in Wohnung 2611 auf dem Boden um. Liegt der Umschlag schon auf dem Tisch, wartet er dort auf deine Entscheidung.",
      "Lies den Brief in Wohnung 2611 und entscheide, ob du weitersuchst. Beides ist erlaubt, und du kannst es dir vorerst noch anders überlegen.",
    ],
  },
  {
    id: "act2.hanne",
    title: "Akt II — Was Hanne noch weiß (optional)",
    priority: 25,
    isActive: (a) =>
      a.hasFlag("act2Started") && a.hasFlag("metHanne") && !a.hasFlag("hanneInventor"),
    isResolved: (a) => a.hasFlag("hanneInventor"),
    hints: [
      "Hanne Brodersen in 1104 erzählt nicht jedem alles. Sie will erst wissen, ob du zuhörst.",
      "Sprich mit ihr über die Dinge in ihrer Wohnung und frag nach, wenn sie ins Erzählen kommt. Mit der Zeit kommt sie von selbst auf das Radio.",
      "Führ sechs Gespräche mit Hanne: Jedes ihrer Themen zählt, manche Nachfragen auch. Dazwischen erzählt sie drei Gerüchte. Frag danach, woher das Gerät kommt, und such im Plattenregal „Bringing It All Back Home“.",
    ],
  },
  {
    id: "act2.elsner",
    title: "Akt II — Die Nummer in der Plattenhülle (optional)",
    priority: 25,
    isActive: (a) => a.hasFlag("act2Started") && a.hasFlag("hanneInventor"),
    isResolved: (a) => a.hasFlag("elsnerOrderTold"),
    hints: [
      "Du hast eine Telefonnummer in Sektor 14. Dafür brauchst du einen Apparat.",
      "Zuhause in Wohnung 2611 hängt dein Telefon an der Wand. Denk daran, was Hanne dir zum Abschied rät.",
      "Ruf aus Wohnung 2611 an und melde dich nicht dienstlich. Sag Konrad Elsner, dass du auf 104,6 etwas gehört hast, und frag ihn, wie viele Geräte es gibt.",
    ],
  },
  {
    id: "act2.report",
    title: "Akt II — Der Bericht zu 28/1194",
    priority: 23.7,
    isActive: (a) => a.hasFlag("zvsIntakeDone"),
    isResolved: (a) => a.hasFlag("tookReportFolder") || a.hasFlag("reportFiled"),
    hints: [
      "Frau Sasse will den Bericht heute noch. Deine Unterlagen liegen zu Hause.",
      "Nimm in Wohnung 2611 die graue Mappe vom Schreibtisch. Bevor Frau Sasse sie annimmt, braucht sie einen Eingangsstempel.",
    ],
  },
  {
    id: "act2.reportHand",
    title: "Akt II — Den Bericht abgeben",
    priority: 23.7,
    isActive: (a) => a.hasFlag("reportReceived"),
    isResolved: (a) => a.hasFlag("reportFiled"),
    hints: [
      "Die Mappe ist gestempelt. Jetzt nimmt Frau Sasse sie an.",
      "Bring sie in Zimmer 5011. Je mehr du vorher herausgefunden hast, desto mehr Blätter kannst du vorlegen.",
      "Leg Frau Sasse in Zimmer 5011 die Blätter vor, die du abgeben willst, und schließ den Bericht mit „Das ist alles“ ab. Du musst nichts vorlegen. Gestempeltes bekommst du nicht zurück.",
    ],
  },
  {
    id: "act2.stamp",
    title: "Akt II — Der Eingangsstempel",
    priority: 23.7,
    isActive: stampMissing,
    isResolved: (a) => a.hasFlag("reportReceived") || a.hasFlag("reportFiled"),
    hints: [
      "Auf der Mappe zu 28/1194 ist das Feld für den Eingangsstempel leer. Einen Stempel gibt es nur dort, wo noch Rohrpost ankommt.",
      "In der Kantine 3602 in E67 hängt ein Rohr, und Herr Brust hat einen Stempel. Er stempelt aber nur, was im Auffangkorb liegt.",
      "Benutz die Pneumatik-Rohrpost in der Kantine 3602 und schick die Mappe an Kantine 3602, also an dich selbst.",
    ],
  },
  {
    id: "act2.kasse",
    title: "Akt II — Was die Kasse sagt (optional)",
    priority: 25.1,
    isActive: (a) => a.hasFlag("kasseNoted"),
    isResolved: (a) => a.hasFlag("kasseTranslated") || a.hasFlag("fachVierOpened"),
    hints: [
      "Du hast den Satz der Kasse nach Gehör aufgeschrieben. Jetzt fehlt jemand, der Japanisch kann.",
      "Setsuko Arai in Wohnung 1102, E71, spricht Japanisch. Zeig ihr den Satz.",
    ],
  },
  {
    id: "act2.fachVier",
    title: "Akt II — Fach vier (optional)",
    priority: 25.1,
    isActive: (a) => a.hasFlag("kasseTranslated"),
    isResolved: (a) => a.hasFlag("fachVierOpened"),
    hints: ["Geh in den Konbini E67 und sag Herrn Kroll, was die Kasse sagt."],
  },
  {
    id: "act2.eilpost",
    title: "Akt II — Eine Büchse im Rohr (optional)",
    priority: 25.2,
    isActive: (a) => a.hasFlag("act2Started") && a.hasFlag("eilpostSeen"),
    isResolved: (a) => a.hasFlag("eilpostDelivered"),
    hints: [
      "Die Büchse im Keller steckt fest, weil ihr Dichtring zerfallen ist. Es braucht etwas Dünnes, Dehnbares.",
      "Der Automat auf der Toilette der Kneipe „Zum stillen Funk“ verkauft Hygieneartikel aus Gummi. Und die Büchse muss an einer Station ankommen, die noch in Betrieb ist.",
      "Zieh im Keller das Kondom über die Büchse und öffne Klappe 36. Hol sie in der Kantine 3602 aus der Rohrpost und bring sie Helka Vint in Tür 2610.",
    ],
  },
  {
    id: "act2.evening",
    title: "Akt II — Feierabend",
    priority: 23.8,
    isActive: (a) => a.hasFlag("reportFiled"),
    isResolved: (a) => a.hasFlag("act3Started"),
    hints: [
      "Der Bericht ist abgegeben. Der Tag war lang.",
      "Geh nach Hause in Wohnung 2611 und leg dich ins Bett.",
      "Bevor du schläfst, kannst du noch etwas ändern. Hast du einen Brief ohne Absender bekommen, liegt er auf dem Tisch, und du darfst dich anders entscheiden. Steckt die Mappe noch in deiner Tasche, kannst du in 5011 Belege nachreichen. Am Samstag ist dort geschlossen.",
    ],
  },
  // ── Akt III ──────────────────────────────────────────────────────
  {
    id: "act3.shopping",
    title: "Akt III — Samstag",
    priority: 30,
    isActive: (a) => a.hasFlag("act3Started"),
    isResolved: (a) => a.hasFlag("act3Shopped") || a.hasFlag("act3StudioEntered"),
    hints: [
      "Das Brotfach ist leer. Irgendwo im Haus gibt es Brot.",
      "Fahr mit dem Aufzug in die Lobby und geh in den Konbini neben dem Aufzug. Sprich mit Herrn Kroll an der Kasse.",
    ],
  },
  {
    id: "act3.bag",
    title: "Akt III — Eine vergessene Tüte",
    priority: 31,
    isActive: (a) => a.hasFlag("act3Shopped"),
    isResolved: (a) => a.hasFlag("act3BagDelivered"),
    hints: [
      "Mira hat ihren Einkauf an der Kasse stehen lassen. Du hast versprochen, ihn hochzubringen.",
      "Mira wohnt in Tür 4601, Korridor 46. Klopf dort an.",
    ],
  },
  {
    id: "act3.evening",
    title: "Akt III — Samstagabend",
    priority: 32,
    isActive: (a) => a.hasFlag("act3BagDelivered") && !a.hasFlag("searchPursued"),
    isResolved: () => false,
    hints: ["Mehr steht heute nicht an. Geh nach Hause in Wohnung 2611 und leg dich ins Bett."],
  },
  {
    id: "act3.door",
    title: "Akt III — Wo steht der Sender?",
    priority: 30.5,
    isActive: searching,
    isResolved: doorKnown,
    hints: [
      "Der Sender steht irgendwo in E67. Zwei Spuren zur selben Tür genügen.",
      "Vor einer versiegelten Tür in Korridor 46 liegt frisches Brot. Sieh dir das Siegel an 4603 an.",
      "Bodo in Wohnung 2612 bekommt von jedem Siegel im Haus einen Durchschlag. Frag ihn. Wenn du den Serverraum 5610 oder den Keller schon kennst: Auch dort gibt es je eine Spur.",
    ],
  },
  {
    id: "act3.quiet",
    title: "Akt III — Eine Stunde Stille (optional)",
    priority: 33.5,
    isActive: quietOpen,
    isResolved: (a) => a.hasFlag("act3QuietDone"),
    hints: [
      "Mira in 4601 will eine Stunde, in der auf Korridor 46 nichts läuft. Fragen musst du. Jeder Nachbar hat etwas, das ein anderer brauchen kann.",
      "Sag zuerst Mira zu. Roald in 4604 braucht dann ein Netz, und in 4602 hängt eins an der Klinke. In 4605 fehlen Schachfiguren. Sieh dir an, was Roald dir schenkt: Es steht von allein.",
      "Sag Mira: „Ich frage sie.“ Sprich dann mit Roald in 4604. Erst danach kannst du dir in 4602 das Einkaufsnetz leihen. Bring es Roald, und stell seine Sicherungen in 4605 auf das Brett. Erzähl der Frau in 4602 von den fehlenden Königen. Danach zu Mira, und horch an 4603.",
    ],
  },
  {
    id: "act3.money",
    title: "Akt III — Wer hat die Radios bezahlt?",
    priority: 31.5,
    isActive: (a) => searching(a) && a.hasFlag("elsnerOrderTold"),
    isResolved: (a) => a.hasFlag("act3HanneTold") || a.hasFlag("act3SetsukoAdmitted"),
    hints: [
      "Hundertzwanzig Radios, bezahlt mit einem Bankscheck. Wer kennt den Mann, der sie verkauft hat?",
      "Sprich mit Hanne Brodersen in Wohnung 1104, Gebäude E71.",
    ],
  },
  // Die Tür steht fest, aber noch weiß Layard nicht, wen er fragen soll.
  // Wer bei Elsner war, bekommt stattdessen „Wer hat die Radios bezahlt?“.
  {
    id: "act3.whoOpens",
    title: "Akt III — Wer sitzt hinter 4603?",
    priority: 32,
    isActive: (a) => searching(a) && doorKnown(a) && !a.hasFlag("elsnerOrderTold"),
    isResolved: (a) => setsukoSuspected(a) || a.hasFlag("act3SetsukoAdmitted"),
    hints: [
      "Du kennst die Tür, aber nicht die Leute dahinter. Drüben in E71 reden sie offener als hier.",
      "Setsuko Arai in Wohnung 1102, Korridor 11, kennt jeden, der sich nicht an Vorschriften hält.",
      "Frag Setsuko nach den Punkten, nach Essen und Körper und danach, ob das noch andere so machen wie sie. Bleib dran, und sag nicht, dass du dienstlich fragst. Sprich sie danach auf Tür 4603 an.",
    ],
  },
  {
    id: "act3.setsuko",
    title: "Akt III — Jemand muss aufmachen",
    priority: 32,
    isActive: canConfrontSetsuko,
    isResolved: (a) => a.hasFlag("act3SetsukoAdmitted"),
    hints: [
      "Du kennst die Tür. Jetzt brauchst du jemanden, der sie von innen öffnet.",
      "Setsuko Arai in Wohnung 1102, Gebäude E71, weiß mehr, als sie gesagt hat. Sprich sie auf Tür 4603 an.",
    ],
  },
  {
    id: "act3.okwu",
    title: "Akt III — Was die Sendung anrichtet",
    priority: 33,
    isActive: searching,
    isResolved: (a) => a.hasFlag("act3VisitedNeighbor") || studioOver(a),
    hints: [
      "Wer den Sender betreibt, wird nach Beweisen fragen. Eine Ärztin könnte welche haben.",
      "Dr. Okwu sitzt in Praxis 1532, Korridor 15, Gebäude E71.",
      "Der Nachbar aus 2615 liegt in Zimmer 1536, zweite Tür links. Dr. Okwu erlaubt den Besuch.",
    ],
  },
  {
    id: "act3.tonight",
    title: "Akt III — Heute Abend",
    priority: 34,
    isActive: (a) => a.hasFlag("act3SetsukoAdmitted"),
    isResolved: (a) => a.hasFlag("act3StudioEntered"),
    hints: ["Setsuko öffnet dir heute Abend. Geh zu Tür 4603, Korridor 46, Gebäude E67."],
  },
  {
    id: "act3.kora",
    title: "Akt III — Kora überzeugen",
    priority: 31,
    isActive: (a) => a.hasFlag("act3StudioEntered"),
    isResolved: (a) => a.hasFlag("act3KoraConvinced") || studioClosing(a),
    hints: [
      "Kora will, dass nachts niemand allein ist. Weiß sie, dass ihr jemand geantwortet hat?",
      "Dazu musst du den Nachbarn aus 2615 besucht haben: Zimmer 1536 in E71. Dr. Okwu in 1532 erlaubt es. Wie schnell er geklopft hat, steht auf dem Blatt der Sanitäter in seiner Nachttischschublade, und auch im Bericht, den Philippe dir am Donnerstag vielleicht gegeben hat. Du kannst 4603 verlassen und wiederkommen.",
      "Zwölf Schläge in der Minute sind einer alle fünf Sekunden. Vergleiche das mit dem Bandplan an der Wand: Es ist Band 4. Sag Kora: „In 2615 hat jemand geantwortet.“",
    ],
  },
  {
    id: "act3.torben",
    title: "Akt III — Torben überzeugen",
    priority: 31.2,
    isActive: (a) => a.hasFlag("act3StudioEntered"),
    isResolved: (a) => a.hasFlag("act3TorbenConvinced") || studioClosing(a),
    hints: [
      "Torben ist ein ordentlicher Mensch. An seiner Tür ist etwas nicht in Ordnung.",
      "Sprich ihn auf die fehlende Vorgangsnummer an.",
    ],
  },
  {
    id: "act3.setsukoStudio",
    title: "Akt III — Setsuko überzeugen",
    priority: 31.4,
    isActive: (a) => a.hasFlag("act3StudioEntered"),
    isResolved: (a) => a.hasFlag("act3SetsukoConvinced") || studioClosing(a),
    hints: [
      "Setsuko hat einen Grundsatz. Die verschenkten Radios passen nicht dazu.",
      "Frag sie, warum niemandem gesagt wird, was das Radio macht. Dann nimm sie beim Wort.",
    ],
  },
  {
    id: "act3.vote",
    title: "Akt III — Drei von fünf",
    priority: 30.5,
    isActive: allConvinced,
    isResolved: studioClosing,
    hints: ["Drei sind überzeugt. Sprich in 4603 noch einmal jemanden an."],
  },
  {
    id: "act3.sunday",
    title: "Akt III — Sonntag, vier Uhr",
    priority: 30.4,
    isActive: gardenSunday,
    isResolved: () => false,
    hints: ["Sieh dich um, solange du willst. Wenn du so weit bist, setz dich zu dem Mann am Ofen."],
  },
  {
    id: "act3.over",
    title: "Akt III — Der Abend ist vorbei",
    priority: 30.4,
    isActive: (a) => studioOver(a) && !gardenSunday(a),
    isResolved: () => false,
    hints: [
      "Leg dich in Wohnung 2611 ins Bett. Dann siehst du das Ende noch einmal und kannst ab Freitagabend neu spielen, um dich anders zu entscheiden.",
    ],
  },

  // ── Akt III, das Gericht ─────────────────────────────────────────
  {
    id: "court.find",
    title: "Die Vorladung",
    priority: 30.2,
    isActive: courtDay,
    isResolved: (a) => a.hasFlag("act3TrialOpened"),
    hints: [
      "Du bist als Zeuge geladen. In welchen Saal, steht nicht auf dem Papier.",
      "Geh durch die Schleuse und frag am Empfang. Beeilen musst du dich nicht: Ohne dich fängt dein Prozess nicht an, und die anderen Verfahren darfst du dir ansehen.",
      "Saal 105 ist im ersten Stock die rechte der drei Türen in der Rückwand.",
    ],
  },
  {
    id: "court.wait",
    title: "Draußen warten",
    priority: 30.2,
    isActive: (a) => courtDay(a) && a.hasFlag("act3TrialOpened"),
    isResolved: (a) => a.hasFlag("act3Testified"),
    hints: [
      "Gerufen wirst du erst, wenn du auf der Bank neben Saal 105 sitzt. Bis dahin kannst du in den anderen Sälen zusehen. Dort läuft alles gleichzeitig und wartet nicht auf dich.",
    ],
  },
  {
    id: "court.verdict",
    title: "Das Urteil",
    priority: 30.2,
    isActive: (a) => courtDay(a) && a.hasFlag("act3Testified"),
    isResolved: (a) => a.hasFlag("act3TrialOver"),
    hints: [
      "In Saal 105 kannst du dich in die letzte Reihe setzen und das Urteil hören. Du musst nicht.",
      "Nach Hause geht es unten durch den Ausgang der Halle.",
    ],
  },

  {
    id: "court.home",
    title: "Nach Hause",
    priority: 30.2,
    isActive: (a) => courtDay(a) && a.hasFlag("act3TrialOver"),
    isResolved: () => false,
    hints: ["Nach Hause geht es unten durch den Ausgang der Halle."],
  },

  {
    id: "act1.phoneRepair",
    title: "Das Telefon ist tot",
    priority: 13,
    isActive: (a) => a.hasFlag("phoneBroken"),
    isResolved: (a) => a.hasFlag("phoneRepaired"),
    hints: [
      "Kein Freizeichen, nur Sirren. Ohne Anschluss erreichst du die Leitstelle nicht — und ohne die geht es nicht weiter.",
      "Der Aufkleber am Apparat sagt es: Störungen an Wohnungsapparaten laufen nicht über die Leitstelle, sondern über die Wartung des eigenen Korridors.",
      "Korridor 46, Schicht A, Tür 4601 — das ist Mira. Sie ist Anwärterin der Sektor-Wartung und muss dienstlich ran. Klopf an 4601 und melde die Störung, danach funktioniert der Apparat wieder.",
    ],
  },
  // ── Optional: Mira (Vertrauenspfad) ──────────────────────────────
  {
    id: "act1.miraTrust",
    title: "Miras Vertrauen gewinnen (optional)",
    priority: 60,
    isActive: (a) => a.hasFlag("metMira"),
    isResolved: (a) => a.hasFlag("miraTrustEarned"),
    hints: [
      "Mira testet dich, ohne es zu sagen. Es geht darum, ob du liest, was an den Wänden hängt.",
      "Auf ihrem Rechner liegt ein Text, „manifest.txt“. Und zum Thema Resonanz hängen im ganzen Haus Aushänge.",
      "Auf drei Wegen kommst du an „manifest.txt“: Bring Mira die drei Aushänge, dann lässt sie dich an ihren Rechner. Oder dreh im Keller ihre Heizung auf, dann geht sie aus der Wohnung. Oder tipp an deinem Terminal »telnet mira.zks«. Das Passwort sind die drei Wörter hinter „Z.K.S.“, zusammengeschrieben und mit AE: ZENTRUMKAEFIGSTILLE. Dort dann »cat manifest.txt«. Sieh dir außerdem einen Aushang zur Resonanz-Hygiene an, zum Beispiel im Korridor 46. Sprich Mira danach in 4601 noch einmal an. Erst das Gespräch entscheidet. War deine Antwort auf ihre Frage die falsche, kannst du sie dir dann noch einmal stellen lassen.",
    ],
  },

  {
    id: "act1.miraEvidence",
    title: "Miras Aushang-Belege (optional)",
    priority: 71,
    isActive: (a) => a.hasFlag("miraAskedEvidence"),
    isResolved: (a) => a.hasFlag("miraEvidenceDelivered"),
    hints: [
      "Mira behauptet, „Resonanz-Hygiene“ bedeute in jedem Aushang etwas anderes. Sie will das belegt haben, nicht behauptet.",
      "Es gibt drei Aushänge zu Resonanz-Hygiene: am Schwarzen Brett in der Eingangshalle E67, im Korridor 46 und im Gemeinschaftsraum im Erdgeschoss. Lies alle drei und nimm sie mit.",
      "Wähl bei jedem „Aushang mitnehmen“. Hast du alle drei, sprich Mira in 4601 noch einmal an — dann trägst du ihr die Widersprüche vor.",
    ],
  },
];

/** Nebenaufgaben aus Akt I, die auch am nächsten Tag noch zu lösen sind. */
const STILL_OPEN_ON_FRIDAY = new Set([
  "act1.miraEvidence",
  "act1.serverRoom5610",
  "act1.b3Authorization",
]);

/**
 * Liefert alle gerade offenen Quests, sortiert nach `priority` (aufsteigend).
 */
export function getActiveHints(api: GameApi): HintQuest[] {
  // In Akt II sind die Aufgaben aus Akt I vorbei — sie verdecken sonst
  // die aktuelle.
  const act2 = api.hasFlag("act2Started");
  const act3 = api.hasFlag("act3Started");
  const court = courtDay(api);
  return HINT_QUESTS.filter(
    (q) =>
      !(act2 && q.id.startsWith("act1.") && (act3 || !STILL_OPEN_ON_FRIDAY.has(q.id))) &&
      // Am Samstag sind Bericht und Rechercheauftrag erledigt.
      !(act3 && q.id.startsWith("act2.")) &&
      !(court && q.id.startsWith("act3.")) &&
      open(q.isActive(api), q.isResolved(api)),
  ).sort(
    (a, b) => a.priority - b.priority,
  );
}

/**
 * Persistenz-Schlüssel der enthüllten Hint-Stufen — identisch zum Prefix
 * im HelpOverlay. Liegt hier, damit andere Module (Ending, Cutscenes) den
 * Verbrauch zählen können, ohne die UI zu importieren.
 */
export const HINT_STATE_PREFIX = "hint:";

/** Neues Spiel: Was im letzten aufgedeckt war, soll wieder verborgen sein. */
export function clearHintState() {
  if (typeof window === "undefined") return;
  try {
    Object.keys(window.sessionStorage)
      .filter((k) => k.startsWith(HINT_STATE_PREFIX))
      .forEach((k) => window.sessionStorage.removeItem(k));
  } catch {
    // Speicher gesperrt: Dann war auch nichts gemerkt.
  }
}

/**
 * Summiert über alle Quests, wie viele Tipp-Stufen der Spieler insgesamt
 * enthüllt hat. Jede gelesene Stufe (1, 2 oder 3) zählt einzeln, also kann
 * der Wert pro Quest zwischen 0 und 3 liegen. Quests, die nie geöffnet
 * wurden, zählen 0.
 *
 * Liest aus `sessionStorage`, daher pro Browser-Tab/Session. Reload mit
 * geladenem Spielstand behält den Stand; ein vollständiger Neustart
 * (anderes Tab, geleerte Session) beginnt bei 0.
 */
export function getHintsUsedCount(): number {
  if (typeof window === "undefined") return 0;
  let total = 0;
  for (const quest of HINT_QUESTS) {
    const raw = window.sessionStorage.getItem(HINT_STATE_PREFIX + quest.id);
    if (!raw) continue;
    const n = parseInt(raw, 10);
    if (!Number.isFinite(n) || n < 1) continue;
    total += Math.min(n, quest.hints.length);
  }
  return total;
}

/**
 * UI-Texte für das Tipps-Tab. Zentral, damit später in einem Schritt
 * übersetzt werden kann.
 */
export const HINTS_UI_TEXT = {
  tabHints: "Tipps",
  tabCheatsheet: "Spickzettel",
  spoilerWarning:
    "Achtung: Die folgenden Hinweise enthalten Lösungsschritte. Lies sie nur, wenn du wirklich nicht weiterkommst.",
  noOpenQuests:
    "Du hast gerade keine offene Aufgabe, zu der ich dir einen Tipp geben könnte. Schau dich um, sprich mit Leuten und lies das Handbuch.",
  questPickerLabel: "Aktuelle Aufgabe",
  /** Die letzte Stufe ist immer die Lösung, egal wie viele es gibt. */
  hintLevelLabel: (level: number, total: number) => {
    const no = total === 1 ? "Hinweis" : `Hinweis ${level}`;
    return level === total
      ? `${no} — Lösung`
      : level === 1
        ? `${no} — Andeutung`
        : `${no} — Richtung`;
  },
  revealNext: "Nächsten Tipp anzeigen",
  allRevealed: "Mehr Tipps gibt es zu dieser Aufgabe nicht.",
  reset: "Tipps zurücksetzen",
  introHint:
    "Wähle eine Aufgabe und enthülle Schritt für Schritt mehr — nur so weit du musst.",
  /** Wird in Akt-Übergängen / Endscreen angezeigt. */
  hintsUsedSummary: (n: number) =>
    n === 0
      ? "Tipps verwendet: keine."
      : n === 1
        ? "Tipps verwendet: 1."
        : `Tipps verwendet: ${n}.`,
};
