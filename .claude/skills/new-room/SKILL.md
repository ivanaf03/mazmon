---
name: new-room
description: Create, review or fix room templates in Tiled JSON format. Use when talking about rooms, maps, obstacles, doors or enemy spawn positions.
argument-hint: [room name]
---

Room: $ARGUMENTS

Design reference: `docs/guide.md`, "Rooms, floors and bosses". The tile pieces are described in `new-tileset`.

## Format

- 25 x 15 tiles of 16 px.
- Layers in this order: `floor`, `walls`, `obstacles` and the object layer `spawns`.
- Tileset embedded with the name `room-template`. Layers as CSV, no compression. Phaser does not load external `.tsx` files.
- Solid tiles carry the `collides` property.
- The room never mentions a Pokémon type. The type only changes the tileset image.
- Class: combat, start (no enemies), rest (heals the team once per floor) or boss. Combat rooms are the ones that need numbering.

## Design

- Doors three tiles wide, centered on all four sides.
- Two free tiles in front of each door.
- Between 6 and 8 enemy positions (objects named `enemy`), 3 tiles or more from any door.
- Corridors at least two tiles wide.
- All floor area is reachable from every door, with no closed corners.
- Use the 40-piece layout so any environment can replace the image.

## Steps

1. Before creating it, draw the proposal as text in the chat and wait for approval.
2. Generate the JSON or fix the existing one.
3. Run `tools/check-rooms.js` (size, free doors, free tiles in front of doors, reachable spawns) and fix what fails.
4. Register it in the room list with its class.
5. If you used a new third-party tileset, add it to `public/assets/CREDITS.md`.
