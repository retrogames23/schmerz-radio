import { useEffect, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

let pending: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

// Der Browser meldet sich nur einmal, oft bevor der Titelbildschirm steht.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    pending = e as InstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    pending = null;
    listeners.forEach((l) => l());
  });
}

const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  // iPads geben sich als Mac aus.
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const isInstalled = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as { standalone?: boolean }).standalone === true;

/**
 * Spiel auf den Startbildschirm legen. "prompt": der Browser fragt selbst.
 * "manual": iPhone und iPad, dort geht es nur über das Teilen-Menü.
 */
export function useInstallApp() {
  // Erst nach dem Mounten: Der Server kennt das Gerät nicht.
  const [mode, setMode] = useState<"prompt" | "manual" | null>(null);
  useEffect(() => {
    const update = () =>
      setMode(isInstalled() ? null : pending ? "prompt" : isIos() ? "manual" : null);
    update();
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);
  const prompt = async () => {
    const event = pending;
    if (!event) return;
    // Jede Anfrage gilt nur einmal.
    pending = null;
    await event.prompt().catch(() => {});
    listeners.forEach((l) => l());
  };
  return { mode, prompt };
}
