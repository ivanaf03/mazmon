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
| Particle emitters, ambient dust | `particles` |
| Mask filter, clipping, cut-outs | `masks-and-stencils` |

The skills copied from `node_modules/phaser/skills` are not edited by hand: when Phaser is updated, copy them again.

## Scenes

- `Boot` shows the loading screen and loads the common assets, the tiles the wiki shows and the sound effects (each room loads its own scenery). `Menu`, `Wiki`, `Stats`, `Settings`, `Credits` and `TestSetup` are independent; `Controls` opens from `Settings` to change the keys; `PokemonPicker` opens from `TestSetup` to search a Pokémon or a boss. `ChoiceMenu` opens over any paused scene with `openChoiceMenu` (`ui/choiceMenu.js`) to pick one value from a list: filters, items, rooms, environments. Its columns never pass the width of `VIEW` and its rows scroll. `CapsuleMachine` spends coins on capsules. `TeamSelect` picks the leader before a run, among the first forms of the lines you have recruited from (`core/run/starters.js`), and adds the chosen one to the collection. `Dungeon` runs the game and `Hud` runs on top of it, with the team in a 72 px column on the left (`SIDE_PANEL_WIDTH`) and the minimap over the top right corner of the room, visible only when the room is clear; it fades when a creature is under it. The strip above the room (`HUD_STRIP`) holds the leader's moves, the wave counter and the run time. The strip below (`ui/floorStrip.js`) holds the floor, the cleared rooms, the map, team and bag keys, the bag and the coins, and gives way to the health bar of bosses and guardians. The map key opens `ui/fullMap.js` over the room without pausing, and the team key or the arrow of the column opens `ui/teamStats.js`; `showHudPanel` keeps only one of them open. `Dungeon` never calls `Hud`: `game/run/hudReport.js` and the watchers write the `HUD_KEYS` of the registry and `Hud` listens; `showNotice` does the same, so notices sit above the map. The other way, `Hud` emits `HUD_EVENTS` on its own `events` (swap two members, toggle the drawer) and `Dungeon` listens. While `HUD_KEYS.pointerTaken` is true a press never attacks. A registry key only fires `changedata` once it exists: `Hud` sets it before listening. `RecruitCard` and `Pause` open over a paused `Dungeon`; `Settings` can open over a sleeping `Pause`. `Bag` opens over a paused `Dungeon` or a sleeping `Pause` and starts `Evolution`, which saves the result before its animation and returns to `Bag`. `Bag` has three tabs, use, items and berries, switched with the interact key: `bag/itemShelf.js` draws the sections by rarity, `bag/heldSlot.js` what each Pokémon holds. `WikiEvolution`, `WikiItems` and `WikiStones` belong to the wiki. `WikiItems` reuses `bag/itemShelf.js` without drag, with a search and a group select (`wiki/itemFilters.js`, filtered by `core/wiki/itemQuery.js`), and rebuilds the shelf with `destroy` on each change. `FloorIntro` sits between floors (floor, environment, team, what the floor brings) and starts `Dungeon`. `Account` handles sign-in and `GameOver` the end screen. `Ranking` shows the best times and opens `Nickname`; both load after `create` and check `trackVisit` (`ui/sceneVisit.js`) before drawing an answer that may arrive late.
- `CapsuleMachine` is built from `game/capsule/`: `machineView.js` stacks the pixel art layers from `public/assets/capsule/` (made by `tools/make-capsule-art.js` with the geometry in `machineGeometry.js`), `pullDirector.js` plays one animation per step of `core/meta/pullFlow.js`, `coinDish.js` holds the coin the player drags to the slot, `crankRig.js` poses the lever (ratchet, gears, progress ring, Poké Balls) and `crankDrag.js` reads its drag, `guidePanel.js` and `promptLine.js` say what to do now, `coinPurse.js` charges and saves the pull, `revealStage.js` shows the rarity and the card, and `capsuleControls.js` handles the keyboard and the press lock. The result is saved when the lever is turned, before the `crank` step runs; an inserted coin is not charged until then. The scene removes its capsule textures on `SHUTDOWN`; the small menu machine is loaded by `Boot`.
- `RestCinematic` opens over a paused `Dungeon` when the rest room shrine is used. `game/rest/restStop.js` heals and saves first, `restShrine.js` is the Santuario de Celebi of the room, `shrinePerformer.js` and `teamRow.js` act on stage and `lightLooks.js` holds the look of each light. `game/cinematic/` has the pieces shared with `BossCinematic`: frame, slanted band, speech box, stage actor and the advance keys. The art comes from `tools/make-rest-art.js` with the geometry in `shrineGeometry.js`.
- `game/special/` holds the special rooms: `specialRoom.js` picks the builder of the class (`treasureStands.js`, `tradeStop.js`, `altarStop.js`, `hordeLoot.js`, `nestStop.js`, `dojoStop.js`, `championStop.js`, `lookoutStop.js`, `gardenTrees.js`), and each one returns `update(actor)` and `interact()`. `dojoStop.js` hands the fight to `game/combat/duel.js`, which runs its rounds. The room of a legend has no builder: it is an ally room whose `recruiting.js` receives `legendGreeting.js`, which plays `BossCinematic` with the scenes of its file in `src/content/legends` before the recruit card opens. Their stagings are in `legendStagings.js`, and the gestures shared with bosses in `gestures.js`. `crackWatch.js` runs in every room with a crack and listens to `COMBAT_EVENTS.fire`. They change the run only through `flow` (`game/run/runFlow.js` and `specialFlow.js`), which saves it.
- `Trade` opens over a paused `Dungeon`, like `Bag`. `game/trade/tradeModel.js` prepares its lists and the scene restarts itself to change tab or after a trade. Marking what to give and what to take changes nothing until the `Cambiar` button.
- Inside `Dungeon`, `game/combat/waveDirector.js` marks and spawns later waves, `game/combat/guardianEncounter.js` runs guardians, `game/combat/alpha.js` joins the body, aura and health bar of a guardian or dojo master (`effects/eliteAura.js`: a pulsing halo and outline in the first type's color, also worn by bosses through `boss/phaseVisuals.js`), `game/combat/summons.js` the helpers of bosses and guardians, `game/rooms/livingTerrain.js` the strikes of the biome, and `game/boss/` runs bosses: `bossEncounter.js` runs the fight of a floor with one or two `duelist.js`, `bossRig.js` joins the body of each one, telegraphs and zones, and `planRunner.js` plays the steps of a pattern.
- Inside a run, time comes from the run clock (`game/run/runClock.js`), never from `scene.time.now`: it stops while the scene is paused and is saved with the run.
- Sounds play through `platform/audio.js` by event name. Music never goes through a scene loader: `platform/musicLibrary.js` downloads and decodes each track in the background, and the previous track keeps playing until the new one is ready. A track is an entry of `music` in `src/content/sounds.js` with its `file`, its `gain` and, if it ends in echo or silence, its `loopEnd`; `platform/musicLoop.js` closes the loop there. `game/run/bossTrack.js` picks the boss theme. Camera shake and flash go through `game/effects/cameraEffects.js`, which respects the settings.
- Scenes coordinate. Logic goes in `core` and behavior goes in `actors` and `attacks`.
- Every event added to a global emitter is removed on `SHUTDOWN`.
- Scenes never wait for the network. They read and write local state; `platform/sync.js` talks to the cloud.

## Interface

- Colors, fonts, sizes, spacing, depths and durations live only in `game/ui/theme.js`. Transitions and animations use only `DURATIONS.fast` (120), `medium` (250) and `slow` (500); `AMBIENT_LOOPS` holds the slow idle loops. The only exception is the capsule pull, whose step timings live in `balance.capsule.steps`.
- Settings `reducedEffects`, `largerText` and `highContrast` are honored by the effect kit, camera effects, motion feel and every Text (`viewport.js`). ESLint rejects hex colors and `fontSize` anywhere else.
- Build screens from the kit in `game/ui/kit/`: button, list, panel, bar, tabs, table, text field, chip, slider, scrollbar, select, toggle, mark, form, drag, tooltip, dialog and overlay. `form.js` builds rows of label plus control (`formControls.js`: select, range, toggle, flags, button). Options with more than a few values use a select that opens every choice, never arrows alone. In grids of items the pointer only previews and the click selects. Clicks on shapes go through `onClick` (`kit/click.js`), so releasing a drag over a control does not press it. Drags with a ghost and a target go through `makeDraggable` (`kit/drag.js`). Every control works with mouse and keyboard and has normal, hover, focus, pressed and disabled states. Focus and selection never rely on color alone.
- Never name a key in code or in a text. The rules are in `core/controls/keyBindings.js` and the current keys in `platform/keyBindings.js`. `Dungeon` listens with `listenGameKeys` (the player's keys win over fixed ones) and menus with `listenNavigation` (arrows, Enter and Esc always work). Texts write placeholders such as `{keyInteract}` or `{keyBag}`, filled by `ui/keyText.js` each time they are read: read the text when drawing, or redraw on key change, and never keep a copy. A text that differs on touch is written as `{ desktop, touch }`; a key in brackets at the end, such as ` (Esc)`, disappears on touch by itself.
- Touch: `platform/touchMode.js` says if the last press was a finger (`isTouching`) or if the device is a phone or tablet (`isTouchDevice`). `platform/touchSticks.js` keeps the fingers of both sticks between rooms and `platform/input.js` turns them into the same intents as keyboard and mouse. `ui/touch/` draws sticks and buttons inside `Dungeon`, so anything interactive of `Hud` stops a stick from starting. `rooms/roomSurroundings.js` fills the space around the room. Lists scroll through `kit/scroll.js` (wheel and finger), and text fields open the phone keyboard with `platform/softKeyboard.js`. Every action needs something to tap, never only a key.
- The cursor is CSS: `ui/cursor.js` fills two variables that `index.html` reads, one at rest and one over anything with `useHandCursor`. Never set a cursor in a scene. To add one: its tip in `ui/cursorGeometry.js`, colors in `CURSOR_ART`, drawing in `tools/cursorArt/patterns.js`, name in `text.settings.cursors`, then `npm run make-cursors`.
- Text over a room uses `TEXT_STYLES.plate` (dark background) and `DEPTHS.interface` or `DEPTHS.notices`, so obstacles and warnings never hide it. Names with a fixed width go through `ui/fitText.js`: `fitText` cuts them and `shrinkText` lowers the size until the text fits a width or a height. Buttons, chips and form labels already shrink; a stack of buttons passes `maxHeight` so their borders never overlap (`createList` does it from its `spacing`). Long descriptions get room for 16 px text (the font blurs at other sizes); shrinking is only a fallback. Check every screen with the longest names, a team of six, level 100 and larger text. The font draws "·" too high: separate with " - ".
- Text contrast is at least 4.5 to 1 against the surface behind it.
- Surfaces are pixel art from `kit.png`, never plain rectangles: `createPanel` (`kit/panel.js`) for a panel, `createCell` (`kit/cell.js`) for a slot with normal, hover, focus and type color, `dress` (`kit/skin.js`) for any other frame. The one exception is `kit/bar.js`, which the loading screen draws before any image exists.
- Every full screen has the dungeon behind it (`kit/backdrop.js`): `addBackdrop` for wall and torches, `addPage` for a list screen with its wooden beam, `addHeaderBeam` and `addFooterBeam` for loose beams. Long lists and texts always sit on a panel, never on the wall.
- Pokémon shown big in a card go through `standIn` (`game/assets/portraitStand.js`), which picks a whole scale and centers the visible body.
- Interface sounds (`game/audio/interfaceSound.js`): `move` when the focus changes, `select` on a press, `toggle` on a switch or tab, `open` and `back` for panels. Buttons, lists, forms, grids and back controls already play them; `createButton` and `addBackControl` take another one in `sound`. `playMove` is silent while a scene is being created. `switch` belongs to changing the Pokémon in combat.
- Move between menu scenes with `goTo` from `game/ui/sceneTransition.js`, with input locked. Going in or out of the menu, the leader choice, the test room or the dungeon closes and opens a Poké Ball around the center (`ui/ballIris.js`, 250 ms each way): red and cream halves, a dark band, and the last hole left as its button; other pages, such as wiki tabs, use a 120 ms fade. Rooms and floors use the same ball around the player (`rooms/transition.js`). Reduced effects keep only the fade.

## Rooms

- `game/rooms/roomLoader.js` builds the tilemap from the structure, applies the pieces from `core/rooms/assembly.js` and calls `roomArt.js`: the floor layer and the obstacles layer stay invisible for collision, the floor is baked by `floorArt.js` and obstacles become images from `obstacleArt.js` that follow tile changes.
- Room tones (outline, shadow, dust) come from the tileset pixels with the factors in `theme.js`. Never add colors per environment.

## Actors

- Player, enemy and boss use `Actor` with a different behavior.
- They move with velocity, never by changing `x` and `y`. `Actor.steer` ramps velocity with `balance.motion` (short acceleration and braking); aim stays instant.
- `game/actors/actorLooks.js` dresses every actor: four 1 px outline copies in the environment's dark tone, or by side once `markTeam` runs (cream allies, dark red enemies, `TEAM_OUTLINES`), a team ring, a soft additive light under the feet (`FOOT_LIGHTS`, `balance.motion.footLight`), a shadow, squash on start and stop, a tilt on sharp turns and dust. Before drawing (`PRE_RENDER`) it snaps actors to whole world pixels and applies squash and tilt; after drawing (`RENDER`) it restores them, so physics never sees them.
- Draw order: baked floor, shadows, walls, then actors and obstacles sorted by the y of their base. Tree tops share the depth of their base, so creatures walk behind them.
- Fixed, small collision body at the feet.
- No sprite stores health or stats: they read them from the run state.
- Time-based effects live in the actor and update with `delta`.

## Attack art

- `npm run make-attack-art` draws `public/assets/attacks/` with the painters in `tools/attackArt/`, the colors of `ATTACK_ART` in `theme.js` and the geometry in `game/attacks/art/`, shared with the game. Never edit the PNG files by hand.
- `npm run make-menu-art` draws `public/assets/ui/hall.png`, the empty cellar `cellar.png` behind the other screens and the interface sheet `kit.png` with `kit.json`, from `tools/menuArt/`. `Boot` loads them through `game/assets/kitArt.js`. A list takes `hintBox` for a fixed hint; `createHangingBoard` (`ui/kit/board.js`) draws the wooden board.
- `shots.png` has one drawing per type, radius, turn and frame. Attack sprites are never rotated or scaled: seven turns cover a quarter and flips cover the rest. `attacks/art/shotArt.js` picks the closest radius.
- Hits use `flight.radius`, never the sprite. A drawing may leave a tail behind, but not reach more than 3 px past its radius in front or to the sides.
- `effects/typeMotifs.js` is the pool of what sprouts in areas: `burst` once, `hold` while a zone lasts and `ride` on a growing ring. `effects/areaSpots.js` keeps every sprite inside the area.

## Performance

- Projectiles, enemies and effects come from groups with `maxSize`. Small effects (dust, trails, launch flashes, impacts) come from the pooled `game/effects/effectKit.js`; do not make new ones elsewhere.
- To return an object with a physics body, use `disableBody(true, true)`.
- Never create objects in `update`.
- `game/assets/textureUpload.js` turns `game.config.antialias` on after boot. The renderer keeps its own `false`, so textures stay sharp, and Phaser no longer uploads each one twice.
- Load only the sprites of the current floor, during the floor change, with `game/assets/pokemonSprites.js`. Each Pokémon is one `sheet.png`: its manifest is bundled from `src/content/sprites/`, so it costs no request.

## Mystery Dungeon sprites

- Rows: down, down-right, right, up-right, up, up-left, left, down-left.
- Texture key `pokemon-{number}`. Animation key `{texture}-{action}-{row}`, for example `pokemon-0004-walk-2`.
- Sizes, offsets and durations come from the manifest in `src/content/sprites/{number}.json` (`sprite` field of the Pokémon). Each animation has its own frame size; frames share the same center, and the feet sit about 7 px below it.
- A sheet has 1, 4 or 8 rows. With 4: down, right, up, left. With 1 the sprite faces right and flips horizontally.
- Missing action: fall back to `attack`, then `idle`. An image that fails to load becomes a box in the color of the first type.
- Pixel art: `pixelArt: true`, tiles of 16 px. Never use `this.scale.width` for layout.
- The canvas is `SCREEN` (640 x 360, up to 756 wide on a touch device, so never write 640) times the largest whole number that fits the window (`NONE` scale mode). `viewport.js` zooms every camera by that factor and renders every Text at that resolution, so pixel art stays whole and text is sharp.
- Scenes that set `this.fullScreen = true` in the constructor (`Dungeon`, `Hud`) lay out on `SCREEN`. Menu scenes lay out on `VIEW` (480 x 270), centered by their camera scroll. Shared pieces use `layoutOf(scene)`, `playAreaOf(scene)` (the room side, without the team column) and `coverOf(scene)` (the whole canvas, for dims and backdrops).

## Phaser 4, not 3

- `setTintFill` does not exist: use `setTint(color).setTintMode(Phaser.TintModes.FILL)`.
- `Geom.Point` does not exist: use `Math.Vector2`.
- `Math.TAU` is a full turn.
- `group.children` is a native `Set`: use `getChildren()`.
