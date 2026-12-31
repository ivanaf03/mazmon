---
name: new-room
description: Create, review or fix room structures in Tiled JSON format and obstacle pieces. Use when talking about rooms, maps, obstacles, pieces, slots, doors or enemy spawn positions.
argument-hint: [room or piece name]
---

Room or piece: $ARGUMENTS

Design reference: `docs/guide.md`, "Rooms, floors and bosses". The tile pieces are described in `new-tileset`. Door positions, layer names, slot sizes, the piece legend and the room rules live in `src/content/roomLayout.js`; coverage and tag weights in `balance.rooms`.

## Handmade rooms (2.0)

- One file per room in `src/content/chambers/{id}.json`: `name` (Spanish), `class`, `environment`, `types`, `ambience`, `props` (a character for each prop name of the biome) and `rows`, 21 strings of 35 characters. The room keeps its own environment and gets no slots or pieces.
- Cells, in `roomLayout.chamber.cells`: `#` wall, `.` floor, `:` path, `~` hazard, `o` breakable, `e` enemy, `D` door. A prop character fills the whole footprint of the prop, declared in `src/content/scenery/{biome}.json`.
- `npm run check-rooms` checks doors, spawns, reachable floor and the two-tile path.
- For now they only open from the test room, by picking the room. Runs still use the structures below until the handmade set is complete.
- Tall props fade when a creature stands behind them (`game/rooms/coverFade.js`), so tall props may stand next to a path.

## Structure format

- One file per structure in `src/content/rooms/{id}.json`. The file name is the room id. The registry picks it up and validates it at startup: no code changes.
- 35 x 21 tiles of 16 px. Outer walls: two rows on top, one on each other side.
- Layers in this order: `floor`, `walls`, `obstacles` and the object layer `spawns`.
- Tileset embedded with the name `room-template`. Layers as CSV, no compression. Phaser does not load external `.tsx` files.
- Map properties: `class` (combat, start, rest or boss) and `name`, the Spanish name shown to the player.
- Tile properties: `collides` on walls, closed doors, piece 24, 25, 32, 33 and hazards (29, 30); `breakable` on 25; `anchorX` and `anchorY` on 27, 32 and 33, pointing to 26; `baseOffset: 1` on 26 and 27, the tree top that creatures walk behind. Open doors never collide.
- The structure draws walls, inner walls and door paths (pieces 4 and 5) only. The `obstacles` layer stays empty: pieces fill it.
- Slots: rectangle objects named `slot` of 3 x 3, 5 x 3 or 5 x 5 tiles, 6 to 9 per structure.
- Spawn points: point objects named `enemy` (10 to 14 in combat rooms, 3 tiles or more from any door), `boss` and `exit` (boss rooms).
- The room never mentions a Pokémon type. The biome (`src/content/environments`) decides the tileset, the enemy types and the living terrain.
- Guardian rooms and monster houses (`horde`) use combat structures; stone, ally, treasure, trade, altar, dojo, lookout, legend, champion and secret rooms use the rest structure. What stands in the middle of them is placed by `game/special/`, so keep the center free.
- Boss rooms get no pieces: `balance.rooms.classTags.boss` is empty. Never add obstacles there, they trap the bosses.

## Piece format

- One file per piece in `src/content/pieces/{id}.json`: `tag` (cover, block, hazard, breakable or decoration), `rows` (strings of the same length, 3 x 3, 5 x 3 or 5 x 5) and optional `mirrors` (`horizontal`, `vertical`, `both`). Mirrors that look the same as the base are skipped.
- Legend: `.` empty, `r` sturdy rock, `b` breakable, `[` `]` over `{` `}` a tree (always the whole 2 x 2), `d` decoration, `~` hazard, `#` wall block (tiled automatically).
- Cover pieces protect, block pieces never break, hazard pieces stop walkers but not shots (Water crosses water, Fire crosses lava, Flying crosses everything but outer walls), breakable pieces open up, decoration only fills slots that are left over.

- The assembler places pieces in mirrored pairs (`core/rooms/symmetry.js`) and favors one tag per combat room.

## Design

- Doors three tiles wide, centered on all four sides, all drawn open. The game walls off unused sides and closes the rest during combat.
- Two free tiles in front of each door, never inside a slot. The player enters one tile inside the first used door (south, west, east, north).
- Slots never cover a path, a spawn point or an inner wall.
- With every slot completely full, a path two tiles wide still joins every door and spawn point. The assembler relies on it.
- All floor area is reachable from every door, with no closed corners.
- Combat structures need enough slot space for 12 % to 22 % of the floor.

## Steps

1. Before creating it, draw the proposal as text in the chat and wait for approval.
2. Generate the JSON or fix the existing one.
3. Run `npm run check-rooms` (size, layers, tileset, class and name, open doors, free tiles in front of doors, spawn count and position, slots, the two-tile path with full slots, reachable floor) and fix what fails.
4. For a new piece or structure, check with a throwaway script that `core/rooms/assembly.js` keeps the 12 % to 22 % coverage and the same result for the same seed.
5. Try it in the test room: pick the room, an environment and door combinations.
6. If you used a new third-party tileset, add it to `public/assets/CREDITS.md`.
