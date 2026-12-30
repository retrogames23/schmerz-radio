import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSettings } from "@/audio/SettingsContext";
import { BattleTrial } from "@/components/game/dsa/BattleTrial";

/** Testseite für das neue Kampffeld. Nirgends verlinkt, ändert keine Helden. */
export const Route = createFileRoute("/dsa/probekampf")({
  head: () => ({ meta: [{ title: "Probekampf" }, { name: "robots", content: "noindex" }] }),
  component: ProbekampfPage,
});

function ProbekampfPage() {
  const { sfxVolume } = useSettings();
  const navigate = useNavigate();
  return <BattleTrial volume={sfxVolume} onLeave={() => void navigate({ to: "/dsa" })} />;
}
