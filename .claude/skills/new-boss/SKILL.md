---
name: new-boss
description: Create, change or tune a boss fight: its pattern, warnings, phases, health and entrance. Use when talking about bosses, legendaries at the end of a floor, boss attacks or boss balance.
argument-hint: [boss name or pattern]
---

Boss requested: $ARGUMENTS

Design reference: `docs/guide.md`, "Bosses" and "Difficulty: cap and budget".

## Model

- There are five patterns, not one fight per legendary: Circles, Columns, Rings, Copy and Spiral. Each is combined with the boss's type: the pattern decides where and when, the type decides color and effect.
- A boss is one file in `src/content/bosses`. The Pokémon's own record never holds boss attacks, so a recruited legendary can never use them.
- Which Pokémon can be a boss on each floor depends on its original stat sum (floors 1 to 3: 534 to 589, floor 4: 590 to 659, floor 5: 660 or more). The boss for a floor is picked from the allowed pool with the seeded `boss` random channel. Legendaries under 534 are never bosses.
- Boss health is a normal enemy's x 15, plus 25 % per floor. The multipliers (health, damage, floor) are separate values in `balance.js`.

## Requirements

- Every boss attack shows a floor mark for at least 500 ms before it hits.
- Two phases by health: below half, the pattern changes as the guide says (Circles leave harmful floor, Columns move, Rings come in pairs, Copy changes type every 5 s, Spiral adds bursting zones).
- Timed effects update with `delta` and die with the boss.
- Big health bar, name and a short entrance that can be skipped.
- Reuse the shared warning system and the six attack shapes. A new pattern is the exception: ask before adding one.
- On defeat: heal part of the team and open the exit. The boss gives no guaranteed ally.

## Check

1. The fight can be lost and the cause is always readable (you can say exactly why you died).
2. No boss attack appears in a recruited legendary's move list.
3. Health and damage at floors 1 to 5 follow the multipliers in `balance.js`.
4. Run `npm run lint`.
