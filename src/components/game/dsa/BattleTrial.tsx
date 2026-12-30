import { useCallback, useState } from "react";
import { createTrial, TRIAL_FIGURES, TRIAL_HEROES, type TrialHeroId, type TrialLevel } from "@/game/dsa/battleTrial";
import { BattleField } from "./BattleField";
import { BattleHowTo } from "./BattleHowTo";
import { battleImage, lookOf } from "./battleFigures";
import "./battle.css";

const LEVELS: { id: TrialLevel; title: string; hint: string }[] = [
  { id: "leicht", title: "Leicht", hint: "zwei Gegner" },
  { id: "normal", title: "Normal", hint: "drei Gegner" },
  { id: "schwer", title: "Schwer", hint: "vier Gegner" },
];
const PLACE = { ground: "wald", props: ["fels"], dark: false } as const;

/** Probekampf: Held und Schwierigkeit wählen, danach läuft das Kampffeld. */
export function BattleTrial({ volume = 0, onLeave }: { volume?: number; onLeave?: () => void }) {
  const [heroId, setHeroId] = useState<TrialHeroId>("krieger");
  const [level, setLevel] = useState<TrialLevel>("normal");
  const [run, setRun] = useState(0);
  const [open, setOpen] = useState(0);
  const create = useCallback(() => createTrial(heroId, level), [heroId, level]);
  if (run > open) {
    return <BattleField key={run} create={create} place={{ ...PLACE, props: [...PLACE.props] }} where="Waldlichtung" volume={volume} onDone={() => setOpen(run)} />;
  }
  return (
    <div className="bk">
      <div className="bk-back" style={{ backgroundImage: `url(${battleImage("hintergrund")})` }} aria-hidden="true" />
      <div className="bk-over">
        <div className="bk-start">
          <h1>Überfall im Wald</h1>
          <p>Wegelagerer versperren euch den Weg. Yelva und Brem stehen dir bei. Das ist ein Probekampf: Nichts davon wirkt sich auf deine Helden aus.</p>
          <h2>Wer kämpft?</h2>
          <div className="bk-pick">
            {(Object.keys(TRIAL_HEROES) as TrialHeroId[]).map((id) => (
              <button key={id} type="button" aria-pressed={heroId === id} onClick={() => setHeroId(id)}>
                <img src={lookOf(TRIAL_FIGURES[id]).head ?? ""} alt="" />{TRIAL_HEROES[id].name}, {TRIAL_HEROES[id].title}<small>{TRIAL_HEROES[id].hint}</small>
              </button>
            ))}
          </div>
          <h2>Wie schwer?</h2>
          <div className="bk-pick three">
            {LEVELS.map((l) => <button key={l.id} type="button" aria-pressed={level === l.id} onClick={() => setLevel(l.id)}>{l.title}<small>{l.hint}</small></button>)}
          </div>
          <h2>So geht es</h2>
          <BattleHowTo />
          <p>Von hinten triffst du leichter. Felsen schützen vor Schüssen. Wer neben einem Gegner steht und weggeht, kassiert einen Hieb.</p>
          <button type="button" className="bk-main" onClick={() => setRun((n) => n + 1)}>Kampf beginnen</button>
          {onLeave && <button type="button" style={{ width: "100%", marginTop: 8 }} onClick={onLeave}>Zurück zur Tafelrunde</button>}
        </div>
      </div>
    </div>
  );
}
