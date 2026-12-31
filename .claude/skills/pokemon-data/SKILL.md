---
name: pokemon-data
description: Add, review or refresh Pokémon data. Validates src/content/pokemon.json, checks ratings and rarity against the formulas, and downloads sprites from PMD SpriteCollab. Use when asked for Pokémon data, stats, rarity, sprites or a new generation.
argument-hint: [name, number or range]
---

Pokémon requested: $ARGUMENTS

The design lives in `docs/guide.md`. Read "Stats and rarity" for the formulas, limits, thresholds and reference cases, and "Sprites and tilesets" for the download rules. Do not restate them here and do not compute ratings by hand.

## Source of truth

- `src/content/pokemon.json` comes from the resource pack and is never edited by hand. Only scripts write to it: `npm run fetch-evolutions` the evolutions `e`, and `npm run make-ratings` the four ratings `n` (attack, health, defense, speed) from the original stats `b`, with the limits in `tools/pokemon/ratings.js`. It keeps its compact keys; `schemas.js` (zod) converts them to English fields. Field meanings are in the guide, "The pokemon.json file".
- Ratings and rarity are read from the JSON (`n` and `r`) and used as they are. If a number looks unfair, say so and propose a formula change instead of patching the JSON.
- Every Pokémon is playable: with its sheet, or with our own drawing when SpriteCollab has no usable sheet. The `s` field is a snapshot; `pokemon.sprite` is the truth.

## Steps

1. If `tools/fetch-pokemon.js` exists, run it with the requested Pokémon. If not, create it following the sprite rules below.
2. Check that `src/content/registry.js` loads every record and manifest without errors: start the game with `npm run dev`, which fails at startup naming file and field. Report any mismatch.
3. Show a table: name, types, attack, health, defense, speed, average, rarity, sprite status and missing animations.
4. If the user asks to cross-check, compare with WikiDex.
5. Run `npm run lint`.

## Exclusive Pokémon

- The six legends (10061, 10094, 20000, 20150, 20249 and 20251) are the only records added by hand to `pokemon.json`; `npm run make-ratings` still writes their ratings. `x: true` keeps them out of `pokedex.poolPokemon()`, which feeds capsules, enemies and usual allies. `allPokemon()` includes them and `legendPokemon()` lists only them. Each one needs its file in `src/content/legends`.
- `npm run make-ash-pikachu` builds its sheet: the cap of `tools/sprites/ashCap/capShapes.js` over the sheet of Pikachu. Run it again after changing the cap or refreshing Pikachu.
- `npm run make-missingno` draws the sheet and the portrait of MissingNo. from `tools/sprites/missingno`.
- The checks on `pokemon_id` and `starter_id` in Supabase list every number allowed. A new number outside 1 to 1025 needs an `alter table` there first (guide, "Updating an older database").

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
- Resolve `CopyOf`. If `Attack` is missing, `Swing` replaces it. If `Shoot` is missing, the game falls back to `Attack`.
- Convert `AnimData.xml` to the manifest `src/content/sprites/0001.json` (`spriteSchema`): per animation its offset in the sheet, frame width, height and durations in milliseconds (value * 1000 / 60). `headOffset` is the distance from the center of the first idle frame to its highest pixel, measured by `tools/sprites/headOffset.js`. Its `image` ends in `?v=` and the first characters of the sheet's SHA-256, written by `writeManifest` in `tools/sprites/spriteFiles.js`, so a changed sheet gets a new address past the week of browser cache in `vercel.json`. Never write that field by hand. The registry validates it at startup and attaches it as the Pokémon's `sprite`.
- Check that image width = frame width * number of durations, and that there are 8 rows.
- Join the sheets into one `sheet.png` per Pokémon.
- SpriteCollab is the first source of Pokémon sprites and the only source of portraits. When it has no usable sheet, the only other source is a credited community overworld sprite of Pokémon Essentials, adapted by our tools as below. Never use game rips or work-in-progress links from the tracker.
- A sheet is usable when it has at least `Idle`. Actions missing from a usable sheet are derived from its `Idle` by `tools/sprites/completeSheet.js`, with the movements in `tools/sprites/motions.js`.
- Without a usable sheet, the script draws `drawn.png` from a model in `tools/sprites/overworld/models` (listed in its `index.js`) and the follower sprite `tools/sprites/overworld/source/NNNN.png`: 128 x 128, four rows (down, left, right, up) of four walk frames of 32 x 32. Halve the 256 x 256 originals, which are exact pixel doubles. Record the source repository in `public/assets/CREDITS.md`. With no model, it builds `token.png` from the portrait (a still 26 px circle, ring in the first type's color, 1 direction). Add a model instead of leaving a token. Drawings and tokens are retried on every run and replaced when a real sheet appears.
- Model fields: `palette`, one character per color; `diagonals`, the `downRight` and `upRight` views as rows of characters, bottom aligned on the source ground row (`upLeft` and `downLeft` are mirrored unless drawn); `legLine`, the row per diagonal below which legs lift while walking; `parts`, named rects `[x, y, w, h]` per direction (`down`, `downRight`, `right`, `upRight`, `up`); `actions`, the style of each action in `tools/sprites/overworld/actionStyles.js`, or an array of poses; and `accents`, the parts each action stretches `forward` or `up`, with optional pixel `patches`.
- Compare every direction and all six actions with the Pokémon's reference art before accepting a model. The outline is black, inner lines are colored, and no part may float in any frame.
- Alternate form folders that the JSON does not carry (like Pyroar's female form) go in `ALTERNATE_FORM_FOLDERS` in the script.
- Destination: `public/assets/pokemon/0001/` for `sheet.png`, `portrait.png`, `credits.txt` and `portrait-credits.txt`. Re-running must skip what already exists.
- Usage: `node tools/fetch-pokemon.js` for all, or `node tools/fetch-pokemon.js 1 4 19-25`.
- The script rewrites the generated table of `public/assets/CREDITS.md`. Never edit that table by hand.
- Add each new author to `public/assets/CREDITS.md` as the files are downloaded.

## Evolutions and stones

- `npm run fetch-evolutions` rewrites `e` in `pokemon.json` from the PokeAPI species table. Each target asks for a stone of any type of the form that evolves. Evolutions to Pokémon that are not in the file are left out.
- Each stone is a file in `src/content/stones` with `id` (the PokeAPI item name), Spanish `name`, `type` and `image`. There is exactly one per type; the registry fails at startup otherwise.
- Items that are not stones are files in `src/content/items` with `id` (the PokeAPI item name), Spanish `name`, `image` and, if a Pokémon can hold it, `effects`. `itemSchema.js` lists the effects. Only use sprites of 30 x 30: some newer items are 64 x 64 and do not fit.
- `npm run fetch-stones` downloads the sprites of both to `public/assets/stones/` and `public/assets/items/`. Record new ones in `public/assets/CREDITS.md`.

## New generations

Raising the generation limit is one number in `src/content/balance.js`, plus running the sprite script for the new range, `npm run make-ratings` and `npm run fetch-evolutions`. No code changes. Mention that the odds per Pokémon drop as the pool grows.
