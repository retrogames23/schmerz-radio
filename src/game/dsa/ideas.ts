/**
 * Eigene Ideen im Kampf: Der Spieler schreibt, was er vorhat. Tjark (oder,
 * wenn er nicht erreichbar ist, die Wortliste unten) wählt dafür eine Probe
 * und genau eine der festen Wirkungen. Zahlen kommen nie vom Meister.
 */
import type { PropId, GroundId } from "./battleSetup";
import { snapModifier, splitCheck } from "./difficulty";
import { checkIn, resolveCheckTarget, type MasterCheck } from "./llmAdventure";
import { battleText } from "./battleText";
import type { DsaLang } from "./names";

export const IDEA_EFFECTS = {
  blenden: { range: 3, goal: "foe", result: "Dein Ziel sieht nichts und kann eine Runde nicht angreifen." },
  umwerfen: { range: 1, goal: "foe", result: "Dein Ziel liegt am Boden: eine Runde kein Angriff, kaum Abwehr." },
  stossen: { range: 1, goal: "foe", result: "Dein Ziel wird weggestoßen und verletzt sich, erst recht an einem Hindernis." },
  schaden: { range: 3, goal: "foe", result: "Dein Ziel wird getroffen: 4 bis 14 Schaden, Rüstung hält etwas ab." },
  einschuechtern: { range: 9, goal: "foe", result: "Dein Ziel greift zwei Runden schlechter an. Ein angeschlagener Feigling flieht." },
  ablenken: { range: 9, goal: "foe", result: "Dein Ziel wehrt bis zum Ende der nächsten Runde viel schlechter ab." },
  verteidigen: { range: 0, goal: "self", result: "Du gehst in Deckung, Gefährten neben dir wehren besser ab." },
  versorgen: { range: 1, goal: "friend", result: "Der am schwersten Verletzte bekommt Leben zurück, eine Wunde schließt sich." },
} as const satisfies Record<string, { range: number; goal: "foe" | "self" | "friend"; result: string }>;

export type IdeaEffect = keyof typeof IDEA_EFFECTS;
export const isIdeaEffect = (x: unknown): x is IdeaEffect => typeof x === "string" && Object.hasOwn(IDEA_EFFECTS, x);

export interface Idea {
  effect: IdeaEffect;
  check: MasterCheck;
  /** Was der Held versucht, ein Satz. */
  text: string;
  win: string;
  lose: string;
}
export type IdeaAnswer = Idea | { refused: string };

export const MAX_IDEA = 160;

const FALLBACK: Record<IdeaEffect, string> = {
  blenden: "FF",
  umwerfen: "Athletik / Akrobatik",
  stossen: "KK",
  schaden: "KK",
  einschuechtern: "MU",
  ablenken: "Überreden",
  verteidigen: "GE",
  versorgen: "Heilkunde: Wunden",
};

/** Reihenfolge zählt: das Eindeutigere zuerst. */
const WORDS: [IdeaEffect, RegExp, string?][] = [
  ["versorgen", /verb(i|a)nd|verarzt|versorg|blutung|wunde|heil/],
  ["blenden", /blend|auge|gesicht|sand |staub|asche|schnee|schlamm|erde|mehl/],
  ["schaden", /kronleuchter|balken|kippe .* auf|anz(ü|u)nd|feuer|fackel|(schleuder|werf|wirf|schmeiß)/],
  ["umwerfen", /bein|f(ü|u)(ß|ss)|stolper|zu boden|umwerf|umrei|teppich|roll|zu fall|seil/],
  ["stossen", /sto(ß|ss)|schubs|r(e|a)mm|dr(ä|a)ng|wegsto|tret|tritt/],
  ["ablenken", /musik|sing|lied|fl(ö|o)te/, "Musizieren"],
  ["einschuechtern", /br(ü|u)ll|droh|einsch(ü|u)cht|angst|erschreck|schrei|ergib|mut verl/],
  ["verteidigen", /deckung|schild|tisch|verschanz|sch(ü|u)tze|barrikad|verteidig/],
  ["ablenken", /ablenk|t(ä|a)usch|rede|frag|zeig|hinter dir|beleidig|spott|trick/],
];

const ENGLISH_WORDS: typeof WORDS = [
  ["versorgen", /bandage|dress .*wound|bleeding|patch .*up|tend|heal/],
  ["blenden", /blind|\beyes?\b|\bface\b|\bsand\b|\bdust\b|\bash(es)?\b|\bsnow\b|\bmud\b|\bdirt\b|\bearth\b|\bflour\b/],
  ["schaden", /chandelier|\bbeam\b|tip .* (on|over|onto)|set .*(fire|alight)|\bfire\b|\btorch\b|\b(hurl|throw|fling|toss)/],
  ["umwerfen", /\btrip|\blegs?\b|\bfeet\b|stumble|knock .*(down|over)|\brug\b|carpet|\broll\b|\brope\b/],
  ["stossen", /\bpush|\bshove|\bram\b|\bkick|\bbarge/],
  ["ablenken", /music|\bsing\b|\bsong\b|\bflute\b/, "Musizieren"],
  ["einschuechtern", /\broar|\bshout|\byell|\bscream|threat|intimidat|\bfear|frighten|\bscare|surrender|lose heart|loses? (his|her|their|its) nerve/],
  ["verteidigen", /\bcover\b|\bshield\b|\btable\b|barricade|protect|defend/],
  ["ablenken", /distract|deceive|\btalk|\bask\b|\bpoint|behind you|insult|mock|taunt|\btrick/],
];

const checkFrom = (raw: string, lang: DsaLang): MasterCheck | null => {
  const c = splitCheck(raw);
  const r = resolveCheckTarget(c.name, c.modifier);
  return r && !r.flawId ? checkIn(r, lang) : null;
};

/** Regelfester Ersatz, wenn Tjark nicht antwortet. */
export function guessIdea(text: string, lang: DsaLang = "de"): Idea {
  const t = ` ${text.toLowerCase()} `;
  const hit = (lang === "en" ? [...ENGLISH_WORDS, ...WORDS] : WORDS).find(([, re]) => re.test(t));
  const effect = hit?.[0] ?? "ablenken";
  return { effect, check: checkFrom(hit?.[2] ?? FALLBACK[effect], lang)!, text: text.trim(), ...battleText(lang).ideas[effect] };
}

/** Prüft die Antwort des Modells. Unbrauchbares ersetzt die Wortliste. */
export function readIdea(raw: unknown, asked: string, clean: (v: unknown, max: number) => string, lang: DsaLang = "de"): IdeaAnswer {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  if (r.moeglich === false) return { refused: clean(r.grund, 160) || battleText(lang).refused };
  const base = guessIdea(asked, lang);
  if (!isIdeaEffect(r.wirkung)) return base;
  const f = battleText(lang).ideas[r.wirkung];
  const probe = typeof r.probe === "string" ? checkFrom(clean(r.probe, 60), lang) : null;
  const check = probe ?? checkFrom(FALLBACK[r.wirkung], lang)!;
  const level = typeof r.stufe === "string" ? splitCheck(`KK | ${r.stufe}`).modifier : check.modifier;
  return {
    effect: r.wirkung,
    check: { ...check, modifier: snapModifier(level), stake: undefined },
    text: clean(r.versuch, 160) || base.text,
    win: clean(r.gelingt, 160) || f.win,
    lose: clean(r.misslingt, 160) || f.lose,
  };
}

/** Nur bekannte Felder, Freitext entschärft: So geht die Antwort des Modells an den Client. */
export function cleanIdea(raw: unknown, clean: (v: unknown, max: number) => string) {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    moeglich: r.moeglich !== false,
    grund: clean(r.grund, 160), wirkung: clean(r.wirkung, 20), probe: clean(r.probe, 60), stufe: clean(r.stufe, 20),
    versuch: clean(r.versuch, 160), gelingt: clean(r.gelingt, 160), misslingt: clean(r.misslingt, 160),
  };
}

const LOOSE: Record<GroundId, string> = { wald: "Erde", stein: "Staub", holz: "Asche", schnee: "Schnee", sumpf: "Schlamm", sand: "Sand" };

const LOOSE_EN: Record<GroundId, string> = { wald: "dirt", stein: "dust", holz: "ash", schnee: "snow", sumpf: "mud", sand: "sand" };

/** Drei passende Vorschläge zum Antippen. */
export function ideaHints(place: { ground: GroundId; props: PropId[] }, hurtFriend: string | null, lang: DsaLang = "de"): string[] {
  if (lang === "en") {
    return [
      `I throw ${LOOSE_EN[place.ground]} in my opponent’s eyes`,
      place.ground === "holz" ? "I tip a table over and take cover behind it"
        : place.props.includes("fass") ? "I roll a barrel at my opponent’s feet"
        : "I trip my opponent up",
      hurtFriend ? `I bandage ${hurtFriend}` : "I roar at my opponent to make them lose heart",
    ];
  }
  const thing = place.ground === "holz" ? "Ich kippe einen Tisch um und nehme dahinter Deckung"
    : place.props.includes("fass") ? "Ich rolle dem Gegner ein Fass vor die Füße"
    : "Ich stelle dem Gegner ein Bein";
  return [
    `Ich werfe dem Gegner ${LOOSE[place.ground]} in die Augen`,
    thing,
    hurtFriend ? `Ich verbinde ${hurtFriend}` : "Ich brülle den Gegner an, damit er den Mut verliert",
  ];
}
