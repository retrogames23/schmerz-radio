import { miraIsHome, miraLiedTo } from "../miraState";
import { strang46Hot } from "../dialogs/stille";
import { clickCanteenTube } from "../dialogs/raetselAkt2";
import commonRoomBg from "@/assets/scene-common-room.jpg";
import commonRoomNoPosterBg from "@/assets/scene-common-room-noposter.jpg";
import cafeteriaBg from "@/assets/scene-cafeteria-e67.jpg";
import cafeteriaGreenBg from "@/assets/scene-cafeteria-e67-green.jpg";
import aptMira4601Bg from "@/assets/scene-apt-mira-4601.jpg";
import aptMira4601EmptyBg from "@/assets/scene-apt-mira-4601-leer.jpg";
import type { Scene } from "../types";

import { startMiraEncounter } from "../dialogs/mira";

export const communalE67Scenes: Record<string, Scene> = {
  commonRoomE67: {
    id: "commonRoomE67",
    background: (api) =>
      api.hasFlag("belegAushangGemeinschaftsraum") ? commonRoomNoPosterBg : commonRoomBg,
    title: "Gemeinschaftsraum — Erdgeschoss, E67",
    intro:
      "Warmes Lampenlicht über einem viel zu großen Tisch. Würfel, ein aufgeschlagenes Regelwerk, ein Plan auf Karopapier. Drei Jugendliche schauen auf, als die Tür aufgeht.",
    // NPCs sind direkt ins Hintergrundbild gemalt (keine Sprites).
    hotspots: [
      {
        id: "aushangCommonRoom",
        // Aushang „Resonanz-Hygiene“ rechts an der Betonwand.
        x: 86,
        y: 6,
        w: 12,
        h: 32.5,
        label: "Aushang „Resonanz-Hygiene“",
        kind: "look",
        onUse: (api) => {
          if (api.hasFlag("belegAushangGemeinschaftsraum")) {
            api.showText([
              "Helleres Rechteck auf der Betonwand, zwei Papierecken unter dem Klebeband.",
              api.hasFlag("miraEvidenceDelivered")
                ? "Das Blatt liegt jetzt bei Mira."
                : "Das Blatt steckt zusammengefaltet in Layards Tasche.",
            ]);
            return;
          }
          api.setFlag("sawResonanzAushang");
          const read = [
            "Ein durchgestrichenes Piktogramm: jemand, der gegen eine Wand hämmert.",
            "„Resonanz-Hygiene · Pausen sind Teil der Behandlung.“",
            "Darunter, klein: „Belegungsdichte · Ruhezeiten · Nutzung nur mit Eintrag.“",
            "Ganz unten: „Resonanzindex Stufe 3 — Sieben-Tage-Regel empfohlen.“",
          ];
          if (api.hasFlag("miraAskedEvidence")) {
            api.startDialog("aushangGemeinschaftTake");
            return;
          }
          api.showText(read);
        },
      },
      {
        id: "tableSeat",
        // Der freie Stuhl links im Vordergrund (mit Lehne).
        // Stage 1024×640 zeigt 16:9-Bild via object-cover: sichtbar
        // sind ~5.4 %..94.6 % der Original-Bildbreite. Alle Werte sind
        // bereits in Stage-% angegeben.
        x: 10.7,
        y: 59.1,
        w: 13,
        h: 38,
        label: (() => "Freier Stuhl am Tisch")(),
        kind: "use",
        onUse: (api) => {
          api.setFlag("metRpgGroup");
          if (!api.getDsaCharacter()) {
            api.openDsaCreator();
          } else {
            api.openDsaAdventure();
          }
        },
      },
      {
        id: "tjarkSpot",
        // Tjark (dunkle Locken) hinten Mitte-Rechts hinter dem GM-Schirm.
        x: 62.6,
        y: 4,
        w: 23.4,
        h: 32.5,
        label: "Tjark (Meister)",
        kind: "talk",
        onUse: (api) => api.startDialog("tjarkSmalltalk"),
      },
      {
        id: "yelvaSpot",
        // Yelva (grünes Kleid, Brille) sitzt rechts am Tisch.
        x: 77.2,
        y: 36.1,
        w: 16,
        h: 58,
        label: "Yelva (Elfe)",
        kind: "talk",
        onUse: (api) =>
          api.showText(
            api.hasFlag("dsaCharacterRolled")
              ? [
                  "Yelva hat ihren Bogen schon ausgefüllt, den Bleistift gespitzt und die Würfel der Größe nach sortiert.",
                  "„Von mir aus können wir“, sagt sie. „Brem sucht noch seinen Helden.“",
                ]
              : [
                  "Yelva mustert Layard kurz, dann das Regelwerk.",
                  "„Wenn du dich setzt, würfelst du erstmal sieben Eigenschaften. 1W6 plus 7.“",
                ],
          ),
      },
      {
        id: "bremSpot",
        // Brem (rote Haare, rot-schwarz gestreift) steht links am Tisch.
        x: 19.3,
        y: 12.3,
        w: 13,
        h: 49.5,
        label: "Brem (Streuner)",
        kind: "talk",
        onUse: (api) =>
          api.showText(
            api.hasFlag("dsaCharacterRolled")
              ? [
                  "Brem hebt nacheinander das Regelwerk, die Chipstüte und Tjarks Notizen hoch.",
                  "„Mein Bogen war eben noch da“, sagt er. „Ein Streuner verliert nichts. Er hat es nur woanders.“",
                ]
              : ["Brem grinst schief.", "„Bloß keinen Magier. Magier sind langweilig.“"],
          ),
      },
      {
        id: "rulebook",
        // Aufgeschlagenes DSA-Regelwerk auf dem Tisch (links unten).
        x: 24,
        y: 64,
        w: 16.4,
        h: 15,
        label: "DSA-Regelwerk",
        kind: "look",
        onUse: (api) =>
          api.showText([
            "„Das Schwarze Auge“, dritte Edition. Eselsohren, Kaffeeflecken, mit Bleistift annotiert: „Praxisregel — KEINE Charaktertode in der Anreise.“",
          ]),
      },
      {
        id: "exitCommon",
        // Schmaler Streifen am linken Bildrand (Tür außerhalb des Bildes).
        x: 3.7,
        y: 0,
        w: 6.6,
        h: 100,
        label: "Zurück in die Lobby",
        kind: "exit",
        onUse: (api) => api.goTo("floor1Lobby"),
      },
    ],
  },
  cafeteriaE67: {
    id: "cafeteriaE67",
    background: (api) => (api.hasFlag("sentForgedQuittung") ? cafeteriaGreenBg : cafeteriaBg),
    title: "Kantine 3602 — Nährstoffausgabe E67",
    intro: (api) => {
      const licht = api.hasFlag("sentForgedQuittung")
        ? "Die Lampe unter den Rohren leuchtet jetzt grün."
        : api.hasFlag("act2Started")
          ? "Unter den Rohren blinkt noch immer das rote Licht."
          : "Unter den Rohren blinkt ein rotes Licht, das niemand quittiert.";
      if (api.hasFlag("act3Started"))
        return `Samstag, keine Ausgabe. Zwei Kittel, ein Regal voller Dosen, eine Liste auf der Theke. ${licht}`;
      // Freitags schließt die Kantine um 13:15 Uhr (Handbuch §5).
      if (api.hasFlag("reportFiled"))
        return `Freitags schließt die Ausgabe mittags. Zwei Kittel sind noch da, ein Regal voller Dosen, eine blank gewischte Theke. ${licht}`;
      return api.hasFlag("act2Started")
        ? `Frühstücksausgabe. Zwei Kittel, ein Regal voller Dosen, eine blank gewischte Theke. ${licht}`
        : `Zwei Kittel, ein Regal voller Dosen. Ein Schild zeigt, wo man sich anstellt. ${licht}`;
    },
    hotspots: [
      {
        id: "kowalkSpot",
        x: 20.6,
        y: 39,
        w: 9.8,
        h: 48,
        label: "Frau Kowalk",
        kind: "talk",
        onUse: (api) => {
          if (!api.hasFlag("metKowalk")) {
            api.setFlag("metKowalk");
          }
          api.startDialog("cafeteriaKowalk");
        },
      },
      {
        id: "brustSpot",
        x: 71.2,
        y: 35,
        w: 11,
        h: 29,
        label: "Herr Brust",
        kind: "talk",
        onUse: (api) => {
          if (!api.hasFlag("metBrust")) {
            api.setFlag("metBrust");
          }
          api.startDialog("cafeteriaBrust");
        },
      },
      {
        id: "cafeteriaCounter",
        x: 49.5,
        y: 64,
        w: 45,
        h: 28,
        label: "Ausgabetheke",
        kind: "look",
        onUse: (api) =>
          api.showText([
            "Ein gestempeltes Schild auf dem Tresen:",
            "„AUSGABE NUR MIT BEWOHNER-AUSWEIS ODER GEGENGEZEICHNETER VOLLMACHT.“",
            "Daneben ein zweites Schild, gelber:",
            "„AUSNAHMEN AUF KULANZ — Schicht B / Frau Kowalk.“",
          ]),
      },
      // Quittungsblock — Layard kann sich einen Blanko-Bogen nehmen,
      // sobald er gemerkt hat, dass 4317 ein Transfer-Code ist.
      // Brust und Kowalk sehen geflissentlich weg: Quittungsblöcke
      // gelten als Verbrauchsmaterial.
      {
        id: "cafeteriaQuittungsblock",
        // Auf dem Tresen, rechts neben dem Schild.
        x: 40.5,
        y: 60,
        w: 8.6,
        h: 10,
        label: "Quittungsblock Schicht B",
        kind: "use",
        // Tillas Akte ODER Kowalks Fälschungs-Angebot schickt Layard hierher.
        visible: (api) => api.hasFlag("noticedTransferCode") || api.hasFlag("kowalkOfferedForgery"),
        hiddenWhen: ["tookQuittungBlanko"],
        onUse: (api) => {
          api.setFlag("tookQuittungBlanko");
          api.addItem({
            id: "quittungBlankoB",
            name: "Quittungsbogen Schicht B (blanko)",
            description:
              "Ein dünner, hellblauer Carbon-Quittungsbogen, oben perforiert. Trägt vorgedruckt: »QUITTUNG / SCHICHT __ / KOPIE FÜR E70«. Zwei Felder warten leer: Code und Schicht-Gegenzeichnung.",
          });
          api.showText([
            "Layard zieht einen Bogen vom Quittungsblock ab — der oberste, dünn und hellblau, perforiert. Brust steht zwei Meter weiter und sieht weg. Kowalk auch. Quittungsbögen kosten nichts.",
            "[ Quittungsbogen Schicht B (blanko) eingesteckt. ]",
          ]);
        },
      },
      {
        id: "cafeteriaPneumaticTube",
        x: 8,
        y: 1.9,
        w: 82.5,
        h: 25,
        label: "Pneumatik-Rohrpost",
        kind: (() => "use" as const)(),
        onUse: (api) => {
          // Sobald Layard die gefälschte Quittung schon abgeschickt hat,
          // bringt das Rohr die eingehende Antwort: Tillas Transferbogen.
          if (api.hasFlag("sentForgedQuittung") && !api.hasFlag("receivedTillaTransfer")) {
            api.setFlag("receivedTillaTransfer");
            api.addItem({
              id: "tillaTransfer",
              name: "Transferbogen E70-K → 70-2244",
              description:
                "Eingehende Rohrpost-Hülse, beantwortet eine Quittung 4317-K. Inhalt: ein Transferbogen — Patientin Tilla Kowalk, von E70-K verlegt an Heim Lothenau, neue Bewohnernummer 70-2244. Stempel »ÜBERFÜHRUNG STILL«. Datum 06.11.1997.",
            });
            api.showText([
              "Im Rohr klackt es. Eine Hülse landet im Auffangkorb.",
              "Aufkleber: »EINGANG · QUITTUNG 4317-K · BEANTWORTET«.",
              "Drinnen: ein Transferbogen. Eine Bewohnernummer. Ein Heim.",
              "",
              "Tilla.",
              "[ Transferbogen 70-2244 eingesteckt. ]",
            ]);
            return;
          }
          if (clickCanteenTube(api)) return;
          // Vor der Fälschung: das Overlay öffnet sich nur, wenn Layard
          // wirklich versuchen kann, etwas zu verschicken (Trigger gesetzt).
          // Sonst nur der alte Beobachtungs-Text.
          if (!api.hasFlag("forgedQuittung4317")) {
            api.showText([
              "Messing, blank gewienert. Das Licht oben blinkt rot.",
              "Niemand schaut hin. Vielleicht blinkt es schon eine Weile.",
            ]);
            return;
          }
          api.openPneumaticTube();
        },
      },
      {
        id: "cafeteriaPosters",
        x: 58.3,
        y: 31.5,
        w: 11,
        h: 25.5,
        label: "Hygiene-Aushänge",
        kind: "look",
        onUse: (api) =>
          api.showText([
            "Zwei Aushänge, übereinander getackert.",
            "Oben, neu, von 1996: »Handschuhe bei jeder Ausgabe — ausnahmslos.«",
            "Darunter, von 1991, vergilbt: »Handschuhe nur bei flüssigen Rationen — sonst Geschmacksstörung.«",
            "Beide tragen das gleiche Siegel der Leitstelle.",
          ]),
      },
      {
        id: "back36FromCafeteria",
        x: 5,
        y: 88,
        w: 39,
        h: 12,
        label: "Zurück in den Korridor",
        kind: "exit",
        onUse: (api) => api.goTo("corridor36"),
      },
    ],
  },
  aptMira4601: {
    id: "aptMira4601",
    // Heizungspfad: Mira steht draußen an der Wand, das Bett ist leer.
    background: (api) => (miraIsHome(api.hasFlag) ? aptMira4601Bg : aptMira4601EmptyBg),
    title: "Wohnung 4601 — Mira",
    intro: (api) =>
      strang46Hot(api)
        ? [
            "Die Hitze steht im Zimmer. An der Wand lösen sich die ersten Plakate und rollen sich ein. Das Terminal summt lauter als sonst, blutrot, mitten auf dem Schreibtisch.",
            miraIsHome(api.hasFlag)
              ? "Mira hat die Ärmel hochgekrempelt und sagt nichts dazu."
              : "Mira steht draußen im Korridor und wartet, dass es kühler wird.",
          ].join(" ")
        : "Eng. Ein Bett, ein Schreibtisch, an der Wand mehr Plakate als Tapete. Auf dem Tisch summt ein offenes Terminal in blutrotem Phosphorglühen. Ein Kabel verschwindet hinter der Wand Richtung Etagendrucker.",
    hotspots: [
      {
        id: "miraInRoom",
        x: 18.5,
        y: 36.7,
        w: 16.5,
        h: 45,
        label: "Mira",
        kind: "talk",
        // Heizungspfad: Mira steht im Korridor, nicht in der Wohnung.
        visible: (api) => miraIsHome(api.hasFlag),
        onUse: (api) => startMiraEncounter(api, { atHome: true }),
      },
      {
        id: "miraTerminal",
        x: 65.1,
        y: 43,
        w: 16.5,
        h: 30,
        label: "Miras Terminal (FuckTheSystemOS)",
        kind: "use",
        onUse: (api) => {
          if (!api.hasFlag("miraTerminalUnlocked") && api.hasFlag("miraFlatOpen")) {
            // Heizungspfad: Mira steht im Korridor, die Tür ist angelehnt.
            if (miraIsHome(api.hasFlag)) {
              // Sie weiß Bescheid (Aussprache in Akt I) oder sitzt selbst davor.
              if (!api.hasFlag("miraConfrontedTrespass")) {
                // Am nächsten Tag steht die Aussprache noch aus.
                startMiraEncounter(api, { atHome: true });
                return;
              }
              api.showText(
                miraLiedTo(api.hasFlag)
                  ? ["Mira dreht sich zur Wand und liest weiter.", "„Bitte. Da sitzt ja niemand.“"]
                  : ["„Mach“, sagt Mira. „Du weißt ja, wie er angeht.“ Sie bleibt daneben sitzen."],
                () => api.openTerminal({ mira: true }),
              );
              return;
            }
            const open = () => api.openTerminal({ mira: true });
            if (api.hasFlag("miraTerminalTrespass")) return open();
            api.setFlag("miraTerminalTrespass");
            api.showText(
              [
                "Der Login-Prompt blinkt. Niemand hat Layard hierher gebeten.",
                "Er setzt sich trotzdem. Die Sitzung läuft noch, sie ist nur kurz raus, weil ihre Wohnung glüht.",
                "[ Layard benutzt Miras Maschine ohne Erlaubnis. ]",
              ],
              open,
            );
            return;
          }
          if (!api.hasFlag("miraTerminalUnlocked")) {
            api.startDialog("miraDoorBlock");
            return;
          }
          api.openTerminal({ mira: true });
        },
      },
      {
        id: "miraPosterResonanz",
        x: 22.9,
        y: 15.1,
        w: 50.3,
        h: 24,
        label: "Plakat „RESONANZHYGIENE“",
        kind: "look",
        onUse: (api) =>
          api.showText([
            "Stenciled, schwarz, schief geklebt. Ein Wort quer über die Wand.",
            "Darunter, klein: »Pausen sind Teil der Behandlung.«",
            "Und ganz unten: Z.K.S.",
          ]),
      },
      {
        id: "miraPosterStille",
        x: 38.8,
        y: 37.8,
        w: 10.5,
        h: 14,
        label: "Zettel „TAG DER STILLE — bald.“",
        kind: "look",
        onUse: (api) =>
          api.showText([
            "Mit roter Kreide übermalt: »bald.« Darunter, kleiner:",
            "»eine etage. eine stunde. wir merken, dass wir nicht sterben.«",
          ]),
      },
      {
        id: "miraPortraits",
        x: 0,
        y: 18.1,
        w: 17,
        h: 38,
        label: "Korkbrett mit Porträts",
        kind: "look",
        onUse: (api) =>
          api.showText([
            "Vier kopierte Bewohnerporträts, mit rotem Faden verbunden.",
            "Mira hat daneben mit Bleistift kleine Notizen geschrieben:",
            "»hört zu / schreibt mit / hat einen anker / weiß alles, sagt nichts«.",
          ]),
      },
      {
        id: "miraBed",
        x: 3.7,
        y: 77.4,
        w: 37.4,
        h: 18.3,
        label: "Bett",
        kind: "look",
        onUse: (api) =>
          api.showText([
            "Zerwühlte Decke. Halb aufgeschlagen ein Schulbuch:",
            "»Sektor-Geographie · Klasse 10«. Am Rand mit Kuli:",
            "»E54, E72, E81 — Brieffreunde. nicht namen. nie namen.«",
          ]),
      },
      {
        id: "miraVent",
        x: 79.5,
        y: 3,
        w: 13,
        h: 28,
        label: "Verklebter Lüftungsschlitz",
        kind: "look",
        onUse: (api) =>
          api.showText([
            "Die Lüftung surrt leise und wackelt sanft – etwas weniger als es ohne das Paketband würde.",
          ]),
      },
      {
        id: "aptMiraBack",
        x: 41.7,
        y: 82.2,
        w: 58.3,
        h: 17.8,
        label: "Zurück in den Korridor",
        kind: "exit",
        onUse: (api) => api.goTo("corridor46"),
      },
    ],
  },
};
