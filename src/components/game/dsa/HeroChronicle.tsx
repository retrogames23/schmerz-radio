import { useT } from "@/i18n";
import type { ReactNode } from "react";
import { knownPlaces, openThreads, type HeroMemory } from "@/game/dsa/heroMemory";
import { getSetting } from "@/game/dsa/llmAdventure";

const OUTCOME = { victory: "Erfolg", defeat: "Niederlage", aborted: "Abgebrochen" } as const;

/** Heldenchronik im Bogen: was der Meister sich über diesen Helden merkt. */
export function HeroChronicle({ memory }: { memory: HeroMemory }) {
  const t = useT();
  const open = openThreads(memory);
  const places = knownPlaces(memory);
  const npcs = [...memory.npcs].reverse();
  const group = (stance: string) => npcs.filter((n) => (n.stance ?? "neutral") === stance);
  return (
    <section data-dsa-chronicle>
      <div className="dsa-typed text-[11px] uppercase tracking-[0.3em] dsa-ink font-bold mb-2 border-b-2 border-[rgba(20,12,4,0.85)] pb-1">
        {t("Heldenchronik")}
      </div>
      <div className="dsa-typed text-[13px] dsa-ink font-semibold space-y-3">
        {open.length > 0 && (
          <Block title={t("Noch offen")}>
            {open.map((x) => (
              <Row key={x}>{x}</Row>
            ))}
          </Block>
        )}
        {(
          [
            ["freund", "Freunde"],
            ["feind", "Feinde"],
            ["neutral", "Bekannte"],
          ] as const
        ).map(([stance, title]) => {
          const list = group(stance);
          if (list.length === 0) return null;
          return (
            <Block key={stance} title={t(title)}>
              {list.map((n) => (
                <Row key={n.name}>
                  <span className="font-extrabold">{n.name}</span>, {n.role}
                  {n.note && <span className="opacity-80"> – {n.note}</span>}
                </Row>
              ))}
            </Block>
          );
        })}
        {places.length > 0 && (
          <Block title={t("Orte")}>
            {places.map((p) => (
              <Row key={p.name}>
                <span className="font-extrabold">{p.name}</span>
                {p.note && <span className="opacity-80"> – {p.note}</span>}
              </Row>
            ))}
          </Block>
        )}
        {memory.chronicle.length > 0 && (
          <Block title={t("Abenteuer")}>
            {[...memory.chronicle].reverse().map((c, i) => (
              <Row key={i}>
                <span className="font-extrabold">
                  {c.title ?? t(getSetting(c.setting)?.title ?? "Abenteuer")}
                </span>{" "}
                <span className="opacity-80">({t(OUTCOME[c.status])})</span>
                <div className="mt-0.5">{c.summary}</div>
              </Row>
            ))}
          </Block>
        )}
      </div>
    </section>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-widest font-bold mb-0.5">{title}</div>
      <ul>{children}</ul>
    </div>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <li className="border-b border-[rgba(20,12,4,0.45)] py-1 leading-snug">{children}</li>;
}
