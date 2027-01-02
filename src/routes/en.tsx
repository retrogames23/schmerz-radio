import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Game } from "@/components/game/Game";
import { setLang } from "@/i18n";
import { startHead, startText } from "@/lib/startseite";

/** Englische Startseite. Das Spiel ist dasselbe, nur die Sprache steht schon fest. */
export const Route = createFileRoute("/en")({
  component: EnglishStart,
  head: () => startHead("en"),
});

function EnglishStart() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setLang("en")
      .catch((err) => console.warn("Sprache nicht ladbar:", err))
      .finally(() => setReady(true));
  }, []);
  if (ready) return <Game />;
  // Der Server kennt nur Deutsch. Bis die Übersetzung da ist, steht hier kein deutscher Text.
  return (
    <main className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-black px-6 text-center text-amber-glow">
      <h1 className="font-display text-3xl uppercase tracking-[0.18em]">SCHMERZ·RADIO</h1>
      <p className="max-w-xl font-mono-crt text-sm text-foreground/80">
        {startText("en").description}
      </p>
    </main>
  );
}
