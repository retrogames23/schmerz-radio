import { useT, type T } from "@/i18n";
import { Satz } from "@/i18n/Satz";
import { plainName } from "@/game/dsa/battleText";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { playDiceRoll, playSpellChime, playSwordClash, playThud } from "@/audio/sfx";
import {
  active, advance, approach, canSee, enemiesOf, FIELD_H, FIELD_W, GUARD_PA, fleeChance, heroCast, heroFlee, heroGuard, heroIdea, heroMove, heroPotion,
  heroStrike, inPlay, odds, reachable, unit,
  type BattleEvent, type BattleState, type BattleUnit, type Cell, type GroupOrder, type Odds, type Reach, type Strike, type UnitView,
} from "@/game/dsa/battle";
import { spellCost, spellUsable } from "@/game/dsa/combat";
import { SPELLS } from "@/game/dsa/rules/spells";
import type { BattlePlace } from "@/game/dsa/battleSetup";
import { ideaHints } from "@/game/dsa/ideas";
import { battleImage, lookOf } from "./battleFigures";
import { Ink, InkRule } from "./InkDrawing";
import { IdeaPanel, type AskIdea } from "./IdeaPanel";
import "./battle.css";

/**
 * Kampf auf dem schrägen Kampffeld, im Abenteuer und auf der Testseite. Die Regeln stehen in
 * `game/dsa/battle.ts`; hier werden nur die Ereignisse abgespielt und die
 * Entscheidungen des Spielers entgegengenommen.
 */

const ORDERS: { id: GroupOrder; title: string }[] = [
  { id: "frei", title: "selbst entscheiden" },
  { id: "fokus", title: "mein Ziel angreifen" },
  { id: "schutz", title: "mich beschützen" },
];
/** Dauer je Ereignis in Millisekunden bei normalem Tempo. */
const PACE: Partial<Record<BattleEvent["kind"], number>> = {
  round: 500, strike: 430, shot: 460, miss: 650, parry: 700, hit: 850, fall: 900, flee: 1100, guard: 600, potion: 900, spell: 1300, "spell-fail": 1100, effect: 0, end: 500,
  wound: 1400, mood: 1700, idea: 1300, "idea-win": 1500, "idea-fail": 1300,
};
const TEXTURE = 150;

const pct = (o: Odds) => `${Math.round(o.chance * 100)} %`;
const plain = (u: { name: string }) => plainName(u.name);

/** Spielstein für Wesen, von denen es noch keine Figur gibt. */
function Token({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="bk-token">
      <circle cx="20" cy="20" r="19" fill="#2a1a0f" stroke="#c9a566" strokeWidth="2" />
      <path d="M12 9 C16 15 15 25 9 32 M20 7 C24 15 23 26 17 34 M29 9 C32 16 31 25 26 32" fill="none" stroke="#c4452b" strokeWidth="3" strokeLinecap="round" />
      <title>{name}</title>
    </svg>
  );
}

const list = (n: string[], t: T) =>
  n.length > 1 ? t("{rest} und {last}", { vars: { rest: n.slice(0, -1).join(", "), last: n[n.length - 1] } }) : n[0];

/** Was der Kampf hinterlässt: gefallene Gefährten, besiegte und geflohene Gegner. */
function aftermath(s: BattleState, t: T): string[] {
  const names = (side: string, test: (u: BattleUnit) => boolean) =>
    s.units.filter((u) => u.id !== "hero" && u.side === side && test(u)).map(plain);
  const out: string[] = [];
  const hurt = names("hero", (u) => u.le <= 0);
  const beaten = names("foe", (u) => u.le <= 0);
  const gone = names("foe", (u) => u.le > 0 && !!u.outOfFight);
  if (hurt.length) out.push(t("Am Boden: {names}.", { vars: { names: list(hurt, t) } }));
  if (beaten.length) out.push(t("Besiegt: {names}.", { vars: { names: list(beaten, t) } }));
  if (gone.length) out.push(t("Entkommen: {names}.", { vars: { names: list(gone, t) } }));
  return out;
}

const viewsOf = (s: BattleState): UnitView[] =>
  s.units.map((u) => ({ id: u.id, x: u.x, y: u.y, fx: u.fx, fy: u.fy, le: u.le, ae: u.ae, rs: u.rs, wounds: u.wounds, out: false, guard: false }));

export interface BattleFieldProps {
  /** Baut den Kampf auf; wird genau einmal je Einblendung aufgerufen. */
  create: () => BattleState;
  place: BattlePlace;
  /** Szenenbild, das unscharf hinter dem Brett steht. */
  back?: string | null;
  /** Name des Schauplatzes, solange keine Runde läuft. */
  where?: string;
  /** Porträt des eigenen Helden, falls es von der Figur abweicht. */
  heroHead?: string | null;
  volume?: number;
  /** Fragt Tjark, wie eine eigene Idee ausgehen kann. */
  askIdea?: AskIdea;
  onDone: (s: BattleState) => void;
}

export function BattleField({ create, place, back, where = "Kampf", heroHead, volume = 0, askIdea, onDone }: BattleFieldProps) {
  const t = useT();
  // Aufbau und erste Züge gehören zusammen: So bleibt der Stand auch dann
  // richtig, wenn React die Komponente zweimal aufbaut.
  const [{ battle, first, opening }] = useState(() => {
    const battle = create();
    const first = viewsOf(battle);
    return { battle, first, opening: advance(battle) };
  });
  const [views, setViews] = useState<UnitView[]>(first);
  const [line, setLine] = useState<{ text: string; dice?: string }>({ text: "" });
  const [busy, setBusy] = useState(true);
  const [auto, setAuto] = useState(false);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [open, setOpen] = useState<"spells" | "idea" | null>(null);
  const [order, setOrder] = useState<GroupOrder>(battle.groupOrder);
  const [fast, setFast] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [nums, setNums] = useState<{ key: number; id: string; text: string; tone: string }[]>([]);
  const [flash, setFlash] = useState<string | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  const stage = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const bodies = useRef(new Map<string, HTMLButtonElement>());
  const flips = useRef(new Map<string, boolean>());
  const run = useRef(0);
  const speed = useRef(1);
  speed.current = auto ? 5 : fast ? 2.2 : 1;
  const loud = useRef(volume);
  loud.current = volume;
  const numKey = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const t = timers.current;
    return () => { run.current += 1; t.forEach(clearTimeout); };
  }, []);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Maße des Kampffelds ────────────────────────────────────────
  const geo = useMemo(() => {
    const span = (FIELD_W + FIELD_H) / 2;
    const ratio = box.w > box.h * 1.15 ? 0.52 : 0.64;
    // Oben braucht die hinterste Figur Platz, unten der Rand des Bretts.
    const tw = Math.max(20, Math.min((box.w - 12) / span, (box.h - 34) / (span * ratio + 1.2), 150));
    const th = tw * ratio;
    const ox = box.w / 2 + ((FIELD_H - FIELD_W) * tw) / 4;
    const oy = (box.h - (span * th + tw * 1.1 + 24)) / 2 + tw * 0.92 + 24;
    const at = (x: number, y: number) => ({ x: ox + ((x - y) * tw) / 2, y: oy + ((x + y) * th) / 2 });
    return { tw, th, ox, oy, at, mid: (c: Cell) => at(c.x + 0.5, c.y + 0.5) };
  }, [box]);
  const geoRef = useRef(geo);
  geoRef.current = geo;

  // ── Abspielen ──────────────────────────────────────────────────
  const wait = useCallback((ms: number) => new Promise<void>((done) => {
    const t = setTimeout(() => { timers.current.delete(t); done(); }, ms / speed.current);
    timers.current.add(t);
  }), []);

  const float = useCallback((id: string, text: string, tone = "") => {
    const key = ++numKey.current;
    setNums((n) => [...n.slice(-5), { key, id, text, tone }]);
  }, []);

  const still = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const animate = useCallback((id: string | undefined, frames: Keyframe[], ms: number, keep = false) => {
    if (!id || still()) return;
    bodies.current.get(id)?.animate(frames, { duration: ms / speed.current, easing: "ease-out", fill: keep ? "forwards" : "none" });
  }, []);

  const fly = useCallback((from: Cell, to: Cell, magic: boolean) => {
    const host = layer.current;
    if (!host || still()) return;
    const g = geoRef.current;
    const a = g.mid(from), b = g.mid(to);
    const lift = g.tw * 0.45;
    const el = document.createElement("div");
    el.className = magic ? "bk-bolt magic" : "bk-bolt";
    const turn = Math.atan2(b.y - a.y, b.x - a.x);
    host.appendChild(el);
    el.animate(
      [{ transform: `translate(${a.x}px,${a.y - lift}px) rotate(${turn}rad)` }, { transform: `translate(${b.x}px,${b.y - lift}px) rotate(${turn}rad)` }],
      { duration: 340 / speed.current, easing: "linear", fill: "forwards" },
    ).onfinish = () => el.remove();
  }, []);

  const play = useCallback(async (state: BattleState, events: BattleEvent[]) => {
    const mine = ++run.current;
    setBusy(true);
    let last = new Map<string, UnitView>();
    setViews((v) => { last = new Map(v.map((u) => [u.id, u])); return v; });
    const vol = (v: number) => v * loud.current;
    for (const e of events) {
      if (run.current !== mine) return;
      const now = new Map(e.view.map((u) => [u.id, u]));
      const a = e.actorId ? now.get(e.actorId) : undefined;
      const t = e.targetId ? now.get(e.targetId) : undefined;
      if (e.text && e.kind !== "move") setLine({ text: e.text, dice: e.dice });
      if (e.kind === "move" && a && e.path) {
        for (const c of e.path) {
          if (run.current !== mine) return;
          setViews((v) => v.map((u) => (u.id === a.id ? { ...u, x: c.x, y: c.y, fx: Math.sign(c.x - u.x) || u.fx, fy: Math.sign(c.y - u.y) } : u)));
          animate(a.id, [{ transform: "translateY(0)" }, { transform: "translateY(-14%) rotate(3deg)" }, { transform: "translateY(0)" }], 200);
          await wait(215);
        }
      }
      if (run.current !== mine) return;
      setViews(e.view);
      if ((e.kind === "strike" || e.kind === "shot") && a && t) {
        const g = geoRef.current;
        const p = g.mid(a), q = g.mid(t);
        const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        const k = e.kind === "strike" ? g.tw * 0.42 : -g.tw * 0.1;
        const dx = ((q.x - p.x) / d) * k, dy = ((q.y - p.y) / d) * k;
        animate(a.id, [{ transform: "none" }, { transform: `translate(${-dx * 0.3}px,${-dy * 0.3}px) rotate(${dx > 0 ? -7 : 7}deg)`, offset: 0.35 }, { transform: `translate(${dx}px,${dy}px) rotate(${dx > 0 ? 9 : -9}deg)`, offset: 0.7 }, { transform: "none" }], 560);
        if (e.kind === "shot") fly(a, t, false);
      }
      if (vol(1) > 0 && speed.current < 4) {
        if (e.kind === "hit") { playSwordClash(vol(0.45)); playThud(vol(e.crit ? 0.7 : 0.45)); }
        else if (e.kind === "parry") playSwordClash(vol(0.35));
        else if (e.kind === "miss") playThud(vol(0.15));
        else if (e.kind === "fall") playThud(vol(0.7));
        else if (e.kind === "round") playDiceRoll(vol(0.3));
        else if (e.kind === "spell" || e.kind === "spell-fail") playSpellChime(e.kind === "spell-fail", vol(0.4));
      }
      if (e.kind === "miss" && t) {
        float(t.id, "daneben", "soft");
        animate(t.id, [{ transform: "none" }, { transform: "translateX(-14%) rotate(-6deg)" }, { transform: "none" }], 380);
      }
      if (e.kind === "parry" && t) {
        float(t.id, "abgewehrt", "soft");
        animate(t.id, [{ transform: "none" }, { transform: "translateY(5%) scale(.96)" }, { transform: "none" }], 280);
      }
      if ((e.kind === "spell" || e.kind === "spell-fail") && a && t && a.id !== t.id) { fly(a, t, true); await wait(330); }
      if ((e.kind === "hit" || e.kind === "spell") && t && e.amount) {
        float(t.id, `−${e.amount}`, e.crit ? "big" : "");
        setFlash(t.id);
        const f = setTimeout(() => { timers.current.delete(f); setFlash(null); }, 110);
        timers.current.add(f);
        animate(t.id, [{ transform: "none" }, { transform: "translateX(11%) rotate(9deg)" }, { transform: "translateX(-8%) rotate(-7deg)" }, { transform: "translateX(4%) rotate(3deg)" }, { transform: "none" }], 460);
        if (e.crit && speed.current < 4 && !still()) setZoom(t.id);
      }
      if (e.kind === "fall" && t) animate(t.id, [{ transform: "none" }, { transform: "rotate(94deg) translateY(4%)", offset: 0.7 }, { transform: "rotate(86deg)" }], 620, true);
      if (e.kind === "flee" && a) animate(a.id, [{ transform: "none" }, { transform: "translate(60%,-40%)" }, { transform: "translate(320%,-150%)" }], 1200, true);
      if (e.kind === "potion" && a) float(a.id, `+${e.amount}`, "good");
      if (e.kind === "wound" && t) float(t.id, "Wunde!", "big");
      if (e.kind === "idea" && a) animate(a.id, [{ transform: "none" }, { transform: "translateY(-12%)" }, { transform: "none" }], 420);
      if (e.kind === "idea-win" && a) float(a.id, "gelungen", "good");
      if (e.kind === "idea-fail" && a) float(a.id, "misslungen", "soft");
      await wait((PACE[e.kind] ?? 0) + (e.crit ? 550 : 0));
      setZoom(null);
    }
    if (run.current !== mine) return;
    // Ziel nachziehen, wenn das bisherige ausgeschaltet ist.
    const hero = unit(state, "hero");
    setTargetId((old) => {
      const o = unit(state, old);
      if (o && inPlay(o)) return old;
      if (!hero) return null;
      const chance = (f: BattleUnit) => odds(state, hero, f, "angriff")?.chance ?? approach(state, hero, f, "angriff")?.odds.chance ?? 0;
      return enemiesOf(state, hero).sort((x, y) => chance(y) - chance(x))[0]?.id ?? null;
    });
    if (state.phase === "ongoing") setLine((l) => ({ text: hero && !hero.moved && !hero.acted ? "Du bist am Zug." : l.text, dice: l.dice }));
    setBusy(false);
  }, [animate, fly, float, wait]);

  useEffect(() => {
    let gone = false;
    // Erst die Figuren laden, dann zuschlagen – aber höchstens kurz warten.
    const pictures = [`boden-${place.ground}`].map(battleImage).concat(battle.units.map((u) => lookOf(u.figure).body ?? "")).filter(Boolean);
    const ready = Promise.all(pictures.map((src) => { const i = new Image(); i.src = src; return i.decode().catch(() => undefined); }));
    void Promise.race([ready, new Promise((ok) => setTimeout(ok, 3000))]).then(() => { if (!gone) void play(battle, opening); });
    return () => { gone = true; };
  }, [battle, opening, place, play]);

  const hero = unit(battle, "hero");
  const mine = !busy && battle.phase === "ongoing" && active(battle)?.id === "hero";
  const target = unit(battle, targetId);

  /** Nach der Handlung: weiter, sobald nichts mehr zu tun ist. */
  const after = (events: BattleEvent[]) => {
    if (!hero || events.length === 0) return;
    setOpen(null);
    const canWalk = battle.phase === "ongoing" && inPlay(hero) && reachable(battle, hero).length > 0;
    const more = battle.phase === "ongoing" && (!hero.acted || canWalk) ? [] : advance(battle);
    void play(battle, [...events, ...more]);
  };
  const endTurn = () => { setOpen(null); void play(battle, advance(battle)); };
  const rollOut = () => {
    setAuto(true); setOpen(null);
    speed.current = 5;
    void play(battle, advance(battle, true));
  };
  const command = (o: GroupOrder) => { setOrder(o); battle.groupOrder = o; };
  const aim = (id: string) => { setTargetId(id); battle.focusId = id; };

  // ── Was gerade möglich ist ─────────────────────────────────────
  const walks: Reach[] = hero && mine ? reachable(battle, hero) : [];
  const walkAt = new Map(walks.map((r) => [`${r.cell.x},${r.cell.y}`, r]));
  const plan = (k: Strike): { o: Odds; go: Reach | null } | null => {
    if (!hero || !target || !mine || hero.acted || hero.noAttack) return null;
    const direct = odds(battle, hero, target, k);
    if (direct) return { o: direct, go: null };
    const a = approach(battle, hero, target, k);
    return a ? { o: a.odds, go: a.reach } : null;
  };
  const plans = { angriff: plan("angriff"), wucht: plan("wucht"), finte: plan("finte") };
  const go = plans.angriff?.go;
  const shooting = !!plans.angriff?.o.shot;
  const strikeHint = (k: Strike) => {
    const p = plans[k];
    if (!mine || !hero) return "";
    if (hero.acted) return t("schon gehandelt");
    if (!p) return k === "finte" && shooting ? t("nur im Nahkampf") : t("nicht erreichbar");
    return t("{chance} %, {avg} Schaden", { vars: { chance: Math.round(p.o.chance * 100), avg: Math.round(p.o.avg) } });
  };
  const strikeNow = (k: Strike) => { if (targetId) after(heroStrike(battle, targetId, k)); };
  const known = hero ? SPELLS.filter((s) => s.combat && hero.spells?.[s.id] !== undefined) : [];
  const spellOpen = (s: (typeof SPELLS)[number]) =>
    !!hero && spellUsable(hero, s) && (s.combat === "buff" || (!!target && inPlay(target) && canSee(battle, hero, target)));

  const vMap = new Map(views.map((v) => [v.id, v]));
  const cells: { c: Cell; cls: string; pts: string }[] = [];
  for (let y = 0; y < FIELD_H; y++)
    for (let x = 0; x < FIELD_W; x++) {
      const key = `${x},${y}`;
      const w = walkAt.get(key);
      const u = views.find((v) => !v.out && v.x === x && v.y === y);
      const side = u ? unit(battle, u.id)?.side : null;
      const cls = go && go.cell.x === x && go.cell.y === y ? "walk go" : w ? (w.risk ? "walk risk" : "walk")
        : mine && side === "foe" ? (u?.id === targetId ? "aim" : "foe") : mine && u?.id === "hero" ? "me" : "";
      cells.push({ c: { x, y }, cls, pts: [geo.at(x, y), geo.at(x + 1, y), geo.at(x + 1, y + 1), geo.at(x, y + 1)].map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") });
    }
  const left = geo.at(0, FIELD_H), front = geo.at(FIELD_W, FIELD_H), right = geo.at(FIELD_W, 0);
  const edge = geo.tw * 0.17;
  const m = geo.tw / 2 / TEXTURE, n = geo.th / 2 / TEXTURE;
  const zoomed = zoom ? vMap.get(zoom) : null;
  const cam = zoomed ? (() => { const p = geo.mid(zoomed); return { transformOrigin: `${p.x}px ${p.y}px`, transform: "scale(1.45)" }; })() : { transform: "none" };
  const figH = geo.tw * 1.12, figW = figH * 0.78;
  const face = (u: BattleUnit) => {
    const l = lookOf(u.figure);
    return u.id === "hero" && heroHead ? { ...l, head: heroHead } : l;
  };
  const portrait = (u: BattleUnit) => {
    const { head } = face(u);
    return head ? <img src={head} alt="" /> : <Token name={plain(u)} />;
  };
  const mates = battle.units.filter((u) => u.side === "hero" && u.id !== "hero");
  // Auf dem Handy stünden die Namen übereinander: Dort tragen nur Held und Ziel einen.
  const named = (u: BattleUnit) => geo.tw >= 70 || u.id === "hero" || u.id === targetId;
  const queue = [...new Set(battle.order)].map((id) => unit(battle, id)).filter((u): u is BattleUnit => !!u);
  // Wer genau vor dem Helden oder vor dem Ziel steht, wird durchscheinend. Das Ziel selbst bleibt immer sichtbar.
  const seen = mine ? [vMap.get("hero"), targetId ? vMap.get(targetId) : undefined] : [];
  const veiled = (v: UnitView) => v.id !== targetId && seen.some((o) => o && !o.out && o.x + 1 === v.x && o.y + 1 === v.y);
  const canFlee = mine && !!hero && !hero.acted && !hero.moved && !hero.noAttack;
  const over = !busy && battle.phase !== "ongoing";
  const rounds = battle.round === 1 ? t("einer Runde") : t("{n} Runden", { vars: { n: battle.round } });
  const notes = plans.angriff?.o.notes ?? [];

  // ── Was der Spieler jetzt tun kann, in ganzen Sätzen ───────────
  const canWalk = walks.length > 0;
  const aimed = { ziel: target ? <b>{battle.lang === "de" ? plain(target) : target.name}</b> : null, knopf: shooting ? t("Schießen") : t("Angriff"), gruende: notes.length ? ` (${notes.join(", ")})` : "" };
  const prompt = !hero || !mine ? null
    : hero.acted ? (canWalk ? t("Du kannst noch auf ein gelbes Feld gehen. Sonst tippe auf „Zug beenden“.") : t("Tippe auf „Zug beenden“."))
    : hero.noAttack ? t("Angreifen geht gerade nicht. Geh auf ein gelbes Feld oder nimm Deckung.")
    : plans.angriff && target ? <>
        <Satz teile={aimed}>{go && shooting ? t("Mit „{knopf}“ gehst du ein Stück und schießt auf {ziel}{gruende}.")
          : go ? t("Mit „{knopf}“ gehst du zu {ziel} und schlägst zu{gruende}.")
          : shooting ? t("Mit „{knopf}“ schießt du auf {ziel}{gruende}.")
          : t("Mit „{knopf}“ schlägst du auf {ziel} ein{gruende}.")}</Satz>{!!go?.risk && ` ${t("Vorsicht: Beim Weggehen schlägt ein Gegner nach.")}`}</>
    : <Satz teile={aimed}>{canWalk ? t("{ziel} ist nicht zu erreichen. Tippe auf ein gelbes Feld, um näher heranzugehen.") : t("{ziel} ist nicht zu erreichen. Nimm Deckung oder beende den Zug.")}</Satz>;
  const hurt = hero ? battle.units.find((u) => u.side === "hero" && u.id !== "hero" && inPlay(u) && u.le < u.leMax * 0.7) : undefined;
  const hints = ideaHints(place, hurt ? plain(hurt) : null, battle.lang);
  const tip = hero?.acted ? t("Danach ziehen die anderen.")
    : canWalk ? t("Gegner antippen: anderes Ziel. Gelbes Feld: gehen.") : t("Gegner antippen: anderes Ziel.");

  return (
    <div className={`bk ${place.dark ? "dark" : ""}`} role="dialog" aria-modal="true" aria-label={t("Kampf")} data-battle={battle.phase} data-turn={mine ? "hero" : ""}>
      <div className="bk-back" style={{ backgroundImage: `url(${back || battleImage("hintergrund")})` }} aria-hidden="true" />
      <div className="bk-top">
        <span className="bk-round">{battle.round ? t("Runde {round}", { vars: { round: battle.round } }) : where}</span>
        {queue.map((u) => {
          const foe = u.side === "foe", out = !!vMap.get(u.id)?.out;
          const cls = `bk-chip ${foe ? "foe" : ""} ${mine && u.id === "hero" ? "on" : ""} ${foe && mine && u.id === targetId ? "aimed" : ""} ${out ? "done" : ""}`;
          // Auch hier wählbar: Auf dem Feld kann eine Figur eine andere verdecken.
          return foe
            ? <button key={u.id} type="button" className={cls} disabled={!mine || out} aria-label={t("Ziel: {n}", { vars: { n: plain(u) } })} onClick={() => aim(u.id)}>{portrait(u)}</button>
            : <span key={u.id} className={cls} title={plain(u)}>{portrait(u)}</span>;
        })}
      </div>

      <div className="bk-stage" ref={stage}>
        <div className="bk-cam" style={cam} ref={layer}>
          <svg className="bk-net" aria-hidden="true">
            <polygon className="side" style={{ fill: "#3a2916" }} points={`${left.x},${left.y} ${front.x},${front.y} ${front.x},${front.y + edge} ${left.x},${left.y + edge}`} />
            <polygon className="side" style={{ fill: "#25190c" }} points={`${front.x},${front.y} ${right.x},${right.y} ${right.x},${right.y + edge} ${front.x},${front.y + edge}`} />
          </svg>
          <img className="bk-ground" src={battleImage(`boden-${place.ground}`)} alt="" width={FIELD_W * TEXTURE} height={FIELD_H * TEXTURE} style={{ transform: `matrix(${m},${n},${-m},${n},${geo.ox},${geo.oy})` }} />
          <svg className="bk-net">
            {cells.map(({ c, cls, pts }) => {
              const w = walkAt.get(`${c.x},${c.y}`);
              const move = () => after(heroMove(battle, c));
              return w ? (
                <polygon key={`${c.x},${c.y}`} className={cls} points={pts} role="button" tabIndex={0}
                  aria-label={w.risk ? t("Auf Feld {x}/{y} gehen, Gegner schlagen nach", { vars: { x: c.x + 1, y: c.y + 1 } }) : t("Auf Feld {x}/{y} gehen", { vars: { x: c.x + 1, y: c.y + 1 } })}
                  onClick={move} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); move(); } }} />
              ) : <polygon key={`${c.x},${c.y}`} className={cls} points={pts} />;
            })}
          </svg>
          {battle.rocks.map((r, i) => {
            const p = geo.mid(r);
            const w = geo.tw * (i % 2 ? 0.92 : 0.84);
            const prop = place.props[i % place.props.length];
            return <img key={i} className={`bk-rock ${prop === "fels" ? place.ground : ""}`} src={battleImage(prop === "fels" ? `fels${(i % 2) + 1}` : prop)} alt="" style={{ width: w, left: p.x - w / 2, top: p.y - w * 0.63, zIndex: (r.x + r.y) * 10 + 4 }} />;
          })}
          {battle.units.map((u) => {
            const v = vMap.get(u.id);
            if (!v) return null;
            const p = geo.mid(v);
            const foe = u.side === "foe";
            const look = face(u);
            const h = figH * look.scale, w = figW * look.scale;
            // Die Bilder blicken nach rechts; für links wird gespiegelt. Bei genau
            // vorn oder hinten bleibt die letzte Seite.
            const sideways = v.fx - v.fy;
            if (sideways) flips.current.set(u.id, sideways < 0);
            const flip = flips.current.get(u.id) ?? foe;
            const turn = Math.atan2((v.fx + v.fy) * geo.th, (v.fx - v.fy) * geo.tw);
            return (
              <div key={u.id} className={`bk-fig ${foe ? "foe" : ""} ${mine && u.id === "hero" ? "on" : ""} ${v.out ? "out" : ""} ${foe && mine && !v.out ? "tap" : ""} ${!v.out && veiled(v) ? "veil" : ""}`}
                style={{ transform: `translate(${p.x}px,${p.y}px)`, zIndex: (v.x + v.y) * 10 + 5 }}>
                <button type="button" className="bk-body" ref={(el) => { if (el) bodies.current.set(u.id, el); else bodies.current.delete(u.id); }}
                  disabled={!foe || !mine || v.out} tabIndex={foe && mine && !v.out ? 0 : -1}
                  aria-label={foe ? t("{n} als Ziel wählen, {le} von {leMax} Leben", { vars: { n: plain(u), le: v.le, leMax: u.leMax } }) : t("{n}, {le} von {leMax} Leben", { vars: { n: plain(u), le: v.le, leMax: u.leMax } })}
                  onClick={() => aim(u.id)} style={{ width: geo.tw * 0.4, height: h * 0.86, left: -geo.tw * 0.2, top: -h * 0.86 }}>
                  <span className="bk-base"><span className="bk-look" style={{ transform: `scaleY(${geo.th / geo.tw}) rotate(${Math.atan2(Math.sin(turn) * (geo.tw / geo.th), Math.cos(turn))}rad)`, ["--r" as string]: `${geo.tw * 0.36}px` }} /></span>
                  {look.body
                    ? <img className={`bk-img ${flash === u.id ? "white" : ""}`} src={look.body} alt="" draggable={false} style={{ width: w, height: h, marginLeft: -w / 2, transform: flip ? "scaleX(-1)" : undefined }} />
                    : <span className={`bk-img bk-piece ${flash === u.id ? "white" : ""}`} style={{ width: geo.tw * 0.56, marginLeft: -geo.tw * 0.28 }}><Token name={plain(u)} /></span>}
                  {v.guard && <svg className="bk-shield" viewBox="0 0 24 28"><path d="M2 3 L12 1 L22 3 V14 Q21 22 12 27 Q3 22 2 14Z" /></svg>}
                  <span className="bk-tag">{named(u) && plain(u)}
                    {v.wounds > 0 && !v.out && <span className="bk-wounds" role="img" aria-label={v.wounds === 1 ? t("1 Wunde") : t("{n} Wunden", { vars: { n: v.wounds } })}> {"✚".repeat(v.wounds)}</span>}
                    {v.effect && <span className="bk-fx"> · {v.effect}</span>}
                    <span className="bk-hp" style={{ display: "block", width: geo.tw * 0.56 }}><i style={{ width: `${Math.round((v.le / u.leMax) * 100)}%` }} /></span>
                  </span>
                </button>
              </div>
            );
          })}
          {nums.map((x) => {
            const v = vMap.get(x.id);
            if (!v) return null;
            const p = geo.mid(v);
            return <span key={x.key} className={`bk-num ${x.tone}`} style={{ left: p.x, top: p.y - figH * 0.92 }} onAnimationEnd={() => setNums((l) => l.filter((y) => y.key !== x.key))}>{t(x.text)}</span>;
          })}
        </div>
      </div>

      <div className="bk-low">
        <div className={`bk-say ${mine ? "mine" : ""}`} aria-live="polite">
          {mine && hero ? <><b className="bk-turn">{t("Du bist dran!")}</b> {prompt}</> : t(line.text)}
          <small>{mine ? tip : line.dice ?? (over ? "\u00a0" : t("Die anderen ziehen, gleich bist du wieder dran."))}</small>
        </div>
        {!over && <div className="bk-tools">
          <button type="button" aria-pressed={fast} onClick={() => setFast((f) => !f)}>{fast ? t("Tempo: schnell") : t("Tempo: normal")}</button>
          <button type="button" disabled={!mine} onClick={rollOut}>{t("Kampf auswürfeln")}</button>
        </div>}
      </div>

      <div className="bk-bar">
        {open === "idea" && mine && hero && !hero.acted && (
          <IdeaPanel battle={battle} targetId={targetId} ask={askIdea} hints={hints} onClose={() => setOpen(null)} onDare={(i) => after(heroIdea(battle, i, targetId))} />
        )}
        {open === "spells" && mine && hero && !hero.acted && (
          <div className="bk-pop">
            {known.map((s) => (
              <button key={s.id} type="button" disabled={!spellOpen(s)} onClick={() => after(heroCast(battle, s.id, targetId))}>
                {t(s.name)}<small>{s.combat === "buff" ? t("ab {n} AsP, auf dich", { vars: { n: spellCost(s) } }) : target ? t("ab {n} AsP, auf {ziel}", { vars: { n: spellCost(s), ziel: plain(target) } }) : t("ab {n} AsP", { vars: { n: spellCost(s) } })}</small>
              </button>
            ))}
          </div>
        )}
        <div className="bk-acts">
          <div className="bk-strikes">
          <button type="button" className={`bk-main ${mine && battle.round <= 2 ? "lure" : ""}`} disabled={!plans.angriff} onClick={() => strikeNow("angriff")}><Ink name={shooting ? "bogen" : "schwert"} />{shooting ? t("Schießen") : t("Angriff")}<small>{strikeHint("angriff")}</small></button>
          <button type="button" disabled={!plans.wucht} onClick={() => strikeNow("wucht")}><Ink name={shooting ? "bogen" : "axt"} />{shooting ? t("Genau zielen") : t("Wuchtschlag")}<small>{plans.wucht && !shooting ? t("{chance}, danach offen", { vars: { chance: strikeHint("wucht") } }) : strikeHint("wucht")}</small></button>
          <button type="button" disabled={!plans.finte} onClick={() => strikeNow("finte")}><Ink name="finte" />{t("Finte")}<small>{strikeHint("finte")}</small></button>
          <button type="button" disabled={!mine || !!hero?.acted} aria-expanded={open === "idea"} onClick={() => setOpen((x) => (x === "idea" ? null : "idea"))}><Ink name="gedanke" />{t("Eigene Idee")}<small>{t("frei beschreiben")}</small></button>
          </div>
          <div className="bk-more">
          <button type="button" disabled={!mine || !!hero?.acted} onClick={() => after(heroGuard(battle))}><Ink name="schild" />{t("Deckung")}<small>{t("Abwehr +{n}", { vars: { n: GUARD_PA } })}</small></button>
          {known.length > 0 && <button type="button" disabled={!mine || !!hero?.acted} aria-expanded={open === "spells"} onClick={() => setOpen((x) => (x === "spells" ? null : "spells"))}><Ink name="stern" />{t("Zauber")}<small>{t("{n} AsP", { vars: { n: vMap.get("hero")?.ae ?? hero?.ae ?? 0 } })}</small></button>}
          <button type="button" disabled={!mine || !!hero?.acted || !hero?.potions || (hero.le >= hero.leMax && !hero.wounds)} onClick={() => after(heroPotion(battle))}><Ink name="trank" />{t("Heiltrank")}<small>{hero?.potions ? t("{potions} dabei", { vars: { potions: hero.potions } }) : t("leer")}</small></button>
          <button type="button" disabled={!canFlee} title={t("Ihr zieht euch zurück")} onClick={() => after(heroFlee(battle))}><Ink name="flucht" />{t("Flucht")}<small>{canFlee && hero ? t("Chance {n} %", { vars: { n: Math.round(fleeChance(battle, hero) * 100) } }) : t("nur am Zuganfang")}</small></button>
          <button type="button" className={mine && hero?.acted ? "bk-main" : ""} disabled={!mine} onClick={endTurn}><Ink name="sanduhr" />{t("Zug beenden")}<small>{hero?.acted ? t("fertig") : t("abwarten")}</small></button>
          </div>
        </div>
        {mates.length > 0 && (
          <div className="bk-orders" role="group" aria-label={t("Anweisung an die Gefährten")}>
            <span>{t(mates.length > 1 ? "{names} sollen …" : "{names} soll …", { vars: { names: list(mates.map(plain), t) } })}</span>
            {ORDERS.map((o) => <button key={o.id} type="button" aria-pressed={order === o.id} onClick={() => command(o.id)}>{t(o.title)}</button>)}
          </div>
        )}
      </div>

      {over && hero && (
        <div className="bk-over">
          <div className="bk-start">
            <h1>{battle.phase === "victory" ? t("Ihr habt gewonnen") : battle.phase === "aborted" ? t("Ihr seid entkommen") : t("Ihr seid geschlagen")}</h1>
            <InkRule />
            <p>{battle.phase === "victory"
              ? t("Nach {rounds} ist es vorbei. {name} hat noch {le} von {leMax} Leben.", { vars: { rounds, name: hero.name, le: hero.le, leMax: hero.leMax } })
              : battle.phase === "aborted" ? t("Nach {rounds} lasst ihr den Kampf hinter euch. {name} hat noch {le} von {leMax} Leben.", { vars: { rounds, name: hero.name, le: hero.le, leMax: hero.leMax } })
              : t("In Runde {round} geht {name} zu Boden.", { vars: { round: battle.round, name: hero.name } })}</p>
            {hero.wounds > 0 && battle.phase !== "defeat" && <p>{hero.wounds === 1
              ? t("Eine Wunde bleibt: Angriff und Abwehr −1, bis sie versorgt ist. Rast, Heilkunde, Heiltrank oder Heilzauber helfen.")
              : t("{wounds} Wunden bleiben: Angriff und Abwehr −{wounds}, bis alle versorgt sind. Rast, Heilkunde, Heiltrank oder Heilzauber helfen.", { vars: { wounds: hero.wounds } })}</p>}
            {aftermath(battle, t).map((x) => <p key={x}>{x}</p>)}
            <button type="button" className="bk-main" autoFocus onClick={() => onDone(battle)}>{t("Weiter")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
