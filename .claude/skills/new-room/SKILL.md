---
name: new-room
description: Create, review or fix a handmade room, a special room or a boss arena. Use when talking about rooms, maps, obstacles, doors or enemy spawn positions.
argument-hint: [room name]
---

Room: $ARGUMENTS

Design reference: `docs/guide.md`, "Rooms, floors and bosses". How a biome is painted is in `new-tileset`. Size, doors, cells, classes and the fixed spawns of boss rooms live in `src/content/roomLayout.js`.

## Handmade rooms

Every room is a finished drawing, with nothing random inside: one file per room in `src/content/chambers/{id}.json`. The registry picks it up and validates it at startup: no code changes.

- Names: `{biome}-1` to `{biome}-3` are the monotype rooms (`types` with one type), `{biome}-4` to `{biome}-6` the mixed ones (the `types` of the environment). The 18 biomes have monotype rooms, 12 of them mixed ones.
- Fields: `name` (Spanish, shown in the strip below the room), `class`, `environment`, `types` (which Pokémon appear), `ambience` (a key of `balance.ambience`, its colors in `AMBIENCE_COLORS`), `props` (one letter per prop of the biome) and `rows` (21 strings of 35 cells).
- Cells: `#` wall, `.` floor, `:` path, `~` hazard (never a single loose tile: its shore is drawn curved and it would almost vanish), `o` breakable, `e` enemy spawn, `D` door. Any other letter must be in `props` and fill the whole footprint of that prop. Enemies, breakables and props standing between two path cells keep the path under them.
- Prop layers, in `src/content/scenery/{biome}.json`: `tall` blocks and creatures walk behind it, `flat` is stepped on, `wall` only goes in row 1. Props with `spansHazard` are bridges: draw them over the hazard.
- Each room that is not symmetric also gets a mirrored twin, `{id}-mirror`, made by `src/content/chambers.js`. The test room lists only the drawings.
- `core/dungeon/places.js` picks the rooms of a floor: half monotype and half mixed, without repeating a biome until all are used. A fight that gives an ally, and the ally room, use the monotype room of one of its types.
- Guardian rooms and monster houses (`horde`) use combat rooms too.

### Design

- Doors are three tiles wide, in the middle of the four sides, all drawn open. Two free tiles in front of each one.
- 10 to 14 enemy spawns, three tiles or more from any door.
- A path two tiles wide joins every door and spawn. No closed corners.
- One clear idea per room (a mill, a ring, a river with bridges), blocked tiles between 10 % and 30 %, room to dodge around the center, breakables and cover on every side, and small flat props to fill the floor.

## Special rooms

- One `class` per kind: `start`, `rest`, `treasure`, `trade`, `altar`, `secret`, `stone`, `lookout`, `dojo`, `champion`, `garden`, `nest` and `legend`. The name of the file is free (`onsen-2`). With several rooms of a class, `game/run/roomPlace.js` picks one from the seed; a legend uses the room of its own environment.
- They have their own scenery (`camp`, `onsen`, `vault`, `bazaar`, `keystone`, `observatory`, `geode`, `dojo`, `orchard`, `champion`, `nest` and one per legend) in an environment with `isExclusive`. Secret rooms use `cave`.
- `game/special/` places what matters around the center tile (17,10): the host or the lantern on it, three pedestals or berry trees 72 px apart, the prizes of the champion 96 px away. Keep nine by five tiles free there. A floor emblem centered on that tile frames it.
- Dojos, the champion and the nest hold fights: 10 enemy spawns and an open middle.
- The start room and the rooms without fights need no `e`. They get no mirrored twin.

## Boss arenas

- `{biome}-arena`, class `boss`, one per type, plus `origin-arena` for the final boss (`finalBoss.environment` of its floor). The first boss of the floor decides which one is used.
- Nothing blocks: only floor, path, `flat` and `wall` props. `check-rooms` fails with a single blocked tile, because obstacles trapped the bosses.
- The type emblem (`sigil`, 7 x 7) goes at (14,7), centered on the room. The `boss` and `exit` spawns are added by `chamberMap.js`.

## Steps

1. Before creating it, draw the proposal as text in the chat and wait for approval.
2. Generate the JSON or fix the existing one.
3. Run `npm run check-rooms` (cells and props, open doors, free tiles in front of them, spawn count and position, the two-tile path, reachable floor, open arenas) and fix what fails.
4. Try it in the test room: pick the room and door combinations.
