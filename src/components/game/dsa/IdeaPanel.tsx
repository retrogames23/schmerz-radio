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
  const [text, setText] = useState("");
  const [idea, setIdea] = useState<Idea | null>(null);
  const [no, setNo] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);

  async function propose(what: string) {
    const t = what.trim();
    if (t.length < 3 || waiting) return;
    setWaiting(true);
    setNo(null);
    const answer = (await ask?.(t, unit(battle, targetId)?.name ?? "").catch(() => null)) ?? guessIdea(t);
    setWaiting(false);
    if ("refused" in answer) setNo(answer.refused);
    else setIdea(answer);
  }

  if (idea) {
    const plan = ideaPlan(battle, idea, targetId);
    const back = <button type="button" onClick={() => setIdea(null)}>Andere Idee</button>;
    if (typeof plan === "string") {
      return <div className="bk-pop bk-idea"><p>{plan}</p><div className="bk-row">{back}</div></div>;
    }
    const { check, chance } = plan;
    return (
      <div className="bk-pop bk-idea">
        <p><b>{idea.text}</b></p>
        <p>{plan.target?.side === "foe" && <>Ziel: <b>{plan.target.name.replace(/^der /, "")}</b>. </>}Probe auf <b>{check.attr ? ATTR_LABEL[check.attr as Attr] : check.label}</b>{check.modifier !== 0 && ` (${difficultyName(check.modifier)})`}: {Math.round(chance.success + chance.near)} % Chance
          {chance.near >= 1 && `, davon ${Math.round(chance.near)} % mit Nachteil (du stehst danach offen da)`}.</p>
        <p>Gelingt es: {IDEA_EFFECTS[idea.effect].result}</p>
        {plan.known > 0 && <p>Den Trick kennen die Gegner schon, darum ist er schwerer.</p>}
        {plan.go && <p>Du gehst dafür näher heran.{plan.go.risk ? " Vorsicht: Beim Weggehen schlägt ein Gegner nach." : ""}</p>}
        <div className="bk-row"><button type="button" className="bk-main" onClick={() => onDare(idea)}>Wagen</button>{back}</div>
      </div>
    );
  }
  return (
    <div className="bk-pop bk-idea">
      <label htmlFor="bk-idea-text"><b>Was hast du vor?</b> Tjark nennt dir die Chance, bevor du würfelst.</label>
      <textarea id="bk-idea-text" rows={2} maxLength={MAX_IDEA} value={text} disabled={waiting} placeholder="Ich …"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void propose(text); } }} />
      {no && <p role="alert">Tjark schüttelt den Kopf: {no}</p>}
      <div className="bk-hints">
        {hints.map((h) => <button key={h} type="button" disabled={waiting} onClick={() => { setText(h); void propose(h); }}>{h}</button>)}
      </div>
      <div className="bk-row">
        <button type="button" className="bk-main" disabled={waiting || text.trim().length < 3} onClick={() => void propose(text)}>{waiting ? "Tjark überlegt …" : "Vorschlagen"}</button>
        <button type="button" onClick={onClose}>Schließen</button>
      </div>
    </div>
  );
}
