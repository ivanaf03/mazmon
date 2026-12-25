---
name: new-boss
description: Create, change or tune a boss fight: its pattern, warnings, phases, health and entrance. Use when talking about bosses, legendaries at the end of a floor, boss attacks or boss balance.
argument-hint: [boss or type]
---

Boss requested: $ARGUMENTS

Design reference: `docs/guide.md`, "Bosses" and "Difficulty: cap and budget".

## Model

- Each **type** has one boss pattern: `src/content/bossPatterns/{type}.json`, validated by `src/content/bossSchema.js`. It names a formation, its power, effects, Spanish name, wiki description and settings for both phases.
- Ten **formations** in `src/core/combat/boss/formations` turn settings into timed steps: scatter, bands, spokes, dash, ring, cone, ambush, spiral, trail and volley, plus copy (Normal), which reuses the leader's move or another type's pattern.
- Every type also gives the boss a scaled, telegraphed version of the type's move (`balance.boss.move`). A boss's attacks are its types' patterns plus its types' moves.
- A boss is one file in `src/content/bosses`: `pokemonId`, `floors` and optional per-phase `waitMs` and `moveSpeedRatio`. `npm run make-bosses` writes or updates the `floors` of every file from the tiers in `balance.boss.floorTiers` (type and stat sum). Floors that share a pool take a seeded shuffle without repeats, weakest first. The Pokémon's own record never holds boss attacks.
- Bosses close even floors and guardians odd ones (`finale` in `src/content/floors/`). The boss is picked by `core/dungeon/finale.js` from the seed. The fight uses the scene's `boss` channel.
- Health: normal enemy × 15 × the floor's `boss.healthMultiplier`; waits × `boss.waitMultiplier`. Damage: its own multiplier, no floor bonus, and never more than 35 % of a health bar per hit.

## What to touch

- New boss with existing types: only a file in `content/bosses`.
- Retune a type: only its file in `content/bossPatterns`.
- New formation: a file in `core/combat/boss/formations` with `plan` and `isEscapable`, its settings in `bossSchema.js`, registered in `formations/index.js`. Ask before adding one.

## Requirements

- Every step warns at least `balance.boss.minimumWarningMs` (500 ms). The marked area is exactly the damaged area: marks and hits share `core/combat/boss/areas.js`.
- `isEscapable` must hold for both phases: startup fails otherwise, naming the pattern and the phase.
- Two phases: below half health, 1 s pause, attacks cleared, boss invulnerable, visible change.
- Never the same attack three times in a row.
- Timed effects update with `delta` and are cleaned up when the boss or the team falls.
- Slow at half strength on bosses, no stun, no push.
- On defeat: slow motion, heal the team 30 %, one guaranteed ally with the usual rarity roll, exit opens.

## Check

1. The fight can be lost and the cause is always readable.
2. No boss attack appears in a recruited legendary's move list.
3. Health and waits on every boss floor follow the floor files and `balance.boss`.
4. Try it in the test room: any boss, any floor, phase 2, immortal player.
5. Run `npm run lint`.
