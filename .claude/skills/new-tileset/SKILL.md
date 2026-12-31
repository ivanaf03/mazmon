---
name: new-tileset
description: Paint, change or review the scenery of a biome or special room. Use when talking about environments, biomes, tilesets, a new ambient, props or room art.
argument-hint: [environment name]
---

Environment: $ARGUMENTS

Design reference: `docs/guide.md`, "The scenery of a biome" and "Environments" (which type uses which).

## The contract

- Each environment is painted by code in `tools/biomeArt/{id}/` (the 18 biomes) or `tools/biomeArt/special/{id}.js` (the special rooms). `npm run make-biome-art` writes `public/assets/scenery/{id}.png`, `{id}-tiles.png` and the manifest `src/content/scenery/{id}.json`. Never edit those by hand.
- The draw function returns the floor and path blocks (64 x 64), the wall ring with its door plugs, the animated hazard frames, the small pieces (crate, door posts) and the props with their `footprint` in tiles and their `layer`: `tall` blocks and is walked behind, `flat` is stepped on, `wall` hangs on the back wall.
- `edges` shapes the paths: `"organic"` rounds them, `"straight"` keeps them square.
- `shores` shapes water, lava and pits, and copies `edges` if missing: `"organic"` winds like a natural shore, `"straight"` gives clean curves. The line comes from `game/rooms/shoreline.js`, with its numbers in `balance.roomArt.shores`. Creatures still collide with whole tiles, so the drawn shore never strays more than `limit` pixels.
- Shared brushes are in `tools/biomeArt/kit/`: ground, liquids, fire, rock, flora, stone, `decor.js` (rugs, banners, shelves, posts, pools) and `sigil.js` (the type emblems of the arenas).
- One data file per environment, `src/content/environments/{id}.json`, with `id`, `name` (Spanish, shown in the wiki and the test room), `types` (the ecosystem, main type first), `event` (its living terrain), `hazard` (water, lava or pit: who can cross it) and `music` (a track id from `src/content/sounds.js`). The registry picks it up: no code changes.
- `isExclusive: true` marks an environment for special rooms. `poolEnvironments()` leaves it out of the wiki.
- Each type points to exactly one environment with the `environment` field of `src/content/types/{type}.json`. Every type has its own, with a boss arena.
- The game takes the outline, shadow and dust tones from floor pieces 0 to 2 and path piece 4 of `{id}-tiles.png`.

## Style

- Mystery Dungeon look: 16 px tiles, light from the top left, a dark outline tinted with the biome, ramps of four or five tones with shifted hue, never pure black or gray.
- Props stand out from the floor; the floor stays calm, so attacks and warnings read on top.
- Loops of two to six frames for water, lava, fire and lights. Reduced effects shows the first frame only.

## Steps

1. Say what the place is, its palette and its props. Wait for approval if it is a new environment.
2. Paint it, add it to `tools/make-biome-art.js` (or `special/index.js`) and run `node tools/make-biome-art.js {id}`.
3. Look at the sheets, then draw its rooms with `new-room`.
4. Check in the test room that doors, crates, props and hazards read clearly, and look at the wiki Biomas tab.
5. Update the environment tables in `docs/guide.md`.
6. If anything is not drawn for this project, add its author and license to `public/assets/CREDITS.md`. Never use tilesets extracted from the games.
