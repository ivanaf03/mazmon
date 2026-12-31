---
name: new-attack
description: Create or change a move, an attack shape or a combat effect. Use when talking about attacks, types, status effects or type advantages. Boss attacks go through new-boss.
argument-hint: [move name]
---

Attack requested: $ARGUMENTS

The move table (type, move, shape, effect, environment) and the rules are in `docs/guide.md`, "Types and moves". The seven shapes are projectile, stream, lob, dash, fissure, shadowStep and wave.

## First, classify

- Shape and effect already exist: only a data file in `src/content/attacks/{type}.json`, validated by `src/content/attackSchema.js`. Do not touch code.
- New effect: a file in `src/core/combat/effects` that declares its event (`fire`, `hit`, `hurt`, `kill`) and returns outcomes as plain data. Register it in `handlers.js`, add its fields to the effect union in `attackSchema.js` and, if its outcome is new, a handler in `src/game/combat/outcomes.js`.
- New shape: a file in `src/game/attacks`. First ask whether combining the seven current shapes is enough.
- Boss attack: use `new-boss`. It lives in `src/content/bosses`, never in the Pokémon's record.

## Requirements

- Every attack declares `obstacles`: `block` (stops at the first obstacle), `pass` (goes through obstacles) or `break` (removes the obstacle it hits, all four tiles of a large one, and stops). `break` is only valid for projectile and stream. Dash, lob, fissure and wave with `block` never hit through a solid obstacle. Outer walls stop every attack, and water, lava and pits stop none.
- `impact` (0 to 1) scales the invulnerability a hit gives. Lower it when one use lands several small hits. `expectedHits` is how many hits of one use normally land: `dps-table`, the simulator and the boss version of the move read it.
- Only Psychic homes (`homingTurnRate`). Each type keeps its own way of attacking: do not give two types the same one.
- The same attack works for the player and for enemies.
- Enemies wait `balance.enemy.warningMs` before attacking and only show the charge animation: no outline of the attack is drawn.
- Power, cooldown and duration are data in `content`, with balance values in `balance.js`.
- An effect's duration updates with `delta` and dies with the actor.
- Damage goes through the damage function in `core/combat`, with the soft type advantage: x1.5 effective, x0.67 resisted, no immunities, no stacking.
- A single-type Pokémon only has the left-click move, which recharges 20 % faster. Two types: first on left click, second on right click, with a shared cooldown: using one makes both wait.
- `finisher` (dash) replaces one use in every `every` with a stronger one: Fighting's combo, which drops after `windowMs`. Bosses never use it.
- `settings.leadShot` (projectile) belongs to Normal: the middle star of the volley is bigger, stronger and always hits as an effective type (`matchesWeakness`). Bosses use it too.
- `chain` (dash) makes enemies do the whole finisher combo after one warning. It needs a `finisher`. `gapMs` is the time to dodge the next hit: never under 500, and `withoutEffects` drops the stun so nobody is held for it.
- The technique of a dojo master is a file in `src/content/masters`, validated by `masters.js`, plus its id in `balance.specialRooms.hosts.dojo`. Keep each hit under a third of an average health bar and leave a `gapMs` of at least 500 to dodge between melee hits (480 for Hitmonchan's short punches, more for a wide `slamRadius`).
- `settings.flightMultiplier` belongs to Psychic.
- `execute` multiplies damage on targets under a share of their health. It belongs to Dark.
- `evade` and `brace` make the attacker immune while attacking and after landing a hit. Only for melee moves (Fighting and Dark). Enemies get them, bosses do not.
- `zone.maxActive` (lob) and `web.maxActive` limit the puddles or webs of one creature: a new one replaces the oldest.
- `settings.bounces` and `settings.web` (projectile) belong to Steel and Bug, `settings.recall` to Ice, the `toxin` status to Poison and the `webbed` status to Bug: do not reuse them for another type.
- Enemies dodge shots and lobs and walk out of zones. Judge a move in a real fight, not only with `dps-table`: lobs and slow shots land less often than the table assumes.
- Anything an attack leaves on the floor (slams, puddles, waves, cracks, the track of a dash) goes through `kit.floor`, the same painted marks bosses use: `warn`, `flash`, `zone` and `wave`. Each returns a handle with `release`. Circles of `balance.effects.motifs.eruptions.attackRadius` or more get the big eruptions, smaller ones the small motifs.
- A new shot radius for a type goes in `SHOT_LOOKS` (`game/attacks/art/shotGeometry.js`), then `npm run make-attack-art`, so the sprite matches the hitbox. It applies to boss shots too.
- Any attack used inside a solid obstacle fizzles and spends its cooldown, except for bosses.
- Recruited legendaries only have the moves of their types.

## Check

1. The damage and the effect behave as designed. The project has no automated tests, so verify with a throwaway script that is deleted afterwards, or in the test room.
2. A recruited legendary still has only the moves of its types.
3. It can be told apart from the rest in the test room.
4. Run `npm run dps-table` and warn if its damage per second is more than 25 % over the average (slow or short-range moves are exempt).
5. Run `npm run lint`.
