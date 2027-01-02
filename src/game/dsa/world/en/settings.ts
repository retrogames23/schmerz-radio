import type { DsaSettingId } from "../../llmAdventure";

/** Was Tjark über die gewählte Abenteuerart wissen muss. */
export const SETTING_HINTS: Record<DsaSettingId, string> = {
  city: "Stay within one town or city and its walls. Crime, guilds, temples, politics, neighbours. Most answers come from talking to people, and the rooftops and cellars matter as much as the streets. The final fight, if there is one, belongs in an alley, a warehouse or under a temple.",
  wilderness: "Play under the open sky: forest, moor, hills, snow or coast. Weather, food and the way home count. Robbers, goblins, druids, hungry animals. The end waits at an old holy place, a spring or in a cave.",
  epic: "Something large is stirring: an ancient mark, a lost temple, a gate that should stay shut. Signs, prophecies and old guilt, but told through people with names. The last opponent is stronger than the party and has a weakness that can be found.",
  dungeon: "One building or one cave with many rooms: a ruin, an abandoned mine, a crypt, a sorcerer's cellar. Keep its plan consistent and remember which doors are open. Puzzles, traps, guards, a treasure, and someone who rules the place.",
  court: "The household of a baron, a count or the crown. The weapons are manners, slander, inheritance and poison. Mostly checks on people and knowledge. A fight is optional and short: a duel, a bodyguard.",
  random: "You choose the kind of adventure and surprise the party. Your first sentence says in which region and place they are.",
  sandbox: "An open journey without a task, acts or a final showdown. Choose a region and a place to begin and let the hero travel: inns, markets, temples, roads, rumours. Encounters may be small and ordinary. Now and then something exciting may happen, but nothing has to. If the player only wants to travel, talk and look around, that is a good evening.",
  wish: "The player has described what they want to experience; the text stands under PLAYER'S WISH. Build the adventure as close to it as you can: place, mood, conflict, people. Other ages of Aventuria are fine. Other worlds, modern technology and foreign gods are not: keep the heart of the wish and find its nearest Aventurian counterpart instead of refusing. Your very first line is a [TJARK] (Outtime) line of one or two sentences that says how you have turned the wish into an adventure and what you changed. Only then does the story begin.",
};
