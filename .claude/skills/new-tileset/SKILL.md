---
name: new-tileset
description: Create, reorder or review an environment tileset as a 40-piece sheet. Use when talking about environments, tilesets, a new ambient, or adapting a third-party tileset.
argument-hint: [environment name]
---

Environment: $ARGUMENTS

Design reference: `docs/guide.md`, "The 40-piece sheet" (position table), "Environments" (which types use which) and "Rooms" (licenses).

## The contract

- One image per environment, 8 x 5 tiles of 16 px, which is 128 x 80, saved to `public/assets/tilesets/{name}.png`.
- Every environment keeps each piece at the same position (floor variants, path, walls, door states, obstacles, hazard, warning, free slots). Rooms are drawn once and work with any environment. Never move a piece for one environment only.
- The seven existing environments are meadow, forest, cave, coast, volcano, snow and ruins. A new type of room needs a reason to have its own: first try a color variant (Forest has purple tones for Poison, Ruins has metallic tones for Steel).
- Pieces 34 to 39 stay free for berries and items.

## Steps

1. Say whether it is a new environment or a variant of an existing one. If new, propose which types map to it and wait for approval.
2. Start from an existing sheet and redraw the pieces, or reorder a third-party tileset into the 40 slots. Use [Aseprite](https://www.aseprite.org) or [LibreSprite](https://libresprite.github.io).
3. Check that the solid pieces (walls, door states, obstacles) keep the `collides` property in the embedded tileset used by rooms.
4. Render one open template and one boss template with the new sheet and check doors, obstacles and hazards read clearly.
5. Update the environment table in `docs/guide.md`, and the type-to-environment map in `src/content`.
6. Add the author and license to `public/assets/CREDITS.md`. CC-BY-SA needs credit and sharing alike. Never use tilesets extracted from the games.
