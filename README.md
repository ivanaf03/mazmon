# Mazmon

A room-based roguelite in the style of _The Binding of Isaac_, built with JavaScript, Phaser 4 and Vite. You enter a room, the doors close, you defeat everyone and choose where to go next. You start with one Pokémon, recruit more by rarity, and level them up and evolve them with stones, and go down ten floors that each end with one or two legendary bosses. Everything you recruit stays in your collection forever, and repeated allies drop coins for the capsule machine.

**Version: Beta 1.0.**

It is a personal fan project, shared only with friends. Pokémon belongs to Nintendo, Game Freak and The Pokémon Company.

## Where things are

| Path                | What it holds                                                                  |
| ------------------- | ------------------------------------------------------------------------------ |
| `docs/guide.md`     | The complete design guide: decisions, rules, data, architecture and 16 phases  |
| `.claude/skills/`   | Project skills for Claude Code (listed below)                                  |
| `CLAUDE.md`         | Short rules Claude Code reads on every session                                 |
| `src/`              | The game, split into `core`, `content`, `game`, `platform` and `app`           |
| `public/assets/`    | Sprites, tilesets, rooms, audio, fonts and `CREDITS.md`                        |
| `tools/`            | Scripts that download sprites and check rooms                                  |

## The guide

[`docs/guide.md`](docs/guide.md) is the design reference. It covers:

- **Decisions:** every design choice, already closed, and what each one implies.
- **Stats and rarity:** how six stats become three ratings, how rarity and recruiting odds work.
- **Types and moves:** 18 moves built from six attack shapes.
- **Rooms, floors and bosses:** Tiled structures filled with seeded obstacle pieces, ten procedural floors, bosses and difficulty rules.
- **Sprites, accounts and deployment:** PMD SpriteCollab, optional Google sign-in with Supabase, and Vercel.
- **Step by step:** 16 phases, each ending in something you can play or test.

Start there, and work one phase at a time.

## Skills

The skills live in [`.claude/skills`](.claude/skills), one folder each with a `SKILL.md`. Claude Code picks the automatic ones by their description, and you call the others with `/name`. The guide holds the design and the skills hold the procedures: if they disagree, fix the skill.

| Skill               | How it runs | What it does                                                                                                                                         |
| ------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pokemon-data`      | `/pokemon-data gengar` | Validates `pokemon.json`, checks ratings and rarity against the formulas, and downloads and packs sprites from PMD SpriteCollab. Never computes numbers by hand. |
| `clean-code`        | Automatic   | Code rules: clear names, short functions, no comments, no magic numbers, no `Math.random`, respect the layers, run the linter before finishing.      |
| `phaser-project`    | Automatic in `src/game` | How Phaser 4 is used in this game: scenes, actors, recycled groups, sprite sheet conventions and the Phaser 3 to 4 differences.   |
| `new-attack`        | `/new-attack Ember` | Adds or changes a move, attack shape or combat effect. First classifies it (data only, new effect, new shape) and checks balance against other moves. |
| `new-boss`          | `/new-boss Zapdos` | Builds or tunes a boss: one type pattern combined with the boss's moves, floor warnings, two phases and health multipliers.                  |
| `new-room`          | `/new-room combat-06` | Creates or fixes a Tiled room structure (35 x 21 tiles of 16 px) or an obstacle piece, proposes it as text first and validates it with `tools/check-rooms.js`.       |
| `new-tileset`       | `/new-tileset swamp` | Creates or reorders an environment into the fixed 40-piece sheet so every room works with every environment.                                  |
| `supabase-accounts` | `/supabase-accounts sync` | Optional Google accounts: tables with row-level security, `cloud.js`, `sync.js`, merging collections, choosing a run, deleting an account and privacy. |
| `explain`           | `/explain Dungeon.js` | Explains JS or Phaser code without touching it, aimed at someone who knows programming but not Phaser. Only you can call it.                     |
| `close-phase`       | `/close-phase 3` | Reviews whether a guide phase is truly done: runs lint and build, checks each step, layer breaks and credits, and gives a verdict. Fixes nothing. |

Phaser 4 also ships 33 official skills in `node_modules/phaser/skills`. Copy these ten into `.claude/skills` and refresh them when you update Phaser: `phaser4-core`, `scenes`, `loading-assets`, `sprites-and-images`, `animations`, `physics-arcade`, `groups-and-containers`, `tilemaps`, `input-keyboard-mouse-touch` and `scale-and-responsive`.

## Working with Claude Code

1. One phase per conversation: "Let's do phase 2, read `docs/guide.md`", and ask for a plan before code.
2. Small steps: one numbered item at a time, tested in the browser.
3. Use `/explain` before accepting something you do not understand.
4. Finish with `/close-phase` and make the commit.
5. If you correct the same thing twice, add that rule to the matching skill.

## Commands

| Command           | What it does                  |
| ----------------- | ----------------------------- |
| `npm run dev`     | Start the Vite dev server     |
| `npm run build`   | Build the static site         |
| `npm run lint`    | Run ESLint (required)         |

Automated tests are off for now. `npm test` exists but nothing requires it yet.

## Credits and licenses

Sprites and portraits come from [PMD SpriteCollab](https://github.com/PMDCollab/SpriteCollab) (CC BY-NC 4.0: credit the authors, no commercial use). Stats come from [PokeAPI](https://pokeapi.co). Every resource is listed in `public/assets/CREDITS.md` the day it is added. Because of the sprite license and Nintendo's rights, the project has no ads, donations or payments.
