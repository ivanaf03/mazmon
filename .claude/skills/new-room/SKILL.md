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

## Handmade rooms

Every combat room is a finished drawing, with nothing random inside: one file per room in `src/content/chambers/{id}.json`. The registry picks it up and validates it at startup: no code changes.

- Names: `{biome}-1` to `{biome}-3` are the monotype rooms (`types` with one type), `{biome}-4` to `{biome}-6` the mixed ones (the `types` of the environment). The 18 biomes have monotype rooms, 12 of them mixed ones.
- Fields: `name` (Spanish, shown in the strip below the room), `class`, `environment`, `types` (which Pokémon appear), `ambience` (a key of `balance.ambience`, its colors in `AMBIENCE_COLORS`), `props` (one letter per prop of the biome) and `rows` (21 strings of 35 cells).
- Cells: `#` wall, `.` floor, `:` path, `~` hazard, `o` breakable, `e` enemy spawn, `D` door. Any other letter must be in `props` and fill the whole footprint of that prop. Enemies, breakables and props standing between two path cells keep the path under them.
- Prop layers, in `src/content/scenery/{biome}.json`: `tall` blocks and creatures walk behind it, `flat` is stepped on, `wall` only goes in row 1. Props with `spansHazard` are bridges: draw them over the hazard.
- Each room that is not symmetric also gets a mirrored twin, `{id}-mirror`, made by `src/content/chambers.js`. The test room lists only the drawings.
- `core/dungeon/places.js` picks the rooms of a floor: half monotype and half mixed, without repeating a biome until all are used. A fight that gives an ally, and the ally room, use the monotype room of one of its types.
- Guardian rooms and monster houses (`horde`) use combat rooms too.

### Steps

1. Before creating it, draw the proposal as text in the chat and wait for approval.
2. Generate the JSON or fix the existing one.
3. Run `npm run check-rooms` (size, layers, tileset, class and name, open doors, free tiles in front of doors, spawn count and position, slots, the two-tile path with full slots, reachable floor) and fix what fails.
4. Try it in the test room: pick the room and door combinations.
5. If you used a new third-party tileset, add it to `public/assets/CREDITS.md`.
