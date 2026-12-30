/**
 * Rundenkampf auf dem Kampffeld.
 *
 * Reine Regel-Logik ohne Oberfläche: Felder, Bewegung, Angriffe, Gegner- und
 * Gefährten-Entscheidungen. Jede Funktion verändert den Zustand und liefert
 * die Ereignisse, die die Oberfläche nacheinander abspielt. Der Zustand nach
 * jedem Ereignis hängt als `view` daran.
 */
import { castCombatSpell, type CombatEvent, type Combatant, type WoundedCombatant } from "./combat";
import { SPELLS } from "./rules/spells";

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
}

export type BattleEventKind =
  | "round" | "move" | "strike" | "shot" | "miss" | "parry" | "hit" | "fall"
  | "flee" | "guard" | "potion" | "spell" | "spell-fail" | "effect" | "end";

export interface UnitView {
  id: string; x: number; y: number; fx: number; fy: number;
  le: number; ae?: number; out: boolean; guard: boolean; effect?: string; rs: number;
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
    id: u.id, x: u.x, y: u.y, fx: u.fx, fy: u.fy, le: u.le, ae: u.ae, rs: u.rs,
    out: !inPlay(u), guard: u.guard, effect: (u.effectRoundsLeft ?? 0) > 0 ? u.effectLabel : undefined,
  }));
}

export function placeUnit(
  c: Combatant,
  at: Cell,
  extra: Partial<Pick<BattleUnit, "ranged" | "figure" | "leader" | "coward" | "potions" | "firstSpell" | "twice">> = {},
): BattleUnit {
  return {
    ...c, wounds: 0, x: at.x, y: at.y, fx: c.side === "hero" ? 1 : -1, fy: 0,
    ranged: false, figure: c.id, guard: false, open: false, moved: false, acted: false,
    reacted: false, parries: 0, potions: 0, ...extra,
  };
}

export function createBattle(units: BattleUnit[], rocks: Cell[], rng: () => number = Math.random): BattleState {
  return { units, rocks, round: 0, order: [], turn: -1, phase: "ongoing", focusId: null, groupOrder: "frei", rng };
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
  let at = a.at + EASE_AT + k.at + (a.atMod ?? 0) + (a.axxeleratus ? 2 : 0);
  let pa = t.pa + k.pa + (t.paMod ?? 0) + (t.axxeleratus ? 2 : 0);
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
  if (!u || u.acted || u.potions < 1 || u.le >= u.leMax) return ev;
  u.acted = true; u.potions -= 1;
  const heal = Math.min(u.leMax - u.le, die(s, 6) + die(s, 6) + 2);
  u.le += heal;
  push(s, ev, { kind: "potion", actorId: u.id, amount: heal, text: `${cap(short(u))} trinkt einen Heiltrank: ${heal} Leben zurück.` });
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
