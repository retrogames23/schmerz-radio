import { brustStampChoice } from "./raetselAkt2";
import type { DialogTree } from "../types";
import { pickTrainingFallId, standingDialogId } from "./bureaucracyDuel";

export const cafeteriaDialogs: Record<string, DialogTree> = {
  cafeteriaKowalk: {
    id: "cafeteriaKowalk",
    start: "k0",
    lines: {
      kTeaRalf: {
        id: "kTeaRalf",
        speaker: "KOWALK",
        text: "Zum Mitnehmen. Für drüben. — Na gut, der Becher kommt aber zurück, ich zähle die. Deckel drauf, sonst ist er kalt, bevor Sie an der Schleuse sind.",
        subtext: "Sie fragt nicht, für wen. Sie schreibt den Becher trotzdem auf.",
        end: true,
      },
      k0: {
        id: "k0",
        speaker: "KOWALK",
        text: "Worag, E67, 2611. — Steht in der Liste. Was brauchen Sie?",
        subtext: "Sie hat die Liste nicht angesehen. Sie kennt die Leute auf E67.",
        choices: [
          {
            // Ralfs Gefallen: ein heißer Tee zum Mitnehmen.
            text: "Einen Tee zum Mitnehmen, bitte. Heiß. Für einen Bekannten drüben bei E71.",
            next: "kTeaRalf",
            requires: ["ralfWantsTea"],
            hiddenWhen: ["gotTeaForRalf"],
            action: (api) => {
              api.setFlag("gotTeaForRalf");
              api.addItem({
                id: "teeRalf",
                name: "Becher Tee (heiß)",
                description:
                  "Kantinentee aus 3602 im Steingutbecher, mit Pappdeckel abgedeckt. Riecht nach Karton und ein bisschen nach Pfefferminz. Für Ralf am Fenster.",
              });
            },
          },
          {
            // Neuer Hauptpfad: Insa hat Layard zu Kowalk geschickt, weil
            // sie den Tagescode für die Quadrantenschleuse braucht.
            text: "Frau Kowalk — Insa sagt, Sie wissen, wie man bei Vossbeck reinkommt. Ich brauche einen Tagescode für die Quadrantenschleuse.",
            next: "kCodePre",
            requires: ["insaSentToKowalkForCode"],
            hiddenWhen: ["knowsVossbeckPath"],
          },
          {
            // Tilla-Nebenakte: sobald Layard die Akte verstanden hat,
            // schickt Kowalk die 4317-K von sich aus. Vossbecks Freigabe
            // ist dafür nicht mehr nötig — der Tür-Code läuft anders.
            text: "[ Frau Kowalk — schicken wir Tillas 4317-K raus? ]",
            next: "kStampedTilla1",
            requires: ["gotTillaTransferInfo"],
            hiddenWhen: ["forgedQuittung4317", "receivedTillaTransfer"],
          },
          {
            text: "[ Den Transferbogen über die Theke schieben ]",
            next: "kTilla1",
            requires: ["receivedTillaTransfer"],
            hiddenWhen: ["gaveTillaTransfer"],
            action: (api) => {
              api.setFlag("gaveTillaTransfer");
              api.removeItem("tillaTransfer");
            },
          },
          {
            // Notausgang, wenn das Training bei Brust nicht klappt — Kowalk
            // bietet einen gefälschten Formblatt 17/V an, mit dem Layard
            // trotzdem in Vossbecks Audienz kommt.
            text: "[ Frau Kowalk … Brust gibt mir kein Formblatt. Gibt es einen anderen Weg? ]",
            next: "kForge1",
            // Erst nach dem ersten Trainingsfall bei Brust — vorher weiß
            // Layard nicht, dass er dort durchfällt.
            requires: ["knowsVossbeckPath", "duelStarted"],
            hiddenWhen: [
              "kowalkOfferedForgery",
              "usedForgeryRoute",
              "vossbeckSummoned",
              "duelEndgameWon",
            ],
          },
          {
            // Hilfe nochmal hören, falls der Spieler aus dem Dialog raus ist.
            text: "[ Wegen des Formblatts 17/V — was brauchen Sie noch mal von mir? ]",
            next: "kForgeRecap",
            requires: ["kowalkOfferedForgery"],
            hiddenWhen: [
              "usedForgeryRoute",
              "forgedQuittung4317",
              "vossbeckSummoned",
              "duelEndgameWon",
            ],
          },
          {
            // Übergabe an Kowalk. Sichtbar, sobald Layard den
            // Siegelabdruck gezogen hat (= er hatte zwingend Bleistift
            // UND Quittungsblanko). Damit ist die Bedingung implizit
            // "alle drei Sachen da".
            text: "[ Hier — Bleistift, Quittungsblanko und der Siegelabdruck. ]",
            next: "kForgeHandover1",
            requires: ["kowalkOfferedForgery", "extractedSiegelAbdruck"],
            hiddenWhen: ["usedForgeryRoute", "vossbeckSummoned", "duelEndgameWon"],
          },
          {
            text: "Ich habe eine Vollmacht. Vier-Drei-Eins-Sieben.",
            next: "kAuth1",
            requires: ["gotB3Authorization"],
            hiddenWhen: ["gotB3Ration", "act3Started"],
          },
          {
            // Optionale Nebenakte: Layard fragt aktiv nach Tilla. Sichtbar,
            // sobald er sie überhaupt erwähnt bekommen hat (von Philippe
            // oder Kowalk selbst) ODER Insa den alten 4317-Block angetippt
            // hat. Kein Gating mehr durch den Code-Pfad.
            text: "Frau Kowalk — wegen Tilla. Ist da noch ein Vorgang offen?",
            next: "kInsa1",
            requires: ["kowalkToldHerDaughter"],
            hiddenWhen: ["gotTillaTransferInfo"],
          },
          {
            // Recap-Choice: Kowalk nimmt Layard die Last, sich den Pfad zu merken.
            text: "Was war nochmal der Weg?",
            next: "kRecap",
            requires: ["knowsVossbeckPath"],
            hiddenWhen: ["vossbeckSummoned", "duelEndgameWon"],
          },
          {
            text: "Ich wollte mich nur umsehen.",
            next: "kSmall1",
          },
          {
            // Hinweisgeber für die beiden Phrasen-Lehrer (Bodo, Helka).
            text: "Brust wimmelt mich mit Phrasen ab. Hat den je jemand stehen lassen?",
            next: "kPhrase1",
            requires: ["knowsVossbeckPath"],
            hiddenWhen: ["kowalkHintedBodoHelka", "duelEndgameWon"],
          },
          {
            text: "Sie streiten ständig über die Hygieneordnung.",
            next: "kHyg1",
          },
          {
            text: "Haben Sie nicht eine Tochter hier im Komplex?",
            next: "kDaughter1",
            requires: ["metPhilippe"],
            hiddenWhen: ["kowalkToldHerDaughter"],
          },
          {
            text: "[ Beenden ]",
            endsDialog: true,
          },
        ],
      },
      // ── Neuer Hauptpfad: Vossbeck/Brust/Formblatt für den Tagescode ──
      // Kleiner Callback, falls Layard vorher schon oben bei Vossbeck war.
      // Sichtbar nur mit `triedVossbeckEarly` — sonst überspringt der
      // Dialog diese Zeile und geht direkt zu kCode1.
      kCodePre: {
        id: "kCodePre",
        speaker: "KOWALK",
        text: "Sie waren schon drüben, oder? Hat er Sie stehen lassen. Natürlich hat er. — Setzen wir das jetzt richtig auf.",
        subtext:
          "Sie sagt es nicht spöttisch. Eher so, als hätte sie diese Szene diese Woche schon dreimal gesehen.",
        requires: ["triedVossbeckEarly"],
        next: "kCode1",
      },
      kCode1: {
        id: "kCode1",
        speaker: "KOWALK",
        text: "Tagescode. Hat sie wieder die alte Leier vom »wir geben keine Codes raus« gefahren? Korrekt. Vossbeck nebenan in 3603 macht das jetzt. — Aber gehen Sie da nicht einfach rein.",
        subtext: "Sie wischt den Tresen einmal trocken, obwohl der Tresen trocken ist.",
        next: "kCode2",
      },
      // ── Hinweis: Bodo und Helka kennen die Gegensätze ───────────
      kPhrase1: {
        id: "kPhrase1",
        speaker: "KOWALK",
        text: "Zwei. Bodo aus 2612 — wegen einer Wassermarke. Und die Helka, Sortierung. Beide haben Brust mit einem einzigen Satz stehen lassen. Fragen Sie die, nicht mich. Ich schenke hier nur aus.",
        subtext:
          "Sie sagt die beiden Namen so beiläufig, dass es fast wie ein Auftrag klingt.",
        next: "kPhrase2",
      },
      kPhrase2: {
        id: "kPhrase2",
        speaker: "KOWALK",
        text: "Und wenn Sie selbst anfangen dürfen: Mit Vorschriften kommen Sie ihm nicht bei, die kann er auswendig. Er weiß bloß nie, wo er etwas hingelegt hat.",
        choices: [
          {
            text: "[ Bodo und Helka. Notiert. ]",
            action: (api) => api.setFlag("kowalkHintedBodoHelka"),
          },
        ],
      },
      kCode2: {
        id: "kCode2",
        speaker: "KOWALK",
        text: "Vossbeck nimmt keinen Bewohner an, der ohne Formblatt 17/V zur Vorsprache kommt. Türschild lesen, fertig. Und die Formblätter hat ausschließlich Herr Brust — am rechten Tresen, drei Schritte weiter.",
        next: "kCode3",
      },
      kCode3: {
        id: "kCode3",
        speaker: "KOWALK",
        text: "Brust lässt Sie nicht unvorbereitet vorsprechen. Reden Sie mit ihm — er weiß, was gemeint ist.",
        subtext:
          "Brust hält das für eine ehrenvolle Aufgabe. Lassen Sie ihn in dem Glauben, Worag — Sie brauchen ihn.",
        next: "kCode4",
      },
      kCode4: {
        id: "kCode4",
        speaker: "KOWALK",
        text: "Mit dem Formblatt in der Hand dürfen Sie bei Vossbeck vorsprechen. Den Code schickt er Ihnen dann ins Postfach.",
        choices: [
          {
            text: "Verstanden. Ich rede mit Brust.",
            action: (api) => {
              api.setFlag("knowsVossbeckPath");
            },
            next: "kCode5",
          },
          {
            text: "Und wenn ich bei Brust durchfalle?",
            next: "kCodeForgeHint",
            action: (api) => {
              api.setFlag("knowsVossbeckPath");
            },
          },
        ],
      },
      kCode5: {
        id: "kCode5",
        speaker: "KOWALK",
        text: "Tun Sie das. Brust steht da hinten und wartet — der hat heute nicht viel.",
        next: "k0",
      },
      kCodeForgeHint: {
        id: "kCodeForgeHint",
        speaker: "KOWALK",
        text: "Dann kommen Sie wieder zu mir. Ich kenne einen anderen Weg — er ist nicht stolz, aber er funktioniert. Mehr sage ich erst, wenn es nötig wird.",
        subtext: "Sie schaut nicht zu Brust hinüber. Aber ihr Blick streift ihn.",
        next: "k0",
      },
      kSmall1: {
        id: "kSmall1",
        speaker: "KOWALK",
        text: "Umsehen ist nicht verboten. Mitnehmen schon.",
        next: "k0",
      },
      kHyg1: {
        id: "kHyg1",
        speaker: "KOWALK",
        text: "Brust ist neu. Brust glaubt, was im neuesten Aushang steht. Ich halte mich an das, was funktioniert. Manchmal überschneidet sich das. Manchmal nicht. Wir streiten nicht über Hygiene, Worag. Wir streiten darüber, wer nachher schuld ist.",
        next: "k0",
      },
      kDaughter1: {
        id: "kDaughter1",
        speaker: "KOWALK",
        text: "Tilla. Ja. War zwei Jahre bei Resonanz-Hygiene. Ist letztes Frühjahr ohne Erklärung gegangen. Sie isst seitdem keine B2. Nur noch B3. Sagt, sie braucht was, das schmeckt. Klingt blöd, ich weiß.",
        next: "kDaughter3",
      },
      kDaughter3: {
        id: "kDaughter3",
        speaker: "KOWALK",
        text: "Vergessen Sie das wieder, ja? Ich rede sonst nicht über sowas.",
        choices: [
          {
            text: "Verstanden.",
            action: (api) => api.setFlag("kowalkToldHerDaughter"),
            next: "k0",
          },
        ],
      },
      // ── Insa-Auftrag — Brücke 4317-K ↔ Marteau (Philippe) ─────
      kInsa1: {
        id: "kInsa1",
        speaker: "KOWALK",
        text: "4317-K.",
        subtext:
          "Sie wird einen Moment still. Wischt mit dem Tuch über den Tresen, obwohl der Tresen sauber ist.",
        next: "kInsa2",
      },
      kInsa2: {
        id: "kInsa2",
        speaker: "KOWALK",
        text: "Alte Aktennummer, Schicht A. Tilla war 4317-K, Marteau 4317, Lischke 4317-L. Drei, vier andere noch.",
        next: "kInsa3",
      },
      kInsa3: {
        id: "kInsa3",
        speaker: "KOWALK",
        text: "Tilla ist die Einzige mit offener Akte. Außer Marteau — den haben sie nie geschlossen. Der lebt noch hier.",
        subtext:
          "Sie sagt »Marteau« mit der Selbstverständlichkeit von jemandem, der den Namen seit zwanzig Jahren kennt.",
        choices: [
          {
            text: "[ Marteau — das ist Philippe? Mein Nachbar? ]",
            requires: ["metPhilippe"],
            next: "kInsa3b",
          },
          {
            text: "Was muss ich für die Quittung tun?",
            next: "kInsa4",
          },
        ],
      },
      kInsa3b: {
        id: "kInsa3b",
        speaker: "KOWALK",
        text: "Philippe Marteau, 2613. Wenn er Ihnen eine 4317 gibt: das ist die alte Schicht-A-Akte. Er weiß, was die Nummer heißt.",
        subtext:
          "Sie schaut Layard kurz direkt an. Etwas hängt zwischen ihnen, das sie nicht ausspricht.",
        next: "kInsa4",
      },
      kInsa4: {
        id: "kInsa4",
        speaker: "KOWALK",
        text: "Sie brauchen einen Quittungsblanko, Schicht B. Tragen 4317-K ein, gegenzeichnen, ans linke Pneumatikrohr — Ziel E70-K. Antwort kommt zurück: Transferbogen, Bewohnernummer, Heim. Ich darf das selber nicht abschicken. Aushang. Aber Sie können.",
        subtext:
          "Sie tippt zweimal mit dem Finger auf den Tresen. So lautlos, dass Brust nichts hört.",
        choices: [
          {
            text: "Verstanden. Ich bringe sie auf den Weg.",
            action: (api) => api.setFlag("gotTillaTransferInfo"),
            next: "k0",
          },
        ],
      },
      // ── Notausgang nach drei verlorenen Versuchen bei Vossbeck ──
      // Kowalk hat das Duell vom Tresen aus mit angesehen. Sie tritt
      // einen halben Schritt vor, leise, abseits des Hochregals.
      kForge1: {
        id: "kForge1",
        speaker: "KOWALK",
        text: "Worag.",
        subtext:
          "Sie sagt es so leise, dass Brust am anderen Ende der Theke nicht aufschaut. Sie zieht ihn mit dem Blick einen halben Schritt zur Seite, weg von der Ausgabe.",
        next: "kForge2",
      },
      kForge2: {
        id: "kForge2",
        speaker: "KOWALK",
        text: "Brust gibt Ihnen kein Formblatt 17/V. Gut. Er ist gründlich, und gründlich dauert. Ohne Formblatt schaut Vossbeck nicht einmal hoch — so kommen Sie heute nicht durch.",
        next: "kForge3",
      },
      kForge3: {
        id: "kForge3",
        speaker: "KOWALK",
        text: "Aber Vossbeck schaut nicht auf den Bewohner — er schaut auf das Formblatt. Und ein Formblatt, das aussieht, als hätte Brust es gegengezeichnet, ist für ihn ein Formblatt.",
        subtext:
          "Sie schaut nicht weg, als sie das sagt. Es ist keine Verschwörung. Es ist Routine, die einmal benannt wird.",
        next: "kForge4",
      },
      kForge4: {
        id: "kForge4",
        speaker: "KOWALK",
        text: "Sie brauchen drei kleine Sachen. Bringen Sie mir die — den Rest mache ich hier hinter der Theke. Niemand sieht's, niemand fragt.",
        next: "kForge5",
      },
      kForge5: {
        id: "kForge5",
        speaker: "KOWALK",
        text: "Erstens: einen Blanko-Quittungsbogen Schicht B. Liegt gleich hier bei mir am Tresen, im Block — nehmen Sie sich einen, unauffällig. Papierqualität ist dieselbe wie beim Formblatt 17/V, das merkt Vossbeck nicht. Zweitens: einen Bleistiftstummel, weich, alt. Bei Bodo in 2612 liegt einer.",
        next: "kForge6",
      },
      kForge6: {
        id: "kForge6",
        speaker: "KOWALK",
        text: "Drittens: ein Kürzel, das Brusts Gegenzeichnung gleicht. Reiben Sie es mit einem Bleistift von Philippes alter Vollmacht 4317 ab — Schicht A, gleicher Schwung, gleiche Tinte. Carbon-Papier drauf, ein paar Striche, fertig.",
        choices: [
          {
            text: "Verstanden. Ich besorge die drei Sachen.",
            action: (api) => {
              api.setFlag("kowalkOfferedForgery");
            },
            endsDialog: true,
          },
        ],
      },
      kForgeRecap: {
        id: "kForgeRecap",
        speaker: "KOWALK",
        text: "Bleistiftstummel von Bodo, Blanko-Quittungsbogen von meinem Tresen hier, Kürzel-Abdruck von Philippes 4317. Bringen Sie mir die drei. Den Rest mache ich. — Mehr sage ich nicht, Worag.",
        end: true,
      },
      // ── Handover: Layard übergibt die drei Forgery-Zutaten ───────
      kForgeHandover1: {
        id: "kForgeHandover1",
        speaker: "SYSTEM",
        text: "[ Layard schiebt drei Sachen über den Tresen: den Bleistiftstummel, einen Blanko-Quittungsbogen Schicht B, das dünne Papier mit dem Kürzel-Abdruck. ]",
        next: "kForgeHandover2",
      },
      kForgeHandover2: {
        id: "kForgeHandover2",
        speaker: "KOWALK",
        text: "Gut. Stellen Sie sich kurz so, dass Brust den Tresen nicht sieht.",
        subtext:
          "Sie greift den Bogen, hält ihn flach, legt das Abdruckpapier darüber, fährt mit dem Bleistift einmal nach.",
        next: "kForgeHandover3",
      },
      kForgeHandover3: {
        id: "kForgeHandover3",
        speaker: "KOWALK",
        text: "Formblatt 17/V auf Vorsprache. Gegengezeichnet — sieht aus, als hätte Brust selbst hingekritzelt.",
        subtext:
          "Sie reicht Layard das fertige Formblatt. Bleistift und Reibpapier verschwinden gleich mit unter ihrem Tuch.",
        choices: [
          {
            text: "[ Formblatt annehmen ]",
            action: (api) => {
              api.setFlag("usedForgeryRoute");
              api.removeItem("pencilStub");
              api.removeItem("quittungBlankoB");
              api.removeItem("siegelAbdruck");
              api.addItem({
                id: "formblatt17VForged",
                name: "Formblatt 17/V (gefälscht)",
                description:
                  "Cremefarbener Vorsprache-Bogen, Kopfzeile »FORMBLATT 17/V — VORSPRACHE OBERVERWALTUNG«. Unten rechts ein abgeriebenes Kürzel, das Brusts Gegenzeichnung zum Verwechseln ähnlich sieht. Frau Kowalk hat es hinter der Theke fertig gemacht.",
              });
            },
            next: "kForgeHandover4",
          },
        ],
      },
      kForgeHandover4: {
        id: "kForgeHandover4",
        speaker: "KOWALK",
        text: "Tür 3603. Klopfen Sie trotzdem. — Und Worag: ich war nicht dabei.",
        end: true,
      },
      // ── Tillas Quittung ─────────────────────────
      kStampedTilla1: {
        id: "kStampedTilla1",
        speaker: "KOWALK",
        text: "Gut. — Dann geht 4317-K jetzt raus.",
        subtext:
          "Sie sagt es ohne Triumph. Eher wie jemand, der einen Eintrag von einer langen Liste streichen darf.",
        next: "kStampedTilla2",
      },
      kStampedTilla2: {
        id: "kStampedTilla2",
        speaker: "KOWALK",
        text: "Hier. Schicht-B-Quittungsbogen, Code 4317-K, Empfänger E70-K. Ich gegenzeichne — Brust, schau weg.",
        subtext: "Sie schreibt drei Zeilen, ohne den Stift abzusetzen.",
        choices: [
          {
            text: "[ Quittung annehmen ]",
            action: (api) => {
              api.setFlag("forgedQuittung4317");
              api.addItem({
                id: "quittungForged4317",
                name: "Quittung 4317-K (Schicht B, fertig)",
                description:
                  "Hellblauer Carbon-Quittungsbogen, akkurat ausgefüllt: »QUITTUNG / SCHICHT B / KOPIE FÜR E70 / CODE 4317-K«. Frau Kowalk hat gegengezeichnet — sauber, ohne zu zögern.",
              });
            },
            next: "kStampedTilla3",
          },
        ],
      },
      kStampedTilla3: {
        id: "kStampedTilla3",
        speaker: "KOWALK",
        text: "Linkes Rohr. Ziel E70-K. Schicken Sie sie selbst ab. — Antwort kommt zurück hier.",
        end: true,
      },
      kTilla1: {
        id: "kTilla1",
        speaker: "SYSTEM",
        text: "[ Kowalk wischt sich erst die Hände ab. Dann liest sie den Bogen, von oben nach unten, auch das Kleingedruckte. ]",
        next: "kTilla2",
      },
      kTilla2: {
        id: "kTilla2",
        speaker: "KOWALK",
        text: "Lothenau. Am sechsten verlegt. Und gesagt hat es mir ein Rohr.",
        next: "kTilla3",
      },
      kTilla3: {
        id: "kTilla3",
        speaker: "BRUST",
        text: "Das ist ein Vorgang der Schicht A. Den dürften Sie gar nicht —",
        next: "kTilla4",
      },
      kTilla4: { id: "kTilla4", speaker: "KOWALK", text: "Brust.", next: "kTilla5" },
      kTilla5: {
        id: "kTilla5",
        speaker: "BRUST",
        text: "Ich habe nichts gesehen.",
        subtext: "Er dreht sich zum Regal und zählt Dosen, die er heute schon gezählt hat.",
        next: "kTilla6",
      },
      kTilla6: {
        id: "kTilla6",
        speaker: "KOWALK",
        text: "Mit einer Nummer darf ich ihr schreiben. Ohne Nummer durfte ich nicht einmal fragen. — Danke, Worag.",
        subtext: "Sie faltet den Bogen und steckt ihn in die Schürze, nicht in die Ablage.",
        next: "k0",
      },
      // Vollmacht-Pfad ──────────────────────────────────────
      kAuth1: {
        id: "kAuth1",
        speaker: "KOWALK",
        text: "4317. Marteau, Philippe. — Brust, was sagst du?",
        next: "kAuth2",
      },
      kAuth2: {
        id: "kAuth2",
        speaker: "BRUST",
        text: "Vollmacht 4317 ist von Schicht A gegengezeichnet. Heute ist Schicht B. Ich kann das nicht freigeben.",
        next: "kAuth3",
      },
      kAuth3: {
        id: "kAuth3",
        speaker: "KOWALK",
        text: "Brust.",
        next: "kAuth4",
      },
      kAuth4: {
        id: "kAuth4",
        speaker: "BRUST",
        text: "Es steht im Aushang.",
        next: "kAuth5",
      },
      kAuth5: {
        id: "kAuth5",
        speaker: "KOWALK",
        text: "Welcher.",
        subtext: "Es ist keine Frage.",
        next: "kAuth6",
      },
      kAuth6: {
        id: "kAuth6",
        speaker: "KOWALK",
        text: "Worag. Hier kommen Sie an mir nicht vorbei — und an Brust auch nicht. Nicht über die Theke.",
        next: "kAuth7",
      },
      kAuth7: {
        id: "kAuth7",
        speaker: "KOWALK",
        text: "Brust hat das vor zwei Wochen weiterdelegiert. Bei der Vollmacht 4317 entscheidet jetzt Oberverwalter Vossbeck. Sitzt nebenan in 3603, Kantinenverwaltung. Mit ihm reden — nicht mit uns.",
        subtext:
          "Sie sagt »Vossbeck« mit der Vorsicht von jemandem, der den Namen schon einmal verloren hat.",
        next: "kAuth8",
      },
      kAuth8: {
        id: "kAuth8",
        speaker: "KOWALK",
        text: "Aber Vossbeck redet nur mit Leuten, die Brust vorher schlagfertig gefunden hat. Reden Sie mit Brust — er lässt Sie nicht unvorbereitet zu Vossbeck.",
        next: "kAuth8b",
      },
      kAuth8b: {
        id: "kAuth8b",
        speaker: "KOWALK",
        text: "Bringen Sie das mit Brust hinter sich. Dann verhandelt Vossbeck.",
        choices: [
          {
            // Vossbeck ist schon besiegt: Die Vollmacht braucht kein Training mehr.
            text: "Bei Herrn Vossbeck war ich schon. Er hat nachgegeben.",
            next: "kVoss1",
            requires: ["duelEndgameWon"],
          },
          {
            // Lösungsweg A: Mitgefühl. Kowalk hat von Tilla erzählt.
            text: "[ Leise ] Marteau schafft es heute nicht durch die Kantine. Er braucht die Dose. Wie Tilla.",
            next: "kSideA1",
            requires: ["kowalkToldHerDaughter"],
          },
          {
            // Lösungsweg B: Brust mit seinem eigenen Regelwerk schlagen.
            text: "Herr Brust — ist Aushang sieben Punkt eins je widerrufen worden?",
            next: "kSideB1",
            requires: ["knowsAushangNotRevoked"],
          },
          {
            text: "Verstanden. Ich übe mit Brust.",
            next: "k0",
            action: (api) => api.setFlag("knowsVossbeckPath"),
          },
          {
            text: "Vergessen Sie’s. Komme später wieder.",
            next: "kAuthLater",
            action: (api) => api.setFlag("knowsVossbeckPath"),
          },
        ],
      },
      kVoss1: {
        id: "kVoss1",
        speaker: "KOWALK",
        text: "Dann ist es entschieden. Vossbeck zuständig, Vossbeck erledigt. — Brust, gib ihm die B3.",
        next: "kSideB6",
      },
      // Lösungsweg A — Kowalk handelt unter der Theke
      kSideA1: {
        id: "kSideA1",
        speaker: "KOWALK",
        text: "Marteau. — Marteau wohnt neben der Klopfwand. Ich weiß.",
        subtext:
          "Sie hat die Vollmacht halb hochgehoben und tippt mit dem Finger auf die Unterschrift, bevor sie den Namen ausspricht.",
        next: "kSideA2",
      },
      kSideA2: {
        id: "kSideA2",
        speaker: "KOWALK",
        text: "Brust, mach mir die Liste fertig für E70. Ich übergebe Worag noch einen Restposten aus dem Vortag.",
        next: "kSideA3",
      },
      kSideA3: {
        id: "kSideA3",
        speaker: "BRUST",
        text: "Restposten sind im Inventur—",
        next: "kSideA4",
      },
      kSideA4: {
        id: "kSideA4",
        speaker: "KOWALK",
        text: "E70-Liste. Brust.",
        subtext: "Brust geht. Sehr gerade.",
        next: "kSideA5",
      },
      kSideA5: {
        id: "kSideA5",
        speaker: "KOWALK",
        text: "Hier. Eine Dose. Sie haben sie nie gesehen, und ich habe sie nie gegeben. Bringen Sie die runter und öffnen Sie sie nicht im Korridor.",
        choices: [
          {
            text: "[ Dose annehmen ]",
            action: (api) => {
              api.setFlag("gotB3Ration");
              api.addItem({
                id: "b3Ration",
                name: "B3-Ration",
                description:
                  "Eine grau-amber lackierte Konservendose, Etikett »B3 — KOMPENSATIONSRATION«. Auf der Bodenseite mit Bleistift gekritzelt: »Marteau«. Frau Kowalk hat sie unter der Theke hervorgeholt, ohne dass Brust es sah.",
              });
            },
            next: "kSideA6",
          },
        ],
      },
      kSideA6: {
        id: "kSideA6",
        speaker: "KOWALK",
        text: "Und Worag — wenn Sie Marteau sehen: ich frage nicht, was er hat. Aber sagen Sie ihm, er soll hochkommen, wenn’s wieder geht. Tilla hat auch immer gesagt, sie kann nicht. Bis sie nicht mehr konnte.",
        choices: [{ text: "[ Beenden ]", endsDialog: true }],
      },
      // Lösungsweg B — Brust kapituliert vor seiner eigenen Logik
      kSideB1: {
        id: "kSideB1",
        speaker: "BRUST",
        text: "Das … das ist die alte Ausgabe. Die ist offiziell … … nicht widerrufen. Korrekt. Punkt sieben Eins ist nicht widerrufen. Nur überlagert.",
        next: "kSideB3",
      },
      kSideB3: {
        id: "kSideB3",
        speaker: "KOWALK",
        text: "Überlagert ist nicht widerrufen, Brust.",
        next: "kSideB4",
      },
      kSideB4: {
        id: "kSideB4",
        speaker: "BRUST",
        text: "Bei gegengezeichneten Vollmachten greift im Zweifel der jeweils ältere Aushang, sofern er nicht ausdrücklich—",
        next: "kSideB5",
      },
      kSideB5: {
        id: "kSideB5",
        speaker: "KOWALK",
        text: "— widerrufen wurde. Genau. — Brust, gib ihm die B3.",
        next: "kSideB6",
      },
      kSideB6: {
        id: "kSideB6",
        speaker: "BRUST",
        text: "Bitte … bitte nehmen Sie die Ration. Quittung am Pneumatikrohr links abgeben. Danke.",
        subtext: "Er sieht Layard nicht an.",
        choices: [
          {
            text: "[ Dose annehmen ]",
            action: (api) => {
              api.setFlag("gotB3Ration");
              api.addItem({
                id: "b3Ration",
                name: "B3-Ration",
                description:
                  "Eine grau-amber lackierte Konservendose, Etikett »B3 — KOMPENSATIONSRATION«. Brust hat sie freigegeben, weil sein eigenes Regelwerk ihn dazu zwang. Er hat dabei nicht aufgeschaut.",
              });
            },
            endsDialog: true,
          },
        ],
      },
      kAuthLater: {
        id: "kAuthLater",
        speaker: "KOWALK",
        text: "Tun Sie das. Aber warten Sie nicht bis zum Schichtwechsel.",
        next: "k0",
      },
      kRecap: {
        id: "kRecap",
        speaker: "KOWALK",
        text: "Brust prüft, Vossbeck entscheidet. Bringen Sie das mit Brust hinter sich. Den Rest mache ich von hier aus, Worag.",
        subtext:
          "Sie sagt es ruhig. Wie jemand, der einen Tresen schon viele Bewohner überstehen sehen hat.",
        next: "k0",
      },
      kBye: {
        id: "kBye",
        speaker: "KOWALK",
        text: "Bis dann, Worag.",
        end: true,
      },
    },
  },
  cafeteriaBrust: {
    id: "cafeteriaBrust",
    start: "b0",
    lines: {
      b0: {
        id: "b0",
        speaker: "BRUST",
        text: "Bewohner Worag. Identität gegengezeichnet. Anliegen?",
        subtext: "Er notiert die Frage, bevor sie beantwortet ist.",
        choices: [
          {
            // Kowalk hat Layard hergeschickt — Brust kennt den Pfad.
            text: "Frau Kowalk hat mich geschickt. Trainingsfall.",
            action: (api) => {
              api.setFlag("duelStarted");
            },
            nextDialog: (api) => pickTrainingFallId(api),
            requires: ["knowsVossbeckPath"],
            hiddenWhen: ["duelStarted", "vossbeckSummoned", "duelEndgameWon"],
          },
          {
            text: "Ich habe eine Vollmacht. 4317.",
            next: "bAuth1",
            requires: ["gotB3Authorization"],
            hiddenWhen: ["gotB3Ration", "act3Started"],
          },
          {
            // Trainingsfall — fiktive Kantinenfälle, lehrt Konter fürs Phrasenbuch.
            // Bleibt verfügbar, bis Layard das Endduell gewonnen hat.
            text: "Ich würde mit Ihnen einen Trainingsfall durchgehen.",
            action: (api) => {
              api.setFlag("duelStarted");
            },
            nextDialog: (api) => pickTrainingFallId(api),
            // Erst sichtbar, sobald Layard weiß, warum er im Behörden-Ton
            // schlagfertig werden muss (Vossbeck-Pfad über Kowalk/Brust erfahren).
            // NICHT an der B3-Ration festmachen: Wer sie zuerst holt, käme
            // sonst nie an Formblatt 17/V und Tagescode.
            requires: ["knowsVossbeckPath"],
            hiddenWhen: ["duelEndgameWon"],
          },
          {
            text: "Wie viele Fälle habe ich bisher bestanden?",
            nextDialog: (api) => standingDialogId(api),
            requires: ["duelStarted"],
            hiddenWhen: ["vossbeckSummoned", "duelEndgameWon"],
          },
          {
            // Erst sichtbar nach 3-Streak — Brust verweist explizit auf Vossbeck.
            text: "Ich glaube, ich bin bereit für Vossbeck.",
            next: "bVossbeckHint",
            requires: ["vossbeckSummoned"],
            hiddenWhen: ["duelEndgameWon"],
          },
          brustStampChoice,
          {
            text: "Welcher Aushang gilt jetzt eigentlich?",
            next: "bHyg1",
          },
          {
            text: "Wofür ist das Pneumatikrohr?",
            next: "bTube1",
          },
          {
            text: "[ Beenden ]",
            endsDialog: true,
          },
        ],
      },
      bAuth1: {
        id: "bAuth1",
        speaker: "BRUST",
        text: "4317 — Marteau. Schicht A gegengezeichnet. Heute Schicht B. Aushang vier Punkt zwei. Ich kann das nicht entscheiden.",
        next: "bAuth2",
      },
      bAuth2: {
        id: "bAuth2",
        speaker: "BRUST",
        text: "Vorgang Vollmacht 4317 ist seit zwei Wochen Vossbeck-Sache. Kantinenverwaltung. Sitzt nebenan in 3603.",
        next: "bAuth3",
      },
      bAuth3: {
        id: "bAuth3",
        speaker: "BRUST",
        text: "Oberverwalter Vossbeck empfängt nur satisfaktionsfähige Bewohner. Mir ist die Prüfung übertragen. — Setzen Sie sich. Wir gehen einen Fall durch.",
        subtext:
          "Er sagt »satisfaktionsfähig« mit der Ehrfurcht eines Mannes, der das Wort jeden Morgen einmal vor dem Spiegel übt.",
        hiddenWhen: ["duelEndgameWon"],
        next: "bAuth3b",
        choices: [
          {
            text: "Gut. Fangen wir an.",
            action: (api) => {
              api.setFlag("knowsVossbeckPath");
              api.setFlag("duelStarted");
            },
            nextDialog: (api) => pickTrainingFallId(api),
          },
          {
            text: "Verstanden.",
            next: "b0",
            action: (api) => api.setFlag("knowsVossbeckPath"),
          },
        ],
      },
      bAuth3b: {
        id: "bAuth3b",
        speaker: "BRUST",
        text: "Sie kennen den Weg. Tür 3603, nebenan. Geprüft sind Sie ja bereits.",
        requires: ["duelEndgameWon"],
        next: "b0",
      },
      bVossbeckHint: {
        id: "bVossbeckHint",
        speaker: "BRUST",
        text: "Drei Fälle, korrekt notiert. — Direkt nebenan, Tür 3603, Kantinenverwaltung. Dahinter sitzt Vossbeck. Er weiß bereits, dass Sie kommen. Klopfen Sie nicht. Vossbeck hört auf Aushänge, nicht auf Hände.",
        next: "bVossbeckHint2",
      },
      bVossbeckHint2: {
        id: "bVossbeckHint2",
        speaker: "BRUST",
        text: "Und lassen Sie ihn nichts suchen. Er findet alles. Er mag nur nicht hören, dass ihm etwas entgangen ist.",
        subtext: "Brust sagt es mit Bewunderung. Er sieht dabei auf seine drei Stapel.",
        next: "b0",
      },
      bHyg1: {
        id: "bHyg1",
        speaker: "BRUST",
        text: "Aushang vier Punkt zwei vom 14. März 1996. Eindeutig. Frau Kowalk verweist auf Aushang sieben Punkt eins, von 91. Der ist überschrieben.",
        next: "bHyg2",
      },
      bHyg2: {
        id: "bHyg2",
        speaker: "BRUST",
        text: "Bei mehrfacher Überlagerung gilt der jüngere, sofern der ältere ausdrücklich widerrufen wurde. Das Wort »widerrufen« kommt im neuen Aushang nicht vor. Das ist … nicht ganz aushangkonform.",
        subtext: "Das ist das erste Mal, dass er die Stimme leiser macht.",
        choices: [
          {
            text: "[ Nicht widerrufen. Notiert. ]",
            action: (api) => api.setFlag("knowsAushangNotRevoked"),
            next: "b0",
          },
        ],
      },
      bTube1: {
        id: "bTube1",
        speaker: "BRUST",
        text: "Pneumatik nach E70. Quittungen, Schichtprotokolle, Anträge. Eingehende Sendungen sehr selten.",
        next: "bTube2",
      },
      bTube2: {
        id: "bTube2",
        speaker: "BRUST",
        text: "Heute Morgen drei Sendungen ausgegangen. Eingehend: keine. Das Licht oben blinkt seit gestern. Frau Kowalk sagt, das blinkt manchmal einfach.",
        hiddenWhen: ["sentForgedQuittung", "act2Started"],
        next: "bTube2b",
      },
      bTube2b: {
        id: "bTube2b",
        speaker: "BRUST",
        text: "Das Licht oben blinkt noch immer. Ich habe es gemeldet. Die Meldung ging mit der Rohrpost.",
        requires: ["act2Started"],
        hiddenWhen: ["sentForgedQuittung"],
        next: "bTube2c",
      },
      bTube2c: {
        id: "bTube2c",
        speaker: "BRUST",
        text: "Das Licht oben ist jetzt grün. Es hat also jemand quittiert. Ich war es nicht.",
        requires: ["sentForgedQuittung"],
        next: "b0",
      },
      bBye: {
        id: "bBye",
        speaker: "BRUST",
        text: "Auf Wiedersehen, Bewohner Worag.",
        end: true,
      },
    },
  },
  cafeteriaVossbeck: {
    id: "cafeteriaVossbeck",
    start: "v0",
    lines: {
      v0: {
        id: "v0",
        speaker: "SYSTEM",
        text: "[ Hinter der Tür 3603: ein schmales Zimmer, kaum drei Schritte breit. Ein Mann in dunklem Kittel, etwa fünfzig, kein Namensschild. Aktendeckel aufgeschlagen. Bleistift senkrecht in der Hand. ]",
        hiddenWhen: ["metVossbeck"],
        next: "v1",
      },
      v1: {
        id: "v1",
        speaker: "VOSSBECK",
        text: "Oberverwalter Vossbeck. Kantinenverwaltung E67, Bürokratiemeisterschaft.",
        subtext: "Er sagt es, ohne den Kopf zu heben. Als läse er den Satz aus der Akte ab.",
        hiddenWhen: ["metVossbeck"],
        next: "v2",
      },
      v2: {
        id: "v2",
        speaker: "VOSSBECK",
        text: "Bewohner Worag. Antrag auf Tagescode für Quadrantenschleuse E67/E71. Formblatt Siebzehn-V auf Vorsprache — vorgelegt, gegengezeichnet.",
        hiddenWhen: ["metVossbeck"],
        next: "v3",
      },
      v3: {
        id: "v3",
        speaker: "SYSTEM",
        text: "[ Vossbeck legt den Aktendeckel auf den Tisch. Schaut zum ersten Mal hoch. ]",
        hiddenWhen: ["metVossbeck"],
        next: "v4",
      },
      vReturn: {
        id: "vReturn",
        speaker: "SYSTEM",
        text: "[ Vossbeck schaut auf, ohne den Bleistift abzulegen. ]",
        requires: ["metVossbeck"],
        hiddenWhen: ["duelEndgameWon"],
        next: "v4",
      },
      v4: {
        id: "v4",
        speaker: "VOSSBECK",
        text: "Worag. Sie wollen einen Tagescode für die Quadrantenschleuse.",
        hiddenWhen: ["duelEndgameWon"],
        next: "v5",
      },
      v5: {
        id: "v5",
        speaker: "VOSSBECK",
        text: "Vier Runden. Zwei Treffer — und ich gebe den Code frei. Sie haben drei Versuche. Danach wird der Antrag abschlägig beschieden, und Sie üben wieder bei Herrn Brust.",
        hiddenWhen: ["duelEndgameWon", "vossbeckAttempt1Lost"],
        next: "v5b",
      },
      v5b: {
        id: "v5b",
        speaker: "VOSSBECK",
        text: "Vier Runden. Zwei Treffer — und ich gebe den Code frei. Ein Versuch ist verbraucht, zwei bleiben Ihnen.",
        requires: ["vossbeckAttempt1Lost"],
        hiddenWhen: ["duelEndgameWon", "vossbeckAttempt2Lost"],
        next: "v5c",
      },
      v5c: {
        id: "v5c",
        speaker: "VOSSBECK",
        text: "Vier Runden. Zwei Treffer — und ich gebe den Code frei. Das ist Ihr letzter Versuch. Danach wird der Antrag abschlägig beschieden, und Sie üben wieder bei Herrn Brust.",
        requires: ["vossbeckAttempt2Lost"],
        hiddenWhen: ["duelEndgameWon"],
        next: "v6",
      },
      v6: {
        id: "v6",
        speaker: "VOSSBECK",
        text: "Ich verwende ausschließlich Phrasen, gegen die Brust Sie geübt haben sollte. Wenn Ihr Phrasenbuch lückenhaft ist — ist das Ihr Versäumnis. Nicht meines.",
        hiddenWhen: ["duelEndgameWon"],
        next: "vAfter",
        choices: [
          {
            text: "[ Mit der Vorsprache beginnen ]",
            action: (api) => api.setFlag("metVossbeck"),
            nextDialog: "vossbeckDuel",
          },
          {
            text: "Ich brauche noch einen Moment.",
            action: (api) => api.setFlag("metVossbeck"),
            next: "vWait",
          },
        ],
      },
      vWait: {
        id: "vWait",
        speaker: "VOSSBECK",
        text: "Nehmen Sie sich. Ich gehe nirgendwo hin.",
        end: true,
      },
      // Nach gewonnenem Endduell — sehr knapper Smalltalk.
      vAfter: {
        id: "vAfter",
        speaker: "VOSSBECK",
        text: "Herr Worag, Respekt. Sie sind im Behörden-Ton zu Hause. Haben Sie eine Fallnummer? Nein? Dann bitte ich Sie, mich meine Arbeit machen zu lassen.",
        subtext:
          "Er sagt es ohne Hohn — fast kollegial. Der Bleistift bleibt senkrecht in der Hand.",
        requires: ["duelEndgameWon"],
        end: true,
      },
    },
  },
  // Kowalk und Brust schicken Layard mit Philippes Vollmacht hierher. Vossbeck
  // unterschreibt nichts, sagt aber, womit man Brust überzeugt (Lösungsweg B).
  vossbeckVollmacht: {
    id: "vossbeckVollmacht",
    start: "vm1",
    onEnd: (api) => api.setFlag("knowsAushangNotRevoked"),
    lines: {
      vm1: {
        id: "vm1",
        speaker: "LAYARD",
        text: "Eine Vollmacht. 4317, Marteau. Nebenan heißt es, das entscheiden Sie.",
        next: "vm2",
      },
      vm2: {
        id: "vm2",
        speaker: "VOSSBECK",
        text: "Nebenan heißt es das seit zwei Wochen. Schicht A hat gegengezeichnet, heute ist Schicht B. Da gibt es nichts zu entscheiden.",
        subtext: "Er dreht das Blatt um, sieht die leere Rückseite an und dreht es wieder zurück.",
        next: "vm3",
      },
      vm3: {
        id: "vm3",
        speaker: "VOSSBECK",
        text: "Aushang sieben Punkt eins lässt die Nachbarschicht gelten. Er ist nie widerrufen worden. Fragen Sie Herrn Brust danach, wenn Frau Kowalk danebensteht.",
        next: "vm4",
      },
      vm4: {
        id: "vm4",
        speaker: "LAYARD",
        text: "Könnten Sie das einfach unterschreiben?",
        next: "vm5",
      },
      vm5: {
        id: "vm5",
        speaker: "VOSSBECK",
        text: "Dann wäre es ein Vorgang. So ist es nur eine Dose.",
        end: true,
      },
    },
  },
  // Vossbeck winkt jeden Bewohner ab, der sich nicht vorher bei Brust
  // qualifiziert hat — Tür 3603 ist offen, der Vorgang aber nicht.
  // Solange Layard noch keinen freigegebenen Vorgang hat (drei bestandene Fälle
  // bei Brust → vossbeckSummoned), winkt Vossbeck ihn ohne Federlesens ab.
  vossbeckUnready: {
    id: "vossbeckUnready",
    start: "u0",
    lines: {
      u0: {
        id: "u0",
        speaker: "SYSTEM",
        text: "[ Vossbeck blättert weiter, ohne den Bleistift abzulegen. ]",
        next: "u1",
      },
      u1: {
        id: "u1",
        speaker: "VOSSBECK",
        text: "Formblatt.",
        next: "u2",
      },
      u2: {
        id: "u2",
        speaker: "VOSSBECK",
        text: "Sie haben keines. Siebzehn-V auf Vorsprache, gegengezeichnet Schicht B. Ohne das schaue ich nicht in Akten. Türschild lesen.",
        subtext: "Er sagt es, ohne aufzusehen. Der Bleistift bleibt senkrecht.",
        next: "u3",
      },
      u3: {
        id: "u3",
        speaker: "VOSSBECK",
        text: "Formblätter Siebzehn-V verwaltet Herr Brust am rechten Tresen nebenan. Er gibt sie nur an Bewohner heraus, die sich vorher als satisfaktionsfähig erwiesen haben.",
        next: "u4",
      },
      u4: {
        id: "u4",
        speaker: "VOSSBECK",
        text: "Erst Brust. Dann Formblatt. Dann ich. — Tür ist da.",
        end: true,
      },
    },
  },
  vossbeckUnreadyOne: {
    id: "vossbeckUnreadyOne",
    start: "u0",
    lines: {
      u0: {
        id: "u0",
        speaker: "SYSTEM",
        text: "[ Vossbeck blättert weiter, ohne den Bleistift abzulegen. ]",
        next: "u1",
      },
      u1: { id: "u1", speaker: "VOSSBECK", text: "Formblatt.", next: "u2" },
      u2: {
        id: "u2",
        speaker: "VOSSBECK",
        text: "Sie haben keines. Siebzehn-V auf Vorsprache. Ohne das nichts.",
        subtext: "Er sagt es, ohne aufzusehen. Der Bleistift bleibt senkrecht.",
        next: "u3",
      },
      u3: {
        id: "u3",
        speaker: "VOSSBECK",
        text: "Brust hat Ihnen einen ersten Fall notiert. Zwei fehlen — dann gibt er Ihnen das Formblatt.",
        next: "u4",
      },
      u4: { id: "u4", speaker: "VOSSBECK", text: "Zurück zum Tresen. Tür ist da.", end: true },
    },
  },
  vossbeckUnreadyTwo: {
    id: "vossbeckUnreadyTwo",
    start: "u0",
    lines: {
      u0: {
        id: "u0",
        speaker: "SYSTEM",
        text: "[ Vossbeck blättert weiter, ohne den Bleistift abzulegen. ]",
        next: "u1",
      },
      u1: { id: "u1", speaker: "VOSSBECK", text: "Formblatt.", next: "u2" },
      u2: {
        id: "u2",
        speaker: "VOSSBECK",
        text: "Sie haben keines. Siebzehn-V auf Vorsprache. Ohne das nichts.",
        subtext: "Er sagt es, ohne aufzusehen. Der Bleistift bleibt senkrecht.",
        next: "u3",
      },
      u3: {
        id: "u3",
        speaker: "VOSSBECK",
        text: "Brust hat Ihnen zwei Fälle notiert. Einer noch — dann gibt er Ihnen das Formblatt.",
        next: "u4",
      },
      u4: { id: "u4", speaker: "VOSSBECK", text: "Zurück zum Tresen. Tür ist da.", end: true },
    },
  },
  // Layard kennt den Vorgang noch gar nicht — Vossbeck schickt ihn weg,
  // ohne überhaupt aufzuschauen.
  vossbeckNoBusiness: {
    id: "vossbeckNoBusiness",
    start: "n0",
    lines: {
      n0: {
        id: "n0",
        speaker: "SYSTEM",
        text: "[ Vossbeck blättert weiter, ohne den Bleistift abzulegen. ]",
        next: "n1",
      },
      n1: {
        id: "n1",
        speaker: "VOSSBECK",
        text: "Fallnummer?",
        next: "n2",
      },
      n2: {
        id: "n2",
        speaker: "VOSSBECK",
        text: "Sie haben keine. Was wollen Sie dann hier? Ich habe zu tun.",
        end: true,
      },
    },
  },
  tjarkSmalltalk: {
    id: "tjarkSmalltalk",
    start: "t0",
    onEnd: (api) => {
      api.setFlag("tjarkSmalltalkDone");
    },
    lines: {
      // Erstkontakt — vor der Charaktererschaffung
      t0: {
        id: "t0",
        speaker: "TJARK",
        text: "Du musst Layard sein. Setz dich. Ich bin Tjark — ich leite das hier.",
        hiddenWhen: ["dsaCharacterRolled", "tjarkSmalltalkDone"],
        next: "t1",
      },
      t1: {
        id: "t1",
        speaker: "TJARK",
        text: "Das hier ist meine kleine Runde. Yelva spielt eine Elfe, Brem einen Streuner. Wir brauchen wirklich noch einen Vierten — am liebsten einen Krieger, ehrlich gesagt. Aber bring her, was du willst.",
        hiddenWhen: ["dsaCharacterRolled", "tjarkSmalltalkDone"],
        next: "tAgain",
      },
      // Man kennt sich schon, gewürfelt hat Layard noch nicht.
      tAgain: {
        id: "tAgain",
        speaker: "TJARK",
        text: "Da bist du ja wieder. Der vierte Stuhl ist noch frei.",
        requires: ["tjarkSmalltalkDone"],
        hiddenWhen: ["dsaCharacterRolled"],
        next: "tBack",
      },
      // Wiedereintritt — Charakter steht schon
      tBack: {
        id: "tBack",
        speaker: "TJARK",
        text: "Schön, dass du wieder da bist, Layard. Wir warten nur noch auf dich. Soll ich nochmal was erklären, oder sollen wir loslegen?",
        requires: ["dsaCharacterRolled"],
        next: "tHub",
      },
      // Hub mit allen Smalltalk-Optionen
      tHub: {
        id: "tHub",
        speaker: "TJARK",
        text: "Was willst du wissen?",
        choices: [
          {
            text: "Was ist das hier eigentlich?",
            next: "tWhat",
            hiddenWhen: ["askedTjarkAboutDsa"],
          },
          { text: "Wer seid ihr drei?", next: "tWho", hiddenWhen: ["askedTjarkAboutGroup"] },
          { text: "Wie funktioniert das?", next: "tRules", hiddenWhen: ["askedTjarkAboutRules"] },
          { text: "Was ist der Plan heute?", next: "tPlan", hiddenWhen: ["askedTjarkAboutPlan"] },
          { text: "Lass uns spielen.", next: "tPlay" },
        ],
      },
      tWhat: {
        id: "tWhat",
        speaker: "TJARK",
        text: "„Das Schwarze Auge“. Dritte Edition. Schmidt-Spiele, vor ein paar Jahren rausgekommen. Wir spielen in Aventurien — das ist ein Kontinent, kein Wohnkomplex. Götter, Magie, ein Haufen Würfel.",
        next: "tWhat2",
      },
      tWhat2: {
        id: "tWhat2",
        speaker: "TJARK",
        text: "Ich erzähle, ihr handelt. Wenn etwas schiefgehen kann, würfelt ihr. Wenn etwas klappt, war es entweder gut geplant oder ihr hattet Glück. Mehr ist es eigentlich nicht.",
        choices: [
          { text: "Verstanden.", next: "tHub", action: (api) => api.setFlag("askedTjarkAboutDsa") },
        ],
      },
      tWho: {
        id: "tWho",
        speaker: "TJARK",
        text: "Yelva, links von dir, spielt seit ich das hier mache. Genau, präzise, manchmal eine Spur zu nüchtern. Ihre Elfe heißt Yelvanyel und schießt besser als jeder Mensch, den ich kenne.",
        next: "tWho2",
      },
      tWho2: {
        id: "tWho2",
        speaker: "TJARK",
        text: "Brem ist neu. Drei Sitzungen jetzt. Spielt einen Streuner, weil er „mal jemanden ohne Regeln“ wollte. Ich versuche ihm beizubringen, dass auch Streuner Regeln haben.",
        next: "tWho3",
      },
      tWho3: {
        id: "tWho3",
        speaker: "TJARK",
        text: "Und ich bin der Spielleiter. Ich werfe Steine, Räuber und gelegentlich einen Drachen. Mein Job ist, dass ihr eine gute Geschichte erlebt. Nicht, dass ihr alle überlebt.",
        choices: [
          {
            text: "Beruhigend.",
            next: "tHub",
            action: (api) => api.setFlag("askedTjarkAboutGroup"),
          },
        ],
      },
      tRules: {
        id: "tRules",
        speaker: "TJARK",
        text: "Sieben Eigenschaften: Mut, Klugheit, Charisma, Fingerfertigkeit, Gewandtheit, Intuition, Körperkraft. Du würfelst pro Eigenschaft 1W6 plus 7. Macht Werte zwischen acht und dreizehn.",
        next: "tRules2",
      },
      tRules2: {
        id: "tRules2",
        speaker: "TJARK",
        text: "Danach suchst du dir eine Klasse, deren Mindestwerte du erreichst. Krieger, Streuner, Magier, Elf, Zwerg, Gaukler, Thorwaler, Druide. Wenn nichts passt, wirfst du nochmal. Und nochmal, wenn du magst.",
        choices: [
          {
            text: "Klingt machbar.",
            next: "tHub",
            action: (api) => api.setFlag("askedTjarkAboutRules"),
          },
        ],
      },
      tPlan: {
        id: "tPlan",
        speaker: "TJARK",
        text: "Heute: Anreise nach Phexcaer durch den Reichsforst. Unterwegs Übernachtung in einem Wirtshaus — ein Magister sucht dort Leute. Und dann eine alte Tempelruine. Hesindes Auge.",
        next: "tPlan2",
      },
      tPlan2: {
        id: "tPlan2",
        speaker: "TJARK",
        text: "Drei Akte, ein Abend. Wenn ihr euch nicht zu blöd anstellt, sind wir gegen Mitternacht durch. Wenn doch, eben morgen weiter.",
        choices: [
          { text: "Gut.", next: "tHub", action: (api) => api.setFlag("askedTjarkAboutPlan") },
        ],
      },
      tPlay: {
        id: "tPlay",
        speaker: "TJARK",
        text: "Dann wirf erstmal deine Eigenschaften. Setz dich auf den Stuhl, dann legen wir los.",
        hiddenWhen: ["dsaCharacterRolled"],
        next: "tPlayGo",
        end: true,
      },
      tPlayGo: {
        id: "tPlayGo",
        speaker: "TJARK",
        text: "Gut. Dann: Vorhang auf.",
        requires: ["dsaCharacterRolled"],
        end: true,
      },
    },
  },
};
