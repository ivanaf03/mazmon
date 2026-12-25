---
name: new-attack
description: Create or change a move, an attack shape or a combat effect. Use when talking about attacks, types, status effects or type advantages. Boss attacks go through new-boss.
argument-hint: [move name]
---

Attack requested: $ARGUMENTS

The move table (type, move, shape, effect, environment) and the rules are in `docs/guide.md`, "Types and moves". The six shapes are projectile, stream, cone, melee, area and beam.

## First, classify

- Shape and effect already exist: only a data file in `src/content/attacks/{type}.json`, validated by `src/content/attackSchema.js`. Do not touch code.
- New effect: a file in `src/core/combat/effects` that declares its event (`fire`, `hit`, `hurt`, `kill`) and returns outcomes as plain data. Register it in `handlers.js`, add its fields to the effect union in `attackSchema.js` and, if its outcome is new, a handler in `src/game/combat/outcomes.js`.
- New shape: a file in `src/game/attacks`. First ask whether combining the six current shapes is enough.
- Boss attack: use `new-boss`. It lives in `src/content/bosses`, never in the Pokémon's record.

## Requirements

- Every attack declares `obstacles`: `block` (stops at the first obstacle), `pass` (goes through obstacles) or `break` (removes the obstacle it hits, all four tiles of a large one, and stops). `break` is only valid for projectile, stream and beam. Melee, cone and area with `block` only hit foes with a clear line from their origin. Outer walls stop every attack, and water, lava and pits stop none.
- The same attack works for the player and for enemies.
- Enemies wait `balance.enemy.warningMs` before attacking and only show the charge animation: no outline of the attack is drawn.
- Power, cooldown and duration are data in `content`, with balance values in `balance.js`.
- An effect's duration updates with `delta` and dies with the actor.
- Damage goes through the damage function in `core/combat`, with the soft type advantage: x1.5 effective, x0.67 resisted, no immunities, no stacking.
- A single-type Pokémon only has the left-click move, which recharges 20 % faster. Two types: first on left click, second on right click.
- Recruited legendaries only have the moves of their types.

## Check

1. The damage and the effect behave as designed. The project has no automated tests, so verify with a throwaway script that is deleted afterwards, or in the test room.
2. A recruited legendary still has only the moves of its types.
3. It can be told apart from the rest in the test room.
4. Run `npm run dps-table` and warn if its damage per second is more than 25 % over the average (slow or short-range moves are exempt).
5. Run `npm run lint`.
