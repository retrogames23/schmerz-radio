/**
 * Der Heldenbogen bleibt deutsch gespeichert; die Anzeige übersetzt ihn. Tjark
 * bekommt auf Englisch dieselben englischen Namen, die der Spieler sieht, und
 * was er zurückgibt, wird vor dem Speichern wieder deutsch. Was er selbst
 * erfunden hat, bleibt, wie er es genannt hat.
 */
import catalog from "@/i18n/en/rollenspiel.json";
import { DSA_CLASSES } from "../../classes";
import { COMPANION_GEAR, defaultGearFor, type GearItem, type HeroGear } from "../../gear";
import type { DsaSettingId } from "../../llmAdventure";
import { COINS, formatKreuzer, purseKreuzer } from "../../money";
import { nameOf } from "../../names";
import { ARMORS } from "../../rules/armor";
import { WEAPONS } from "../../rules/weapons";

const TEXTS: Record<string, string> = catalog[""];

/** Was nur in Tjarks Anweisungen steht und nie auf der Seite. */
const COMPANION_TEXTS: Record<string, string> = {
  "kleiner Geldbeutel": "small purse",
  Schwarzbrot: "Black bread",
  Säbel: "Sabre",
  "Silberkette mit Mondstein": "Silver chain with a moonstone",
  "Vier Stück, im Stiefel und am Gürtel.": "Four of them, in the boot and on the belt.",
  "Klein, ledergefaßt, oft benutzt.": "Small, in a leather case, often used.",
  "Selten voll, immer halbleer.": "Seldom full, always half empty.",
  "Trocken, hält ewig.": "Dry, keeps for ever.",
  "Mit grünen Federn aus dem Salamandersteinwald.": "With green feathers from the forest at the Salamander Stones.",
  "Schmal, elfischer Schmiedearbeit.": "Narrow, of elven make.",
  "Zwei Dosen Salbe, wirken auch bei Vergiftung.": "Two tins of salve, good against poison too.",
  "Erbstück, leuchtet schwach in Vollmondnächten.": "An heirloom, glows faintly when the moon is full.",
  "Vier Stücke, geteilt mit Brem nur ungern.": "Four pieces, shared with Brem only when it cannot be helped.",
};

/** Kosten der Zauber: Der Katalog nennt nur „variable“, Tjark braucht die Regel. */
const COSTS: Record<string, string> = {
  "1 pro TP": "1 for each point of damage",
  "1 pro SP": "1 for each point of damage",
  "1 pro LP, mind. 7": "1 for each LP healed, at least 7",
  "RS×RS, mind. 4": "protection × protection, at least 4",
};

const dice = (tp: string) => tp.replace(/(\d)\s*[Ww](\d*)/g, "$1D$2").replace("speziell", "special");

/** Übersetzt einen festen Text der Spieldaten. Unbekanntes bleibt. */
export const english = (german: string): string => COSTS[german] ?? COMPANION_TEXTS[german] ?? TEXTS[german] ?? german;

// Namen, die der Code vergibt: Startausrüstung, Münzen, Waffen, Rüstung.
const starter = DSA_CLASSES.flatMap((c) => defaultGearFor(c.id).items);
const PAIRS: [string, string][] = [
  ...COINS.flatMap((c): [string, string][] => [[c.name, nameOf("en", "coins", c.id, c.name)], [c.description, english(c.description)]]),
  ...Object.values(ARMORS).map((a): [string, string] => [a.name, nameOf("en", "armor", a.id, a.name)]),
  ...Object.values(WEAPONS).map((w): [string, string] => [w.name, nameOf("en", "weapons", w.id, w.name)]),
  ...starter.flatMap((it): [string, string][] => [it.name, it.description ?? ""].filter((s) => !!TEXTS[s]).map((s) => [s, TEXTS[s]])),
];
const TO_ENGLISH = new Map(PAIRS);
const TO_GERMAN = new Map(PAIRS.map(([de, en]) => [en, de]));

/** Von addItem und beim Ablegen vergebene Beschreibungen. */
const LABELS: [RegExp, string][] = [
  [/^Waffe · TP (.+)$/, "Weapon · damage "],
  [/^Rüstung · RS (.+)$/, "Armour · protection "],
  [/^Schild · PA(.+)$/, "Shield · parry "],
];
const GERMAN_LABELS = ["Waffe · TP ", "Rüstung · RS ", "Schild · PA"];

function describe(lang: "de" | "en", text: string): string {
  for (const [i, [re, en]] of LABELS.entries()) {
    if (lang === "en") {
      const hit = re.exec(text);
      if (hit) return en + dice(hit[1]);
    } else if (text.startsWith(en)) {
      return GERMAN_LABELS[i] + text.slice(en.length).replace("special", "speziell").replace(/(\d)D(\d*)/g, "$1W$2");
    }
  }
  return (lang === "en" ? TO_ENGLISH : TO_GERMAN).get(text) ?? text;
}

/** Der Bogen mit englischen oder wieder mit deutschen Namen. */
export function gearIn(lang: "de" | "en", gear: HeroGear): HeroGear {
  const names = lang === "en" ? TO_ENGLISH : TO_GERMAN;
  const one = (it: GearItem): GearItem => ({
    ...it,
    name: names.get(it.name) ?? it.name,
    ...(it.description ? { description: describe(lang, it.description) } : {}),
  });
  return { ...gear, items: gear.items.map(one) };
}

const CLASS_NAMES: Record<string, string> = {
  krieger: "Warrior", streuner: "Rogue", magier: "Mage", elf: "Elf", zwerg: "Dwarf",
  gaukler: "Entertainer", thorwaler: "Thorwaler", druide: "Druid",
};
export const className = (classId: string): string => CLASS_NAMES[classId] ?? "Adventurer";

export const SETTING_TITLES: Record<DsaSettingId, string> = {
  city: "City adventure", wilderness: "Wilderness adventure", epic: "Epic adventure", dungeon: "Dungeon",
  court: "Court intrigue", random: "Dice of the gods", sandbox: "Sandbox exploration", wish: "Custom adventure",
};

/** Der Besitz für die Anweisungen. */
export function gearText(gear: HeroGear): string {
  const g = gearIn("en", gear);
  const weapon = g.weaponId ? WEAPONS[g.weaponId] : undefined;
  const armor = g.armorId ? ARMORS[g.armorId] : undefined;
  const shield = g.shieldId ? ARMORS[g.shieldId] : undefined;
  return [
    `  Weapon: ${weapon ? `${nameOf("en", "weapons", weapon.id, weapon.name)} (${dice(weapon.tp)} damage)` : "none"}`,
    `  Armour: ${armor ? `${nameOf("en", "armor", armor.id, armor.name)} (protection ${armor.rs})` : "none"}`,
    ...(shield ? [`  Shield: ${nameOf("en", "armor", shield.id, shield.name)}`] : []),
    `  Purse: ${formatKreuzer(purseKreuzer(g), "en")}`,
    g.items.length ? "  Other things:" : "  Other things: none",
    ...g.items.map((it) => `  - ${english(it.name)}${(it.count ?? 1) > 1 ? ` ×${it.count}` : ""}${it.description ? ` (${english(it.description).replace(/\.$/, "")})` : ""}`),
  ].join("\n");
}

export const companionGearText = () => `BREM\n${gearText(COMPANION_GEAR.brem)}\nYELVA\n${gearText(COMPANION_GEAR.yelva)}`;
