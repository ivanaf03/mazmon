---
name: phaser-project
description: Phaser 4 conventions for this game. Use when creating or changing scenes, sprites, collisions, animations, camera or interface.
paths: src/game/**
---

Read the official skill for the topic first (scenes, physics-arcade, tilemaps, animations...). This file only covers what is specific to the project. The user knows programming but not Phaser: when you use something new from Phaser, explain it in two sentences in the chat.

## Scenes

- `Boot` loads the common assets. `Menu` and `Wiki` are independent. `Dungeon` runs the game and `Hud` runs on top of it. `Account` handles sign-in and `GameOver` the end screen.
- Scenes coordinate. Logic goes in `core` and behavior goes in `actors` and `attacks`.
- Every event added to a global emitter is removed on `SHUTDOWN`.
- Scenes never wait for the network. They read and write local state; `platform/sync.js` talks to the cloud.

## Actors

- Player, enemy and boss use `Actor` with a different behavior.
- They move with velocity, never by changing `x` and `y`.
- Fixed, small collision body at the feet.
- No sprite stores health or stats: they read them from the run state.
- Time-based effects live in the actor and update with `delta`.

## Performance

- Projectiles, enemies and effects come from groups with `maxSize`.
- To return an object with a physics body, use `disableBody(true, true)`.
- Never create objects in `update`.
- Load only the sprites of the current floor, during the floor change. Each Pokémon is one `sheet.png` plus `animations.json`.

## Mystery Dungeon sprites

- Rows: down, down-right, right, up-right, up, up-left, left, down-left.
- Animation key: `{number}-{action}-{row}`, for example `0004-walk-2`.
- Sizes and durations come from `animations.json`. Each animation has its own frame size.
- Pixel art: `pixelArt: true`, `FIT` scale with `snap`, game size 480 x 270, tiles of 16 px.

## Phaser 4, not 3

- `setTintFill` does not exist: use `setTint(color).setTintMode(Phaser.TintModes.FILL)`.
- `Geom.Point` does not exist: use `Math.Vector2`.
- `Math.TAU` is a full turn.
- `group.children` is a native `Set`: use `getChildren()`.
