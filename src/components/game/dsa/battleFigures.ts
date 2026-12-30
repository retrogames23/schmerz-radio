import { STAND_IN } from "@/game/dsa/battleSetup";

/**
 * Alle Bilder des Kampffelds. Neue Figuren brauchen nur eine Datei
 * `<figur>.webp` und `kopf-<figur>.webp` im Ordner; die Namen vergibt
 * `battleSetup.ts` (z. B. „zwerg-w“, „goblin“).
 */
const FILES = import.meta.glob<string>("@/assets/dsa/kampf/*.webp", { eager: true, query: "?url", import: "default" });
const BY_NAME = new Map(Object.entries(FILES).map(([path, url]) => [path.replace(/^.*\/|\.webp$/g, ""), url]));

export const battleImage = (name: string) => BY_NAME.get(name) ?? "";

export interface Look {
  /** Ganze Figur, blickt nach rechts. Ohne Bild steht ein Spielstein da. */
  body: string | null;
  head: string | null;
  /** Größe gegenüber einem erwachsenen Menschen. */
  scale: number;
  /** false = Aushilfe, das eigentliche Bild fehlt noch. */
  own: boolean;
}

const SCALE: Record<string, number> = { "zwerg-m": 0.82, "zwerg-w": 0.8, goblin: 0.78, ork: 1.08, wolf: 0.9, sumpfwurm: 1.2, spiegelhueter: 1.12 };

export function lookOf(figure: string): Look {
  const own = BY_NAME.has(figure);
  const use = own ? figure : STAND_IN[figure] ?? "";
  return { body: BY_NAME.get(use) ?? null, head: BY_NAME.get(`kopf-${use}`) ?? null, scale: SCALE[figure] ?? 1, own };
}
