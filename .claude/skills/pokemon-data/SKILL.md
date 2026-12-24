---
name: pokemon-data
description: Add, review or refresh Pokémon data. Validates src/content/pokemon.json, checks ratings and rarity against the formulas, and downloads sprites from PMD SpriteCollab. Use when asked for Pokémon data, stats, rarity, sprites or a new generation.
argument-hint: [name, number or range]
---

Pokémon requested: $ARGUMENTS

The design lives in `docs/guide.md`. Read "Stats and rarity" for the formulas, limits, thresholds and reference cases, and "Sprites and tilesets" for the download rules. Do not restate them here and do not compute ratings by hand.

## Source of truth

- `src/content/pokemon.json` comes from the resource pack and is never edited by hand. It keeps its compact keys; `schemas.js` (zod) converts them to English fields. Field meanings are in the guide, "The pokemon.json file".
- Ratings and rarity are produced by `core/pokemon/ratings.js` and `core/recruit/rarity.js`. If a number looks unfair, say so and propose a formula change instead of patching the JSON.
- Only Pokémon with sprite status 1 or 2 are usable in rooms, bosses and allies. Status 0 shows only in the wiki as "coming soon".

## Steps

1. If `tools/fetch-pokemon.js` exists, run it with the requested Pokémon. If not, create it following the sprite rules below.
2. Cross-check the file against the conversion functions: every record's ratings and rarity must match what they compute. Report any mismatch.
3. Show a table: name, types, attack, health, speed, average, rarity, sprite status and missing animations.
4. If the user asks to cross-check, compare with WikiDex.
5. Run `npm run lint`.

## Data sources

- Stats and types: `https://pokeapi.co/api/v2/pokemon/{id}`, fields `stats` and `types`.
- Legendary flags: `https://pokeapi.co/api/v2/pokemon-species/{id}`, fields `is_legendary` and `is_mythical`.
- Responses are very long. Process them in the script and never print them whole in the chat.
- Wait 200 ms between requests and cache responses.
- WikiDex: use only the base stats table. Ignore the Pokémon GO one. Never copy its text or images.

## Sprites

- Base URL: `https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/`
- Four-digit number: `sprite/0001/` and `portrait/0001/`. If the record has a sprite folder field, use that folder instead.
- Download `Idle`, `Walk`, `Attack`, `Shoot`, `Charge` and `Hurt`, plus `AnimData.xml`, `credits.txt` and the portrait `Normal.png`.
- Resolve `CopyOf`. If `Shoot` is missing, `Attack` replaces it.
- Convert `AnimData.xml` to `animations.json`: frame width, height and durations in milliseconds (value * 1000 / 60) per animation.
- Check that image width = frame width * number of durations, and that there are 8 rows.
- Join the six sheets into one `sheet.png` per Pokémon and record each animation's offset in `animations.json`.
- Usable means `Idle`, `Walk` and at least `Attack` or `Shoot`.
- Destination: `public/assets/pokemon/0001/`. Re-running must skip what already exists.
- Add each new author to `public/assets/CREDITS.md` as the files are downloaded.

## New generations

Raising the generation limit is one number in `src/content/balance.js`, plus running the script for the new range. No code changes. Mention that the odds per Pokémon drop as the pool grows.
