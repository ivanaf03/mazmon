---
name: new-tileset
description: Create, reorder or review an environment tileset as a 40-piece sheet. Use when talking about environments, biomes, tilesets, a new ambient, or adapting a third-party tileset.
argument-hint: [environment name]
---

Environment: $ARGUMENTS

Design reference: `docs/guide.md`, "The 40-piece sheet" (position table), "Environments" (which type uses which) and "Rooms" (licenses).

## The contract

- One image per environment, 8 x 5 tiles of 16 px, which is 128 x 80, saved to `public/assets/tilesets/{id}.png`.
- One data file per environment, `src/content/environments/{id}.json`, with `id`, `name` (Spanish, shown in the wiki and the test room), `tileset`, `hazard` (water, lava or pit: what pieces 29 and 30 show, which decides who can cross them) and `music` (a track id from `src/content/sounds.js`; several environments share a track). The registry picks it up: no code changes.
- `isExclusive: true` marks an environment for one special room (`champion`, `nest` and one per legend, named in `src/content/legends`). It has no type of its own and `poolEnvironments()` leaves it out of combat rooms, the menu and the wiki.
- Each type points to exactly one environment with the `environment` field of `src/content/types/{type}.json`. Every type has its own.
- Every environment keeps each piece at the same position (floor variants, path, walls, door states, obstacles, hazard, warning, free slots). Rooms are drawn once and work with any environment. Never move a piece for one environment only.
- Seven environments are drawn by hand: meadow, forest, cave, coast, volcano, snow and ruins. The rest are color variants generated from them.
- Pieces 34 to 39 stay free for berries and items.
- Piece 24 is a sturdy obstacle and 25 a breakable one. Pieces 26 and 27 are a tree top that creatures walk behind, 32 and 33 its base. Obstacles, the tree and decoration (28) need a transparent background.
- The floor is baked into one texture in the game, and the outline, shadow and dust tones come from the average color of the floor and path pieces. Keep floor pieces 0 to 2 and path piece 4 representative of the environment.

## Painted biomes (2.0)

- Handmade rooms use a painted biome, not the 40-piece sheet. Each one is a folder in `tools/biomeArt/{id}/` whose draw function returns the floor and path blocks (64 x 64), the wall ring with its door plugs, the animated hazard frames and the props with their footprint and layer (`flat`, `tall` or `wall`).
- Add the biome to `tools/make-biome-art.js` and run `npm run make-biome-art`. It writes `public/assets/scenery/{id}.png`, `{id}-tiles.png` and the manifest `src/content/scenery/{id}.json`. Never edit those by hand.
- `edges: "organic"` rounds the shores of the hazard, `"straight"` keeps them square.

## Steps

1. Say whether it is a new drawing or a color variant of an existing one, and which type it is for. Wait for approval.
2. Color variant: add a recipe to `tools/tileset-variants.json` (base sheet, hue range, hue shift or fixed hue, saturation and lightness, an optional `accent` with its own hue range and color, and an optional `tear` that shifts some rows) and run `npm run recolor-tilesets`. Pieces listed in `keptPieces` (closed doors and the attack warning) keep their colors. New drawing: start from an existing sheet and redraw the pieces, or reorder a third-party tileset into the 40 slots with [Aseprite](https://www.aseprite.org) or [LibreSprite](https://libresprite.github.io).
3. Add the environment file and point the type to it.
4. Check in the test room with a few structures that doors, obstacles, trees and hazards read clearly, and look at the wiki Biomas tab.
5. Update the environment table in `docs/guide.md`.
6. Add the author and license to `public/assets/CREDITS.md`. CC-BY-SA needs credit and sharing alike. Never use tilesets extracted from the games.
