import { useT } from "@/i18n";
import { useCallback, useMemo, useState } from "react";
import { useSettings } from "@/audio/SettingsContext";
import { useBackToClose } from "@/hooks/useBackButton";
import { createAdventureBattle, heroFigure, outcomeOf, placeFor, potionsIn, type BattleOutcome } from "@/game/dsa/battleSetup";
import type { BattleState } from "@/game/dsa/battle";
import type { Combatant } from "@/game/dsa/combat";
import type { CombatIntent } from "@/game/dsa/combatIntent";
import { portraitFor } from "@/game/dsa/portraits";
import { resolveSceneImage, sceneCaption } from "@/game/dsa/sceneImages";
import type { DsaLang } from "@/game/dsa/names";
import type { DsaHero } from "@/game/types";
import { flawsOf } from "@/game/dsa/flaws";
import { BattleField } from "./BattleField";
import type { AskIdea } from "./IdeaPanel";
import { InkRule } from "./InkDrawing";
import { battleImage } from "./battleFigures";
import { BattleHowTo } from "./BattleHowTo";
import { lookOf } from "./battleFigures";
import "./battle.css";

const SEEN_KEY = "dsa:kampffeld:erklaert";
function wasExplained(): boolean {
  try { return localStorage.getItem(SEEN_KEY) === "1"; } catch { return false; }
}

/** Kampf aus dem laufenden Abenteuer: eigener Held, Gegner des Meisters, Ort der Szene. */
export function AdventureBattle({ heroes, foes, intent, hero, sceneTag, lang, askIdea, onDone }: {
  heroes: Combatant[];
  foes: Combatant[];
  intent: CombatIntent | null;
  hero: DsaHero;
  sceneTag: string;
  /** Sprache des Abenteuers. */
  lang: DsaLang;
  askIdea?: AskIdea;
  onDone: (r: BattleOutcome) => void;
}) {
  const t = useT();
  const { sfxVolume } = useSettings();
  // „Zurück" soll einen laufenden Kampf nicht abbrechen.
  useBackToClose(() => {});
  const [explained, setExplained] = useState(wasExplained);
  // Ort und Aufstellung gelten für den ganzen Kampf.
  const [place] = useState(() => placeFor(sceneTag));
  const [back] = useState(() => resolveSceneImage(sceneTag));
  const [potions] = useState(() => potionsIn(hero.gear));
  const create = useCallback(
    () => createAdventureBattle({ heroes, foes, intent, geschlecht: hero.geschlecht, gear: hero.gear, level: hero.fightLevel, wounds: hero.wounds, talents: hero.talents, flaws: flawsOf(hero), flawValues: hero.flawValues, sceneTag, lang }),
    // Der Aufbau gilt für den ganzen Kampf.
    [heroes, foes, intent, hero, sceneTag, lang],
  );
  const head = useMemo(() => {
    if (hero.portraitDataUrl) return hero.portraitDataUrl;
    return lookOf(heroFigure(hero.classId, hero.geschlecht)).head ? null : portraitFor(hero.classId, hero.geschlecht);
  }, [hero]);

  if (!explained) {
    return (
      <div className="bk" role="dialog" aria-modal="true" aria-label={t("So kämpfst du")}>
        <div className="bk-back" style={{ backgroundImage: `url(${back || battleImage("hintergrund")})` }} aria-hidden="true" />
        <div className="bk-over">
          <div className="bk-start">
            <h1>{t("So kämpfst du")}</h1>
            <InkRule />
            <BattleHowTo />
            <button type="button" className="bk-main" autoFocus onClick={() => {
              try { localStorage.setItem(SEEN_KEY, "1"); } catch { /* ohne Speicher erscheint die Erklärung wieder */ }
              setExplained(true);
            }}>{t("In den Kampf")}</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <BattleField create={create} place={place} back={back} heroHead={head} volume={sfxVolume} askIdea={askIdea}
      where={t(sceneCaption(sceneTag)?.replace(/^Kulisse: /, "") ?? "Kampf")}
      onDone={(s: BattleState) => onDone(outcomeOf(s, potions))} />
  );
}
