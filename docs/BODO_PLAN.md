# 2615: Bauplan für den ehrlichen Weg bei Bodo

Stand: 2.1.2027. Beide Etappen sind gebaut (`src/game/dialogs/bodo2615.ts`).
Alle vier Entscheidungen aus Abschnitt 8 sind wie empfohlen getroffen.

## 1. Worum es geht

Der Aufzug ist gesperrt, und nur Bodos Terminal kann ihn freigeben. Heute gibt es
einen Weg: Layard schickt Bodo unter einem Vorwand weg und setzt sich an seinen
Rechner. Neu ist ein zweiter: Layard erzählt ihm, was in 2615 passiert ist. Dann
gibt Bodo den Aufzug selbst frei.

Freiwillig. Der alte Weg bleibt, wie er ist.

## 2. Was schon im Spiel steht

Bodo hat das Klopfen gehört. Das steht in seiner `mieterliste.txt`, und die liest
nur, wer heimlich an sein Terminal geht:

> „hat tagelang geklopft. ich wohne drei türen weiter und habe es gehört.“

Vorher stand dort: „ich dachte, der hängt bilder auf.“ Der ehrliche Weg erfindet
also nichts dazu. Bodo sagt selbst, was sonst nur in der Datei steht.

Zwei Stellen passen noch nicht dazu:

- **KI-Gespräch:** Bodos Vorgaben sagen, er habe vor den Sanitätern nichts gewusst.
  Das widerspricht der Datei. Neu: Er hat es gehört und nicht nachgesehen.
- **Aufzug:** Die Anzeige sagt „Gesetzt durch: Hausmeister, 2612“, das Terminal
  sagt „autom.“. Beides darf stehen bleiben. Bodo erklärt es: Das System sperrt von
  allein und schreibt seinen Namen darunter.

## 3. Wie Layard darauf kommt

Er sieht sich die versiegelte Tür 2615 an. Danach kann er Bodo darauf ansprechen,
auch wenn er Lotti noch nicht kennt. Wie bei Lotti gilt: Zur Wahl steht nur, was er
gesehen hat.

## 4. Das Gespräch

**Der Anfang.** Layard: „Die 2615 ist versiegelt.“ Bodo kennt den Durchschlag.
„Resonanz-Überlastung. Mehr steht nicht drauf.“ Dann fragt er:

> „Waren Sie dabei?“

- **„Ich habe nur das Siegel gesehen.“** Bodo nickt und liest weiter. Der Aufzug
  bleibt gesperrt. Beim nächsten Besuch gibt es: „Ich war doch dabei.“ Bodo: „Ich
  weiß. Von meiner Tür aus sieht man die 2615.“
- **„Ich habe die Sanitäter gerufen.“** Das Gespräch geht weiter.

**Was Layard erzählt.** Ein Mann um die vierzig, abgemagert. Er hat gegen die Wand
geschlagen, immer im selben Takt, auch als die Tür schon offen war. Layard hat ihm
in die Augen gesehen. „Er war ganz klar.“

**Was Bodo sagt.** Lange nichts. Dann:

> „Ich habe es gehört. Drei Türen weiter. Ich dachte, der hängt Bilder auf.“
> „Tagelang?“
> „Man denkt nicht jeden Tag neu darüber nach.“

Layard kann antworten. Keine Antwort ist richtig oder falsch, der Aufzug wird in
jedem Fall frei:

- „Ich wohne vier Türen weiter und habe gar nichts gehört.“
- „Sie hätten klingeln können.“ Bodo: „Ja.“
- [ Nichts sagen. ]

**Der Aufzug.** Layard soll das Protokoll heute noch abgeben, und der Aufzug steht.
Bodo liest seinen eigenen Namen an der Sperre:

> „Das setzt der Kasten, wenn im Haus etwas ist. Und schreibt meinen Namen drunter.
> Gefragt hat er mich nie.“

Er hebt die Sperre auf und lässt seinen Namen stehen. „Diesmal war ich es.“

**Die Karte.** Zum Schluss gibt er Layard die Wartungskarte für 5610 und bittet um
seine Thermoskanne, wie heute. Ohne diese Bitte fehlte später ein Anlass für 5610
und damit der Kellerschlüssel.

## 5. Was die beiden Wege unterscheidet

| | Lotti vorschieben (alt) | Ehrlich (neu) |
|---|---|---|
| Aufzug | frei | frei |
| Karte für 5610 | ja | ja |
| Bodos Dateien | lesbar, auch die Notiz über Layard | bleiben zu |
| Bodo danach | merkt, dass Layard am Rechner war | hat es selbst getan |
| Folgen | wie heute | siehe Abschnitt 6 |

Wer Bodo einmal weggeschickt hat und die Sperre stehen ließ, kann danach noch
ehrlich sein. Wer den Aufzug heimlich freigegeben hat, kann am selben Tag trotzdem
noch über 2615 reden. Dann fehlt im Gespräch nur der Teil mit dem Aufzug.

Nach dem ehrlichen Gespräch lässt sich Bodo nicht mehr wegschicken.

## 6. Was davon bleibt

Ohne Kommentar des Spiels, jeweils ein oder zwei Sätze:

- **Freitag, Bodo:** „Morgen. Ich habe heute an jede Tür geklopft. Alle da. Frau
  Vint macht nicht auf, aber sie hat zurückgeklopft.“
- **Freitag, Ennis:** „Bodo war da. Ich habe gefragt, was er will, und er hat
  gesagt: nichts.“
- **Samstag, Bodo über Heise:** „Gestern war er wieder da. Ob sich jemand beschwert
  hat. Ich habe gesagt: Ja. Ich.“ In 4603 erzählt Torben dasselbe aus seiner Sicht.
- **Ende 5, in der Laube:** Bodo setzt sich neben den Nachbarn aus 2615 und stellt
  sich vor. Mehr nicht.
- **Abspann:** Bodo geht jeden Abend den Gang entlang und klopft an. In Ende 1, 2, 3
  und 5 macht ihm in 2615 jemand auf. In Ende 4 klopft er dort auch, und es bleibt
  still.
- **KI-Gespräch:** Bodo weiß, dass Layard es ihm erzählt hat, und redet offen
  darüber. Ohne das Gespräch weicht er aus, streitet das Klopfen aber nicht ab.

## 7. Umsetzung

**Etappe 1: das Rätsel.** Blick auf die Tür, Gespräch, Freigabe des Aufzugs, Karte.
Der Hinweis im Hilfesystem nennt beide Wege. Korrektur der KI-Vorgaben. Tests für
beide Wege und alle Reihenfolgen, also auch: erst gelogen, erst weggeschickt, erst
heimlich freigegeben. `quest:play` muss beide Wege benutzen.

**Etappe 2: die Folgen.** Abschnitt 6, `LORE.md` und danach ein Test mit der echten KI.

Neue Bilder sind nicht nötig. Vertont wird nichts.

## 8. Entscheidungen

1. **Bleiben Bodos Dateien auf dem ehrlichen Weg zu?** Empfehlung: ja. Sonst wäre der
   ehrliche Weg einfach der bessere, und es gäbe nichts zu wählen.
2. **Gibt Bodo zu, dass er das Klopfen gehört hat?** Empfehlung: ja. Darum geht es in
   der Szene: Auch er hat es gehört und nichts getan.
3. **Kann man die Lüge am Anfang zurücknehmen?** Empfehlung: ja, beim nächsten Besuch.
   Sonst bestraft ein einzelner Klick.
4. **Klopft Bodo danach an alle Türen?** Empfehlung: ja. Es ist die deutlichste
   sichtbare Folge und passt zu seinem Kontrollgang.
