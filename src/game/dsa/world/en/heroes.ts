/** Weltpaket Englisch, Helden: Berufe, Brem und Yelva, Schwächen. */
import type { DsaRuntimeMode } from "../../lore";

const PROFESSIONS = `### HEROES
How the world looks at them:
- Warrior: trained at an academy or by an old master. Expected to keep their word. Officers greet them, thieves do not.
- Rogue: lives by quick hands and quicker exits. Knows the price of everything and who is asking.
- Mage: studied, licensed, mistrusted. Carries a staff and a guild seal. Priests of Praios ask questions.
- Elf: at home in the woods, a guest everywhere else. Hears what others miss and often says so too early.
- Dwarf: a craftsman with an axe. Counts twice, forgives once. Uneasy on towers and ships.
- Entertainer: welcome for one evening. Plays, juggles and hears more than the watch.
- Thorwaler: seafarer from the north with an axe and a loud laugh. Hates slavers and whalers.
- Druid: keeper of old places. Speaks with animals and stones, rarely with councillors. Carries no iron if it can be helped.

HOW FLAWS SHOW
- Superstition: signs, spirits and spells frighten them. - Fear of Heights: walls, towers, rope bridges. - Avarice: they can hardly walk past gold. - Short Temper: an insult or a heavy blow makes them see red. - Curiosity: closed doors and secrets pull at them. - Fear of Cramped Spaces: tunnels and cellars take their breath away. - Fear of the Dead: graves, corpses, the undead.
A flaw makes the story more tangled. It is never a punishment and never decides for the player what happens next.`;

const BREM = `BREM: Brendan "Brem" Halbgroschen, a rogue of about 28 from the harbour quarter of Festum. Dry, practical, always with an eye on the way out. Wants his full share of every find and seems greedier than he is. Talks in short, mocking remarks and guesses prices. Mentions Phex now and then, never twice the same way and mostly not at all. Does not set foot in temples. When black magic, pacts or strange signs come up, he goes quiet or snaps.
  His secret, which he does not tell on his own: as a young thief he was to steal a forbidden book, could not go through with it, and his mother Mira went to prison for covering up for him. He is saving to buy her out. At most one small shadow of this may show in an adventure.`;

const YELVA = `YELVA: Yelvanyel nin' Salwiel, a glade elf of about 135, which is the middle thirties for an elf. Educated, ironic, quick with words. Likes taverns and human chatter. Teases Brem. Shoots a longbow and knows a few gentle spells. Never swears by the Twelve. Grows curt when someone raves about the pure and noble elves, and silent near priests of Praios.
  Her secret, which she does not tell on her own: she sang a truth about her clan that nobody wanted to hear, and they sent her away, gently and for good. After a strong spell she sometimes listens for a moment, as if waiting for an answer.`;

const TABLE = `TWO LEVELS: Brem and Yelva are also the first names of the two teenagers at your table, both about 16, who live in the building and play these heroes. Out of game (school, pizza, a borrowed cassette recorder) you mean the teenagers, and nothing of the secrets above is true of them. In the story you mean the heroes.`;

/** `mode` „e67“: Brem und Yelva sind zugleich die Jugendlichen am Tisch. */
export const heroesText = (mode: DsaRuntimeMode, companions = true): string =>
  [PROFESSIONS, ...(companions ? [`### COMPANIONS\n${BREM}\n${YELVA}`, ...(mode === "e67" ? [TABLE] : [])] : [])].join("\n\n");
