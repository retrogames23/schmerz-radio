import { useEffect, useRef } from "react";
import { backStack } from "@/game/backStack";

/** Meldet ein offenes Fenster an: „Zurück" ruft dann `close` auf. */
export function useBackToClose(close: () => void, open = true) {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    if (!open) return;
    return backStack.add({ close: () => latest.current() });
  }, [open]);
}

const MARK = "gameBack";
const hasMark = () => !!(window.history.state as Record<string, unknown> | null)?.[MARK];
const pushMark = () => window.history.pushState({ ...window.history.state, [MARK]: true }, "");

/**
 * Einmal im Spiel: fängt „Zurück" ab. Ist kein Fenster offen, erscheint
 * zuerst das Menü; ein weiteres „Zurück" verlässt das Spiel.
 */
export function useBackButton(menuOpen: boolean, openMenu: () => void) {
  const state = useRef({ menuOpen, openMenu });
  useEffect(() => {
    state.current = { menuOpen, openMenu };
  });
  useEffect(() => {
    let menuByBack = false;
    if (!hasMark()) pushMark();
    const onPop = () => {
      if (hasMark()) return;
      if (menuByBack && state.current.menuOpen) {
        window.history.back();
        return;
      }
      menuByBack = false;
      if (!backStack.closeTop()) {
        menuByBack = true;
        state.current.openMenu();
      }
      pushMark();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
}
