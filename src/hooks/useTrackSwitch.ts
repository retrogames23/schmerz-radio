import { useExternalGameAudio } from "@/audio/externalGameAudio";
import { useMusic } from "@/audio/MusicPlayer";
import { useBusRide } from "@/game/busRideState";
import { useGame } from "@/game/GameContext";

/** Räume mit eigener Musik oder eigenen Geräuschen. */
const OWN_SOUND = new Set([
  "elevator",
  "elevatorE71",
  "konbiniE67",
  "konbiniE71",
  "commonRoomE67",
  "commonRoomE71",
  "pub",
  "pubToilet",
]);

/**
 * Lässt sich der Musiktitel gerade wechseln? Nicht, solange „The City
 * Forgets“ an der E67-Schleuse ausklingt oder der Ort eigene Musik hat.
 */
export function useTrackSwitch() {
  const { scene, ending } = useGame();
  const music = useMusic();
  const external = useExternalGameAudio();
  const busRide = useBusRide();
  return {
    available:
      !ending &&
      !external &&
      !busRide &&
      music.activeOverride !== "sectorThreshold" &&
      !OWN_SOUND.has(scene),
    title: music.tracks[music.currentIndex]?.title ?? "—",
    prev: music.prev,
    next: music.next,
  };
}
