---
name: phaser-project
description: Phaser 4 conventions for this game. Use when creating or changing scenes, sprites, collisions, animations, camera or interface.
paths: src/game/**
---

Read the official skill for the topic first (scenes, physics-arcade, tilemaps, animations...). This file only covers what is specific to the project. The user knows programming but not Phaser: when you use something new from Phaser, explain it in two sentences in the chat.

## Official skills to load first

Load the matching skill with the Skill tool before writing Phaser code. If the topic is not in the table, load `phaser4-core`: it maps every other Phaser skill.

| Topic | Skill |
| --- | --- |
| Any Phaser 4 work, v3 habits that break v4 | `phaser4-core` |
| Scenes, lifecycle, passing data, restart, SHUTDOWN | `scenes` |
| Loading images, sheets, JSON, audio, Tiled maps | `loading-assets` |
| Sprites, images, subclassing Sprite | `sprites-and-images` |
| Frame animations, directions, animation events | `animations` |
| Bodies, velocity, colliders, overlaps, world bounds | `physics-arcade` |
| Pools of bullets and enemies, containers, HUD pieces | `groups-and-containers` |
| Tiled rooms, tile collision, object layers | `tilemaps` |
| Keyboard, mouse, aiming, pointer events | `input-keyboard-mouse-touch` |
| Game size, integer zoom, fullscreen, pixel-art scaling | `scale-and-responsive` |
| Tweens, easing, pulses, fades | `tweens` |
| Camera shake, flash, fades | `cameras` |
| Sound effects, music, volume, autoplay unlock | `audio-and-sound` |
| Timers, delayed calls, slow motion | `time-and-timers` |
| Graphics, shapes, floor marks, bars | `graphics-and-shapes` |

The skills copied from `node_modules/phaser/skills` are not edited by hand: when Phaser is updated, copy them again.

## Scenes

- `Boot` shows the loading screen and loads the common assets and the sound effects. `Menu`, `Wiki`, `Stats`, `Settings`, `Credits` and `TestSetup` are independent; `PokemonPicker` opens from `TestSetup` to search a Pokémon. `TeamSelect` picks the leader from the collection before a run. `Dungeon` runs the game and `Hud` runs on top of it, with the team on the left. `RecruitCard` and `Pause` open over a paused `Dungeon`; `Settings` can open over a sleeping `Pause`. `Account` handles sign-in and `GameOver` the end screen.
- Inside a run, time comes from the run clock (`game/run/runClock.js`), never from `scene.time.now`: it stops while the scene is paused and is saved with the run.
- Sounds play through `platform/audio.js` by event name. Camera shake and flash go through `game/effects/cameraEffects.js`, which respects the settings.
- Scenes coordinate. Logic goes in `core` and behavior goes in `actors` and `attacks`.
- Every event added to a global emitter is removed on `SHUTDOWN`.
- Scenes never wait for the network. They read and write local state; `platform/sync.js` talks to the cloud.

## Interface

- Colors, fonts, sizes, spacing and durations live only in `game/ui/theme.js`. ESLint rejects hex colors and `fontSize` anywhere else.
- Build screens from the kit in `game/ui/kit/`: button, list, panel, bar, tabs, chip, tooltip, dialog and overlay. Every control works with mouse and keyboard and has normal, hover, focus, pressed and disabled states. Focus and selection never rely on color alone.
- Text contrast is at least 4.5 to 1 against the surface behind it.
- Move between menu scenes with `goTo` from `game/ui/sceneTransition.js`: a 250 ms fade with input locked. Dungeon rooms and floors keep their own fade.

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
- Load only the sprites of the current floor, during the floor change, with `game/assets/pokemonSprites.js`. Each Pokémon is one `sheet.png`: its manifest is bundled from `src/content/sprites/`, so it costs no request.

## Mystery Dungeon sprites

- Rows: down, down-right, right, up-right, up, up-left, left, down-left.
- Texture key `pokemon-{number}`. Animation key `{texture}-{action}-{row}`, for example `pokemon-0004-walk-2`.
- Sizes, offsets and durations come from the manifest in `src/content/sprites/{number}.json` (`sprite` field of the Pokémon). Each animation has its own frame size; frames share the same center, and the feet sit about 7 px below it.
- A sheet has 1, 4 or 8 rows. With 4: down, right, up, left. With 1 the sprite faces right and flips horizontally.
- Missing action: fall back to `attack`, then `idle`. An image that fails to load becomes a box in the color of the first type.
- Pixel art: `pixelArt: true`, tiles of 16 px. Layout always uses the logical size `VIEW` (480 x 270) from `game/ui/viewport.js`, never `this.scale.width`.
- The canvas is 480 x 270 times the largest whole number that fits the window (`NONE` scale mode). `viewport.js` zooms every camera by that factor and renders every Text at that resolution, so pixel art stays whole and text is sharp.

## Phaser 4, not 3

- `setTintFill` does not exist: use `setTint(color).setTintMode(Phaser.TintModes.FILL)`.
- `Geom.Point` does not exist: use `Math.Vector2`.
- `Math.TAU` is a full turn.
- `group.children` is a native `Set`: use `getChildren()`.
