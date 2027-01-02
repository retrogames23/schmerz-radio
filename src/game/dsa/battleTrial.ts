/** Aufstellung des Probekampfs: Waldlichtung, vier Beispielhelden, Wegelagerer. */
import { companionCombatants, ENEMY_STATS, foeCombatantFromStat, heroCombatantFromCharacter } from "./combat";
import { createBattle, placeUnit, type BattleState, type Cell } from "./battle";
import type { DsaCharacterSummary } from "@/game/types";
import { nameOf, type DsaLang } from "./names";
import { defaultTalents } from "./advancement";

export type TrialHeroId = "krieger" | "streuner" | "elf" | "magier";
export type TrialLevel = "leicht" | "normal" | "schwer";

export const TRIAL_HEROES: Record<TrialHeroId, { name: string; title: string; hint: string; geschlecht: "m" | "w"; le: number; ae: number | null; attrs: Record<string, number>; spells?: Record<string, number> }> = {
  krieger: { name: "Alrik", title: "Krieger", hint: "Steht vorn, hält viel aus", geschlecht: "m", le: 32, ae: null, attrs: { MU: 13, KL: 10, IN: 11, CH: 11, FF: 10, GE: 12, KK: 13 } },
  streuner: { name: "Jandra", title: "Streunerin", hint: "Flink, gut von hinten", geschlecht: "w", le: 28, ae: null, attrs: { MU: 12, KL: 11, IN: 13, CH: 12, FF: 13, GE: 14, KK: 12 } },
  elf: { name: "Elerion", title: "Elf", hint: "Bogen und ein paar Zauber", geschlecht: "m", le: 27, ae: 26, attrs: { MU: 12, KL: 12, IN: 13, CH: 13, FF: 12, GE: 13, KK: 11 }, spells: { blitz_dich_find: 5, fulminictus: 4, axxeleratus: 4 } },
  magier: { name: "Rohal", title: "Magier", hint: "Schwach im Nahkampf, starke Zauber", geschlecht: "m", le: 27, ae: 34, attrs: { MU: 13, KL: 14, IN: 13, CH: 12, FF: 11, GE: 11, KK: 10 }, spells: { ignifaxius: 6, blitz_dich_find: 5, armatrutz: 5, horriphobus: 4 } },
};

export const TRIAL_FIGURES: Record<TrialHeroId, string> = { krieger: "krieger-m", streuner: "streuner-w", elf: "elf-m", magier: "magier-m" };

export const TRIAL_ROCKS: Cell[] = [{ x: 3, y: 1 }, { x: 2, y: 4 }, { x: 4, y: 3 }, { x: 5, y: 0 }];

/** Mehr Leben für Gegner, weil auf dem Kampffeld öfter getroffen wird. */
const FOE_LE = 1.5;

export function createTrial(heroId: TrialHeroId, level: TrialLevel, rng?: () => number, lang: DsaLang = "de"): BattleState {
  const n = (id: string, german: string) => nameOf(lang, "foes", id, german);
  const h = TRIAL_HEROES[heroId];
  const ch: DsaCharacterSummary = {
    className: h.title, classId: heroId, name: h.name, attrs: h.attrs,
    le: h.le, leMax: h.le, ae: h.ae, rerolled: false, geschlecht: h.geschlecht,
  };
  const hero = heroCombatantFromCharacter(ch, { spells: h.spells });
  const [yelva, brem] = companionCombatants();
  const foe = (id: string, i: number, name: string) => {
    const c = foeCombatantFromStat(ENEMY_STATS[id], i);
    const le = Math.round(c.le * FOE_LE);
    return { ...c, name, le, leMax: le };
  };
  const foes = [
    placeUnit(foe("wegelagerer_stab", 1, n("wegelagerer_stab", "der Schläger")), { x: 4, y: 4 }, { figure: "schlaeger", coward: true }),
    placeUnit(foe("wegelagerer_armbrust", 2, n("wegelagerer_armbrust", "der Schütze")), { x: 6, y: 1 }, { figure: "schuetze", ranged: true, coward: true }),
  ];
  if (level !== "leicht") foes.push(placeUnit(foe("wegelagerer_anfuehrer", 0, n("wegelagerer_anfuehrer", "der Anführer")), { x: 5, y: 2 }, { figure: "anfuehrer", leader: true }));
  if (level === "schwer") foes.push(placeUnit(foe("wegelagerer_stab", 3, n("schlaeger2", "der Halsabschneider")), { x: 6, y: 5 }, { figure: "schlaeger2", coward: true }));
  return createBattle(
    [
      placeUnit(hero, { x: 1, y: 2 }, { figure: TRIAL_FIGURES[heroId], ranged: heroId === "elf", potions: 1, talents: defaultTalents(heroId) }),
      placeUnit({ ...yelva, name: "Yelva" }, { x: 0, y: 1 }, { figure: "yelva", ranged: true }),
      placeUnit({ ...brem, name: "Brem" }, { x: 0, y: 4 }, { figure: "brem" }),
      ...foes,
    ],
    TRIAL_ROCKS, rng, lang,
  );
}
