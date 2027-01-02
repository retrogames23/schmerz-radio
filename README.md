# SCHMERZ·RADIO – on 104.6

A classic cozypunk point-&-click adventure set in building E67, Sector 28.

> **⚠️ Pre-Alpha — actively under development.**
> Story, scenes, dialogue, art and mechanics change frequently and may break
> between versions. Save files are not guaranteed to be compatible across
> updates.

🎮 **Play the current build:** https://schmerz-radio.com/

---

## About

*SCHMERZ·RADIO* is a hand-crafted retro adventure game with a melancholic,
slightly surreal tone. You play Layard Worag, resident of room 2611, somewhere
deep inside a crumbling state housing block. A radio frequency. A neighbour
who hasn't been seen in days. An elevator that won't go where you want.
Cozypunk in spirit, oppressive in its corridors.

The game's world, background and lore are documented in [LORE.md](./LORE.md).

## Current state

The story is playable from start to finish, in German:

- **Act I** — building E67, a sealed door and a broken telephone.
- **Act II** — a research assignment that leads to the neighbouring building
  E71 and to the administration.
- **Act III** — the search for the source of 104.6. Five endings, two of them
  in the courthouse, followed by photo-style end credits.

There is also a **DSA mode** (solo and group play with an AI game master) at
[schmerz-radio.com/dsa](https://schmerz-radio.com/dsa).

The game is being built **publicly and iteratively** with [Lovable](https://lovable.dev/invite/LN0I260),
an AI-assisted full-stack development environment. If you're curious about
how the sausage is made, that invite link gets you started (and gives me a
small credit bonus that helps fund further development — see below).

## Tech stack

- **TanStack Start** (React 19, file-based routing, SSR)
- **Vite 7** + **Tailwind CSS v4**
- **Lovable Cloud** (Supabase under the hood) for save games and persistence
- **OpenRouter** for free-form chats and the DSA game master; the models are
  chosen in one place, `src/lib/aiModel.ts`
- **@mlc-ai/web-llm** as a local in-browser fallback for free-form chats when
  the free cloud quota is used up (needs WebGPU)
- Spoken lines are played from stored recordings, see
  [docs/vertonung.md](./docs/vertonung.md)
- Deployed on **Cloudflare Workers**

A full list of third-party open-source components and their licenses is
shown in-game on the title screen under
*"Verwendete Freie-Software-Komponenten und Lizenzen"*.

## Development

You need [Bun](https://bun.sh).

```bash
bun install
bun run dev
```

The story runs without any server secrets. Free-form chats, the DSA game
master, donations and voice recording need keys that only exist on the server.

Checks before a change is merged:

| Command | What it checks |
|---|---|
| `bunx tsc --noEmit` | Types |
| `bun test src` | Unit tests |
| `bun run build` | Production build |
| `bun run quest:solve` | Checks the puzzle chain up to the start of Act II and reports dead ends |
| `bun run quest:play` | Plays the whole game with random clicks, through all five endings (`--games 20 --seed 100` for more) |
| `bun run i18n:check` | Checks the translations against the German source texts (`--fehlend src/game/scenes` lists missing ones, `--offen` lists places that still need work) |
| `bun run lore:check` | Texts against the rules in `LORE.md` |
| `bun run quest:check` | Static search for unused or unreachable story flags. Reports known false alarms and therefore always exits with an error; compare the counts before and after a change |
| `bun scripts/hints-check.mjs` | Hint system (one known false alarm, `act3.money`) |

The last four write their reports to `/mnt/documents`, so that folder has to
be writable.

### Documentation

Mostly in German.

| File | Content |
|---|---|
| [LORE.md](./LORE.md) | The world; the source of truth for all texts |
| [AGENTS.md](./AGENTS.md) | Architecture rules |
| [docs/STORY_PROGRESSION.md](./docs/STORY_PROGRESSION.md) | Story and what is implemented (spoilers) |
| [docs/AKT_III_PLAN.md](./docs/AKT_III_PLAN.md) | Design of Act III (spoilers) |
| [docs/vertonung.md](./docs/vertonung.md) | Voice recordings |
| [scripts/DIALOGS.md](./scripts/DIALOGS.md) | Where dialogue lives and how to edit it |

## License

Source code is released under the **MIT License** — see [LICENSE](./LICENSE).

**Game assets are licensed separately under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)** —
see [LICENSE-ASSETS](./LICENSE-ASSETS). Images, music, story text,
character art and other creative content may be shared and adapted
(including commercially) as long as you credit *"Stephan Dörner /
SCHMERZ·RADIO"* and release derivative works under the same license.

## DSA — Used with kind permission of Ulisses Spiele

The DSA mode of *SCHMERZ·RADIO* uses game mechanics from the role-playing
system **"Das Schwarze Auge"** (DSA / The Dark Eye) with the kind permission
of **Ulisses Spiele GmbH** (Waldems), strictly limited to non-commercial use.

*DAS SCHWARZE AUGE*, *AVENTURIEN*, *DERE*, *MYRANOR*, *THARUN*, *UTHURIA*,
*RIESLAND* and *THE DARK EYE* are registered trademarks of Significant
Fantasy Medienrechte GbR / Ulisses Spiele GmbH. World content (gods,
regions, peoples, named characters of Aventuria, etc.) remains the property
of the respective rights holders and is only referenced atmospherically in
this fan project — no official texts or artwork are reproduced verbatim.

*SCHMERZ·RADIO* is and will remain free to play. Voluntary donations
("tip jar") are not a payment for the game or its DSA portions; they only
cover ongoing cloud and AI costs. The MIT/CC BY-SA licenses above apply to
the code and original game assets only — they do **not** grant any rights
to DSA-related content owned by third parties.

## Contact

Developer: **Stephan Dörner**
📧 stephan.doerner@posteo.de

## Support development

This is a private hobby project developed in spare time. Lovable credits
and cloud AI calls cost real money. If you enjoy what you see and want to
help keep development going, I'd be very grateful for a tip:

☕ **Buy me a coffee:** https://buymeacoffee.com/doener
🛠️ **Build with Lovable (referral):** https://lovable.dev/invite/LN0I260

Thank you. ♥
