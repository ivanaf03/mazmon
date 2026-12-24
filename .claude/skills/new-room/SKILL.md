---
name: new-room
description: Create, review or fix room templates in Tiled JSON format. Use when talking about rooms, maps, obstacles, doors or enemy spawn positions.
argument-hint: [room name]
---

Room: $ARGUMENTS

Design reference: `docs/guide.md`, "Rooms, floors and bosses". The tile pieces are described in `new-tileset`. Door positions, layer names and the room rules live in `src/content/roomLayout.js`.

## Format

- One file per room in `src/content/rooms/{id}.json`. The file name is the room id. The registry picks it up and validates it at startup: no code changes.
- 25 x 15 tiles of 16 px.
- Layers in this order: `floor`, `walls`, `obstacles` and the object layer `spawns`.
- Tileset embedded with the name `room-template`. Layers as CSV, no compression. Phaser does not load external `.tsx` files.
- Map properties: `class` (combat, start, rest or boss) and `name`, the Spanish name shown to the player.
- Tile properties: `collides` on walls, closed doors, obstacles and hazards (water, lava, pits); `breakable` on obstacles; `anchorX` and `anchorY` on the parts of a large obstacle, pointing to its top-left piece. Open doors never collide.
- Hazards go on `floor`. They stop walkers but not attacks. Obstacles go on `obstacles`: they stop attacks unless the attack passes or breaks them. Nothing on `walls` ever breaks.
- The room never mentions a Pokémon type. The type only changes the tileset image.

## Design

- Doors three tiles wide, centered on all four sides, all drawn open. The game walls off unused sides and closes the rest during combat.
- Two free tiles in front of each door. The player enters one tile inside the first used door (south, west, east, north).
- Between 6 and 8 enemy positions in combat rooms (point objects named `enemy`), 3 tiles or more from any door. Bosses use one object named `boss`.
- Corridors at least two tiles wide.
- All floor area is reachable from every door, with no closed corners.
- Use the 40-piece layout so any environment can replace the image.

## Steps

1. Before creating it, draw the proposal as text in the chat and wait for approval.
2. Generate the JSON or fix the existing one.
3. Run `npm run check-rooms` (size, layers, tileset, class and name, open doors, free tiles in front of doors, spawn count and position, reachable floor) and fix what fails.
4. Try it in the test room: pick the room, an environment and door combinations.
5. If you used a new third-party tileset, add it to `public/assets/CREDITS.md`.
