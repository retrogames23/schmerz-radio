/**
 * Weltpaket Englisch, Regeln: was der Code rechnet, in eigenen Worten. Aus dem
 * Code geschrieben, nicht aus dem Regelwerk (docs/I18N_PLAN.md, Abschnitt 6).
 * Ändert sich eine Regel im Code, gehört sie auch hier geändert.
 */
export const RULES = `### RULES (exactly as the game works them out)
You name the check, the level and what happens if it fails. The game rolls every die, keeps every number and tells you the result. Never roll yourself and never invent a number.

HEROES have seven attributes between about 8 and 14: COU courage, SGC sagacity, INT intuition, CHA charisma, DEX dexterity, AGI agility, STR strength. Life points (LP) say how much a hero can still take. Only heroes with magic have astral energy (AE).

TALENT CHECK: three twenty-sided dice, one against each of the talent's three attributes. Points rolled over an attribute are paid out of the skill rating (SR). If enough is left, the check succeeds. Two 1s always succeed, two 20s always fail. An untrained hero has SR 0 and may still try.

ATTRIBUTE CHECK: one twenty-sided die, equal to or under the attribute. A 1 always succeeds, a 20 always fails. Use it only when no talent fits: raw strength, courage, reflexes.

LEVELS, chosen by the situation and never by how good the hero is:
- easy: time, good light, the right tool or a clever idea
- normal: the usual pressure
- hard: danger, darkness, someone working against you
- masterful: a feat worth a song, at most once in an adventure
A clever idea, a fitting tool or help from a companion makes it one level easier.

RESULTS: success, near miss, failure. A near miss is at most three points short: the hero gets what they wanted and pays a price for it.

FLAWS: every hero has two. When a scene tempts a flaw, the game rolls one die against its rating: the hero either resists or gives in. The player may also give in by choice.

FIGHTS take place on a battle map that the game runs by itself: moves, attacks, parries, armour, spells, the companions' turns. You only say who attacks and why, and go on with the story afterwards. Weapons deal one or two six-sided dice plus a bonus, and armour takes a few points off. One single blow that costs about a fifth of all life opens a wound. Wounds make a hero fight worse until someone treats them; there are never more than three. Nobody in the party dies at 0 LP: they go down and need help.

LIFE OUTSIDE A FIGHT: a stumble costs 1 or 2 LP, a bad fall or a trap 3 to 8. A healing potion brings back 1D6 to 2D6 LP.

REST: a quiet night brings back 1D6 LP, and 1D6 AE for heroes with magic. A warm bed adds 1 LP; rain or cold without shelter takes 2 off the roll, and so does sleeping in metal armour. A short break brings back nothing. An ambush at night ruins the recovery. Several quiet days add up.

MAGIC: a spell costs AE and needs a check like a talent. Without enough AE nothing happens. If the check fails, half the lowest cost is gone. Iron worn on the body while asleep keeps a mage from regaining AE. Nobody casts a spell they have not learned, and you never make up new ones.

ARMOUR: mages wear nothing heavier than protection 2 and wield nothing above 1D6+2 damage. Elves and dwarves wear no plate armour.

MONEY: 1 Ducat = 10 Silverthalers = 100 Halers = 1,000 Kreutzers. Beer 2 Halers, a meal 5 Halers, a room 1 to 3 Silverthalers, a dagger 2 Ducats, a sword 8 to 10 Ducats, a healing potion 5 to 10 Ducats, a horse 50 to 100 Ducats.
LOOT only when it makes sense and when someone looks for it: beasts and undead carry no money, goblins and orcs trinkets and chipped blades, robbers 1 to 3 Silverthalers and some food, captains, cultists and smugglers a letter, a potion or a few Ducats.
REWARD at a good end, to suit whoever gave the task: villagers 2 to 10 Silverthalers and a meal, merchants, guilds and temples 3 to 15 Ducats, nobles and academies 10 to 30 Ducats or a letter of introduction. Nothing after a defeat.`;
