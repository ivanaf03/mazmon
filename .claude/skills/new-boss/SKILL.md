---
name: new-boss
description: Create, change or tune a boss fight: its pattern, warnings, phases, health and entrance. Use when talking about bosses, legendaries at the end of a floor, boss attacks or boss balance.
argument-hint: [boss or type]
---

Boss requested: $ARGUMENTS

Design reference: `docs/guide.md`, "Bosses" and "Difficulty: floors and levels".

## Model

- Each **type** has a set of patterns: `src/content/bossPatterns/{type}.json`, validated by `src/content/bossSchema.js` and `src/content/bossFormationSchema.js`. Four per type, three in both phases and one only in phase 2. Each has a formation, power, effects, Spanish name, wiki description and settings per phase. Normal has three patterns of its own, in both phases, plus `copy`.
- 21 **formations** in `src/core/combat/boss/formations` turn settings into timed steps: scatter, bands, spokes, dash, ring, cone, ambush, spiral, trail, volley, march, leap, ricochet, slashes, implosion, curtain, creep, orbit, roamers, clones and cocoon, plus copy (Normal), which reuses the leader's move or another type's patterns.
- Pattern files hold the base rhythm. `balance.boss.attackSlowdown` stretches it per phase in play (`formations/slowdown.js`): times × slowdown, ring and shot speeds ÷ slowdown, `linger` untouched. To make every boss slower or faster, change only that. A new timing or speed setting must be added there.
- `typeCycle` in a boss file (only Arceus) makes it change type from phase 1: `cycleMs` per phase and a `wave`, a ring pattern of the new type that is always its next attack after a change. The clock stops until the wave ends (`game/boss/typeCycle.js`).
- `linger` in the settings of a pattern leaves its areas on the floor for a while (lava, ice, acid). Only some formations accept it: see the schema.
- Every type also gives the boss a scaled version of the type's move (`balance.boss.move`), announced only by the charge animation, like enemy moves. A boss's attacks are its types' patterns plus its types' moves.
- A boss is one file in `src/content/bosses`: `pokemonId`, `floors` and optional per-phase `waitMs` and `moveSpeedRatio`. `npm run make-bosses` writes or updates the `floors` of every file from the tiers in `balance.boss.floorTiers` (type and stat sum). Floors that share a pool take a seeded shuffle without repeats, weakest first. The Pokémon's own record never holds boss attacks.
- `lines` in the same file is what the boss says, in Spanish and with humor drawn from its lore: lines of at most 60 characters, at least one per moment (`intro`, `rage`, `defeat`, `triumph`). With several for a moment, one is picked at random. These lines are only for cinematics. During the fight every boss shares the short lines of `text.banter.boss`.
- **Cinematics** (`game/boss/cinematic/` on the shared pieces of `game/cinematic/`, scene `BossCinematic`): the dungeon scene is paused while a slanted band in the type color, the boss's sprite at giant size and its line typed letter by letter cover the screen. The player closes it: the first press completes the text, the second goes on. `cinematics.js` queues the acts and resumes the dungeon before running their `onDone`, `stagings.js` holds the color, sound, pace and acting of each moment, and `balance.boss.cinematic` the typing speed.
- Guardians and dojo masters enter with the same cinematic (`game/combat/eliteIntro.js`, `ELITE_MOMENTS` in `stagings.js`). During the fight bosses, guardians and dojo masters speak in comic bubbles over their heads (`core/combat/banter.js`, `game/combat/banter.js`, `game/ui/speechBubble.js`, `balance.banter`). Their lines are in `src/content/banterLines.js`, at most 22 characters, one or two rows; each dojo master has its entrance line and its technique in `src/content/masters/{id}.json`.
- Every floor ends in `boss.count` legendaries, drafted for the whole run by `core/dungeon/finale.js` from the seed: one on floors 1 to 4, two at once on floors 5 to 10. No boss repeats in a run and two that fight together never share a type. `finalBoss` in a floor file fixes one of them: floor 10 is a random legendary with Arceus. The fight uses the scene's `boss` channel.
- Stats: the same formulas as every creature (`core/combat/stats.js`) at the floor's `levels.boss`. Health × the floor's `boss.healthMultiplier`, waits × `boss.waitMultiplier`, and never more than 35 % of a health bar per hit on the player's team. Bosses have no such cap on what they take.
- Two bosses: `core/combat/boss/director.js` decides who may launch. Formations in `balance.boss.pair.largeFormations` never overlap, launches are `launchGapMs` apart, and a pattern that leaves no safe spot waits. Each hits at `pair.powerScale`. When one falls the other heals `survivor.healRatio`, moves and attacks × `survivor.speedMultiplier` and changes color.

## What to touch

- New boss with existing types: only a file in `content/bosses`, with its `lines` (`make-bosses` never writes them, and startup fails without them).
- Retune a type: only its file in `content/bossPatterns`.
- New large formation: add its id to `balance.boss.pair.largeFormations` so two bosses never launch it together.
- New formation: a file in `core/combat/boss/formations` with `plan` and `isEscapable`, its settings in `bossFormationSchema.js`, registered in `formations/index.js`. Ask before adding one.

## Requirements

- Every pattern step warns at least `balance.boss.minimumWarningMs` (500 ms) with the ground of its type and a thin edge. The marked area is exactly the damaged area: marks and hits share `core/combat/boss/areas.js`.
- `isEscapable` must hold for every phase: startup fails otherwise, naming the pattern and the phase.
- Marks with their own art: each of the 18 types fills its areas with a ground texture and eruptions (`boss/skinnedMarks.js`, `effects/eruptions.js`). Canvas, which cannot draw them, gets flat marks of the same area. The grounds are painted in `tools/attackArt/grounds`, the eruptions in `tools/attackArt/eruptions`: change them there and run `npm run make-attack-art`.
- `isEscapable` receives the settings of each phase that has them. A pattern that only exists in phase 2 has `phases.first: null`.
- Boss tactics live in `core/combat/boss/tactics.js` with numbers in `balance.boss.tactics`. A new formation goes in one of its lists (`near`, `far` or `cornered`) if it suits that situation.
- Two phases: below half health, 1 s pause, attacks cleared, boss invulnerable, visible change.
- Never the same attack twice in a row (`balance.boss.maxRepeats`), except the Normal copy and the type wave.
- Timed effects update with `delta` and are cleaned up when the boss or the team falls.
- Slow at half strength on bosses, no stun, paralysis, stagger or push. Boss patterns never use stun, paralyze, stagger or chain on the player.
- Bosses summon `balance.boss.summons.count` (2) wild Pokémon next to themselves after `firstDelayMs` (4 s) and then every `intervalMs` (14 s) × the floor's `boss.waitMultiplier`, up to `maxAlive` (3) in the room. Two bosses take turns with that same rhythm and limit, and the survivor goes on (`game/combat/summons.js`, shared with guardians). They have the level of the floor's rooms and give no experience. The pool comes from `core/combat/boss/summons.js`: the floor's enemies that share a type with the boss, or any of them. Summons flee when the last boss falls.
- Entrance (`game/boss/bossIntro.js`): letterbox bars, the boss as a silhouette, then a banner in the type color with a shake and a flash, then the `intro` cinematic of each boss. Phase 2 opens with the `rage` cinematic, and the red tint and aura appear when it closes.
- On defeat: slow motion with bursts around the boss, the `defeat` cinematic, a victory banner at the top so it never covers the ally, heal the team 25 %, one guaranteed ally with the usual rarity roll, the exit hole opens. The first of two bosses to fall gets its `defeat` cinematic too, before the survivor powers up. If the team falls, slow motion, a defeat banner and the `triumph` cinematic before the end screen.

## Check

1. The fight can be lost and the cause is always readable.
2. No boss attack appears in a recruited legendary's move list.
3. Health, waits and damage on every floor follow the floor files and `balance.boss`.
4. Try it in the test room: any boss, a second one, any floor and level, phase 2, immortal player.
5. Run `npm run lint`.
