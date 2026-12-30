/**
 * Rundenkampf auf dem Kampffeld.
 *
 * Reine Regel-Logik ohne Oberfläche: Felder, Bewegung, Angriffe, Gegner- und
 * Gefährten-Entscheidungen. Jede Funktion verändert den Zustand und liefert
 * die Ereignisse, die die Oberfläche nacheinander abspielt. Der Zustand nach
 * jedem Ereignis hängt als `view` daran.
 */
import { castCombatSpell, type CombatEvent, type Combatant, type WoundedCombatant } from "./combat";
import { ATTR_LABEL, type Attr } from "./dice";
import { SPELLS } from "./rules/spells";
import { TALENTS } from "./rules/talents";
import { rollThreeD20Probe } from "./rules/probe";
import { checkChance } from "./checkLine";
import { fairCheck, NEAR_MISS, snapModifier } from "./difficulty";
import { flawById, flawValue, type FlawId, type FlawValues } from "./flaws";
import { IDEA_EFFECTS, type Idea, type IdeaEffect } from "./ideas";
import type { MasterCheck } from "./llmAdventure";

export const FIELD_W = 7;
export const FIELD_H = 6;
export const STEPS = 3;

export interface Cell { x: number; y: number }
export type Strike = "angriff" | "wucht" | "finte";
export type GroupOrder = "frei" | "fokus" | "schutz";

/** Regelwerte der drei Angriffe. `pa` wirkt auf die Abwehr des Ziels. */
export const STRIKES: Record<Strike, { at: number; tp: number; pa: number }> = {
  angriff: { at: 0, tp: 0, pa: 0 },
  wucht: { at: -4, tp: 4, pa: 0 },
  finte: { at: -4, tp: 0, pa: -6 },
};
export const GUARD_PA = 5;
/** Nach einem Wuchtschlag steht man bis zum nächsten Zug offen da. */
const OPEN_PA = -4;
const COVER = -4;
const BACK_AT = 3;
const BACK_PA = -4;
const CROWDED = -3;
const LEADER_AT = 1;
const NEXT_PARRY = -3;
/** Auf dem Kampffeld trifft jeder leichter: Fehlschläge sollen selten sein. */
const EASE_AT = 3;
export const MAX_WOUNDS = 3;
/** Ein einzelner Treffer ab diesem Schaden reißt eine Wunde. Jede kostet 1 Angriff und 1 Abwehr. */
export const woundAt = (leMax: number) => Math.max(6, Math.ceil(leMax / 5));

export interface BattleUnit extends WoundedCombatant {
  x: number;
  y: number;
  /** Blickrichtung. */
  fx: number;
  fy: number;
  ranged: boolean;
  figure: string;
  leader?: boolean;
  coward?: boolean;
  /** Steht allein gegen eine Gruppe und handelt zweimal je Runde. */
  twice?: boolean;
  guard: boolean;
  open: boolean;
  moved: boolean;
  acted: boolean;
  /** Gelegenheitshieb diese Runde schon verbraucht. */
  reacted: boolean;
  /** Abwehren in dieser Runde: Jede weitere wird schwerer. */
  parries: number;
  potions: number;
  /** Diesen Zauber wirkt die Figur gleich in ihrem ersten Zug (Wunsch des Spielers). */
  firstSpell?: string;
  /** Talentwerte für eigene Ideen im Kampf. */
  talents?: Record<string, number>;
  /** Schwäche, die dieser Kampf von Anfang an reizt. */
  fear?: FlawId;
  /** Jähzorn: Eine frische Wunde kann ihn auslösen. */
  hotHead?: boolean;
  flawValues?: FlawValues;
}

export type BattleEventKind =
  | "round" | "move" | "strike" | "shot" | "miss" | "parry" | "hit" | "fall"
  | "flee" | "guard" | "potion" | "spell" | "spell-fail" | "effect" | "end"
  | "wound" | "mood" | "idea" | "idea-win" | "idea-fail";

export interface UnitView {
  id: string; x: number; y: number; fx: number; fy: number;
  le: number; ae?: number; out: boolean; guard: boolean; effect?: string; rs: number; wounds: number;
}

export interface BattleEvent {
  kind: BattleEventKind;
  text: string;
  actorId?: string;
  targetId?: string;
  path?: Cell[];
  amount?: number;
  crit?: boolean;
  dice?: string;
  view: UnitView[];
}

export interface BattleState {
  units: BattleUnit[];
  rocks: Cell[];
  round: number;
  order: string[];
  turn: number;
  phase: "ongoing" | "victory" | "defeat" | "aborted";
  focusId: string | null;
  groupOrder: GroupOrder;
  rng: () => number;
  /** Wie oft eine Wirkung schon versucht wurde: Derselbe Trick wird schwerer. */
  tricks: Partial<Record<IdeaEffect, number>>;
  /** Geglückte Ideen, für den Meister. */
  deeds: string[];
}

const die = (s: BattleState, n: number) => Math.floor(s.rng() * n) + 1;
export const inPlay = (u: BattleUnit) => u.le > 0 && !u.outOfFight;
export const dist = (a: Cell, b: Cell) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
const inside = (c: Cell) => c.x >= 0 && c.y >= 0 && c.x < FIELD_W && c.y < FIELD_H;
const isRock = (s: BattleState, c: Cell) => s.rocks.some((r) => same(r, c));
export const unitAt = (s: BattleState, c: Cell) => s.units.find((u) => inPlay(u) && same(u, c)) ?? null;
export const unit = (s: BattleState, id: string | null | undefined) => s.units.find((u) => u.id === id) ?? null;
export const active = (s: BattleState) => unit(s, s.order[s.turn]);
export const enemiesOf = (s: BattleState, u: BattleUnit) => s.units.filter((o) => o.side !== u.side && inPlay(o));
const short = (u: BattleUnit) => u.name.replace(/\s*\(.*\)$/, "");
/** „der Schütze“ → „den Schützen“ */
const bend = (u: BattleUnit) => short(u).replace(/^der (\S*e)$/, "der $1n");
const acc = (u: BattleUnit) => bend(u).replace(/^der /, "den ");
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function view(s: BattleState): UnitView[] {
  return s.units.map((u) => ({
    id: u.id, x: u.x, y: u.y, fx: u.fx, fy: u.fy, le: u.le, ae: u.ae, rs: u.rs, wounds: u.wounds,
    out: !inPlay(u), guard: u.guard, effect: (u.effectRoundsLeft ?? 0) > 0 ? u.effectLabel : undefined,
  }));
}

export function placeUnit(
  c: Combatant,
  at: Cell,
  extra: Partial<Pick<BattleUnit, "ranged" | "figure" | "leader" | "coward" | "potions" | "firstSpell" | "twice" | "wounds" | "talents" | "fear" | "hotHead" | "flawValues">> = {},
): BattleUnit {
  return {
    ...c, wounds: 0, x: at.x, y: at.y, fx: c.side === "hero" ? 1 : -1, fy: 0,
    ranged: false, figure: c.id, guard: false, open: false, moved: false, acted: false,
    reacted: false, parries: 0, potions: 0, ...extra,
  };
}

export function createBattle(units: BattleUnit[], rocks: Cell[], rng: () => number = Math.random): BattleState {
  return { units, rocks, round: 0, order: [], turn: -1, phase: "ongoing", focusId: null, groupOrder: "frei", rng, tricks: {}, deeds: [] };
}

// ── Felder ───────────────────────────────────────────────────────

function neighbours(c: Cell): Cell[] {
  const out: Cell[] = [];
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++)
      if ((dx || dy) && inside({ x: c.x + dx, y: c.y + dy })) out.push({ x: c.x + dx, y: c.y + dy });
  return out;
}

/** Zwischen zwei Hindernissen hindurch geht es nicht schräg. */
function cornerFree(s: BattleState, a: Cell, b: Cell): boolean {
  if (a.x === b.x || a.y === b.y) return true;
  return !(isRock(s, { x: a.x, y: b.y }) && isRock(s, { x: b.x, y: a.y }));
}

/** Schrittweiten ab `from`. `free` entscheidet, welche Felder begehbar sind. */
function flood(s: BattleState, from: Cell, free: (c: Cell) => boolean, limit = 99): Map<string, { cell: Cell; steps: number; prev: string | null }> {
  const key = (c: Cell) => `${c.x},${c.y}`;
  const seen = new Map([[key(from), { cell: from, steps: 0, prev: null as string | null }]]);
  const queue: Cell[] = [from];
  while (queue.length) {
    const c = queue.shift()!;
    const here = seen.get(key(c))!;
    if (here.steps >= limit) continue;
    // Gerade Schritte zuerst: Der Weg sieht dann natürlicher aus.
    const next = neighbours(c).sort((a, b) => Math.abs(a.x - c.x) + Math.abs(a.y - c.y) - Math.abs(b.x - c.x) - Math.abs(b.y - c.y));
    for (const n of next) {
      if (seen.has(key(n)) || !free(n) || !cornerFree(s, c, n)) continue;
      seen.set(key(n), { cell: n, steps: here.steps + 1, prev: key(c) });
      queue.push(n);
    }
  }
  return seen;
}

/** Gegner, die beim Weggehen von `u` nach `to` zuschlagen dürfen. */
export function freeHits(s: BattleState, u: BattleUnit, to: Cell): BattleUnit[] {
  return enemiesOf(s, u).filter((e) => dist(e, u) === 1 && dist(e, to) > 1 && !e.ranged && !e.reacted && !e.noAttack);
}

export interface Reach { cell: Cell; path: Cell[]; risk: number }

export function reachable(s: BattleState, u: BattleUnit): Reach[] {
  if (u.moved || u.noAttack) return [];
  const map = flood(s, { x: u.x, y: u.y }, (c) => !isRock(s, c) && !unitAt(s, c), STEPS);
  const out: Reach[] = [];
  for (const { cell, steps } of map.values()) {
    if (steps === 0) continue;
    const path: Cell[] = [];
    let k: string | null = `${cell.x},${cell.y}`;
    while (k) {
      const n: { cell: Cell; prev: string | null } = map.get(k)!;
      if (n.prev) path.unshift(n.cell);
      k = n.prev;
    }
    out.push({ cell, path, risk: freeHits(s, u, cell).length });
  }
  return out;
}

/** Hindernisse auf der Schusslinie. Direkt vor dem Ziel = Deckung, sonst verdeckt. */
export function lineOfFire(s: BattleState, a: Cell, b: Cell): "frei" | "deckung" | "verdeckt" {
  const n = dist(a, b) * 4;
  let cover = false;
  for (let i = 1; i < n; i++) {
    const c = { x: Math.round(a.x + ((b.x - a.x) * i) / n), y: Math.round(a.y + ((b.y - a.y) * i) / n) };
    if (same(c, a) || same(c, b) || !isRock(s, c)) continue;
    if (dist(c, b) === 1) cover = true;
    // Am eigenen Felsen schießt man vorbei.
    else if (dist(c, a) > 1) return "verdeckt";
  }
  return cover ? "deckung" : "frei";
}

// ── Angriff ──────────────────────────────────────────────────────

export interface Odds {
  at: number;
  pa: number;
  /** Aussicht, dass der Angriff wirklich Schaden macht. */
  chance: number;
  avg: number;
  shot: boolean;
  notes: string[];
}

export function odds(s: BattleState, a: BattleUnit, t: BattleUnit, strike: Strike, from: Cell = a): Odds | null {
  const d = dist(from, t);
  const shot = a.ranged && d > 1;
  if (d > 1 && !a.ranged) return null;
  if (shot && strike === "finte") return null;
  const los = shot ? lineOfFire(s, from, t) : "frei";
  if (los === "verdeckt") return null;
  const k = STRIKES[strike];
  const notes: string[] = [];
  let at = a.at + EASE_AT + k.at + (a.atMod ?? 0) - a.wounds + (a.axxeleratus ? 2 : 0);
  let pa = t.pa + k.pa + (t.paMod ?? 0) - t.wounds + (t.axxeleratus ? 2 : 0);
  if (los === "deckung") { at += COVER; notes.push("Fels gibt Deckung"); }
  if (a.ranged && d === 1) { at += CROWDED; notes.push("zu nah zum Schießen"); }
  if (!shot && t.fx * (from.x - t.x) + t.fy * (from.y - t.y) < 0) { at += BACK_AT; pa += BACK_PA; notes.push("von hinten"); }
  if (t.guard) { pa += GUARD_PA; notes.push("in Deckung gegangen"); }
  if (t.open) { pa += OPEN_PA; notes.push("steht offen da"); }
  if (t.parries > 0) { pa += NEXT_PARRY * t.parries; notes.push("schon bedrängt"); }
  if (a.side === "foe" && !a.leader && s.units.some((u) => u.leader && inPlay(u))) at += LEADER_AT;
  if (shot) { pa = Math.floor(pa / 2); }
  at = Math.min(19, Math.max(1, at));
  pa = Math.min(17, Math.max(0, pa));
  const chance = 1 / 20 + ((at - 1) / 20) * (1 - pa / 20);
  const avg = Math.max(1, a.tpDice * 3.5 + a.tpBonus + k.tp - t.rs);
  return { at, pa, chance, avg, shot, notes };
}

function push(s: BattleState, ev: BattleEvent[], e: Omit<BattleEvent, "view">) {
  ev.push({ ...e, view: view(s) });
}

function checkEnd(s: BattleState, ev: BattleEvent[]): boolean {
  if (s.phase !== "ongoing") return true;
  const hero = unit(s, "hero");
  if (hero && !inPlay(hero)) {
    s.phase = "defeat";
    push(s, ev, { kind: "end", text: "Dir wird schwarz vor Augen. Der Kampf ist verloren." });
  } else if (!s.units.some((u) => u.side === "foe" && inPlay(u))) {
    s.phase = "victory";
    push(s, ev, { kind: "end", text: "Dann ist es still. Der Kampf ist gewonnen." });
  }
  return s.phase !== "ongoing";
}

function wound(s: BattleState, ev: BattleEvent[], a: BattleUnit, t: BattleUnit, dmg: number, crit: boolean, dice: string) {
  t.le = Math.max(0, t.le - dmg);
  push(s, ev, {
    kind: "hit", actorId: a.id, targetId: t.id, amount: dmg, crit, dice,
    text: crit
      ? `Ein Meisterhieb! ${cap(short(a))} trifft ${acc(t)} für ${dmg}.`
      : `${cap(short(a))} trifft ${acc(t)} für ${dmg}.`,
  });
  if (t.le <= 0) push(s, ev, { kind: "fall", actorId: a.id, targetId: t.id, text: `${cap(short(t))} geht zu Boden.` });
  else tear(s, ev, t, dmg);
}

/** Schwerer Treffer: Die Wunde bleibt, beim Helden auch nach dem Kampf. */
function tear(s: BattleState, ev: BattleEvent[], t: BattleUnit, dmg: number) {
  if (dmg < woundAt(t.leMax) || t.wounds >= MAX_WOUNDS || !inPlay(t)) return;
  t.wounds += 1;
  push(s, ev, { kind: "wound", targetId: t.id, text: `Der Treffer reißt eine Wunde: ${cap(short(t))} kämpft schlechter (Angriff und Abwehr −${t.wounds}).` });
  if (t.hotHead) tempt(s, ev, t, "jaehzorn");
}

/** Prüft, ob den Helden seine Schwäche packt. Er behält immer die Kontrolle über seinen Zug. */
function tempt(s: BattleState, ev: BattleEvent[], u: BattleUnit, id: FlawId) {
  const roll = die(s, 20);
  const name = flawById(id)!.name;
  const value = flawValue(u.flawValues, id);
  const dice = `${name}: W20 ${roll}, bis ${value} gibt ${short(u)} nach`;
  if (roll > value) {
    push(s, ev, { kind: "mood", actorId: u.id, dice, text: id === "jaehzorn" ? `${cap(short(u))} beißt die Zähne zusammen und bleibt ruhig.` : `${name} regt sich, aber ${short(u)} reißt sich zusammen.` });
    return;
  }
  const rage = id === "jaehzorn";
  u.atMod = rage ? 3 : -2; u.paMod = rage ? -4 : -2;
  u.effectLabel = rage ? "Jähzorn" : "Angst"; u.effectRoundsLeft = 2;
  push(s, ev, { kind: "mood", actorId: u.id, dice, text: rage ? `Der Jähzorn packt ${short(u)}: Angriff +3, Abwehr −4 bis zum Ende der nächsten Runde.` : `${name} packt ${short(u)}: Angriff und Abwehr −2 bis zum Ende der nächsten Runde.` });
}

function strikeAt(s: BattleState, a: BattleUnit, t: BattleUnit, strike: Strike, ev: BattleEvent[], free = false) {
  const o = odds(s, a, t, strike);
  if (!o) return;
  a.fx = Math.sign(t.x - a.x); a.fy = Math.sign(t.y - a.y);
  a.guard = false;
  if (!o.shot && strike === "wucht") a.open = true;
  const word = o.shot ? (strike === "wucht" ? "zielt genau und schießt" : "schießt")
    : strike === "wucht" ? "holt weit aus" : strike === "finte" ? "täuscht an" : "greift an";
  push(s, ev, {
    kind: o.shot ? "shot" : "strike", actorId: a.id, targetId: t.id,
    text: free ? `${cap(short(a))} schlägt nach, als ${short(t)} sich löst!` : `${cap(short(a))} ${word}.`,
  });
  const at = die(s, 20);
  if (at === 20 || at > o.at) {
    push(s, ev, { kind: "miss", actorId: a.id, targetId: t.id, dice: `Angriff ${at} gegen ${o.at}`, text: `${cap(short(a))} verfehlt ${acc(t)}.` });
    return;
  }
  const crit = at === 1;
  let diceText = `Angriff ${at} gegen ${o.at}`;
  if (!crit) {
    const pa = die(s, 20);
    diceText += ` · Abwehr ${pa} gegen ${o.pa}`;
    t.parries += 1;
    if (pa <= o.pa && pa !== 20) {
      // Wer abwehrt, dreht sich zum Angreifer.
      if (!o.shot) { t.fx = Math.sign(a.x - t.x); t.fy = Math.sign(a.y - t.y); }
      push(s, ev, { kind: "parry", actorId: a.id, targetId: t.id, dice: diceText, text: `${cap(short(t))} ${o.shot ? "weicht aus" : "wehrt ab"}.` });
      return;
    }
  }
  let tp = a.tpBonus + STRIKES[strike].tp;
  for (let i = 0; i < a.tpDice * (crit ? 2 : 1); i++) tp += die(s, 6);
  if (!o.shot) { t.fx = Math.sign(a.x - t.x); t.fy = Math.sign(a.y - t.y); }
  wound(s, ev, a, t, Math.max(1, tp - t.rs), crit, `${diceText} · ${tp} Schaden − ${t.rs} Rüstung`);
}

function walk(s: BattleState, u: BattleUnit, r: Reach, ev: BattleEvent[]) {
  for (const e of freeHits(s, u, r.cell)) {
    e.reacted = true;
    strikeAt(s, e, u, "angriff", ev, true);
    if (checkEnd(s, ev) || !inPlay(u)) { u.moved = true; return; }
  }
  const before = r.path[r.path.length - 2] ?? { x: u.x, y: u.y };
  u.fx = Math.sign(r.cell.x - before.x); u.fy = Math.sign(r.cell.y - before.y);
  u.x = r.cell.x; u.y = r.cell.y; u.moved = true;
  push(s, ev, { kind: "move", actorId: u.id, path: r.path, text: `${cap(short(u))} rückt vor.` });
}

// ── Züge des Spielers ────────────────────────────────────────────

const myTurn = (s: BattleState) => {
  const u = active(s);
  return s.phase === "ongoing" && u?.id === "hero" ? u : null;
};

export function heroMove(s: BattleState, to: Cell): BattleEvent[] {
  const ev: BattleEvent[] = [];
  const u = myTurn(s);
  const r = u && reachable(s, u).find((x) => same(x.cell, to));
  if (u && r) walk(s, u, r, ev);
  return ev;
}

/** Bestes Feld, um ein Ziel mit diesem Angriff zu erreichen; null = nicht nötig oder unmöglich. */
export function approach(s: BattleState, u: BattleUnit, t: BattleUnit, strike: Strike): { reach: Reach; odds: Odds } | null {
  let best: { reach: Reach; odds: Odds; v: number } | null = null;
  for (const reach of reachable(s, u)) {
    const o = odds(s, u, t, strike, reach.cell);
    if (!o) continue;
    const v = o.chance - reach.risk * 0.4 - reach.path.length * 0.01;
    if (!best || v > best.v) best = { reach, odds: o, v };
  }
  return best;
}

export function heroStrike(s: BattleState, targetId: string, strike: Strike): BattleEvent[] {
  const ev: BattleEvent[] = [];
  const u = myTurn(s);
  const t = unit(s, targetId);
  if (!u || u.acted || u.noAttack || !t || !inPlay(t) || t.side === u.side) return ev;
  if (!odds(s, u, t, strike)) {
    const a = approach(s, u, t, strike);
    if (!a) return ev;
    walk(s, u, a.reach, ev);
    if (s.phase !== "ongoing") return ev;
  }
  u.acted = true;
  s.focusId = t.id;
  strikeAt(s, u, t, strike, ev);
  checkEnd(s, ev);
  return ev;
}

export function heroGuard(s: BattleState): BattleEvent[] {
  const ev: BattleEvent[] = [];
  const u = myTurn(s);
  if (!u || u.acted) return ev;
  u.acted = true; u.guard = true;
  push(s, ev, { kind: "guard", actorId: u.id, text: `${cap(short(u))} geht in Deckung.` });
  return ev;
}

export function heroPotion(s: BattleState): BattleEvent[] {
  const ev: BattleEvent[] = [];
  const u = myTurn(s);
  if (!u || u.acted || u.potions < 1 || (u.le >= u.leMax && !u.wounds)) return ev;
  u.acted = true; u.potions -= 1;
  const heal = Math.min(u.leMax - u.le, die(s, 6) + die(s, 6) + 2);
  u.le += heal;
  const closed = u.wounds > 0;
  if (closed) u.wounds -= 1;
  push(s, ev, { kind: "potion", actorId: u.id, amount: heal, text: `${cap(short(u))} trinkt einen Heiltrank: ${heal} Leben zurück${closed ? ", eine Wunde schließt sich" : ""}.` });
  return ev;
}

/** Aussicht, sich zu lösen: Gewandtheit, erschwert durch jeden weiteren Bedränger. */
export function fleeChance(s: BattleState, u: BattleUnit): number {
  const near = enemiesOf(s, u).filter((e) => dist(e, u) === 1).length;
  return Math.min(19, Math.max(3, (u.attrs?.GE ?? 11) + 3 - 2 * Math.max(0, near - 1))) / 20;
}

/** Die Gruppe zieht sich zurück. Wer bedrängt ist, kassiert zuerst die Hiebe. */
export function heroFlee(s: BattleState): BattleEvent[] {
  const ev: BattleEvent[] = [];
  const u = myTurn(s);
  if (!u || u.acted || u.moved || u.noAttack) return ev;
  for (const e of enemiesOf(s, u).filter((x) => dist(x, u) === 1 && !x.ranged && !x.reacted && !x.noAttack)) {
    e.reacted = true;
    strikeAt(s, e, u, "angriff", ev, true);
    if (checkEnd(s, ev)) return ev;
  }
  const goal = Math.round(fleeChance(s, u) * 20);
  const roll = die(s, 20);
  const dice = `Gewandtheit ${roll} gegen ${goal}`;
  u.acted = true; u.moved = true;
  if (roll <= goal) {
    s.phase = "aborted";
    push(s, ev, { kind: "end", actorId: u.id, dice, text: "Ihr löst euch und rennt, bis euch niemand mehr folgt." });
  } else push(s, ev, { kind: "miss", actorId: u.id, dice, text: "Der Weg ist versperrt. Ihr kommt nicht weg." });
  return ev;
}

/** Zauber nutzen dieselben Regeln wie der bisherige Kampf. */
function cast(s: BattleState, u: BattleUnit, t: BattleUnit, spellId: string, ev: BattleEvent[]): boolean {
  const spell = SPELLS.find((x) => x.id === spellId);
  const zfw = u.spells?.[spellId];
  if (!spell || typeof zfw !== "number") return false;
  const raw: CombatEvent[] = [];
  const le = t.le;
  const used = castCombatSpell(
    u, spell, zfw,
    { heroes: [], foes: [t], round: s.round, phase: "ongoing", consequenceKind: null, fallenHeroes: [], lastTactic: "spell" },
    s.units, raw,
  );
  const main = raw[0];
  if (!main) return used;
  const lost = le - t.le;
  push(s, ev, {
    kind: main.kind === "spell-cast" ? "spell" : "spell-fail",
    actorId: u.id, targetId: main.targetId, amount: lost > 0 ? lost : undefined,
    dice: main.dice?.filter((d) => d.target !== undefined).map((d) => `${d.label.slice(0, 2)} ${d.value} gegen ${d.target}`).join(" · "),
    text: main.text.replaceAll(`auf ${t.name}`, `auf ${acc(t)}`).replaceAll(`von ${t.name}`, `von ${bend(t)}`).replace(/\bvon der /g, "vom ").replace(/([.:!]) der /g, "$1 Der "),
  });
  if (lost > 0 && t.le <= 0) push(s, ev, { kind: "fall", actorId: u.id, targetId: t.id, text: `${cap(short(t))} geht zu Boden.` });
  else if (t.outOfFight) push(s, ev, { kind: "flee", actorId: t.id, text: `${cap(short(t))} ist aus dem Kampf.` });
  else tear(s, ev, t, lost);
  return used;
}

export const canSee = (s: BattleState, a: BattleUnit, t: BattleUnit) => dist(a, t) === 1 || lineOfFire(s, a, t) !== "verdeckt";

export function heroCast(s: BattleState, spellId: string, targetId: string | null): BattleEvent[] {
  const ev: BattleEvent[] = [];
  const u = myTurn(s);
  if (!u || u.acted) return ev;
  const buff = SPELLS.find((x) => x.id === spellId)?.combat === "buff";
  const t = buff ? u : unit(s, targetId);
  if (!t || !inPlay(t) || (!buff && (t.side === u.side || !canSee(s, u, t)))) return ev;
  if (cast(s, u, t, spellId, ev)) { u.acted = true; u.guard = false; }
  if (!buff) s.focusId = t.id;
  checkEnd(s, ev);
  return ev;
}

// ── Eigene Ideen ────────────────────────────────────────────────

const GHOSTLY = /untoter|spiegelhueter/;

export interface IdeaPlan {
  check: MasterCheck;
  /** Prozent: gelingt, gelingt mit Nachteil. */
  chance: { success: number; near: number };
  target: BattleUnit | null;
  go: Reach | null;
  /** So oft wurde der Trick in diesem Kampf schon versucht. */
  known: number;
}

/** Probe, Chance und Weg für eine Idee; ein Text sagt, warum es nicht geht. */
export function ideaPlan(s: BattleState, idea: Pick<Idea, "effect" | "check">, targetId: string | null): IdeaPlan | string {
  const u = myTurn(s);
  if (!u || u.acted) return "Du hast in diesem Zug schon gehandelt.";
  const rule = IDEA_EFFECTS[idea.effect];
  let target: BattleUnit | null = null;
  let go: Reach | null = null;
  if (rule.goal === "friend") {
    const hurt = (x: BattleUnit) => x.le / x.leMax - x.wounds * 0.1;
    target = s.units.filter((x) => x.side === "hero" && inPlay(x) && (x.le < x.leMax || x.wounds > 0) && (x.id === u.id || dist(x, u) <= STEPS + 1))
      .filter((x) => x.id === u.id || dist(x, u) === 1 || reachable(s, u).some((r) => dist(r.cell, x) === 1))
      .sort((a, b) => hurt(a) - hurt(b))[0] ?? null;
    if (!target) return "Niemand in deiner Nähe braucht Hilfe.";
  } else if (rule.goal === "foe") {
    target = unit(s, targetId);
    if (!target || !inPlay(target) || target.side === u.side) return "Wähle zuerst einen Gegner.";
  }
  if (target && target.id !== u.id) {
    const t = target;
    const near = (c: Cell) => dist(c, t) <= rule.range && (dist(c, t) === 1 || lineOfFire(s, c, t) !== "verdeckt");
    if (!near(u)) {
      go = reachable(s, u).filter((r) => near(r.cell)).sort((a, b) => a.risk - b.risk || a.path.length - b.path.length)[0] ?? null;
      if (!go) return `Du kommst nicht nah genug an ${acc(t)} heran.`;
    }
  }
  const known = s.tricks[idea.effect] ?? 0;
  // Untote kennen keine Angst.
  const base = idea.effect === "einschuechtern" && target && GHOSTLY.test(target.figure) ? 6 : idea.check.modifier;
  const taw = idea.check.talentId ? u.talents?.[idea.check.talentId] ?? 0 : 0;
  // Erst fair für Ungelernte, danach zählt die Wiederholung immer.
  const fair = fairCheck({ ...idea.check, modifier: base }, taw).modifier;
  const check = { ...idea.check, modifier: known ? Math.min(6, snapModifier(fair + 3 * known)) : fair };
  return { check, chance: checkChance(check, u.attrs ?? {}, taw), target, go, known };
}

/** Setzt ein Ziel außer Gefecht, bis es einmal nicht handeln konnte. */
function stagger(s: BattleState, t: BattleUnit, label: string, paMod: number, noAttack: boolean) {
  const later = s.order.indexOf(t.id, s.turn + 1) >= 0;
  t.effectLabel = label; t.effectRoundsLeft = later ? 1 : 2;
  t.atMod = 0; t.paMod = paMod; t.noAttack = noAttack; t.guard = false;
}

function shove(s: BattleState, u: BattleUnit, t: BattleUnit): boolean {
  const dx = Math.sign(t.x - u.x), dy = Math.sign(t.y - u.y);
  for (let i = 0; i < 2; i++) {
    const c = { x: t.x + dx, y: t.y + dy };
    if (!inside(c) || isRock(s, c) || unitAt(s, c) || !cornerFree(s, t, c)) return true;
    t.x = c.x; t.y = c.y;
  }
  return false;
}

export function heroIdea(s: BattleState, idea: Idea, targetId: string | null): BattleEvent[] {
  const ev: BattleEvent[] = [];
  const u = myTurn(s);
  const p = ideaPlan(s, idea, targetId);
  if (!u || typeof p === "string") return ev;
  if (p.go) {
    walk(s, u, p.go, ev);
    if (s.phase !== "ongoing") return ev;
  }
  u.acted = true; u.guard = false;
  s.tricks[idea.effect] = p.known + 1;
  const t = p.target;
  if (t && t.side !== u.side) s.focusId = t.id;
  if (t && t.id !== u.id) { u.fx = Math.sign(t.x - u.x); u.fy = Math.sign(t.y - u.y); }
  push(s, ev, { kind: "idea", actorId: u.id, targetId: t?.id, text: idea.text });

  const { check } = p;
  const rolls: [number, number, number] = [die(s, 20), die(s, 20), die(s, 20)];
  let won: boolean, near: boolean, dice: string;
  const def = TALENTS.find((x) => x.id === check.talentId);
  if (def) {
    const values = def.probe.map((a) => u.attrs?.[a] ?? 10) as [number, number, number];
    const r = rollThreeD20Probe(values, u.talents?.[def.id] ?? 0, check.modifier, rolls);
    won = r.success;
    near = !won && r.special !== "double20" && r.pointsLeft >= -NEAR_MISS;
    dice = `${check.label}: ${def.probe.map((a, i) => `${a} ${rolls[i]} gegen ${r.targets[i]}`).join(" · ")}`;
  } else {
    const goal = ((u.attrs as Record<string, number> | undefined)?.[check.attr ?? ""] ?? 10) - check.modifier;
    won = rolls[0] === 1 || (rolls[0] !== 20 && rolls[0] <= goal);
    near = !won && rolls[0] !== 20 && rolls[0] - goal <= NEAR_MISS;
    dice = `${ATTR_LABEL[check.attr as Attr] ?? check.label} ${rolls[0]} gegen ${goal}`;
  }
  if (!won && !near) {
    push(s, ev, { kind: "idea-fail", actorId: u.id, targetId: t?.id, dice, text: idea.lose });
    return ev;
  }
  if (near) u.open = true;
  s.deeds.push(idea.text);
  const say = (extra = "") => push(s, ev, { kind: "idea-win", actorId: u.id, targetId: t?.id, dice, text: `${idea.win}${extra ? ` ${extra}` : ""}${near ? " Dabei stehst du kurz offen da." : ""}` });
  const hurt = (tp: number) => wound(s, ev, u, t!, Math.max(1, tp - t!.rs), false, `${tp} Schaden − ${t!.rs} Rüstung`);
  switch (idea.effect) {
    case "blenden": stagger(s, t!, "geblendet", -3, true); say(); break;
    case "umwerfen": stagger(s, t!, "am Boden", -6, true); say(); break;
    case "ablenken": stagger(s, t!, "abgelenkt", -5, false); t!.effectRoundsLeft = 2; say(); break;
    case "stossen": {
      const crash = shove(s, u, t!);
      say(crash ? "Der Aufprall ist hart!" : "");
      hurt(die(s, 6) + (crash ? die(s, 6) + 2 : 0) + t!.rs);
      break;
    }
    case "schaden": say(); hurt(die(s, 6) + die(s, 6) + 2); break;
    case "einschuechtern":
      if (t!.coward && t!.le < t!.leMax * 0.7) {
        t!.outOfFight = "geflohen";
        say();
        push(s, ev, { kind: "flee", actorId: t!.id, text: `${cap(short(t!))} hat genug und rennt davon.` });
      } else { t!.atMod = -4; t!.paMod = 0; t!.effectLabel = "eingeschüchtert"; t!.effectRoundsLeft = 2; say(); }
      break;
    case "verteidigen":
      u.guard = true;
      // Die Gefährten ziehen gleich weiter; ihre Deckung hält trotzdem.
      for (const m of s.units) if (m.side === u.side && m !== u && inPlay(m) && dist(m, u) === 1) {
        m.atMod = 0; m.paMod = 4; m.effectLabel = "gedeckt"; m.effectRoundsLeft = 2;
      }
      say();
      break;
    case "versorgen": {
      const heal = Math.min(t!.leMax - t!.le, die(s, 6) + 2);
      t!.le += heal;
      const closed = t!.wounds > 0;
      if (closed) t!.wounds -= 1;
      say();
      push(s, ev, { kind: "potion", actorId: t!.id, amount: heal, text: `${cap(short(t!))} bekommt ${heal} Leben zurück${closed ? ", eine Wunde schließt sich" : ""}.` });
    }
  }
  checkEnd(s, ev);
  return ev;
}

// ── Selbstständige Figuren ───────────────────────────────────────

function autoTurn(s: BattleState, u: BattleUnit, ev: BattleEvent[]) {
  const foes = enemiesOf(s, u);
  if (!foes.length) return;
  if (u.firstSpell) {
    const spell = u.firstSpell;
    u.firstSpell = undefined;
    const t = foes.filter((e) => canSee(s, u, e)).sort((a, b) => Number(!!b.leader) - Number(!!a.leader) || dist(a, u) - dist(b, u))[0];
    if (t && cast(s, u, t, spell, ev)) { checkEnd(s, ev); return; }
  }
  const mates = s.units.filter((o) => o.side === u.side && inPlay(o));
  if (u.coward && (u.le < u.leMax * 0.35 || (mates.length === 1 && u.le < u.leMax * 0.6))) {
    u.outOfFight = "geflohen";
    push(s, ev, { kind: "flee", actorId: u.id, text: `${cap(short(u))} wirft einen Blick auf die anderen und rennt davon.` });
    checkEnd(s, ev);
    return;
  }
  const hero = unit(s, "hero");
  const order = u.side === "hero" && u.id !== "hero" ? s.groupOrder : "frei";
  const strikes: Strike[] = u.side === "foe" && !u.leader ? ["angriff"] : ["angriff", "wucht", "finte"];
  const stay: Reach = { cell: { x: u.x, y: u.y }, path: [], risk: 0 };
  // Wege nur um Felsen herum: So läuft niemand gegen eine Wand.
  const ways = foes.map((f) => flood(s, { x: f.x, y: f.y }, (c) => !isRock(s, c)));
  let best: { r: Reach; t: BattleUnit | null; k: Strike; v: number } | null = null;
  for (const r of [stay, ...reachable(s, u)]) {
    let place = -3 * r.risk - 0.05 * r.path.length + s.rng() * 0.5;
    if (u.ranged) place -= 2.5 * foes.filter((f) => !f.ranged && dist(f, r.cell) === 1).length;
    place += 0.8 * foes.filter((f) => f.ranged && dist(f, r.cell) > 1 && lineOfFire(s, f, r.cell) !== "frei").length;
    if (order === "schutz" && hero) place -= 1.2 * Math.max(0, dist(r.cell, hero) - 1);
    const near = Math.min(...ways.map((w) => w.get(`${r.cell.x},${r.cell.y}`)?.steps ?? 20));
    let any = false;
    for (const t of u.noAttack ? [] : foes) {
      for (const k of strikes) {
        const o = odds(s, u, t, k, r.cell);
        if (!o) continue;
        any = true;
        let v = place + o.chance * Math.min(o.avg, t.le) + (o.avg >= t.le ? 4 * o.chance : 0) + 1;
        if (order === "fokus" && t.id === s.focusId) v += 4;
        if (order === "schutz" && hero && dist(t, hero) === 1) v += 3;
        if (k === "wucht") v -= 0.6;
        if (!best || v > best.v) best = { r, t, k, v };
      }
    }
    if (!any) {
      const v = place - (u.ranged ? 0.4 : 1) * near;
      if (!best || v > best.v) best = { r, t: null, k: "angriff", v };
    }
  }
  if (!best) return;
  if (best.r.path.length) walk(s, u, best.r, ev);
  if (s.phase !== "ongoing" || !inPlay(u)) return;
  if (best.t && inPlay(best.t)) { strikeAt(s, u, best.t, best.k, ev); checkEnd(s, ev); }
}

/** Beim schnellen Auswürfeln zaubert der Held, solange die Kraft reicht. */
function heroAuto(s: BattleState, u: BattleUnit, ev: BattleEvent[]) {
  const id = ["ignifaxius", "fulminictus"].find((k) => u.spells?.[k] !== undefined);
  const t = enemiesOf(s, u).filter((e) => canSee(s, u, e)).sort((a, b) => a.le - b.le)[0];
  if (id && t && (u.ae ?? 0) >= 8 && cast(s, u, t, id, ev)) { u.acted = true; checkEnd(s, ev); return; }
  autoTurn(s, u, ev);
}

function newRound(s: BattleState, ev: BattleEvent[]) {
  s.round += 1;
  for (const u of s.units) {
    u.reacted = false; u.parries = 0;
    if ((u.effectRoundsLeft ?? 0) > 0 && --u.effectRoundsLeft! <= 0) {
      u.atMod = 0; u.paMod = 0; u.noAttack = false; u.effectLabel = undefined;
    }
  }
  s.order = s.units.filter(inPlay)
    .flatMap((u) => (u.twice ? [u, u] : [u]).map((_, i) => ({ id: u.id, ini: u.iniBase + die(s, 6) + s.rng() * 0.5 - i * 5 })))
    .sort((a, b) => b.ini - a.ini).map((o) => o.id);
  s.turn = -1;
  push(s, ev, { kind: "round", text: `Runde ${s.round}` });
  const hero = unit(s, "hero");
  if (s.round === 1 && hero?.fear) tempt(s, ev, hero, hero.fear);
}

/** Beendet den laufenden Zug und spielt bis zum nächsten Zug des Helden weiter. */
export function advance(s: BattleState, autopilot = false): BattleEvent[] {
  const ev: BattleEvent[] = [];
  if (autopilot) {
    const h = myTurn(s);
    if (h && !h.acted) heroAuto(s, h, ev);
  }
  while (s.phase === "ongoing" && s.round < 60) {
    s.turn += 1;
    if (s.turn >= s.order.length) { newRound(s, ev); continue; }
    const u = active(s);
    if (!u || !inPlay(u)) continue;
    u.moved = false; u.acted = false; u.guard = false; u.open = false;
    if (u.id === "hero" && !autopilot) {
      // Leeres Ereignis nur, damit die Anzeige die abgelaufene Deckung kennt.
      push(s, ev, { kind: "effect", actorId: u.id, text: "" });
      return ev;
    }
    if (u.id === "hero") heroAuto(s, u, ev);
    else autoTurn(s, u, ev);
  }
  return ev;
}
