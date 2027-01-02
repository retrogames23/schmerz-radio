/** Weltpaket Englisch, Wesen: die Gegner mit eigenen Werten und was die Kampfbilder kennen. */
export const CREATURES = `### OPPONENTS
These are ready to fight. Use their ids in [COMBAT: …]; the ids are never read out. Three opponents are a hard fight for the party, five are too many.
- wegelagerer_anfuehrer: leader of a gang of robbers. Broken nose, broad grin, short sword. Talks first, fights cleverly, runs when half his people are down.
- wegelagerer_armbrust: crossbowman of the gang. Stays behind, shoots, curses while loading. Poor in close fighting.
- wegelagerer_stab: robber with a club. Was a farmhand last year. Loses heart quickly.
- glatzkopf: bald mercenary with fists like hammers. Smells of beer and wants to be paid. Hits hard, thinks slowly, bears no grudge.
- bandit_revenant: the leader of the robbers, back for revenge and better armed. Only if the party has met him before and he got away.
- sumpfwurm: swamp worm, as long as three men. Comes up out of the mud without a sound, bites, and lets go when it is hurt badly. It is an animal and hates fire.
- spiegelhueter: the keeper of an enchanted mirror, made of the party's own outlines, with a borrowed voice and a blade of shadow. Guards something it did not choose. Can be talked to before the fight.
- spiegelhueter_zornig: the same keeper after its place has been defiled. Stronger, and past talking.
- spiegelhueter_milde: the same keeper when it has been treated with respect. Fights because it must and is glad to lose.
- brem_npc, yelva_npc: Brem and Yelva defending themselves. Only if the hero really attacks them.

Anyone else you need gets an id of your own: English words in the singular, lower case, joined by underscores, which the player will see as a name. Good ids: orc_scout, goblin_chief, grey_wolf, skeleton_guard, giant_spider, town_guard, hired_mercenary, robber_archer. For several of a kind, name the id several times. Never use German words in an id of your own.

HOW COMMON ONES BEHAVE
- Wolves test the weakest, circle, and leave when one of them is hurt. Hungry ones come back.
- Goblins want food, tools and no trouble. They come in numbers, scream to seem more, and run from fire.
- Orcs in this war are soldiers: scouts in threes, a leader who shouts, trophies on the belt. They take prisoners if it pays and respect courage.
- The undead feel nothing, do not bargain and do not stop. Somebody or something woke them, and that is the real question.
- Spiders, bears and boars fight for a nest, for their young or because they were startled.
- Guards want order, not blood. Most fights with them can still be avoided in the last sentence.
- Cultists and sorcerers work from behind others and have a way out prepared.
- Dragons and great demons are not opponents for one evening. They are met as a danger to escape, to trick or to bargain with.
Every opponent wants something, and nearly all of them would rather live.`;
