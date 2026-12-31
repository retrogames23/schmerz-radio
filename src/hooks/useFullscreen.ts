import { useEffect, useState } from "react";

/** Vollbild des Browsers. `supported` ist auf dem iPhone false. */
export function useFullscreen() {
  const [active, setActive] = useState(() => !!document.fullscreenElement);
  // Synchronisiert mit der Browser-API, damit ESC-Verlassen den Knopf
  // korrekt zurücksetzt.
  useEffect(() => {
    const onChange = () => setActive(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const toggle = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Browser hat Vollbild verweigert – stillschweigend ignorieren.
    }
  };
  return { active, supported: !!document.fullscreenEnabled, toggle };
}
