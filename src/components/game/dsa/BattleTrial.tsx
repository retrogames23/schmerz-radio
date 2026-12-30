import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { playDiceRoll, playSpellChime, playSwordClash, playThud } from "@/audio/sfx";
import {
  active, advance, approach, canSee, enemiesOf, FIELD_H, FIELD_W, GUARD_PA, heroCast, heroGuard, heroMove, heroPotion,
  heroStrike, inPlay, odds, reachable, unit,
  type BattleEvent, type BattleState, type BattleUnit, type Cell, type GroupOrder, type Odds, type Reach, type Strike, type UnitView,
} from "@/game/dsa/battle";
import { spellCost, spellUsable } from "@/game/dsa/combat";
import { SPELLS } from "@/game/dsa/rules/spells";
import { createTrial, TRIAL_HEROES, type TrialHeroId, type TrialLevel } from "@/game/dsa/battleTrial";
import imgGround from "@/assets/dsa/kampf/waldboden.webp";
import imgBack from "@/assets/dsa/kampf/hintergrund.webp";
import imgRock1 from "@/assets/dsa/kampf/fels1.webp";
import imgRock2 from "@/assets/dsa/kampf/fels2.webp";
import imgKrieger from "@/assets/dsa/kampf/krieger.webp";
import imgStreuner from "@/assets/dsa/kampf/streuner.webp";
import imgElf from "@/assets/dsa/kampf/elf.webp";
import imgMagier from "@/assets/dsa/kampf/magier.webp";
import imgYelva from "@/assets/dsa/kampf/yelva.webp";
import imgBrem from "@/assets/dsa/kampf/brem.webp";
import imgAnfuehrer from "@/assets/dsa/kampf/anfuehrer.webp";
import imgSchlaeger from "@/assets/dsa/kampf/schlaeger.webp";
import imgSchlaeger2 from "@/assets/dsa/kampf/schlaeger2.webp";
import imgSchuetze from "@/assets/dsa/kampf/schuetze.webp";
import kopfKrieger from "@/assets/dsa/kampf/kopf-krieger.webp";
import kopfStreuner from "@/assets/dsa/kampf/kopf-streuner.webp";
import kopfElf from "@/assets/dsa/kampf/kopf-elf.webp";
import kopfMagier from "@/assets/dsa/kampf/kopf-magier.webp";
import kopfYelva from "@/assets/dsa/kampf/kopf-yelva.webp";
import kopfBrem from "@/assets/dsa/kampf/kopf-brem.webp";
import kopfAnfuehrer from "@/assets/dsa/kampf/kopf-anfuehrer.webp";
import kopfSchlaeger from "@/assets/dsa/kampf/kopf-schlaeger.webp";
import kopfSchlaeger2 from "@/assets/dsa/kampf/kopf-schlaeger2.webp";
import kopfSchuetze from "@/assets/dsa/kampf/kopf-schuetze.webp";
import "./battle.css";

/**
 * Probekampf auf dem schrägen Kampffeld. Die Regeln stehen in
 * `game/dsa/battle.ts`; hier werden nur die Ereignisse abgespielt und die
 * Entscheidungen des Spielers entgegengenommen.
 */

/** Bild der ganzen Figur (blickt nach rechts) und ihr Porträt. */
type Look = { body: string; head: string };
const HEROES: Record<TrialHeroId, Look> = {
  krieger: { body: imgKrieger, head: kopfKrieger }, streuner: { body: imgStreuner, head: kopfStreuner },
  elf: { body: imgElf, head: kopfElf }, magier: { body: imgMagier, head: kopfMagier },
};
const FIGURES: Record<string, Look> = {
  yelva: { body: imgYelva, head: kopfYelva }, brem: { body: imgBrem, head: kopfBrem },
  anfuehrer: { body: imgAnfuehrer, head: kopfAnfuehrer }, schuetze: { body: imgSchuetze, head: kopfSchuetze },
  schlaeger: { body: imgSchlaeger, head: kopfSchlaeger }, schlaeger2: { body: imgSchlaeger2, head: kopfSchlaeger2 },
};
const LEVELS: { id: TrialLevel; title: string; hint: string }[] = [
  { id: "leicht", title: "Leicht", hint: "zwei Gegner" },
  { id: "normal", title: "Normal", hint: "drei Gegner" },
  { id: "schwer", title: "Schwer", hint: "vier Gegner" },
];
const ORDERS: { id: GroupOrder; title: string }[] = [
  { id: "frei", title: "nach Gefühl" },
  { id: "fokus", title: "mein Ziel" },
  { id: "schutz", title: "schützt mich" },
];
/** Dauer je Ereignis in Millisekunden bei normalem Tempo. */
const PACE: Partial<Record<BattleEvent["kind"], number>> = {
  round: 500, strike: 430, shot: 460, miss: 650, parry: 700, hit: 850, fall: 900, flee: 1100, guard: 600, potion: 900, spell: 1300, "spell-fail": 1100, effect: 0, end: 500,
};
const TEXTURE = 150;

const pct = (o: Odds) => `${Math.round(o.chance * 100)} %`;
const plain = (u: { name: string }) => u.name.replace(/^der /, "");

const list = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(", ")} und ${n[n.length - 1]}` : n[0]);

/** Was der Kampf hinterlässt: gefallene Gefährten, besiegte und geflohene Gegner. */
function aftermath(s: BattleState): string[] {
  const names = (side: string, test: (u: BattleUnit) => boolean) =>
    s.units.filter((u) => u.id !== "hero" && u.side === side && test(u)).map(plain);
  const out: string[] = [];
  const hurt = names("hero", (u) => u.le <= 0);
  const beaten = names("foe", (u) => u.le <= 0);
  const gone = names("foe", (u) => u.le > 0 && !!u.outOfFight);
  if (hurt.length) out.push(`Am Boden: ${list(hurt)}.`);
  if (beaten.length) out.push(`Besiegt: ${list(beaten)}.`);
  if (gone.length) out.push(`Entkommen: ${list(gone)}.`);
  return out;
}

export function BattleTrial({ volume = 0, onLeave }: { volume?: number; onLeave?: () => void }) {
  const [heroId, setHeroId] = useState<TrialHeroId>("krieger");
  const [level, setLevel] = useState<TrialLevel>("normal");
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [views, setViews] = useState<UnitView[]>([]);
  const [line, setLine] = useState<{ text: string; dice?: string }>({ text: "" });
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(false);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [spells, setSpells] = useState(false);
  const [order, setOrder] = useState<GroupOrder>("frei");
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

  const start = () => {
    const s = createTrial(heroId, level);
    s.groupOrder = order;
    bodies.current.forEach((b) => b.getAnimations?.().forEach((x) => x.cancel()));
    setAuto(false); setSpells(false); setTargetId(null); setNums([]);
    setBattle(s);
    // Anfangsaufstellung zeigen, bevor die erste Runde läuft.
    setViews(s.units.map((u) => ({ id: u.id, x: u.x, y: u.y, fx: u.fx, fy: u.fy, le: u.le, ae: u.ae, rs: u.rs, out: false, guard: false })));
    speed.current = fast ? 2.2 : 1;
    void play(s, advance(s));
  };

  const hero = battle ? unit(battle, "hero") : null;
  const mine = !!battle && !busy && battle.phase === "ongoing" && active(battle)?.id === "hero";
  const target = battle ? unit(battle, targetId) : null;

  /** Nach der Handlung: weiter, sobald nichts mehr zu tun ist. */
  const after = (events: BattleEvent[]) => {
    if (!battle || !hero || events.length === 0) return;
    setSpells(false);
    const canWalk = battle.phase === "ongoing" && inPlay(hero) && reachable(battle, hero).length > 0;
    const more = battle.phase === "ongoing" && (!hero.acted || canWalk) ? [] : advance(battle);
    void play(battle, [...events, ...more]);
  };
  const endTurn = () => { if (battle) { setSpells(false); void play(battle, advance(battle)); } };
  const rollOut = () => {
    if (!battle) return;
    setAuto(true); setSpells(false);
    speed.current = 5;
    void play(battle, advance(battle, true));
  };
  const command = (o: GroupOrder) => { setOrder(o); if (battle) battle.groupOrder = o; };
  const aim = (id: string) => { setTargetId(id); if (battle) battle.focusId = id; };

  // ── Was gerade möglich ist ─────────────────────────────────────
  const walks: Reach[] = battle && hero && mine ? reachable(battle, hero) : [];
  const walkAt = new Map(walks.map((r) => [`${r.cell.x},${r.cell.y}`, r]));
  const plan = (k: Strike): { o: Odds; go: Reach | null } | null => {
    if (!battle || !hero || !target || !mine || hero.acted || hero.noAttack) return null;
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
    if (hero.acted) return "schon gehandelt";
    if (!p) return k === "finte" && shooting ? "nur im Nahkampf" : "nicht erreichbar";
    return `${pct(p.o)}, ${Math.round(p.o.avg)} Schaden`;
  };
  const strikeNow = (k: Strike) => { if (battle && targetId) after(heroStrike(battle, targetId, k)); };
  const known = hero ? SPELLS.filter((s) => s.combat && hero.spells?.[s.id] !== undefined) : [];
  const spellOpen = (s: (typeof SPELLS)[number]) =>
    !!battle && !!hero && spellUsable(hero, s) && (s.combat === "buff" || (!!target && inPlay(target) && canSee(battle, hero, target)));

  const vMap = new Map(views.map((v) => [v.id, v]));
  const cells: { c: Cell; cls: string; pts: string }[] = [];
  for (let y = 0; y < FIELD_H; y++)
    for (let x = 0; x < FIELD_W; x++) {
      const key = `${x},${y}`;
      const w = walkAt.get(key);
      const u = views.find((v) => !v.out && v.x === x && v.y === y);
      const side = u && battle ? unit(battle, u.id)?.side : null;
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
  const face = (u: { id: string; figure: string }) => (u.id === "hero" ? HEROES[heroId] : FIGURES[u.figure]);
  const queue = battle ? battle.order.map((id) => unit(battle, id)).filter((u): u is BattleUnit => !!u) : [];
  // Wer genau vor dem Helden oder vor dem Ziel steht, wird durchscheinend.
  const seen = mine ? [vMap.get("hero"), targetId ? vMap.get(targetId) : undefined] : [];
  const veiled = (v: UnitView) => seen.some((o) => o && !o.out && o.x + 1 === v.x && o.y + 1 === v.y);
  const over = !!battle && !busy && battle.phase !== "ongoing";
  const notes = plans.angriff?.o.notes ?? [];

  return (
    <div className="bk" style={{ backgroundImage: `url(${imgBack})` }} data-battle={battle?.phase ?? "start"} data-turn={mine ? "hero" : ""}>
      <div className="bk-top">
        <span className="bk-round">{battle?.round ? `Runde ${battle.round}` : "Waldlichtung"}</span>
        {queue.map((u) => {
          const foe = u.side === "foe", out = !!vMap.get(u.id)?.out;
          const cls = `bk-chip ${foe ? "foe" : ""} ${mine && u.id === "hero" ? "on" : ""} ${foe && mine && u.id === targetId ? "aimed" : ""} ${out ? "done" : ""}`;
          // Auch hier wählbar: Auf dem Feld kann eine Figur eine andere verdecken.
          return foe
            ? <button key={u.id} type="button" className={cls} disabled={!mine || out} aria-label={`Ziel: ${plain(u)}`} onClick={() => aim(u.id)}><img src={face(u).head} alt="" /></button>
            : <span key={u.id} className={cls}><img src={face(u).head} alt={plain(u)} /></span>;
        })}
      </div>

      <div className="bk-stage" ref={stage}>
        <div className="bk-cam" style={cam} ref={layer}>
          <svg className="bk-net" aria-hidden="true">
            <polygon className="side" style={{ fill: "#3a2916" }} points={`${left.x},${left.y} ${front.x},${front.y} ${front.x},${front.y + edge} ${left.x},${left.y + edge}`} />
            <polygon className="side" style={{ fill: "#25190c" }} points={`${front.x},${front.y} ${right.x},${right.y} ${right.x},${right.y + edge} ${front.x},${front.y + edge}`} />
          </svg>
          <img className="bk-ground" src={imgGround} alt="" width={FIELD_W * TEXTURE} height={FIELD_H * TEXTURE} style={{ transform: `matrix(${m},${n},${-m},${n},${geo.ox},${geo.oy})` }} />
          <svg className="bk-net">
            {cells.map(({ c, cls, pts }) => {
              const w = walkAt.get(`${c.x},${c.y}`);
              const move = () => battle && after(heroMove(battle, c));
              return w ? (
                <polygon key={`${c.x},${c.y}`} className={cls} points={pts} role="button" tabIndex={0}
                  aria-label={`Auf Feld ${c.x + 1}/${c.y + 1} gehen${w.risk ? ", Gegner schlagen nach" : ""}`}
                  onClick={move} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); move(); } }} />
              ) : <polygon key={`${c.x},${c.y}`} className={cls} points={pts} />;
            })}
          </svg>
          {(battle?.rocks ?? []).map((r, i) => {
            const p = geo.mid(r);
            const w = geo.tw * (i % 2 ? 0.92 : 0.84);
            return <img key={i} className="bk-rock" src={i % 2 ? imgRock2 : imgRock1} alt="" style={{ width: w, left: p.x - w / 2, top: p.y - w * 0.63, zIndex: (r.x + r.y) * 10 + 4 }} />;
          })}
          {battle?.units.map((u) => {
            const v = vMap.get(u.id);
            if (!v) return null;
            const p = geo.mid(v);
            const foe = u.side === "foe";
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
                  aria-label={foe ? `${plain(u)} als Ziel wählen, ${v.le} von ${u.leMax} Leben` : `${plain(u)}, ${v.le} von ${u.leMax} Leben`}
                  onClick={() => aim(u.id)} style={{ width: geo.tw * 0.4, height: figH * 0.86, left: -geo.tw * 0.2, top: -figH * 0.86 }}>
                  <span className="bk-base"><span className="bk-look" style={{ transform: `scaleY(${geo.th / geo.tw}) rotate(${Math.atan2(Math.sin(turn) * (geo.tw / geo.th), Math.cos(turn))}rad)`, ["--r" as string]: `${geo.tw * 0.36}px` }} /></span>
                  <img className={`bk-img ${flash === u.id ? "white" : ""}`} src={face(u).body} alt="" draggable={false} style={{ width: figW, height: figH, marginLeft: -figW / 2, transform: flip ? "scaleX(-1)" : undefined }} />
                  {v.guard && <svg className="bk-shield" viewBox="0 0 24 28"><path d="M2 3 L12 1 L22 3 V14 Q21 22 12 27 Q3 22 2 14Z" /></svg>}
                  <span className="bk-tag">{plain(u)}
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
            return <span key={x.key} className={`bk-num ${x.tone}`} style={{ left: p.x, top: p.y - figH * 0.92 }} onAnimationEnd={() => setNums((l) => l.filter((y) => y.key !== x.key))}>{x.text}</span>;
          })}
        </div>
      </div>

      <div className="bk-say" aria-live="polite">
        {mine && target && hero && !hero.acted
          ? <>Ziel: <b>{plain(target)}</b>{notes.length > 0 && ` (${notes.join(", ")})`}{go && ", du gehst dafür hin"}{go?.risk ? ". Vorsicht, ein Gegner schlägt nach" : ""}.</>
          : line.text}
        <small>{mine ? (hero?.acted ? "Du kannst noch gehen oder den Zug beenden." : hero?.moved ? "Gegner antippen, dann handeln." : "Gelbes Feld: gehen. Gegner oder Porträt: zielen.") : line.dice ?? "\u00a0"}</small>
      </div>

      <div className="bk-bar">
        {spells && mine && hero && !hero.acted && (
          <div className="bk-pop">
            {known.map((s) => (
              <button key={s.id} type="button" disabled={!spellOpen(s)} onClick={() => { if (battle) after(heroCast(battle, s.id, targetId)); }}>
                {s.name}<small>ab {spellCost(s)} AsP{s.combat === "buff" ? ", auf dich" : target ? `, auf ${plain(target)}` : ""}</small>
              </button>
            ))}
          </div>
        )}
        <div className="bk-acts">
          <button type="button" className="bk-main" disabled={!plans.angriff} onClick={() => strikeNow("angriff")}>{shooting ? "Schießen" : "Angriff"}<small>{strikeHint("angriff")}</small></button>
          <button type="button" disabled={!plans.wucht} onClick={() => strikeNow("wucht")}>{shooting ? "Genau zielen" : "Wuchtschlag"}<small>{strikeHint("wucht")}{plans.wucht && !shooting ? ", danach offen" : ""}</small></button>
          <button type="button" disabled={!plans.finte} onClick={() => strikeNow("finte")}>Finte<small>{strikeHint("finte")}</small></button>
          <button type="button" disabled={!mine || !!hero?.acted} onClick={() => battle && after(heroGuard(battle))}>Deckung<small>Abwehr +{GUARD_PA}</small></button>
          {known.length > 0
            ? <button type="button" disabled={!mine || !!hero?.acted} aria-expanded={spells} onClick={() => setSpells((x) => !x)}>Zauber<small>{vMap.get("hero")?.ae ?? hero?.ae ?? 0} AsP übrig</small></button>
            : <button type="button" disabled={!mine} onClick={endTurn}>Zug beenden<small>{hero?.acted ? "fertig" : "abwarten"}</small></button>}
          <button type="button" disabled={!mine || !!hero?.acted || !hero?.potions || hero.le >= hero.leMax} onClick={() => battle && after(heroPotion(battle))}>Heiltrank<small>{hero?.potions ? `${hero.potions} dabei` : "leer"}</small></button>
        </div>
        <div className="bk-row">
          <span>Yelva, Brem:</span>
          {ORDERS.map((o) => <button key={o.id} type="button" aria-pressed={order === o.id} onClick={() => command(o.id)}>{o.title}</button>)}
          {known.length > 0 && <button type="button" className="bk-end" disabled={!mine} onClick={endTurn}>Zug beenden</button>}
          <button type="button" className={known.length > 0 ? "" : "bk-end"} aria-pressed={fast} onClick={() => setFast((f) => !f)}>Schneller</button>
          <button type="button" disabled={!mine} onClick={rollOut}>Auswürfeln</button>
        </div>
      </div>

      {over && battle && hero && (
        <div className="bk-over">
          <div className="bk-start">
            <h1>{battle.phase === "victory" ? "Ihr habt gewonnen" : "Ihr seid geschlagen"}</h1>
            <p>{battle.phase === "victory"
              ? `Nach ${battle.round} Runden ist es vorbei. ${hero.name} hat noch ${hero.le} von ${hero.leMax} Leben.`
              : `In Runde ${battle.round} geht ${hero.name} zu Boden.`}</p>
            {aftermath(battle).map((t) => <p key={t}>{t}</p>)}
            {/* Im Abenteuer erzählt Tjark hier weiter; im Probekampf geht es zurück zur Aufstellung. */}
            <button type="button" className="bk-main" onClick={() => setBattle(null)}>Weiter</button>
          </div>
        </div>
      )}
      {!battle && (
        <div className="bk-over">
          <div className="bk-start">
            <h1>Überfall im Wald</h1>
            <p>Wegelagerer versperren euch den Weg. Yelva und Brem stehen dir bei. Das ist ein Probekampf: Nichts davon wirkt sich auf deine Helden aus.</p>
            <h2>Wer kämpft?</h2>
            <div className="bk-pick">
              {(Object.keys(TRIAL_HEROES) as TrialHeroId[]).map((id) => (
                <button key={id} type="button" aria-pressed={heroId === id} onClick={() => setHeroId(id)}>
                  <img src={HEROES[id].head} alt="" />{TRIAL_HEROES[id].name}, {TRIAL_HEROES[id].title}<small>{TRIAL_HEROES[id].hint}</small>
                </button>
              ))}
            </div>
            <h2>Wie schwer?</h2>
            <div className="bk-pick three">
              {LEVELS.map((l) => <button key={l.id} type="button" aria-pressed={level === l.id} onClick={() => setLevel(l.id)}>{l.title}<small>{l.hint}</small></button>)}
            </div>
            <h2>Gut zu wissen</h2>
            <p>Von hinten triffst du leichter. Felsen schützen vor Schüssen. Wer neben einem Gegner steht und weggeht, kassiert einen Hieb.</p>
            <button type="button" className="bk-main" onClick={start}>Kampf beginnen</button>
            {onLeave && <button type="button" style={{ width: "100%", marginTop: 8 }} onClick={onLeave}>Zurück zur Tafelrunde</button>}
          </div>
        </div>
      )}
    </div>
  );
}
