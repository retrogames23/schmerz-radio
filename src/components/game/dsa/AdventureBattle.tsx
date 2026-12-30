import { useCallback, useMemo, useState } from "react";
import { useSettings } from "@/audio/SettingsContext";
import { createAdventureBattle, heroFigure, outcomeOf, placeFor, potionsIn, type BattleOutcome } from "@/game/dsa/battleSetup";
import type { BattleState } from "@/game/dsa/battle";
import type { Combatant } from "@/game/dsa/combat";
import type { CombatIntent } from "@/game/dsa/combatIntent";
import { portraitFor } from "@/game/dsa/portraits";
import { resolveSceneImage, sceneCaption } from "@/game/dsa/sceneImages";
import type { DsaHero } from "@/game/types";
import { BattleField } from "./BattleField";
import { lookOf } from "./battleFigures";
import "./battle.css";

const SEEN_KEY = "dsa:kampffeld:erklaert";
function wasExplained(): boolean {
  try { return localStorage.getItem(SEEN_KEY) === "1"; } catch { return false; }
}

/** Kampf aus dem laufenden Abenteuer: eigener Held, Gegner des Meisters, Ort der Szene. */
export function AdventureBattle({ heroes, foes, intent, hero, sceneTag, onDone }: {
  heroes: Combatant[];
  foes: Combatant[];
  intent: CombatIntent | null;
  hero: DsaHero;
  sceneTag: string;
  onDone: (r: BattleOutcome) => void;
}) {
  const { sfxVolume } = useSettings();
  const [explained, setExplained] = useState(wasExplained);
  // Ort und Aufstellung gelten für den ganzen Kampf.
  const [place] = useState(() => placeFor(sceneTag));
  const [back] = useState(() => resolveSceneImage(sceneTag));
  const [potions] = useState(() => potionsIn(hero.gear));
  const create = useCallback(
    () => createAdventureBattle({ heroes, foes, intent, geschlecht: hero.geschlecht, gear: hero.gear }),
    [heroes, foes, intent, hero],
  );
  const head = useMemo(() => {
    if (hero.portraitDataUrl) return hero.portraitDataUrl;
    return lookOf(heroFigure(hero.classId, hero.geschlecht)).own ? null : portraitFor(hero.classId, hero.geschlecht);
  }, [hero]);

  if (!explained) {
    return (
      <div className="bk" role="dialog" aria-modal="true" aria-label="So kämpfst du">
        <div className="bk-over">
          <div className="bk-start">
            <h1>So kämpfst du</h1>
            <p>Tippe auf ein gelbes Feld, um zu gehen, und auf einen Gegner, um ihn als Ziel zu wählen. Dann entscheidest du dich für eine Handlung. Yelva und Brem ziehen von allein. Unten kannst du ihnen sagen, ob sie selbst entscheiden, dein Ziel angreifen oder dich beschützen sollen.</p>
            <p>Von hinten triffst du leichter. Hindernisse schützen vor Schüssen. Wer neben einem Gegner steht und weggeht, kassiert einen Hieb.</p>
            <button type="button" className="bk-main" autoFocus onClick={() => {
              try { localStorage.setItem(SEEN_KEY, "1"); } catch { /* ohne Speicher erscheint die Erklärung wieder */ }
              setExplained(true);
            }}>In den Kampf</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <BattleField create={create} place={place} back={back} heroHead={head} volume={sfxVolume}
      where={sceneCaption(sceneTag)?.replace(/^Kulisse: /, "") ?? "Kampf"}
      onDone={(s: BattleState) => onDone(outcomeOf(s, potions))} />
  );
}
