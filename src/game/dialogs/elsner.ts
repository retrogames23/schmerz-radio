import type { DialogChoice, DialogLine, DialogTree, GameApi } from "../types";

/**
 * Konrad Elsner, Sektor 14 — der Erfinder des Schmerz-Radios.
 * Nur telefonisch, nur in Akt II, nur mit der Nummer aus Hannes
 * Plattenhülle (`hanneInventor`).
 *
 * Kleines Gesprächsrätsel: Hanne rät, nicht als Beamter anzurufen. Wer es
 * trotzdem tut, wird aufgelegt und darf es sofort wieder versuchen.
 *
 * Elsner weiß nichts von einer Gruppe, nennt keinen Verdacht und hat keine
 * Theorie zur Wirkung. Dass die Schachteln verteilt werden, hört er hier
 * zum ersten Mal.
 */

const HUB = "hub";

/** Welches Gespräch beginnt, wenn Layard die Nummer wählt? */
export function elsnerCallId(api: GameApi): string {
  if (api.hasFlag("elsnerReached")) return "elsnerCallBack";
  return api.hasFlag("elsnerHungUp") ? "elsnerCallRetry" : "elsnerCall";
}

const openings: DialogChoice[] = [
  { text: "Worag, Abteilung Informationsbeschaffung. Es geht um einen Rechercheauftrag.", next: "off1" },
  { text: "Spreche ich mit dem Erfinder des Schmerz-Radios?", next: "inv1" },
  {
    text: "Ich habe etwas gehört. Auf 104,6.",
    next: "r1",
    action: (a) => a.setFlag("elsnerReached"),
  },
  { text: "[ Einhängen ]", endsDialog: true },
];

function hubChoices(api: GameApi): DialogChoice[] {
  const out: DialogChoice[] = [];
  const told = api.hasFlag("elsnerOrderTold");
  if (!told) out.push({ text: "Wie viele von Ihren Geräten gibt es?", next: "n1" });
  if (told && api.hasFlag("ralfToldDelivery") && !api.hasFlag("elsnerToldRamp"))
    out.push({
      text: "Ein Lieferwagen ohne Aufschrift, nachts. Kartons, alle gleich groß.",
      next: "ramp1",
      action: (a) => a.setFlag("elsnerToldRamp"),
    });
  if (
    told &&
    (api.hasFlag("sawGiveawayRadio") || api.hasFlag("askedKrollFundsache")) &&
    !api.hasFlag("elsnerToldGift")
  )
    out.push({
      text: "Jemand verschenkt Ihre Geräte.",
      next: "gift1",
      action: (a) => a.setFlag("elsnerToldGift"),
    });
  if (told && !api.hasFlag("elsnerAskedCollapse"))
    out.push({
      text: "Bei uns brechen Leute zusammen.",
      next: "z1",
      action: (a) => a.setFlag("elsnerAskedCollapse"),
    });
  if (!api.hasFlag("elsnerAskedEffect"))
    out.push({
      text: "Was macht das Gerät mit den Leuten?",
      next: "w1",
      action: (a) => a.setFlag("elsnerAskedEffect"),
    });
  if (!api.hasFlag("elsnerAskedRange"))
    out.push({
      text: "Wie weit reicht so ein Gerät?",
      next: api.hasFlag("walterBearing") ? "v1Walter" : "v1",
      action: (a) => a.setFlag("elsnerAskedRange"),
    });
  out.push(
    told
      ? {
          text: "Danke, Herr Elsner. Das war alles.",
          next: "bye1",
          action: (a) => a.setFlag("elsnerCalled"),
        }
      : { text: "Ich rufe noch einmal an.", endsDialog: true },
  );
  return out;
}

const hub = (text: string): DialogLine => ({
  id: HUB,
  speaker: "ELSNER",
  text,
  choicesFn: hubChoices,
});

const say = (
  id: string,
  speaker: DialogLine["speaker"],
  text: string,
  next?: string,
  subtext?: string,
): DialogLine => ({ id, speaker, text, subtext, ...(next ? { next } : { end: true }) });

const byId = (lines: DialogLine[]): Record<string, DialogLine> =>
  Object.fromEntries(lines.map((l) => [l.id, l]));

/** Alles nach dem Abheben — in allen drei Gesprächen gleich. */
const body: DialogLine[] = [
  // Falsche Türen
  say("off1", "ELSNER", "Dann recherchieren Sie mal, wie man auflegt.", "off2"),
  say("off2", "SYSTEM", "Es klickt. Er macht es vor. Hanne hat es gesagt: nicht als Beamter."),
  say("inv1", "ELSNER", "Den gibt es nicht. Hier wohnt einer, der früher gelötet hat, und der ist gerade nicht da.", "inv2"),
  say("inv2", "SYSTEM", "Es klickt. Hanne hat es gesagt: wie jemand, der etwas gehört hat."),

  // Richtige Tür
  say("r1", "ELSNER", "Auf 104,6. — Dann haben Sie eins von meinen. Von wem haben Sie die Nummer?", "r2"),
  say("r2", "LAYARD", "Von einer Plattenhülle. „Bringing It All Back Home“.", "r3"),
  say("r3", "ELSNER", "Hanne. Wirft sie immer noch nichts weg?", "r4"),
  say("r4", "LAYARD", "Sie lässt einen suchen.", "r5"),
  say("r5", "ELSNER", "Das ist sie. — Also gut. Fragen Sie.", HUB, "Am anderen Ende rückt jemand einen Stuhl heran."),

  // Die Bestellung
  say("n1", "ELSNER", "Gelötet habe ich in zehn Jahren dreißig, vierzig Stück. Für Bastler. Und für Leute, denen ein Bein fehlt und trotzdem weh tut.", "n2"),
  say("n2", "LAYARD", "Mehr gibt es nicht?", "n3"),
  say("n3", "ELSNER", "Doch. Die Vertriebsfirma ist pleitegegangen, bevor sie die große Serie losgeworden ist. Seitdem stehen die Kisten bei mir im Schuppen. Fertige Geräte, Bausätze, alle gleich, alle fest auf 104,6. Zwölf Jahre fragt keiner danach.", "n4"),
  say("n4", "ELSNER", "Und Anfang September kommt ein Brief. Hundertzwanzig Stück. Kein Name.", "n5"),
  say("n5", "LAYARD", "Hundertzwanzig. Und bezahlt?", "n6"),
  say("n6", "ELSNER", "Mit einem Bankscheck. Gedeckt, ich habe nachfragen lassen. Unterschrieben hat die Bank, nicht der Kunde. Das macht man, wenn man höflich sein und trotzdem nicht genannt werden will.", "n7"),
  say("n7", "LAYARD", "Wohin sind sie gegangen?", "n8"),
  {
    id: "n8",
    speaker: "ELSNER",
    text: "Ein Fahrer hat sie abgeholt. Auf dem Frachtzettel steht: Laderampe, Sektor 28. Kein Gebäude, kein Empfänger.",
    choices: [
      {
        text: "Das hat Sie nicht gewundert?",
        next: "n9",
        action: (a) => a.setFlag("elsnerOrderTold"),
      },
    ],
  },
  say("n9", "ELSNER", "Doch. Zwei Tage lang. Dann habe ich den leeren Schuppen angesehen und mich gefreut.", HUB, "Er freut sich nicht mehr. Man hört es am Atem."),

  // Verknüpfung mit den Funden in E67/E71
  say("ramp1", "ELSNER", "Schuhkartons, ja. Die habe ich selbst gepackt. — Sie sind dabei gewesen?", "ramp2"),
  say("ramp2", "LAYARD", "Nein. Jemand hat am Fenster gestanden. Zwei Leute laden aus. Einer raucht, die andere zählt.", "ramp3"),
  say("ramp3", "ELSNER", "Dann ist wenigstens einer von denen ordentlich.", HUB),
  say("gift1", "ELSNER", "Verschenkt? An wen denn?", "gift2"),
  say("gift2", "LAYARD", "An jeden, der zugreift. Es hängt ein Zettel daran: „Für schlaflose Nächte.“", "gift3"),
  say("gift3", "ELSNER", "Für schlaflose Nächte. — Wer das schreibt, meint es gut. Das macht mir mehr Sorgen, als wenn er es schlecht meinen würde.", HUB),

  // Die Zusammenbrüche
  say("z1", "ELSNER", "Vom Zuhören?", "z2"),
  say("z2", "LAYARD", "Das weiß niemand. Es gibt einen Vordruck dafür.", "z3"),
  say("z3", "ELSNER", "Bei mir ist nie jemand umgefallen. Meine Leute haben aber auch gewusst, was sie da einschalten. Man hört leise, eine halbe Stunde, dann macht man aus und isst etwas.", "z4"),
  say("z4", "ELSNER", "Einen Zettel dazu habe ich in den ersten Karton gelegt. Einen Zettel. Für hundertzwanzig Stück.", "z5"),
  say("z5", "SYSTEM", "Eine Weile ist nur die Leitung zu hören. Sektor 14 ist weit weg und schweigt trotzdem deutlich.", HUB),

  // Wirkung
  say("w1", "ELSNER", "Es macht Ton. Tiefe Pulse, Pausen, alles knapp neben dem Atem. Den meisten ist es egal. Ein paar Leuten fährt es in den Körper.", "w2"),
  say("w2", "LAYARD", "Und warum?", "w3"),
  say("w3", "ELSNER", "Da fragen Sie den Falschen. Ich habe so lange am Knopf gedreht, bis es mir weh getan hat, und dann habe ich aufgehört zu drehen. — Woher haben Sie Ihres?", "w4"),
  say("w4", "LAYARD", "Vom Dachboden meiner Mutter.", "w5"),
  say("w5", "ELSNER", "Dann ist es eins von den frühen. Drehen Sie es nicht zu weit auf.", "w6"),
  say("w6", "SYSTEM", "Layard sagt nichts. Er kennt bei diesem Regler nur eine Stellung.", HUB),

  // Reichweite
  say("v1", "ELSNER", "Ein paar hundert Meter, wenn das Haus mitspielt. Ein Treppenhaus, ein Hof. Weiter soll es nie reichen. Und hören kann es nur, wer eins von meinen hat. Ein Küchenradio bleibt da stumm.", HUB),
  say("v1Walter", "LAYARD", "Hier misst einer einen Träger auf 104,6. Verstärkt. Elf Tage lang derselbe Pegel.", "v2Walter"),
  say("v2Walter", "ELSNER", "Das kann keins von meinen. Die reichen ein paar hundert Meter und werden dabei warm. Da hängt eine Endstufe dran, und eine Antenne, die jemand ordentlich montiert hat.", "v3Walter"),
  say("v3Walter", "ELSNER", "Das ist kein Bastler am Küchentisch. Das ist einer vom Fach.", HUB),

  // Abschied
  say("bye1", "ELSNER", "Wenn Sie den finden, der bestellt hat: Fragen Sie ihn, wofür. Ich habe es nicht getan.", "bye2"),
  say("bye2", "ELSNER", "Und grüßen Sie Hanne. Die Platte gehört mir.", "bye3"),
  say("bye3", "SYSTEM", "Layard hängt ein. Hundertzwanzig Geräte, ein Bankscheck, eine Laderampe in Sektor 28. Er schreibt es auf und weiß noch nicht, unter welches Aktenzeichen."),
];

export const elsnerDialogs: Record<string, DialogTree> = {
  elsnerCall: {
    id: "elsnerCall",
    start: "e1",
    lines: byId([
      say("e1", "SYSTEM", "Layard wählt 014, dann 30 72 19. Es läutet neunmal. Beim zehnten Mal hebt jemand ab und sagt erst einmal nichts.", "e2"),
      { id: "e2", speaker: "ELSNER", text: "Weihnachten ist erst in sieben Wochen.", choices: openings },
      ...body,
      hub("Und sonst?"),
    ]),
    // Wer hier ohne Durchkommen endet, hört beim nächsten Mal keinen Gruß mehr.
    onEnd: (api) => {
      if (!api.hasFlag("elsnerReached")) api.setFlag("elsnerHungUp");
    },
  },
  elsnerCallRetry: {
    id: "elsnerCallRetry",
    start: "e1",
    lines: byId([
      say("e1", "SYSTEM", "Layard wählt noch einmal. Diesmal läutet es nur zweimal.", "e2"),
      { id: "e2", speaker: "ELSNER", text: "Sie schon wieder. Einen Satz haben Sie.", choices: openings },
      ...body,
      hub("Und sonst?"),
    ]),
  },
  elsnerCallBack: {
    id: "elsnerCallBack",
    start: "cb1",
    lines: byId([
      say("cb1", "ELSNER", "Elsner. — Ach, Sie. Sie haben etwas vergessen.", HUB),
      ...body,
      hub("Und sonst?"),
    ]),
  },
};
