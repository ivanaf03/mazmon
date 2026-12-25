---
name: new-tileset
description: Create, reorder or review an environment tileset as a 40-piece sheet. Use when talking about environments, biomes, tilesets, a new ambient, or adapting a third-party tileset.
argument-hint: [environment name]
---

Environment: $ARGUMENTS

Design reference: `docs/guide.md`, "The 40-piece sheet" (position table), "Environments" (which type uses which) and "Rooms" (licenses).

## The contract

- One image per environment, 8 x 5 tiles of 16 px, which is 128 x 80, saved to `public/assets/tilesets/{id}.png`.
- One data file per environment, `src/content/environments/{id}.json`, with `id`, `name` (Spanish, shown in the wiki and the test room), `tileset` and `music` (a track id from `src/content/sounds.js`; several environments share a track). The registry picks it up: no code changes.
- Each type points to exactly one environment with the `environment` field of `src/content/types/{type}.json`. Every type has its own.
- Every environment keeps each piece at the same position (floor variants, path, walls, door states, obstacles, hazard, warning, free slots). Rooms are drawn once and work with any environment. Never move a piece for one environment only.
- Seven environments are drawn by hand: meadow, forest, cave, coast, volcano, snow and ruins. The rest are color variants generated from them.
- Pieces 34 to 39 stay free for berries and items.

## Steps

1. Say whether it is a new drawing or a color variant of an existing one, and which type it is for. Wait for approval.
2. Color variant: add a recipe to `tools/tileset-variants.json` (base sheet, hue range, hue shift or fixed hue, saturation and lightness) and run `npm run recolor-tilesets`. Pieces listed in `keptPieces` (closed doors and the attack warning) keep their colors. New drawing: start from an existing sheet and redraw the pieces, or reorder a third-party tileset into the 40 slots with [Aseprite](https://www.aseprite.org) or [LibreSprite](https://libresprite.github.io).
3. Add the environment file and point the type to it.
4. Check in the test room with one open template and one with a hazard (lake) that doors, obstacles and hazards read clearly, and look at the wiki Biomas tab.
5. Update the environment table in `docs/guide.md`.
6. Add the author and license to `public/assets/CREDITS.md`. CC-BY-SA needs credit and sharing alike. Never use tilesets extracted from the games.
