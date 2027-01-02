import { useCallback, useState } from "react";
import { createTrial, type TrialLevel } from "@/game/dsa/battleTrial";
import { replyLang } from "@/game/replyLanguage";
import { getLang, useT } from "@/i18n";
import { BattleField } from "./BattleField";
import { InkRule } from "./InkDrawing";
import { BattleHowTo } from "./BattleHowTo";
import { battleImage } from "./battleFigures";
import "./battle.css";

const LEVELS: { id: TrialLevel; title: string; hint: string }[] = [
  { id: "leicht", title: "Leicht", hint: "zwei Gegner" },
  { id: "normal", title: "Normal", hint: "drei Gegner" },
  { id: "schwer", title: "Schwer", hint: "vier Gegner" },
];
const PLACE = { ground: "wald", props: ["fels"], dark: false } as const;

/** Probekampf mit festem Helden: Schwierigkeit wählen, danach läuft das Kampffeld. */
export function BattleTrial({ volume = 0, onLeave }: { volume?: number; onLeave?: () => void }) {
  const t = useT();
  const [level, setLevel] = useState<TrialLevel>("normal");
  const [run, setRun] = useState(0);
  const [open, setOpen] = useState(0);
  const create = useCallback(() => createTrial("krieger", level, undefined, replyLang(getLang())), [level]);
  if (run > open) {
    return <BattleField key={run} create={create} place={{ ...PLACE, props: [...PLACE.props] }} where={t("Waldlichtung")} volume={volume} onDone={() => setOpen(run)} />;
  }
  return (
    <div className="bk">
      <div className="bk-back" style={{ backgroundImage: `url(${battleImage("hintergrund")})` }} aria-hidden="true" />
      <div className="bk-over">
        <div className="bk-start">
          <h1>{t("Überfall im Wald")}</h1>
          <InkRule />
          <p>{t("Wegelagerer versperren euch den Weg. Du führst den Krieger Alrik, Yelva und Brem kämpfen an deiner Seite. Das ist ein Probekampf, nichts davon wirkt sich auf deine Helden aus.")}</p>
          <h2>{t("Wie schwer?")}</h2>
          <div className="bk-pick three">
            {LEVELS.map((l) => <button key={l.id} type="button" aria-pressed={level === l.id} onClick={() => setLevel(l.id)}>{t(l.title)}<small>{t(l.hint)}</small></button>)}
          </div>
          <h2>{t("So geht es")}</h2>
          <BattleHowTo />
          <p>{t("Von hinten triffst du leichter. Felsen schützen vor Schüssen. Wer neben einem Gegner steht und weggeht, kassiert einen Hieb.")}</p>
          <button type="button" className="bk-main" onClick={() => setRun((n) => n + 1)}>{t("Kampf beginnen")}</button>
          {onLeave && <button type="button" style={{ width: "100%", marginTop: 8 }} onClick={onLeave}>{t("Zurück zur Tafelrunde")}</button>}
        </div>
      </div>
    </div>
  );
}
