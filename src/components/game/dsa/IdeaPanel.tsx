import { useT } from "@/i18n";
import { Satz } from "@/i18n/Satz";
import { plainName } from "@/game/dsa/battleText";
import { useState } from "react";
import type { BattleState } from "@/game/dsa/battle";
import { ideaPlan, unit } from "@/game/dsa/battle";
import { ATTR_LABEL, type Attr } from "@/game/dsa/dice";
import { difficultyName } from "@/game/dsa/difficulty";
import { guessIdea, IDEA_EFFECTS, MAX_IDEA, type Idea, type IdeaAnswer } from "@/game/dsa/ideas";

export type AskIdea = (text: string, foe: string) => Promise<IdeaAnswer | null>;

/** Freie Handlung im Kampf: beschreiben, Tjark nennt Probe und Folgen, dann erst würfeln. */
export function IdeaPanel({ battle, targetId, hints, ask, onDare, onClose }: {
  battle: BattleState;
  targetId: string | null;
  hints: string[];
  /** Fehlt auf der Testseite; dann entscheidet die feste Wortliste. */
  ask?: AskIdea;
  onDare: (idea: Idea) => void;
  onClose: () => void;
}) {
  const t = useT();
  const [text, setText] = useState("");
  const [idea, setIdea] = useState<Idea | null>(null);
  const [no, setNo] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);

  async function propose(what: string) {
    const said = what.trim();
    if (said.length < 3 || waiting) return;
    setWaiting(true);
    setNo(null);
    const answer = (await ask?.(said, unit(battle, targetId)?.name ?? "").catch(() => null)) ?? guessIdea(said, battle.lang);
    setWaiting(false);
    if ("refused" in answer) setNo(answer.refused);
    else setIdea(answer);
  }

  if (idea) {
    const plan = ideaPlan(battle, idea, targetId);
    const back = <button type="button" onClick={() => setIdea(null)}>{t("Andere Idee")}</button>;
    if (typeof plan === "string") {
      return <div className="bk-pop bk-idea"><p>{plan}</p><div className="bk-row">{back}</div></div>;
    }
    const { check, chance } = plan;
    return (
      <div className="bk-pop bk-idea">
        <p><b>{idea.text}</b></p>
        <p>{plan.target?.side === "foe" && <><Satz teile={{ ziel: <b>{plainName(plan.target.name)}</b> }}>{t("Ziel: {ziel}.")}</Satz> </>}
          <Satz teile={{ probe: <><b>{t(check.attr ? ATTR_LABEL[check.attr as Attr] : check.label)}</b>{check.modifier !== 0 && ` (${t(difficultyName(check.modifier))})`}</>, n: Math.round(chance.success + chance.near), schlecht: Math.round(chance.near) }}>
            {chance.near >= 1 ? t("Probe auf {probe}: {n} % Chance, davon {schlecht} % mit Nachteil (du stehst danach offen da).") : t("Probe auf {probe}: {n} % Chance.")}
          </Satz></p>
        <p>{t("Gelingt es: {result}", { vars: { result: t(IDEA_EFFECTS[idea.effect].result) } })}</p>
        {plan.known > 0 && <p>{t("Den Trick kennen die Gegner schon, darum ist er schwerer.")}</p>}
        {plan.go && <p>{t("Du gehst dafür näher heran.")}{plan.go.risk && ` ${t("Vorsicht: Beim Weggehen schlägt ein Gegner nach.")}`}</p>}
        <div className="bk-row"><button type="button" className="bk-main" onClick={() => onDare(idea)}>{t("Wagen")}</button>{back}</div>
      </div>
    );
  }
  return (
    <div className="bk-pop bk-idea">
      <label htmlFor="bk-idea-text"><b>{t("Was hast du vor?")}</b> {t("Tjark nennt dir die Chance, bevor du würfelst.")}</label>
      <textarea id="bk-idea-text" rows={2} maxLength={MAX_IDEA} value={text} disabled={waiting} placeholder={t("Ich …")}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void propose(text); } }} />
      {no && <p role="alert">{t("Tjark schüttelt den Kopf: {no}", { vars: { no } })}</p>}
      <div className="bk-hints">
        {hints.map((h) => <button key={h} type="button" disabled={waiting} onClick={() => { setText(h); void propose(h); }}>{h}</button>)}
      </div>
      <div className="bk-row">
        <button type="button" className="bk-main" disabled={waiting || text.trim().length < 3} onClick={() => void propose(text)}>{waiting ? t("Tjark überlegt …") : t("Vorschlagen")}</button>
        <button type="button" onClick={onClose}>{t("Schließen")}</button>
      </div>
    </div>
  );
}
