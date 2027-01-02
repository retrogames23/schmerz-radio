import { createFileRoute } from "@tanstack/react-router";
import { Game } from "@/components/game/Game";
import { startHead } from "@/lib/startseite";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => startHead("de"),
});

function Index() {
  return <Game />;
}
