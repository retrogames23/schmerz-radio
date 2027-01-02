import { Fragment, type ReactNode } from "react";

/**
 * Ein Satz mit hervorgehobenen Teilen, der am Stück übersetzt wird:
 *
 *   <Satz teile={{ n: <b>{n}</b> }}>{t("Noch {n} Antworten frei.")}</Satz>
 *
 * Jede Sprache stellt die Teile an ihre eigene Stelle.
 */
export function Satz({ children, teile }: { children: string; teile: Record<string, ReactNode> }) {
  return children
    .split(/\{(\w+)\}/)
    .map((s, i) => <Fragment key={i}>{i % 2 ? (teile[s] ?? `{${s}}`) : s}</Fragment>);
}
