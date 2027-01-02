# Mazmon: complete guide to the Pokémon roguelite

Dec 24, 2026 · @Iván

A room-based roguelite in the style of _Isaac_, built with JavaScript and Phaser 4, with rarity-based recruiting and an in-game wiki. It is built in 14 phases, and each one ends in something you can play or test.

This guide is the design reference. The procedures live in the project skills (see [Skills](#skills)). If this guide and a skill disagree, fix the skill. If this guide and the interactive design book (the Mazmon artifact) disagree, the artifact wins, because it holds the latest decisions.

## Decisions

Nothing is pending. Each row says what was chosen and what it implies. Changing a row only affects the phase listed.

| Decision                    | Chosen                                                                                                                       | What it implies                                                                                                                           | Phase  | Status  |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------- |
| Name                        | Mazmon                                                                                                                       | Folder, repository and title                                                                                                              | 1      | Decided |
| Odds per rarity             | 45 / 30 / 13 / 7 / 3.5 / 1.5                                                                                                 | They add up to 100 and keep the 1.5 % legendary                                                                                           | 3      | Decided |
| Which Pokémon are in        | All 1025 from phase 4, each with a sheet or a drawn sprite                                                                   | The pool is every Pokémon in `pokemon.json`. Kanto (151) stays only as a reference in the rarity table                                    | 3      | Decided |
| Weak legendaries            | They stay legendary                                                                                                          | Cosmog shares the 1.5 % with the rest and can be a boss too: there is no minimum stat sum                                                 | 3 and 9 | Decided |
| After Kanto                 | All generations at once                                                                                                      | A given legendary drops from 0.30 % to 0.016 % per ally                                                                                   | 3      | Decided |
| Source of stats             | PokeAPI, with WikiDex as a cross-check. Already baked into the `pokemon.json` of the resource pack                           | PokeAPI gives structured data. On WikiDex it is easy to read the Pokémon GO stats by mistake                                              | 3      | Decided |
| Where defenses go | A fourth stat, Defense | Damage is divided by it. Health comes only from HP. It used to be part of Health, which made sturdy creatures take more damage per hit | 3 and 14 | Decided |
| Pokémon without sprites     | Playable: partial sheets with at least `Idle`, and our own drawing for the rest                                              | All 1025 can appear. Running `fetch-pokemon.js` again replaces each drawing with the real sprite when SpriteCollab has it                 | 3      | Decided |
| In-game wiki                | Silhouette until recruited                                                                                                   | Number, silhouette, rarity and chance are visible. Name and stats appear after recruiting                                                 | 4      | Decided |
| Type advantages             | Yes, soft: ×1.5 and ×0.67                                                                                                    | No immunities and no stacking with dual types. It gives meaning to typed rooms and to swapping Pokémon                                    | 5      | Decided |
| Tile size                   | 16 px                                                                                                                        | Pokémon-style tilesets with a clear license are 16. Mystery Dungeon ones use 24                                                           | 6      | Decided |
| Where the boss is | At the end of each floor: one on floors 1 to 4, two at once on floors 5 to 10 | A dungeon is 10 floors. Bosses get stronger on every floor | 7, 9 and 14 | Decided |
| The three starters          | You own all three but pick one to start a run. Only creatures that do not evolve from another can start one. Owning an evolved form also unlocks the first form of its line as leader | You enter the dungeon with a single Pokémon, so recruiting feels exciting                                                                 | 8      | Decided |
| Where recruits come from | Any type, by rarity, within the strength band of the floor | 5 % of allies come from up to two floors ahead. Legendaries only from floor 6. The wiki shows on which floors each one can appear | 8 and 14 | Decided |
| Types in a room | A main type and three related ones | Every combat room has at least 3 enemies and 3 types | 14 | Decided |
| Ally from the boss          | One guaranteed per boss, plus 28 % of combat rooms (see [Room rewards](#room-rewards))                                                                             | The boss gives healing and the exit. The pace numbers below assume this                                                                   | 8 and 9 | Decided |
| Duplicate ally | Usable for that run, and worth one coin | The card says you already own it. Coins go to the capsule machine | 8 and 12 | Decided |
| On death                    | Recruits stay in your collection forever                                                                                     | A reason to play again. The alternative, losing them, is harsher                                                                          | 8 and 10 | Decided |
| Evolutions | With stones found in the run | One stone per type. The new form keeps its level and joins the collection | 14 | Decided |
| Levels | Creatures level up inside a run, from 1 to 100 | The leader always starts at 1. Levels never leave the run | 14 | Decided |
| Enemy difficulty | Same formulas as yours | Enemies are easier only because of how they behave and how strong a species each floor allows. Only guardians and bosses have multipliers | 14 | Decided |
| Accounts                    | Google sign-in through Supabase, optional                                                                                    | No passwords and no mail server. The game works without an account                                                                        | 15     | Decided |
| Who plays                   | You and your friends                                                                                                         | Private repository and Vercel-protected deployment with a shareable link                                                                  | 16     | Decided |
| Language                    | Docs, skills and code in English. Player-facing text in Spanish                                                              | Pokémon and move names stay as in the Spanish games                                                                                       | All    | Decided |
| Lint and tests              | ESLint is required. No automated tests                                                                                       | See "Checks without tests" below                                                                                                          | All    | Decided |
| Skills                      | `.claude/skills` is the only source of truth                                                                                 | The guide describes them but never copies their text                                                                                      | All    | Decided |

### Checks without tests

The project has no automated tests and none are written. Wherever this guide says **Key check**, verify it with a throwaway script that is deleted afterwards, or by hand. `npm run lint` is the one automatic gate: run it before finishing any change.

## The game

You enter a room, the doors close, you defeat everyone, and you choose where to go next. At the end of each floor one or two legendaries wait.

```text
Run loop (ten floors, recruits and evolutions are kept)

  Menu: Play
        |
  Pick your leader (one of your collection)
        |
  +-> Room of a biome --> defeat everyone ---> always one reward: item,
  |        |                                   stone, ally or Revivir
  |        +-- rooms left on this floor <-------------+
  |                                                   |
  |                                    floor explored v
  +---- floors 1 to 9 <------------------ Legendary boss
                                                |
                                      floor 10 cleared
                                                v
                                         End of the run ---> Collection (always saved)

  If every team member falls at any point, the run ends too.
```

- **Controls:** WASD to move, mouse to aim, left click for the first type's move and right click for the second. Keys 1 to 6 switch Pokémon. E looks at an ally, M opens the map, Q compares the team, Tab opens the bag and Esc pauses. Every key except Esc can be changed in _Ajustes > Controles_: giving an action a key that is taken swaps the two. The rest of this guide names the default keys.
- **Touch controls:** on a phone the left stick moves and the right one aims and fires while it is held away from its center. The button marked 1 or 2 chooses which move it fires; both moves share their recharge, so nothing is lost. Tapping a Pokémon of the column makes it the leader, dragging reorders, and the buttons on the right open the map, the bag, the team and the pause. It is played in landscape and full screen: the space beside the room is filled with the wall of the environment.
- **Team:** up to six Pokémon, switched with keys 1 to 6. Dragging one onto another in the team column swaps their places. You control one and the others wait without taking damage. Each has its own health, level and experience.
- **Levels:** see [Levels and experience](#levels-and-experience).
- **Stones:** see [Stones and evolution](#stones-and-evolution).
- **Menu:** _Jugar_, _Continuar_ when there is a saved run, the capsule machine, _Wiki_, _Estadísticas_, _Ajustes_, _Créditos_ and the test room.
- **Wiki:** tabs for Pokémon, legends, types, moves, items, stones, biomes and bosses. _Leyendas_ has a gap with a question mark per legend; recruiting one fills it with its sprite and its whole story, and only then does it appear in _Pokémon_. _Pokémon_ shows the sprite, name, types, rarity, chance and the real stats at any level from 1 to 100 with a slider; Enter opens its evolution line. _Piedras_ shows each stone, its type and who uses it, and _Objetos_ what each item does. Forms not in the collection stay as silhouettes with "???".
- **Defeat:** the run ends when the whole team has fallen. The defeat screen returns to the menu by itself after a few seconds.
- **Accounts:** optional. Without an account everything is saved in the browser.

## Stats and rarity

The six original stats are reduced to four ratings from 0 to 100. The numbers here come from PokeAPI data for all 1025 Pokémon.

### From six stats to four

1. **Attack:** 70 % of the higher of Attack and Special Attack, plus 30 % of the lower. Neither physical nor special attackers are penalized.
2. **Health:** the original HP.
3. **Defense:** the average of Defense and Special Defense.
4. **Speed:** the original, unchanged.

`npm run make-ratings` writes them into `pokemon.json` from the original stats; the limits live in `tools/pokemon/ratings.js`.

Each result is mapped to the scale with these limits. Anything outside is clamped to 1 or 100.

| Rating | Is 0 at | Is 100 at | Example: Bulbasaur                              |
| ------ | ------- | --------- | ----------------------------------------------- |
| Attack | 20      | 150       | 0.7 × 65 + 0.3 × 49 = 60.2 → **31**             |
| Health | 20      | 130       | 45 → **23**                                     |
| Defense | 25     | 130       | 0.5 × 49 + 0.5 × 65 = 57 → **30**               |
| Speed  | 5       | 150       | 45 → **28**                                     |

Few Pokémon are clamped at 100: 27 in health, 18 in defense, five in speed and two in attack. The limits work for every generation, so nothing needs recalculating.

| Pokémon    | Attack | Health | Defense | Speed | Average | Rarity    |
| ---------- | ------ | ------ | ------- | ----- | ------- | --------- |
| Bulbasaur  | 31     | 23     | 30      | 28    | 28      | Common    |
| Charmander | 29     | 17     | 20      | 41    | 27      | Common    |
| Squirtle   | 23     | 22     | 38      | 26    | 27      | Common    |
| Pikachu    | 26     | 14     | 19      | 59    | 30      | Common    |
| Gengar     | 70     | 36     | 40      | 72    | 55      | Very rare |
| Snorlax    | 59     | 100    | 60      | 17    | 59      | Epic      |
| Charizard  | 63     | 53     | 54      | 66    | 59      | Epic      |
| Articuno   | 55     | 64     | 83      | 55    | 64      | Legendary |
| Mewtwo     | 93     | 78     | 62      | 86    | 80      | Legendary |

These rows are the reference cases for the **Key check** of the conversion.

### How rarity is decided

Rarity comes from the sum of the six original stats. Legendaries and mythicals are flagged separately, because PokeAPI already marks them.

| Rarity    | Original sum | Chance | Kanto (151) | All (1025) | Each one, Kanto | Each one, all |
| --------- | ------------ | ------ | ----------- | ---------- | --------------- | ------------- |
| Common    | Under 330    | 45 %   | 48          | 267        | 0.94 %          | 0.17 %        |
| Uncommon  | 330 to 429   | 30 %   | 33          | 203        | 0.91 %          | 0.15 %        |
| Rare      | 430 to 489   | 13 %   | 25          | 186        | 0.52 %          | 0.070 %       |
| Very rare | 490 to 519   | 7 %    | 26          | 141        | 0.27 %          | 0.050 %       |
| Epic      | 520 or more  | 3.5 %  | 14          | 134        | 0.25 %          | 0.026 %       |
| Legendary | Flagged      | 1.5 %  | 5           | 94         | 0.30 %          | 0.016 %       |

- **Two rolls:** first the rarity, then a random Pokémon within it. Both rolls only count the species the floor allows: average rating within its strength band, 5 % of the time up to two floors ahead, and legendaries only from floor 6. A rarity with nobody in the band is left out. The last columns are the odds without that filter.
- **Edge cases:** ultra beasts and paradox Pokémon are not flagged legendary, so they come out as epic. Some legendaries are very weak (Cosmog has a total of 200, Meltan 300) and stay legendary.

### From rating to gameplay

The rating is not used directly. One set of formulas in `core/combat/stats.js` turns it into gameplay values. You, enemies, allies and bosses all use the same ones; the numbers live in `balance.formulas`.

| Gameplay value | Formula | Rating 50, level 1 | Rating 50, level 50 | Rating 50, level 100 |
| -------------- | ------- | ------------------ | ------------------- | -------------------- |
| Growth         | 1 + 0.05 × (level − 1) | 1 | 3.45 | 5.95 |
| Damage per hit | power × (0.6 + 0.8 × Attack / 100) × growth | 10 with power 10 | 34.5 | 59.5 |
| Damage taken   | damage ÷ (0.6 + 0.8 × Defense / 100) | the same | the same | the same |
| Health         | (40 + 0.7 × Health) × growth | 75 | 259 | 446 |
| Speed, px/s    | 126 + Speed + 0.15 × (level − 1) | 176 | 183 | 191 |

Defense divides every hit, contact and burns included. It does not grow with level: growth is already in the attacker. Damage and health grow at the same rate, so a fight between equals lasts the same at any level: an average creature falls in 9 uses of a move. `npm run balance-table` prints the full tables.

### Levels and experience

- The leader always starts a run at level 1. An ally joins at the level of the room where it was found. Levels end with the run.
- Going up from a level costs 30 + 6 × level.
- Each floor hands out enough experience to climb from the previous boss's level to its own: 90 % between its rooms, by enemy level, and 30 % with the boss. The extra 20 % forgives mistakes. Each guardian adds 30 % of what the rooms give, on top.
- The creature in play takes 100 % of what is earned and each one waiting 70 %. A defeated one gets nothing. Five or more levels below the floor's first level, a creature earns 50 % more.
- The cap is the level of the floor's boss. At the cap the team panel says "MÁX". What a boss or a guardian summons gives no experience.
- Every creature shows its level above its head. It turns red when it is five or more levels above your leader.
- Levelling up heals what the maximum grows and shows the gain, with a sound.

### Room rewards

- Every fight won gives something. `core/dungeon/rewards.js` decides it with the floor plan, from the seed.
- A combat room gives exactly one reward: stone 60 %, ally 28 %, item 8 %, Revivir 4 % (`balance.rewards.weights`). Items and Revivir are rare here because the special rooms give them.
- The other rooms give what `balance.rewards.fixed` says: a guardian a stone and an item, a boss an ally and an item, a stone room a stone, an ally room an ally, a monster house an item, a stone and a Revivir, the Shuckle nest an ally and an item. `fixedAllies` and `fixedItems` name the ones that are always the same. Start and rest rooms have no fight and give nothing.
- A hidden room and an altar give one reward each, drawn from `balance.rewards.specialWeights`. Treasure and trade are explained in [Special rooms](#special-rooms).
- Over 60 seeds, a full run that takes everything offers about 47 items (37 from rewards and 10 from treasure rooms), 57 stones, 29 allies and 9 Revivir. Before the special rooms it was 44, 32, 24 and 6.
- What was not picked up stays in the room (`drops` in the run) and the map marks it.

### Stones and evolution

- 18 stones, one per type, drawn with items from the Pokémon games (`src/content/stones`). When a type has no stone of its own, another item stands for it: Flecha Venenosa for Poison, Revestimiento Metálico for Steel, and so on. The _Piedras_ tab of the wiki lists them all.
- When a room gives a stone (see [Room rewards](#room-rewards)), the seed picks its type. `balance.stones.stoneTeamBias` is the share of drops that favor the team; it is 0, except in hidden rooms (`secretTeamBias`), where the stone always suits someone.
- Stones go to a bag that belongs to the run. Tab, or the pause menu, opens it.
- A creature evolves with a stone of any of its current types, out of combat and not defeated. With several evolutions you choose which one.
- Before evolving, the bag compares both forms and asks for confirmation. The new form keeps its level and its share of health, and joins the collection.
- The result is saved before the animation, which lasts about 4 seconds and can be skipped.
- Creatures that can use a stone from the bag show its icon in the team panel and in the ally card, and their slot in the team panel glows in the color of the stone.

### Revive

- One of the four rewards of a combat room, and more likely in hidden rooms, altars and monster houses (see [Room rewards](#room-rewards)).
- It goes to the same bag as the stones. Out of combat, it brings back a defeated creature with 50 % of its health (`balance.revives.healthRatio`).
- The map marks a room with a stone or an item left behind with the same icon.

### Held items

- 106 items, one file each in `src/content/items`: 18 that boost the moves of one type by 20 % and 88 with other effects. All come from the Pokémon games except Concha Shuckle, made for this one. None looks like one of the 18 stones.
- Each one has a `rarity`: 40 common, 30 rare, 17 epic and 19 legendary, by how strong it is. `core/run/itemRarity.js` first draws the rarity with `balance.rewards.itemRarities` (50, 33, 14 and 3) and then an item of that rarity, all equally likely. Every room draws the same way, with two exceptions: winning a dojo always gives a legendary item (`balance.specialRooms.dojo.prizeRarities`), and Kecleon never offers one (`balance.specialRooms.trade.excludedRarities`). The color of the rarity frames the item in the bag, the trade and the wiki, and lights it on the floor and on pedestals.
- Each Pokémon holds one (`heldItem` of the member). The _Objetos_ tab of the bag lists them by rarity, best first, and puts them on, swaps them or takes them off, out of combat: drag to a Pokémon, press its key, or click what it holds to take it off. Dragging a held item to another Pokémon moves it, and swaps if that one held something. The old one goes back to the bag, also when its holder is replaced by an ally. Evolving keeps it.
- `isExclusive` marks an item found in one place only: `poolHeldItems()` leaves it out of every draw, and the wiki shows a hint (`text.wiki.items.exclusiveWhere`) instead of its odds. Concha Shuckle is the only one: it swaps Attack and Defense (`swapStats`, before any other bonus to them), and gives 10 % speed and 10 % damage with Rock and Bug moves.
- Combat effects work only while the holder leads. Huevo Suerte and Repartir Exp also work from the bench, and Raíz Grande boosts every healing.
- An item is a list of effects with their numbers, validated by `src/content/itemSchema.js`. The text the player reads is built from those numbers with `text.heldEffects`.
- Legendaries change how a Pokémon plays, and many favor some types. The type always counts by the holder, never by the move. Any effect can carry `forTypes` (it only works if the holder has one of those types) or `kin` (numbers that replace the base ones when the holder shares a type, read as "Si es de tipo …" with `text.heldEffects.kinChanges`). `core/combat/held/kinship.js` resolves both when the held lookup reads a member's effects, so the handlers never see them.
- `core/combat/held/heldEffects.js` has the passive ones (damage, resistance, speed, recharge), `heldAttack.js` the ones that change the move itself (range, homing, piercing, passing through walls, aiming at the foe's weakness, longer ailments), `heldHandlers.js`, `heldAreas.js`, `heldShots.js` (shots that split, slash or copy the other move) and `heldStatuses.js` (statuses on hit, the Orbe Adamantino stop, spreading burns) and `heldTallies.js` (counts kept between hits: Metrónomo, Seguro Fallo) the ones that react to a combat announcement or tick every few seconds, and `game/combat/heldGuards.js` the ones that stop a hit (Globo Helio, Banda Focus, Refleluz, Polvo Brillo, Botón Escape, the Máscara Cimiento shell and the Escudo Oxidado reflection).
- Two legendaries leave things on the field: the Ala Plateada feathers that circle the holder (`game/combat/orbits.js`) and the Gracidea flowers (`game/combat/blooms.js`), joined in `heldCharms.js` with their numbers in `balance.heldCharms`.
- The Piedra Eterna stops evolution (`EVOLUTION_BLOCKS.held` in `core/run/evolve.js`) and makes the holder hit harder while it could still evolve.
- A reaction returns outcomes, which `game/combat/outcomes.js`, `areaOutcomes.js` and `shotOutcomes.js` carry out. One with `delayMs` waits in `delayedOutcomes.js`: explosions and repeated moves use it, so a chain of defeats never nests inside the first one.
- A defeat by burn or terrain counts as the leader's, so Magmatizador, Toxisfera and Energía Potenciadora also work with it.
- Master Ball captures through a delayed outcome, so the hit that triggers it ends first. It ignores bosses, guardians, dojo masters and Cynthia's team (`isElite` in `held/holders.js`).
- Cascabel Alivio and Ala Arcoíris act when a fight is won, except in the dojo (`game/run/heldClear.js`).
- Moneda Amuleto (`game/run/amuletCoin.js`) draws from the seed and the room, so repeating a room does not change its luck.
- Every number is a share, never a fixed amount: heals, recoils and returned damage are a `healthRatio` of the holder's maximum health (`healthPortion` in `held/holders.js`, at least 1). The player always reads a percentage. `restMs` is the minimum time between two uses, so fast moves do not multiply the effect.
- What is spent once per room comes back in the next one. Regeneration only counts with enemies alive.

### Berries

- 15 berries, one file each in `src/content/berries`, with the sprite of the berry and of its tree. Each Pokémon holds one (`heldBerry` of the member) besides its held item, and the effects of both add up.
- They grow only in the berry garden (see [Special rooms](#special-rooms)). They are never spent: the _Bayas_ tab puts them on, swaps them or takes them off in the same way, and they go back to the bag when their holder is replaced.
- They share the effects of held items (`src/content/itemSchema.js`, `core/combat/held`). The effects only berries use today are `maxHealth`, `attack`, `defense`, `immunity`, `ailmentDuration` and `healOnWeakness`.
- `attack`, `defense` and `maxHealth` hold a `bonus`: the share by which the final stat grows, whatever the species or level (`boostedRating` in `core/combat/stats.js`). `maxHealth` also counts on the bench. Putting it on or taking it off keeps the ratio of health, so it never heals.
- `createHeldLookup` in `core/run/heldItems.js` gives the ratings and the full health of a member with what it holds. Never read `pokemon.stats` directly for a member of the team.

### The `pokemon.json` file

The resource pack ships one file with all 1025 entries, using compact keys. Only `e` was added to what was delivered. The zod schema in `schemas.js` reads it and converts it to English fields, so the rest of the code never sees the short keys.

| Key  | Meaning                                                                    | English field in code |
| ---- | -------------------------------------------------------------------------- | --------------------- |
| `id` | National Pokédex number                                                    | `id`                  |
| `nombre` | Spanish name                                                           | `name`                |
| `en` | English name, only when it differs                                         | `englishName`         |
| `g`  | Generation, 1 to 9                                                         | `generation`          |
| `t`  | Types, as indexes 0 to 17 (order below)                                    | `types`               |
| `b`  | Six original stats: HP, Attack, Defense, Sp. Atk, Sp. Def, Speed          | `base`                |
| `n`  | The four ratings: Attack, Health, Defense, Speed. Written by `npm run make-ratings` | `stats` |
| `r`  | Rarity, 0 (common) to 5 (legendary)                                        | `rarity`              |
| `s`  | Sprite status: 2 complete, 1 some animation missing, 0 no usable sprites   | `spriteStatus`        |
| `f`  | Animations that are missing, when `s` is 1                                 | `missingAnimations`   |
| `c`  | Alternate sprite folder, for the few with sprites only in another form     | `spriteFolder`        |
| `e`  | Evolutions, as pairs of number and stone types. Written by `npm run fetch-evolutions` | `evolutions` |
| `x`  | `true` for a Pokémon outside the pool: no capsules, wild enemies or usual allies   | `isExclusive`         |

**Legends** are the six records that were not in the pack and the only ones with `x`. None of them evolves, and they follow the same formulas as everybody else.

| `id` | Legend | Stats |
| ---- | ------ | ----- |
| 10061 | Floette Flor Eterna | Lowered to the average rating of Ash's Pikachu (44). The official ones would give 61, too strong for floor 1 |
| 10094 | Pikachu de Ash | Those of the partner Pikachu (`pikachu-starter`) |
| 20000 | MissingNo. | Own: a lot of attack and speed, almost no health or defense. Average 44 |
| 20150 | Mewtwo Oscuro | A little above Mewtwo (82 against 80), and Psychic and Dark |
| 20249 | Lugia Oscuro | A little above Lugia (79 against 76), and Dark and Flying |
| 20251 | Celebi rosa | The same as Celebi |

10061 and 10094 are PokeAPI numbers. The ones from 20000 on are ours. Each legend has a file in `src/content/legends` with its environment, the prompt of its room and its scenes; the registry fails at startup if one is missing.

Type index order: 0 Normal, 1 Fighting, 2 Flying, 3 Poison, 4 Ground, 5 Rock, 6 Bug, 7 Ghost, 8 Steel, 9 Fire, 10 Water, 11 Grass, 12 Electric, 13 Psychic, 14 Ice, 15 Dragon, 16 Dark, 17 Fairy.

## Types and moves

Each type has one move with a way of attacking and an effect. The 18 combinations come from seven attack shapes, which is what you actually program.

| Type     | Move (shown in Spanish) | Shape       | What it does                                                  | Environment |
| -------- | ----------------------- | ----------- | ------------------------------------------------------------- | ----------- |
| Normal   | Rapidez                 | Projectile  | Five stars at once in a narrow fan. The middle one is big and always effective | Meadow      |
| Fighting | Ultrapuño               | Dash        | Charges through foes and stuns. Third in a row slams an area. Enemies chain all three, without the stun | Badlands    |
| Flying   | Tornado                 | Projectile  | Slow, grows, stops at obstacles, pulls foes in and hits again | Peaks       |
| Poison   | Bomba Lodo              | Lob         | Three quick bombs in a cluster. Hits and puddles add toxin charges, which burst when all five are in | Swamp       |
| Ground   | Tierra Viva             | Fissure     | A line of bursts that runs forward and staggers               | Canyon      |
| Rock     | Lanzarrocas             | Projectile  | Slow and strong, breaks obstacles, pushes, splits into shards | Cave        |
| Bug      | Disparo Demora          | Projectile  | Weak silk that leaves a slowing web, two at most. Whoever steps on one is webbed for 1 s and takes +50 % from every source | Thicket     |
| Ghost    | Bola Sombra             | Projectile  | Big, slow and weak, crosses obstacles                         | Crypt       |
| Steel    | Rueda Doble             | Projectile  | A gear that bounces up to three times, stronger after each bounce, and hits twice at most | Foundry     |
| Fire     | Ascuas                  | Projectile  | Slow to recharge, long and strong burn                        | Volcano     |
| Water    | Pistola Agua            | Stream      | Eight long-range drops that hit for little                    | Coast       |
| Grass    | Hoja Afilada            | Projectile  | Five weak leaves in a fan                                     | Forest      |
| Electric | Impactrueno             | Projectile  | Bounces to every foe nearby for little, may paralyze          | Powerplant  |
| Psychic  | Confusión               | Projectile  | Chases the target, the only homing move. Grows and gains strength in flight | Ruins       |
| Ice      | Chuzos                  | Projectile  | Twelve icicles go out in a circle and slow, then fly back to the attacker. The fourth hit in a row freezes | Snow        |
| Dragon   | Dragoaliento            | Stream      | A widening breath, rends: target takes +20 %                  | Lair        |
| Dark     | Tajo Umbrío             | Shadow step | Steps next to the target and slashes, stronger on weak foes. A kill recharges it | Dusk        |
| Fairy    | Voz Cautivadora         | Wave        | A growing ring that weakens foes and erases their shots       | Garden      |

### The rules

- **One type:** left click and nothing else. To compensate, its move recharges 20 % faster.
- **Two types:** the first on left click and the second on right click. They share the cooldown: using one makes both wait for the cooldown of the move used.
- **Enemies:** use the same moves you do, so each attack is programmed once.
- **Recruited legendaries:** only have the moves of their types. Boss attacks live in the boss definition, not in the Pokémon, so they can never leak.
- **Advantages:** ×1.5 when effective and ×0.67 when not, with no immunities and no stacking with dual types. A ×2 or a ×0 in real time frustrates more than it entertains.

- **Damage order:** `power × (0.6 + 0.8 × Attack / 100)`, then × type advantage, then × critical (5 % base, ×1.5, an attack may set its own chance), then the modifiers in list order (weaken, rend, webbed, later items), and only then round, with a minimum of 1. The critical roll uses the seeded `combat` channel of `core/random`.
- **Limited at once:** puddles and webs have a `maxActive`: a new one replaces the oldest of the same creature.
- **Bounces and webs:** `settings.bounces` makes a projectile rebound with more power each time; `pierce` counts its hits across all bounces. `settings.web` leaves a zone with effects where the shot ends.
- **Recall and bombs:** `settings.recall` makes a projectile stop at the end of its range, wait `hoverMs` and fly back to its attacker, hitting again with the effects of `recall.effects`. `settings.bombs` sets how many bombs a lob throws around the aim, how far apart and how long between landings.
- **Crossing the room:** Flying creatures, the player included, move over every obstacle, but any attack they use inside a solid one fizzles and spends its cooldown. Flying enemies leave the obstacle before attacking, and bosses are exempt. Water ones cross water and Fire ones cross lava. Outer walls stop everyone. The rule is in `core/movement/movementMode.js`. A creature that ends up without its power over an obstacle, for example after a switch, is moved to the nearest free tile.
- **Attack art:** the sprite of a shot never decides a hit: hits compare distances with `radius`, and the sprite is drawn to that size. `motifs.png` holds what sprouts inside a small area (roots, flames, spikes), always within its real edge. `elements.png` holds the ground each type paints inside its areas and `eruptions.png` the big eruptions of bosses, dojo slams and other wide hits. The marks of every attack, from a puddle to a boss pattern, are drawn by `game/boss/telegraphs.js`.
- **Attack data:** each attack is one file in `content/attacks/{type}.json` with power, cooldown, range, shape settings and effects. Status numbers (burn ticks, slow amount, durations) live in the effect entry of the attack. `impact` (0 to 1) scales how long the target stays invulnerable after the hit, so attacks with many small hits work. `expectedHits` tells the DPS table how many hits of one use normally land. Global numbers (critical, multipliers, enemy warning) live in `balance.js`.
- **Statuses:** burn, toxin, slow, freeze, stun, paralyze, stagger, weaken, rend and webbed live in the combatant state, advance with `delta`, refresh on reapply and are cleared on defeat. A refresh keeps the progress of the current tick, so quick hits never silence a burn. Only toxin stacks.
- **Webbed:** stepping on a foe's web gives it for 1 s, renewed while standing on it. `vulnerabilityMultiplier` raises damage from every source: attacks of any type, contact, zones, status ticks and terrain. Rend only raises the damage of attacks.
- **Toxin:** every application adds a charge, up to `maxStacks`. `power` is the damage of a tick with all the charges, and fewer charges do their share of it. On the last charge it bursts for `power × burstMultiplier` and starts again from zero.
- **Freeze:** takes hold on the hit number `hits` (4) on a slowed target, going out or coming back, and stops it like a stun. The hidden `chill` status keeps the count, which is lost after `windowMs` without a hit. It cannot repeat until `restMs` after it ends (the hidden `thaw` status), and hits in that time do not count. Bosses ignore it.
- **Burns on the player:** one burn never takes more than `difficulty.maxBurnRatio` of the maximum health, a bit less than the `maxHitRatio` of a hit.
- **Melee protection:** Fighting and Dark carry `evade` (nothing hits the attacker for a moment after it attacks) and `brace` (200 ms more if the attack lands). Enemies have it too, bosses do not. `rampage` recharges the attack on a kill.
- **Finishers:** `finisher` on a dash replaces one use in every `every` with its own power, effects and settings. Uses count, not hits. The count is lost after `windowMs` without attacking, and a switch always resets it. The rule is in `core/combat/finisher.js`. Bosses never use finishers.
- **Lead shot:** `settings.leadShot` turns the middle projectile of a volley into a bigger one with `powerMultiplier` times the power. `matchesWeakness` gives it the type that is effective against the target. Bosses use it too. The rule is in `core/combat/volley.js`.
- **Enemy combos:** enemies rest after every attack, so a finisher would never come out. `chain` makes them do the whole combo after one warning: `gapMs` between uses, aiming again before each one, `powerRatio` lowers its power and `withoutEffects` drops the effects that would hold the target for the next hit. `gapMs` is the time to dodge: never under 500. Players and bosses ignore it. The rule is in `core/combat/combo.js`.
- **Strength in flight:** `settings.flightMultiplier` raises the power of a projectile little by little, up to that multiple at the end of its range. Bosses ignore it.
- **Execute:** `execute` multiplies the damage on targets under `healthRatio` of their health.
- **Balance check:** `npm run dps-table` prints the DPS of every attack, counting finishers, execute and rend. None may exceed the average by more than 25 %, except slow or short-range ones.

Build **Ember, Water Gun and Razor Leaf** first (Ascuas, Pistola Agua and Hoja Afilada, the moves of your starters). They cover projectile, stream and fan, and the rest are variations.

## Rooms, floors and bosses

Every room is a finished drawing in `src/content/chambers`: nothing inside a room is random. Variety comes from having many (90 for fights, 28 special ones and 19 boss arenas, plus mirrored twins) and from which one the seed picks. Until version 1.6 a seeded assembler filled eight Tiled structures with obstacle pieces; the rooms looked alike and it is gone.

```text
Part of a floor                      A room: 35 × 21 tiles

        [Rest]--[Water]                   +-------------[N]-------------+
                  |                       |   trees    path    pond     |
 [Bug]--[Grass]--[Start]--[Normal]--[Ground]--[Boss]                    |
                                         [W]  spawn points (10-14)     [E]
 Doors are always in the middle of        |   rocks    path    crates   |
 each side, three tiles wide.             +-------------[S]-------------+
```

### How a room is designed

Each room is a JSON file with 21 rows of 35 characters, one per tile, that can be read and edited as a drawing. `src/content/chamberMap.js` turns it into a Tiled map when the game starts and Phaser loads it. The `new-room` skill has the format.

- **Fixed size:** 35 × 21 tiles of 16 px, which is 560 × 336. It fits on the 640 × 360 screen beside the 56 px team column.
- **The four doors are always in the middle of each side, three tiles wide.** That way any room fits with any other. The code walls off the ones that are not used.
- **Combat rooms:** 54 of a single type, three per biome, and 36 that mix the types of 12 biomes. A floor takes half of each kind. A fight that gives an ally uses a room of one of its types.
- **Special rooms** have their own place: an explorers' camp to start, hot springs to rest, a vault, a bazaar, a shrine, an observatory, a geode, dojos, a greenhouse for the berries, Cynthia's hall, Shuckle's nest and one room per legend.
- **Boss arenas:** one per type with its emblem on the floor, and the Hall of Origin for the final boss. The main type of the first boss chooses it. **They have no obstacles at all**: obstacles trapped the bosses.
- **Solid tiles:** walkers stop at props, crates, water, lava and pits, except the types that can cross them. Attacks stop only at walls, tall props and crates, so hazards on the floor never block a shot. Crates break.
- **Keep two tiles free in front of each door**, so nobody hits you on arrival, and a path two tiles wide between every door and spawn point.
- **Between 10 and 14 enemy spots** in combat rooms, 3 tiles or more from any door. Enemies are placed by role, never closer than 7 tiles to the player. The player enters one tile inside the first used door, in the order south, west, east, north.
- Guardian rooms and monster houses use combat rooms.

### The scenery of a biome

Each environment is painted by code in `tools/biomeArt` and exported by `npm run make-biome-art` as two images and a manifest: floor and path blocks, a wall ring, animated water or lava, and its own props (see the `new-tileset` skill). At run time `game/rooms/chamberArt.js` bakes the floor, paths and shores into one texture with soft edges and a shadow under the walls, animates the hazard and places the props, which hide creatures walking behind them. The outline, shadow and dust tones come from the scenery itself.

### Environments

Each type has its own environment, with its own scenery. Each environment is a file in `src/content/environments/`, and each type points to one with the `environment` field of `src/content/types/{type}.json`. The wiki lists them in the Biomas tab. `hazard` (water, lava or pit) says what the hazard tiles are, which decides who can cross them. `types` is the ecosystem of the biome, main type first, and `event` is its living terrain.

| Environment | Spanish name  | Type     | Hazard |
| ----------- | ------------- | -------- | ------ |
| meadow      | Pradera       | Normal   | water  |
| peaks       | Cumbres       | Flying   | water  |
| garden      | Jardín        | Fairy    | water  |
| forest      | Bosque        | Grass    | water  |
| thicket     | Espesura      | Bug      | water  |
| swamp       | Ciénaga       | Poison   | water  |
| cave        | Cueva         | Rock     | pit    |
| canyon      | Cañón         | Ground   | pit    |
| badlands    | Tierras rojas | Fighting | pit    |
| coast       | Costa         | Water    | water  |
| volcano     | Volcán        | Fire     | lava   |
| lair        | Guarida       | Dragon   | lava   |
| snow        | Nieve         | Ice      | water  |
| ruins       | Ruinas        | Psychic  | water  |
| crypt       | Cripta        | Ghost    | pit    |
| dusk        | Ocaso         | Dark     | pit    |
| powerplant  | Central       | Electric | pit    |
| foundry     | Fundición     | Steel    | pit    |

| Environment | Ecosystem, main type first | Living terrain |
| ----------- | -------------------------- | -------------- |
| meadow | Normal, Fairy, Flying, Grass | geyser |
| peaks | Flying, Ice, Rock, Dragon | icicle |
| garden | Fairy, Grass, Bug, Psychic | geyser |
| forest | Grass, Bug, Normal, Fairy | spores |
| thicket | Bug, Grass, Poison, Flying | spores |
| swamp | Poison, Water, Bug, Ghost | spores |
| cave | Rock, Ground, Dark, Poison | rockfall |
| canyon | Ground, Rock, Fighting, Steel | rockfall |
| badlands | Fighting, Ground, Rock, Dark | rockfall |
| coast | Water, Flying, Ice, Normal | geyser |
| volcano | Fire, Rock, Ground, Dragon | eruption |
| lair | Dragon, Fire, Dark, Flying | eruption |
| snow | Ice, Water, Steel, Fairy | icicle |
| ruins | Psychic, Ghost, Normal, Fairy | rockfall |
| crypt | Ghost, Dark, Poison, Psychic | shadow |
| dusk | Dark, Ghost, Psychic, Fighting | shadow |
| powerplant | Electric, Steel, Poison, Psychic | lightning |
| foundry | Steel, Fire, Electric, Rock | lightning |

The special rooms have theirs: `camp` (start), `onsen` (rest), `vault` (treasure), `bazaar` (Kecleon), `keystone` (Spiritomb), `observatory` (Xatu), `geode` (stone), `dojo`, `orchard` (berries), `champion` (Cynthia), `nest` (Shuckle), `origin` (Arceus) and one per legend: `hearth` (Ash's Pikachu), `vigil` (Floette), `sunless` (Celebi), `laboratory` (Lugia), `crystal` (Mewtwo) and `corrupted` (MissingNo.). `isExclusive` in their files keeps them out of the wiki; the test room does list them.

### How a floor is generated

A simplified version of the [original _Isaac_ algorithm](https://boristhebrave.com/2020/09/12/dungeon-generation-in-binding-of-isaac). The resource pack's `generador.js` already implements it and was run on 20,000 different floors without errors. Use it as the base of `core/dungeon`, split into files.

1. Place the start room at the center of a 9 × 8 grid and push it into a queue.
2. Pop a room from the queue and look at its four neighbors.
3. Discard a neighbor if it is occupied, if it already touches another room, if there are no rooms left to place or, half of the time, at random.
4. If it passes the filter, create the room and add it to the queue. A room that creates no neighbor is a dead end.
5. The farthest dead end is the boss. Another dead end is the rest room, with the shrine that heals the team.
6. If rooms are missing or the boss touches the start, discard the map and repeat. It takes milliseconds.

Then `core/dungeon/specialRooms.js` turns combat rooms into special ones: one guardian on floors 1 to 5 and two on floors 6 to 10, in dead ends when possible and never next to each other; and each remaining combat room has a 2.5 % chance of holding only a stone and another 2.5 % of holding only an ally. In between it places the extras of `balance.dungeon.specials.extras`, also in dead ends when possible. Last, `core/dungeon/rareRoom.js` may add the room of a legend and `core/dungeon/secretRoom.js` adds the hidden room.

### Special rooms

| Room | Class | Appears | What happens |
| ---- | ----- | ------- | ------------ |
| Sala del tesoro | `treasure` | Every floor | Three held items on pedestals. Taking one makes the others vanish |
| Trueque de Kecleon | `trade` | 50 % from floor 2 | Two stones for one of three, and one item for one of three, never legendary. Each trade once per floor. It never uses coins. Once the window closes after at least one trade, Kecleon explodes and is gone for the floor |
| Casa de monstruos | `horde` | 40 % from floor 3 | Quiet until the loot is touched. Then the doors close and 160 % of the usual enemies come in waves. Winning gives an item, a stone and a Revivir |
| Altar de Spiritomb | `altar` | 30 % from floor 4 | The leader pays 50 % of its full health for the reward shown. It is refused when the leader would not survive. An altar ally is always rare, very rare or epic |
| Mirador de Xatu | `lookout` | 35 % from floor 2 | Once per floor, shows the whole map and the types of the boss. It never shows the hidden room |
| Dojo | `dojo` | 30 % from floor 3 | The leader alone against three alpha masters of its level: first one, then two at once. Winning gives the leader two levels and drops a legendary item; losing leaves it with 1 HP |
| Sala oculta | `secret` | Every floor | Behind a cracked wall, on top of the room count of the floor |
| Jardín de bayas | `garden` | 50 % of the floors | Three trees, each with a different berry. All three can be taken |
| Nido de Shuckle | `nest` | 30 % from floor 4 | A lone Shuckle waits. Defying it closes the doors: 1, then 2, 4 and 8 Shuckle. Winning leaves an ally Shuckle and the Concha Shuckle, found nowhere else |
| Sala de una leyenda | `legend` | 2 % of the floors | One of the six legends tells its story in a short cinematic and then can be recruited like any ally. They appear nowhere else |
| Sala de Cynthia | `champion` | 2.5 % from floor 6 | Garchomp waits in the middle. The whole team against the six Pokémon of the champion of Sinnoh at once. Winning gives five coins and one of the six |

- **Hidden room:** it takes the empty cell that touches the most rooms, at least two and never the boss. Each of those rooms shows a small crack in the wall. Any attack of the leader that reaches the crack opens it, once the room is calm. No text mentions it, and the count of cleared rooms ignores it.
- **Monster house:** the player may leave without fighting. Its experience is added to that of the floor, so skipping it never leaves the team behind. A run closed in the middle of the fight finds the room quiet again.
- **Shuckle nest:** the fight starts when the player interacts with the Shuckle, so the room can be left alone. The rounds are `balance.specialRooms.nest.rounds`, each one starts when the last Shuckle of the previous one falls, and all of them are ordinary Shuckle of the level of the room. Boss music plays. After the last one, `BossCinematic` tells that a Shuckle wants to join, and the ally and the item stay in the room until they are taken. A run closed in the middle of the fight finds the room quiet again. The code is `game/special/nestStop.js`, and `nestDecor.js` spreads the straw, eggs, jars and shells.
- **Dojo:** nobody can switch or use the bag during the duel, and the leader never falls (`squad.setDueling`). The masters come in the rounds of `balance.specialRooms.dojo.rounds` (one, then two at once), with no healing in between. They glow red like guardians, each with its own health bar, and have the level of the leader and the multipliers of `balance.specialRooms.dojo`. Each round opens with the cinematic of its masters. The two levels stop at the level of the floor boss: a leader already there is turned away. The fight is `game/combat/duel.js`.
- **Dojo techniques:** each of the twelve masters is a file in `content/masters`: its entrance line, its warning and the `strikes` it chains, each with its attack and the `gapMs` before it. The three of a dojo are drawn from `balance.specialRooms.hosts.dojo`, and startup fails if that list and the files do not match. A master aims with `dojo.aim`, rests `dojo.restMs` after its technique, and the two of the second round attack at the same time. The techniques exist only in the dojo: a recruited Hitmonlee has the move of its type.
- **Explosions:** the guardian, the last dojo master of each round, Kecleon after a trade and Spiritomb after the pact go out with the slow motion and bursts of a boss (`game/effects/blast.js`, numbers in `balance.boss.victory`). The doors and the rewards wait until it ends.
- **Berry garden:** always in the garden environment. The berries come from the seed and the ones already taken are kept in `harvested`, inside the run.
- **Legends:** an extra room with a single door, on top of the room count. It looks like any unexplored room on the map, even after a vision of Xatu. The seed picks who waits among those allowed on the floor: the legendary ones (Celebi, Lugia and Mewtwo) only from floor 6, like any legendary. Over a full run, 18 % meet one; each of the other three appears in 5 % of the runs and each legendary in 1.7 %. The room has the environment and the name of its legend. Each scene names a staging of `game/boss/cinematic/legendStagings.js`, and `{seed}` in a line becomes the seed of the run.
- **Cynthia's room:** another extra room with a single door, added after the hidden room so it never moves the rest of the floor (`core/dungeon/rareRoom.js`, shared with the legends). It looks unexplored until the player walks in; then its crown stays on the map until the prize is chosen. The map legend does not mention it.
  - **Fight** (`game/combat/championFight.js`): all six have the level of the floor boss. Garchomp has the multipliers of a guardian, a glow and the big bar; the other five have twice the health and a small bar. Switching and the bag work, and losing the team ends the run. When Garchomp is the last one standing it gets angry: red and 25 % faster. They give no experience. Leaving the game in the middle finds the room calm again.
  - **Prize** (`game/special/championPrize.js`): the six wait in a half circle and the player recruits one, at the level of the floor boss. The choice waits if the player leaves. The run counts the victory in `stats.champions`, and the statistics show it once there is one.
  - Numbers in `balance.specialRooms.champion`, lines in `text.run.champion`, and its own environment and music.
- **Who waits in each room** is picked by the seed from `balance.specialRooms.hosts` (`core/run/hosts.js`).
- **What was used** on a floor is kept in `used`, inside the run (`FLOOR_USES` in `core/run/runState.js`). Offers come from the seed (`core/run/offers.js`), so leaving and coming back never changes them.
- Numbers in `balance.specialRooms` and `balance.dungeon.horde`; the code of each room is in `game/special/`.

Every combat room gets a template and a biome. Biomes are drawn from a bag: all of them appear once before any repeats. The room gets a level by its distance to the start and is filled from the biome: about 40 % of the main type and the rest shared between its kin, with at least three enemies of three types. The reward roll (see [Room rewards](#room-rewards)) is made per combat room, at generation time, so the same seed always gives the same allies.

### Difficulty: floors and levels

Difficulty comes from levels, species and behavior, never from hidden multipliers on normal enemies. Every floor is one file in `src/content/floors/`; no code assumes how many there are.

| Floor | Rooms | Enemy levels | Boss level | Bosses | Environment | Boss health × | Boss wait × |
| ----- | ----- | ------------ | ---------- | ------ | ----------- | ------------- | ----------- |
| 1 | 11 | 1 to 8 | 10 | 1 | meadow | 5 | 1.2 |
| 2 | 11 | 10 to 18 | 20 | 1 | forest | 6 | 1.1 |
| 3 | 12 | 20 to 28 | 30 | 1 | coast | 7 | 1 |
| 4 | 12 | 30 to 38 | 40 | 1 | cave | 8 | 0.95 |
| 5 | 13 | 40 to 48 | 50 | 2 | snow | 6 | 0.9 |
| 6 | 13 | 50 to 58 | 60 | 2 | volcano | 6.5 | 0.86 |
| 7 | 14 | 60 to 68 | 70 | 2 | swamp | 7 | 0.83 |
| 8 | 14 | 70 to 78 | 80 | 2 | ruins | 7.5 | 0.8 |
| 9 | 15 | 80 to 88 | 90 | 2 | crypt | 8 | 0.77 |
| 10 | 15 | 90 to 98 | 100 | 2 | lair | 9, Arceus 10 | 0.74, Arceus 0.7 |

- **Rooms:** the hidden room, the room of a legend and Cynthia's room are not counted in the table.
- **Room level:** rises with the distance to the start, from the floor's first level to its last.
- **Who appears:** species whose average rating is inside the strength band of the floor (`strength` in its file), for enemies and allies alike. The band rises on every floor: 8 to 27, 13 to 32, 18 to 37, 23 to 42, 28 to 47, 33 to 51, 37 to 55, 41 to 60, 45 to 66 and 49 to 100. Evolved forms from level 20 and final forms from level 40, except those with an average rating under 20 (cocoons and Shedinja), which appear from the first floor. Every non-legendary Pokémon can be an enemy on some floor.
- **How many:** 2.6 + 0.06 × level, times the rhythm, between 3 and 12.
- **Chained waves:** waves of up to 3. The next one enters when a single enemy is left, or two from level 50, and never more than 5 are alive. Each arrival is marked on the floor 700 ms before (`game/combat/waveDirector.js`).
- **Formations** (`core/rooms/formations.js`): scattered, a line with shooters behind the front, a pincer from two sides, the corners, or a ring around the player, which only later waves use.
- **Living terrain:** 20 % of the combat rooms on floor 1, rising to 50 % on floor 10. Every 4.2 s the biome strikes marked areas, one of them on the player, after a 900 ms warning. It takes 8 % of full health from anyone inside, enemies included. Numbers in `balance.livingTerrain`.
- **Behavior:** enemies warn 400 ms before attacking, pause after it, and only a few attack at the same time (`core/combat/attackTurns.js`).
- **Combat style:** how an enemy moves comes from its stats (`core/tactics/styles.js`), the same on every floor. The numbers are in `balance.enemy.styles` and `balance.enemy.tactics`, and the behavior in `game/actors/behaviors/tacticalBehavior.js`.
  - _Attacker_ (attack is its best stat): fights closer, leads its shots the most, dodges now and then.
  - _Tank_ (health and defense): never dodges or hides. While it waits its turn it stands between you and its nearest ally that is not a tank.
  - _Runner_ (speed): dodges often, circles far away, comes in to hit and leaves. Ranged ones hide.
  - _Support_ (its first move slows or weakens): stays farthest and hides behind obstacles.
- **Limits of the tactics:** nobody moves or dodges while charging an attack, every dodge has a reaction time, a chance to fail and a rest, hiding ends after 2.4 s and the last enemy alive never hides. Aim is led only in part, so changing direction always works.
- **Roles:** chaser, shooter, tank or support (`core/combat/roles.js`). From level 20 every wave mixes at least two; swaps stay inside the biome's types.
- **Rhythm:** quiet, normal and intense rooms with 80 %, 100 % and 125 % of the enemies, picked from the seed. Two intense rooms are never neighbors.
- **Fairness:** no hit takes more than 35 % of the full health bar of a creature of the player's team. Enemies have no such cap.
- **Guardians:** a room with one strong species of its biome that glows red. It has × 4 health, × 1.4 damage, × 1.3 defense and × 1.1 speed, its own health bar, and resists statuses like a boss. It calls two escorts at the start and more every 12 s, up to two alive; they flee when it falls. It leaves a guaranteed stone and item, and extra experience. Numbers in `balance.dungeon.guardians`.
- **Recovery:** boss 25 %, a room cleared without being hit 5 %, and the rest room shrine.
- **Rest room shrine:** the Santuario de Celebi, a small wooden shrine with a floating green crystal, stands in the middle of the room and is used once per floor with `E`. The glow of its crystal, visible from the door, comes from the seed: dim heals 25 % (60 of 100 rooms), strong 50 % (30) and very strong 100 % (10). Only the very strong one brings back defeated creatures. Until it is used it keeps its mark on the map, so the player can come back later. Weights and healing are in `balance.rest.lights`. Using it plays a cinematic in the style of the bosses, saved before it starts.
- **Allies:** 28 % of combat rooms (see [Room rewards](#room-rewards)). One guaranteed ally per floor boss, also when there are two.

All 94 legendaries can be bosses: 67 on floors 1 to 9 (stat sum up to 659), five Normal ones on floor 8 (the copy pattern) and 22 on floor 10 (660 or more), Arceus among them. The shared pool is dealt from a seeded shuffle, weakest first, so no boss repeats in a run. Two bosses that fight together never share a type. The weakest ones, like Cosmog or Meltan, therefore usually fall on the first floors.

### Bosses

With 90 usable legendaries you will not program 90 fights. Each **type** has a set of four boss patterns, three from the start and a fourth that only appears in phase 2, and each boss also uses a big version of its type's move. A dual-type boss uses both sets and both moves. The patterns are data (`src/content/bossPatterns/{type}.json`) built from 21 **formations** in `core/combat/boss/formations`: the formation decides where and when, the data decides numbers, color and effect.

- **Every floor ends in legendaries**, one on floors 1 to 4 and two at once from floor 5. On floor 10 one of them is always Arceus (`finalBoss` in the floor file). The exit opens when all have fallen.
- A boss uses the same formulas as everybody at the floor's boss level. Its health is multiplied by the floor's `healthMultiplier` and its waits by `waitMultiplier`.
- **Two bosses** share a director (`core/combat/boss/director.js`): they never launch large patterns together, there are 700 ms between launches, and a pattern that would leave no safe spot waits. Each hits at 80 % power. They take turns to summon, so the rhythm and the limit are those of a single boss; when one falls the other keeps summoning.
- When one of the two falls, the other heals 10 %, becomes 20 % faster and changes color, with a notice. Each boss has its own health bar.
- Every pattern attack marks the floor at least 500 ms before it hits with the painted ground of its type and a thin edge, and the marked area is exactly the damaged area. Moves, from bosses and enemies alike, show only the charge animation. At startup the game checks that every pattern leaves a safe spot reachable at the speed of the slowest creature.
- Some areas **linger**: lava, ice tracks, acid and puddles stay on the floor for a few seconds and hurt or slow whoever steps on them.
- At half health: 1 s pause, attacks cleared, the boss can't be hurt, a red tint and an aura. Then phase 2.
- The boss never uses the same attack twice in a row, except Normal's copy and Arceus's type wave.
- **Boss tactics** (`core/combat/boss/tactics.js`, numbers in `balance.boss.tactics`): attacks that suit the situation (you are near, far or in a corner) weigh more, and type moves out of reach weigh less. Between attacks it looks for a good distance, avoids corners and keeps away from its partner, and may sidestep a shot, never during an attack. Its type moves aim slightly ahead of you; floor patterns do not.
- Slow works at half strength on bosses (movement and wait between attacks). Stun, paralysis, freeze, stagger and push don't work.
- Pattern files hold the base rhythm. `balance.boss.attackSlowdown` stretches it in play: warnings, gaps and dashes last longer, and rings and shots travel slower (× 1.15 in phase 1, × 1.25 in phase 2).
- Bosses talk in short cinematics when they enter, get angry, fall or win. The fight is paused while the boss's giant sprite acts on a slanted band and its line, a joke about its lore, is typed below. The player closes it with Enter or a click. Guardians and dojo masters enter with the same cinematic and a line from a generic set, one for guardians and each master with its own, which hints at its technique (`content/masters`). During the fight bosses, guardians and dojo masters, but not Cynthia's team, speak in small comic bubbles that follow them (`game/ui/speechBubble.js`), with one to three words from `content/banterLines.js`. Low health and defeat always speak, the rest waits `balance.banter.gapMs` between lines, and no line repeats in a fight. Only one bubble shows at a time.
- Bosses summon two wild Pokémon of the floor (of their type if possible) 4 s into the fight and then every 14 s times the floor's wait multiplier, up to three alive in the room. They flee when the last boss falls. `game/combat/summons.js` serves bosses and guardians.
- Entrance: letterbox bars, the boss in silhouette, then a banner in its type color with a shake, then its cinematic. Doors that lead to a boss glow red until it falls.
- On victory: slow motion with bursts, the boss's last words, a victory banner at the top so it never covers the ally, the team heals 25 %, one guaranteed ally with the usual rarity roll, and the exit hole opens with a pulsing glow. After the last floor, the win screen. If the team falls, slow motion, a defeat banner and the boss's victory cinematic first.

| Type | Pattern 1 | Pattern 2 | Pattern 3 | Phase 2 only |
| ---- | --------- | --------- | --------- | ------------ |
| Normal | Golpe Cuerpo (leap) | Hiperrayo (spokes) | Doble Filo (ricochet) | – |
| Fighting | Embestida (dash) | Puño rebote (ricochet) | Salto sísmico (leap) | Tajo cruzado (slashes) |
| Flying | Vendaval (bands) | Picados (slashes) | Tornados (roamers) | Lluvia de plumas (curtain) |
| Poison | Charcos de lodo (scatter) | Ríos de ácido (creep) | Lluvia corrosiva (trail) | Nube asfixiante (implosion) |
| Ground | Fisura (spokes) | Grietas en cadena (creep) | Excavar (leap) | Seísmo (ring) |
| Rock | Pedrisco (scatter) | Avalancha (march) | Rocas rodantes (curtain) | Derrumbe total (implosion) |
| Bug | Enjambre (volley) | Redes de seda (roamers) | Aguijonazo (ambush) | Capullo (cocoon) |
| Ghost | Sombras (trail) | Falsos clones (clones) | Manos del más allá (creep) | Acecho (ambush) |
| Steel | Cruz férrea (spokes) | Cuchillas giratorias (spokes) | Prensa (march) | Batería de cañones (curtain) |
| Fire | Onda ígnea (ring) | Charcos de lava (scatter) | Lluvia de meteoros (trail) | Embestida ardiente (dash) |
| Water | Surf (bands) | Tsunami (march) | Géiseres (scatter) | Remolino (orbit) |
| Grass | Tablero de raíces (scatter) | Raíces rastreras (creep) | Vendaval de hojas (volley) | Jaula de espinas (implosion) |
| Electric | Trueno (bands) | Malla eléctrica (bands) | Dinamo (spokes) | Bolas de tormenta (roamers) |
| Psychic | Psicoespiral (spiral) | Halos mentales (ring) | Espejo (scatter) | Satélites (orbit) |
| Ice | Granizo (scatter) | Pistas heladas (spokes) | Corona de carámbanos (volley) | Ventisca (curtain) |
| Dragon | Furia dragón (cone) | Aliento giratorio (cone) | Cometa draco (scatter) | Vuelo rasante (slashes) |
| Dark | Emboscada (ambush) | Garras nocturnas (slashes) | La noche se cierra (march) | Lluvia de dagas (volley) |
| Fairy | Corona de pétalos (scatter) | Lunas crecientes (ring) | Polvo de estrellas (spiral) | Abrazo de pétalos (implosion) |

| Formation | What it does |
| --------- | ------------ |
| scatter | Circles around you, around the boss, on a grid or mirrored |
| bands | Rows, columns or a grid of stripes that move |
| spokes | Beams from the boss, still, turning or sweeping |
| cone | Breaths, aimed or sweeping in a circle |
| ring | Growing rings with an opening |
| dash, ricochet, slashes, leap | The boss itself moves: a charge, a charge that bounces off the walls, passes across the room, a jump with a shockwave |
| ambush | Marked teleport beside you, then a slash |
| trail | Hits that fall where you stand |
| creep | Circles that roll outward from the boss in lines |
| march | A front that advances across the room, from one side or both |
| implosion | Rings that close on you and then the center |
| volley, spiral, curtain | Shots in fans, in a spiral, or as a wall with a gap |
| orbit, roamers | Balls that circle the boss, balls that wander or chase you |
| clones | False copies that also attack and vanish with one hit |
| cocoon | The boss hides in a shell. Break it and it takes extra damage; fail and it heals |

Normal has its three patterns in both phases plus a fourth, `copy`: in phase 1 it copies your leader's main move and follows your switches, and in phase 2 it changes type every 5 s and uses that type's patterns.

**Arceus** has a `typeCycle` in its boss file. It changes type from the start, every 6 s in phase 1 and every 3.5 s in phase 2, and its copy uses the patterns of the current type in both. After each change its next attack is a ring of the new type with an opening. The clock stops until that wave ends, so there is always another attack between two waves.

Which legendaries can be bosses on each floor comes from their stat sum (see above). Each boss is one file in `src/content/bosses`, generated by `npm run make-bosses`, with its floors and optional per-phase overrides of wait and speed.

## Sprites and tilesets

Pokémon come from PMD SpriteCollab and rooms from scenery painted for the game. Everything is stored in `public/assets`, which Vite serves as is. See `.claude/skills/pokemon-data` for the download procedure.

### Pokémon

To browse, use [sprites.pmdcollab.org](https://sprites.pmdcollab.org). For the game, download them with a script from the [repository](https://github.com/PMDCollab/SpriteCollab), because by hand it would be hundreds of files. Paths use the four-digit Pokédex number:

| What      | Path in the repository       | What for                              |
| --------- | ---------------------------- | ------------------------------------- |
| Animation | `sprite/0001/Walk-Anim.png`  | Sheet of frames                       |
| Sizes     | `sprite/0001/AnimData.xml`   | Size and duration of every frame      |
| Portrait  | `portrait/0001/Normal.png`   | Interface and wiki, 40 × 40 px        |
| Authors   | `sprite/0001/credits.txt`    | Credits screen                        |

**Which animations to download:** `Idle`, `Walk`, `Attack`, `Shoot`, `Charge` and `Hurt`. Most Pokémon have all six. Many lack `Shoot`, and `Attack` replaces it.

**How to read a sheet:** each row is a direction and each column a frame. Rows go in this order: down, down-right, right, up-right, up, up-left, left and down-left.

Three details that will waste your time if you do not know them:

- Each animation has its own frame size. For Bulbasaur, `Walk` is 40 × 40 and `Attack` is 64 × 72.
- Durations are in sixtieths of a second and change from frame to frame.
- Some animations have no image of their own: they carry a `CopyOf` that points to another.

That is why the script converts each `AnimData.xml` into a small manifest, `src/content/sprites/0001.json`, on download. The game never reads XML. The manifest lives in `content`, not in `public`: the registry validates it at startup with the rest of the data and it ships inside the bundle, so each Pokémon costs a single request, its image.

**One image per Pokémon.** The script also joins the six sheets into a single image. Fewer requests per run is what matters for the free hosting plan (see [Deployment](#deployment)). The sheet is saved with a palette (each one has about a dozen colors), so it takes about 30 KB: all 1025 sheets are about 30 MB, and about 39 MB with portraits and credits.

### What the data says about sprites

- **Up to the fourth generation every Pokémon has usable sprites.** That is 493 Pokémon. The 50 without usable sprites start in the fifth generation, and 23 of them are from the ninth.
- Of the other 975, 941 have all six animations and 34 have most of them. The usual gap is `Shoot`, replaced by `Attack`.
- A sheet is _usable_ when it has at least `Idle`. The script derives the missing actions from its `Idle` by moving, leaning and squashing the frames, so all 1025 have the six. The game still falls back to `attack`, then `idle`.
- Falinks, Gimmighoul, Ting-Lu and Miraidon only have sprites in an alternate form. The `c` field of their entry names the folder. Pyroar uses its female form, listed in the script.
- Jellicent, Sirfetch'd, Toedscool, Pyroar and Raging Bolt use `Swing` as their attack. Ten more of the 50 have only `Idle`, or `Idle` and `Walk`, and enter with those.
- **Drawn sprites:** the 37 that SpriteCollab has not drawn play with a community overworld sprite of Pokémon Essentials, adapted by us to eight directions and the six animations. Its four views (down, left, right, up) are kept as they are. `tools/sprites/overworld` adds the diagonals drawn by hand in one model per Pokémon, in `overworld/models`, and builds every action from data: styles such as lunge, peck or hover, plus accents that stretch a named part (a claw, a beak) toward the target. They are saved as `drawn.png`, never `sheet.png`, so every run of the script tries the real sprite again and replaces the drawing when it exists.
- **Ash's Pikachu:** SpriteCollab has its portrait but no sheet with the cap. `npm run make-ash-pikachu` draws the cap from `tools/sprites/ashCap` over the sheet of Pikachu, following the head marks SpriteCollab publishes.
- **MissingNo.:** the one in SpriteCollab is a template, so `npm run make-missingno` draws ours with its portrait, from `tools/sprites/missingno`: eight directions and the six actions. The other four legends use their sheets of SpriteCollab.
- **Portrait tokens:** only a Pokémon with neither a sheet nor an overworld model plays as a token: its portrait cut into a still 26 px circle with a ring in the color of its first type. Today there are none.
- **Why 50 are missing:** the Nintendo DS Mystery Dungeon games stopped at the fourth generation. From the fifth on, volunteers draw them by hand, one by one, and these 50 have not had their turn. Run `fetch-pokemon.js` from time to time and any that get sprites will enter on their own.
- `spriteStatus` in `pokemon.json` is a snapshot from when the file was made. No rule reads it: every Pokémon can appear, whoever drew its sprite. To know whether a Pokémon has a sprite, look at `pokemon.sprite`, which comes from the manifests.

### Rooms

All the scenery is drawn for this project by `tools/biomeArt`. Never ship tilesets, music or cries extracted from the games: they are Nintendo's and the first thing you would be asked to remove.

### Where everything is stored

```text
src/content/sprites/
  0001.json          the manifest: offsets, frame sizes, durations
src/content/chambers/
  meadow-1.json  onsen-1.json  volcano-arena.json ...   every room, as text
src/content/scenery/
  meadow.json ...              frames and props, from npm run make-biome-art
src/content/environments/
  meadow.json  cave.json ...   name, types, hazard and music of each environment
src/content/items/
  revive.json ...              name, image and effects of each item that is not a stone
src/content/stones/
  fire-stone.json ...          name, type and image of each stone
public/assets/
  pokemon/
    0001/
      sheet.png
      portrait.png
      credits.txt
      portrait-credits.txt
  scenery/
    meadow.png  meadow-tiles.png ...   two per environment, from npm run make-biome-art
  items/
    revive.png                 from npm run fetch-stones too
  stones/
    fire-stone.png ...         one per type, from npm run fetch-stones
  attacks/
    shots.png  motifs.png  elements.png  eruptions.png  slash.png   attack sprites, from npm run make-attack-art
  berries/  trees/
    oran.png  oran.gif ...     one per berry, from npm run fetch-berries
  nest/
    straw.png  eggs.png ...    Shuckle nest, from npm run make-nest-art
  audio/
    sfx/  music/
  fonts/
  CREDITS.md
```

**Licenses:** SpriteCollab asks for attribution and forbids commercial use (CC BY-NC 4.0). CC-BY-SA asks for attribution and sharing your changes alike. Write each resource into `CREDITS.md` the day you add it. The characters still belong to Nintendo, so all of this is valid for a personal project, not for one that earns money.

### Music

23 looping tracks, chosen by place and not by floor. `src/content/sounds.js` lists them, and the `music` of each environment names its own.

| Track | Where |
| --- | --- |
| `menu` | Menus |
| `meadow`, `coast`, `forest`, `gloom`, `wilds` | Open air: meadow, garden and orchard; coast; forest and thicket; the sunless forest; swamp, canyon and badlands |
| `cave`, `ruins`, `crypt`, `dream`, `shrine` | Underground and sacred: caves, crystal, geode, nest and vault; ruins; crypt; dusk and observatory; the shrine of Spiritomb, Cynthia's hall and the Hall of Origin |
| `snow`, `volcano`, `factory` | Snow and peaks; volcano and lair; power plant, laboratory and foundry |
| `hearth`, `shop`, `dojo` | Camp, hot springs and quiet corners; Kecleon; dojo |
| `duel`, `champion` | The fights of the dojo and the Shuckle nest; Cynthia |
| `bossCharge`, `bossTitan`, `bossStorm` | Bosses. The seed shuffles the three and each floor takes the next one (`game/run/bossTrack.js`) |
| `finale` | The floor of Arceus |

- `gain` evens out the loudness, because the originals were up to 20 dB apart. Aim at about -16 LUFS for rooms and -13 for fights.
- `loopEnd` is the second where the last bar ends. `platform/musicLoop.js` cuts the track there and adds the leftover echo to its beginning, so it repeats without a gap.
- Only the track of the room, the one of the floor's boss and the one still playing stay decoded: each takes about 40 MB of memory.

### Resource pack and tools

| What                    | Where from                                                                                         | Terms                                          | Stored in                            |
| ----------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------ |
| Sprites and portraits   | [PMD SpriteCollab](https://github.com/PMDCollab/SpriteCollab), with `fetch-pokemon.js`             | CC BY-NC 4.0: credit authors, no commercial use | `public/assets/pokemon/`             |
| Stats, types and names  | `pokemon.json` of the pack, taken from [PokeAPI](https://pokeapi.co)                               | Credit the source                              | `src/content/pokemon.json`           |
| Spanish cross-check     | [WikiDex](https://www.wikidex.net), base stats table                                               | CC BY-SA text; images are not free             | Only for cross-checking              |
| Scenery                 | Painted by `tools/biomeArt`                                                                        | Yours                                          | `public/assets/scenery/`             |
| Stones and evolutions   | Item sprites and species table of [PokeAPI](https://pokeapi.co), with `fetch-stones` and `fetch-evolutions` | Nintendo and Game Freak; personal use only | `public/assets/stones/`, `public/assets/items/`, `pokemon.json` |
| Berries and their trees | Sprites of [WikiDex](https://www.wikidex.net), with `fetch-berries` | Nintendo and Game Freak; personal use only | `public/assets/berries/`, `public/assets/trees/` |
| Rooms                   | Drawn as text, one file each                                                                       | Yours                                          | `src/content/chambers/`              |
| Sound effects           | [jsfxr](https://sfxr.me): generate, tweak and export to WAV                                        | Free use                                       | `public/assets/audio/sfx/`           |
| Music                   | CC0 tracks of [OpenGameArt](https://opengameart.org), one page per track in `CREDITS.md`           | CC0, check each track                          | `public/assets/audio/music/`         |
| Typeface                | [Jersey 20](https://fonts.google.com/specimen/Jersey+20)                                           | OFL open license                               | `public/assets/fonts/`               |

The resource pack (`recursos-mazmon.zip`, delivered earlier in the chat) holds `pokemon.json`, the seven tilesets, a placeholder sheet of 18 creature drawings (one per type), eight Tiled rooms (five combat plus start, rest and boss) and `generador.js`. It is not in the repository yet: copy each piece in during the phase that uses it.

| For                | Use                                                                                                                  | From phase |
| ------------------ | -------------------------------------------------------------------------------------------------------------------- | ---------- |
| Programming        | [Node LTS](https://nodejs.org), [Git](https://git-scm.com), [VS Code](https://code.visualstudio.com) and [Claude Code](https://code.claude.com/docs) | 1          |
| The game           | [Phaser 4](https://phaser.io), Vite, zod, ESLint and Prettier                                                        | 1          |
| Pixel touch-ups    | [Aseprite](https://www.aseprite.org), paid, or [LibreSprite](https://libresprite.github.io), free                    | 6          |
| Accounts           | [Supabase](https://supabase.com), `@supabase/supabase-js` and [Google Cloud](https://console.cloud.google.com)       | 15         |
| Publishing         | [GitHub](https://github.com) and [Vercel](https://vercel.com)                                                        | 1, private |

## Phaser and JavaScript, just enough

Phaser is a loop that repeats about 60 times per second: it reads keys, moves objects, checks collisions and draws. You fill in the gaps.

### Phaser translated to what you already know

| In Phaser                       | Think of it as                           | You will use it for                         |
| ------------------------------- | ---------------------------------------- | ------------------------------------------- |
| `Game`                          | The application container                | A single global configuration               |
| `Scene`                         | A screen with its own lifecycle          | Menu, wiki, run, interface, pause           |
| `preload` / `create` / `update` | Load, build, update                      | `update` runs on every frame                |
| `Sprite`                        | A visual object with position and animation | Pokémon and projectiles                  |
| `Body` (Arcade Physics)         | The sprite's collision box               | Moving and colliding                        |
| `Group`                         | A collection with object recycling       | Projectiles and enemies                     |
| `collider` / `overlap`          | A collision observer                     | `collider` stops, `overlap` only notifies   |
| `Tilemap`                       | A matrix of tiles                        | The Tiled rooms                             |
| `Tween`                         | An animation of values                   | Blinks, transitions                         |
| `EventEmitter`                  | Publish and subscribe                    | Notifying the interface                     |

### Five Phaser rules that save headaches

1. **Move with velocity, not by changing `x` and `y`.** If you change the position by hand you will walk through walls.
2. **Your own calculations use `delta`**, the milliseconds since the previous frame. Otherwise the game runs faster on 144 Hz screens.
3. **Do not create objects in `update`.** Recycle them with a `Group` of limited size.
4. **Scenes are reused.** When closing one, remove the events you added to global emitters, in the `SHUTDOWN` event. Otherwise they pile up on restart.
5. **Turn on `pixelArt: true`** and size the canvas to 640 × 360 times the largest whole number that fits the window, with every camera zoomed by that factor. That way each pixel grows in whole multiples and does not blur, and text renders at full resolution.

Most tutorials are for Phaser 3 and this project uses 4. What you will notice most: `setTintFill` and `Geom.Point` no longer exist, and `Math.TAU` changed value. If an example fails, check the [migration guide](https://raw.githubusercontent.com/phaserjs/phaser/HEAD/changelog/v4/4.0/MIGRATION-GUIDE.md).

### JavaScript, brought up to date

- **Modules:** `import` and `export` in every file. No global variables.
- **Variables:** `const` by default, `let` if it changes and `var` never.
- **Comparisons:** always `===`.
- **Arrow functions:** keep the outer `this`. Use them in Phaser callbacks or `this` will not be the scene.
- **Destructuring:** `const { attack, health } = stats` pulls fields out of an object.
- **Missing values:** `a?.b` does not fail if `a` does not exist, and `a ?? 10` sets a default.
- **Data:** `Map` and `Set` to look up by key, and `map`, `filter` and `reduce` to transform lists.
- **Classes:** they exist, with private fields `#field`. Prefer combining small objects to inheriting.
- **Asynchrony:** `async` and `await` in the download scripts and in `cloud.js`. Inside the game, load with Phaser.

For autocomplete and type warnings without moving to TypeScript, create a `jsconfig.json` with `checkJs` on. Phaser already ships its types.

## Architecture

The key to growing is separating three things: the **rules**, the **data** and what is **drawn**. Each layer may only import the ones below it.

```text
  app       starts the game, validates the data, wires the pieces
   |
   +--> content    data only: Pokémon, types, bosses, floors, balance
   +--> game       Phaser: scenes, sprites, collisions, interface
   +--> platform   outside world: local save, Supabase, controls, sound

  game --> platform
  game --> core

  core      pure rules: damage, effects, rarity, floor generation, run state.
            Imports nothing from the other layers.
```

`app` loads the content, validates it and hands it to `game`. `game` passes to `core` the data it needs in each call. An ESLint rule, `no-restricted-imports`, prevents skipping these limits.

```text
src/
  app/          main.js  config.js
  core/
    combat/     damage.js  effectiveness.js  effects/
    tactics/    styles.js  threats.js  aim.js  positioning.js
    pokemon/    ratings.js
    recruit/    rarity.js
    dungeon/    layout.js  encounters.js
    run/        runState.js  team.js
    random/     rng.js
  content/
    pokemon.json  types/  bosses/  floors/
    balance.js  registry.js  schemas.js
  game/
    scenes/     Boot  Menu  Wiki  Dungeon  Hud  Bag  Evolution  Account  GameOver
    actors/     Actor.js  behaviors/
    attacks/    projectile  stream  lob  dash  fissure  shadowStep  wave
    rooms/      roomLoader.js  doors.js  terrain.js  navigator.js
  platform/
    storage.js  cloud.js  sync.js  input.js  audio.js
public/assets/  pokemon/  scenery/  audio/  fonts/
tools/          fetch-pokemon.js  check-rooms.js
docs/           guide.md
```

Code is in English and the text the player sees is in Spanish. That way everything reads like Phaser and its examples.

### Six decisions that hold everything up

1. **Run state is a plain object.** It holds team, health, floor and seed. Sprites reflect it, never the other way around. Saving the run is converting it to JSON, in the browser or in Supabase.
2. **Randomness has a seed and channels.** Separate generators for map, encounters, boss and allies. With the same seed you can repeat an exact bug. `Math.random` is forbidden.
3. **Attack shapes and effects are separate.** Water is "stream + push". Combining them differently needs no new code.
4. **An actor is composed, not inherited.** Player, enemy and boss are the same `Actor` with a different brain: keyboard, tactics by combat style or boss pattern.
5. **Numbers live in `balance.js`.** Odds, formulas, limits, multipliers and the generation limit, together in a single file.
6. **The game never waits for the network.** It writes locally and `sync.js` uploads changes when it can.

### The life of a shot

1. `input.js` turns the click into "attack toward here".
2. `Actor` checks the cooldown and asks for the shape of its type.
3. `projectile.js` takes a bullet from the recycled group.
4. Phaser detects the collision and notifies the scene.
5. `damage.js` computes the damage and returns the new state.
6. Effects react to the "on hit" notification.
7. The sprite blinks and the interface reads the new health.

### What you touch to add things

| I want to add                     | I touch                                                  | I do not touch                                   |
| --------------------------------- | -------------------------------------------------------- | ------------------------------------------------ |
| Another generation                | The generation number in `balance.js` and the sprite script | Code                                          |
| A move with known shapes          | A file in `content/attacks`                              | `core` and `game`                                |
| An attack shape                   | A file in `game/attacks`                                 | The other shapes                                 |
| A room                            | A drawing in `content/chambers`                         | Code                                             |
| An environment                    | Its painter in `tools/biomeArt` and a file in `content/environments` | The code                            |
| A boss                            | A file in `content/bosses`                               | Combat                                           |
| A legend | A record with `x` in `pokemon.json`, its sprites, an exclusive environment, a file in `content/legends` and its number in the Supabase checks. A new gesture goes in `legendStagings.js` | `core`, the wiki and the rooms |
| A stone                           | A file in `content/stones`, then `npm run fetch-stones`  | The bag, the wiki and evolution                  |
| A held item                       | A file in `content/items`, then `npm run fetch-stones`, which skips the exclusive ones: those are drawn for the game. If its effect is new, `itemSchema.js`, `core/combat/held` and `text.heldEffects` | Attacks, enemies and rooms |
| A berry | A file in `content/berries`, then `npm run fetch-berries`. If its effect is new, the same as a held item | The garden, the bag and the wiki |
| Another server instead of Supabase | `platform/cloud.js`                                     | Everything else                                  |

### How held effects connect

Combat announces fixed moments: on shoot, on hit, on taking damage, on defeat and on clearing a room. Type effects, [held items](#held-items) and [berries](#berries) are connected to those announcements.

Stats also always go through one function that applies modifiers, even if at first the list is empty. That way "+10 % Attack" is data, not a patch.

## Accounts

Playing without registering works, but saving progress needs an account. Someone who signs in with Google, through Supabase, keeps their progress and continues a run on another device. See `.claude/skills/supabase-accounts` for the procedure.

| State           | What happens                                                             |
| --------------- | ------------------------------------------------------------------------ |
| No account      | Nothing new is saved: closing the tab loses it, and the menu warns       |
| Beta progress   | Kept in `localStorage`, still usable, and uploaded on the first sign-in  |
| Signs in        | What they already had is uploaded automatically. They do not start over  |
| With an account | Saved locally at once and uploaded a few seconds after each save         |
| Signs out       | The browser starts from zero. The progress stays in the account          |

| Data                       | Table        | If two devices disagree                           |
| -------------------------- | ------------ | ------------------------------------------------- |
| Recruited Pokémon          | `recruits`   | Both are merged. A recruit is never lost          |
| Coins, capsules and stats  | `progress`   | The higher one is kept whole. They are not added  |
| Run in progress            | `saves`      | The game asks which one to continue               |
| Google email, name, photo  | Supabase Auth| Not applicable: there is no password to keep      |
| Nickname and best time     | `rankings`   | The lowest time is kept                           |
| Volume and settings        | None, local  | They belong to each device                        |

Paste this in the Supabase SQL editor. Each user reads and writes only their own rows, and without a session nothing gets in.

```sql
begin;

create table public.recruits (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  pokemon_id smallint not null check (
    pokemon_id between 1 and 1025
    or pokemon_id in (10061, 10094, 20000, 20150, 20249, 20251)
  ),
  recruited_at timestamptz not null default now(),
  primary key (user_id, pokemon_id)
);

create table public.progress (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  version smallint not null,
  state jsonb not null check (pg_column_size(state) < 262144),
  updated_at timestamptz not null default now()
);

create table public.saves (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  version smallint not null,
  state jsonb not null check (pg_column_size(state) < 65536),
  updated_at timestamptz not null default now()
);

alter table public.recruits enable row level security;
alter table public.progress enable row level security;
alter table public.saves enable row level security;

create policy "own recruits" on public.recruits
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own progress" on public.progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own save" on public.saves
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.recruits, public.progress, public.saves from anon, authenticated;
grant select, insert on public.recruits to authenticated;
grant select, insert, update on public.progress to authenticated;
grant select, insert, update, delete on public.saves to authenticated;

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger touch_progress before insert or update on public.progress
  for each row execute function public.touch_updated_at();

create trigger touch_save before insert or update on public.saves
  for each row execute function public.touch_updated_at();

create function public.delete_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

commit;
```

`recruits` has no `delete` or `update` grant on purpose: a recruit is never lost. `updated_at` comes from the server, because device clocks disagree.

The `grant` lines are not optional. Since 2026 Supabase [does not expose new tables](https://supabase.com/changelog/45329) to the API unless you add them, and the error is misleading.

### Ranking

Whoever clears the dungeon in the least time comes first. Paste this in the SQL editor after the tables above.

```sql
begin;

create table public.rankings (
  user_id uuid primary key references auth.users on delete cascade,
  nickname text not null check (
    char_length(nickname) between 2 and 12
    and nickname = btrim(nickname)
    and nickname !~ '[[:cntrl:]]'
  ),
  elapsed_ms integer check (elapsed_ms >= 300000),
  starter_id smallint check (
    starter_id between 1 and 1025
    or starter_id in (10061, 10094, 20000, 20150, 20249, 20251)
  ),
  achieved_at timestamptz,
  check (num_nonnulls(elapsed_ms, starter_id, achieved_at) in (0, 3))
);

create index rankings_by_time on public.rankings (elapsed_ms, achieved_at);

alter table public.rankings enable row level security;
revoke all on public.rankings from anon, authenticated;

create function public.set_nickname(new_nickname text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.rankings (user_id, nickname)
  values ((select auth.uid()), btrim(new_nickname))
  on conflict (user_id) do update set nickname = excluded.nickname;
$$;

create function public.submit_time(new_elapsed_ms integer, new_starter_id smallint)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.rankings
  set elapsed_ms = new_elapsed_ms, starter_id = new_starter_id, achieved_at = now()
  where user_id = (select auth.uid())
    and new_elapsed_ms >= 300000
    and (elapsed_ms is null or elapsed_ms > new_elapsed_ms);
$$;

create function public.read_ranking()
returns table (
  place bigint,
  nickname text,
  elapsed_ms integer,
  starter_id smallint,
  is_own boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with placed as (
    select
      r.*,
      case when r.elapsed_ms is not null then rank() over (order by r.elapsed_ms) end as place
    from public.rankings r
  )
  select p.place, p.nickname, p.elapsed_ms, p.starter_id, p.user_id = (select auth.uid())
  from placed p
  where p.place <= 50 or p.user_id = (select auth.uid())
  order by p.place nulls last, p.achieved_at;
$$;

revoke execute on function public.set_nickname(text) from public, anon;
revoke execute on function public.submit_time(integer, smallint) from public, anon;
revoke execute on function public.read_ranking() from public, anon;
grant execute on function public.set_nickname(text) to authenticated;
grant execute on function public.submit_time(integer, smallint) to authenticated;
grant execute on function public.read_ranking() to authenticated;

commit;
```

- The time is the run clock: it stops while the game is paused and is saved with the run.
- `stats.bestWin` keeps the best victory of the collection. It starts empty in save version 6, so victories from before the ranking do not count, and only runs started with an unevolved leader do.
- `platform/ranking.js` sends `bestWin` after each sync. The server keeps the lowest time, so sending it twice or late changes nothing. If it fails, saving still works.
- The table has no grants: the game only reaches it through the three functions, and nobody receives the `user_id` of another player.
- The player picks a nickname. The Google name is never published.
- The game runs in the browser, so a time can be forged. Under five minutes is ignored; anything else suspicious is deleted by hand in the Supabase table editor. It is enough among friends.

### Updating an older database

A project created before the legends rejects their numbers, and one rejected recruit stops the whole sync of that account. Run this before deploying the version that adds them:

```sql
begin;

alter table public.recruits
  drop constraint if exists recruits_pokemon_id_check,
  add constraint recruits_pokemon_id_check
    check (
      pokemon_id between 1 and 1025
      or pokemon_id in (10061, 10094, 20000, 20150, 20249, 20251)
    );

alter table public.rankings
  drop constraint if exists rankings_starter_id_check,
  add constraint rankings_starter_id_check
    check (
      starter_id between 1 and 1025
      or starter_id in (10061, 10094, 20000, 20150, 20249, 20251)
    );

commit;
```

### Setting it up

1. Create a Supabase project, in a European Union region, and run both SQL blocks.
2. In Google Cloud create a project and configure _Google Auth Platform_ with only `openid`, email and profile.
3. Create a client of type "web application". In origins put your Vercel address and `http://localhost:5173`.
4. In "redirect URI" paste the one Supabase shows on its Google provider page.
5. Copy the client ID and secret into Supabase. The secret stays there, never in your code.
6. Copy the Supabase URL and the `sb_publishable_…` key into `.env.local`.
7. Write `cloud.js`: sign in with `signInWithOAuth`, sign out, read, upload and delete account.
8. Write `sync.js`: merge collections and choose a run.
9. Add the `Account` scene with a Google button. You need no forms.

### Security and privacy

- The **publishable** key may go in the browser. The `sb_secret_…` one, never: it skips all access rules.
- Do not use the `anon` key from old tutorials. Supabase retires it in early 2027.
- The game runs in the browser, so anyone can invent their collection. The [ranking](#ranking) accepts that risk because it is only shared among friends.
- Asking only for name, email and profile means [Google does not force](https://support.google.com/cloud/answer/15549945) you to list your friends as test users or expire their permission.
- Signing in takes the browser out of the game and back. Save the run right before.
- Email, name and photo from Google are personal data and GDPR applies. You need a privacy page and a way to delete the account. Deletion is already done: `delete_account()` removes user, collection, run and ranking. Do not copy that data into your tables or ask for more.
- The free plan has [two active projects](https://supabase.com/pricing), 500 MB of database and 50,000 users a month. It pauses after a week without activity (the game works locally, so nobody is left without playing) and has no automatic backups.

## Deployment

The game is a static site: Vercel builds it on each `git push` and you need no server. Connect it in phase 1 and there will be no surprises at the end.

1. Push the project to a **private** GitHub repository.
2. In Vercel, create a project and import the repository.
3. Check that it detects Vite: command `npm run build` and folder `dist`.
4. Turn on Vercel Authentication for production and previews. Friends enter with a shareable link. The free plan gives [one per account](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links): give everybody the same one.
5. In phase 15, add the two environment variables and redeploy.
6. In Supabase, set the production address as the site URL. Test Google sign-in there, because every preview has another address.
7. From then on each branch has its own preview and `main` is production.

Environment variables (everything starting with `VITE_` ends up visible in the browser, so only the public key goes here; keep `.env.local` out of Git):

```text
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
```

`vercel.json` makes the browser keep images, fonts and audio for a week instead of asking on every run. A file replaced under the same name can take that long to show, except Pokémon sheets: their manifest asks for `sheet.png?v=` plus a hash of the file, so a new sheet is a new address and never mixes with an old manifest:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "headers": [
    {
      "source": "/assets/(audio|berries|capsule|fonts|items|pokemon|rest|scenery|stones|trees|ui)/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=604800" }]
    }
  ]
}
```

### Offline edition

A second Vercel project of the same repository with `VITE_OFFLINE=true` builds a copy that plays without a connection, made for an iPhone on a plane. It has no account and no ranking, and saves in the browser. `tools/offline/plugin.js` writes the list of files and the service worker; `platform/offline.js` downloads them (99 MB, about 4,500 requests), resumes if it is cut short, and the menu shows the progress. The normal site has none of this. Keep Vercel Authentication off for its production address, and install it from Safari with _Añadir a pantalla de inicio_.

### The limit is requests, not megabytes

The free Vercel plan includes [100 GB and one million requests a month](https://vercel.com/docs/plans/hobby). A full Kanto run loads about 84 distinct species:

| Layout                                     | Requests per run | Runs per month |
| ------------------------------------------ | ---------------- | -------------- |
| Six sheets and one JSON per Pokémon        | 588              | about 1,700    |
| One image and one JSON per Pokémon         | 168              | about 5,950    |

In megabytes there is plenty: about 6 MB per run, 17,000 runs a month. With all Pokémon it is about 136 species and 272 requests: about 3,700 runs. These figures assume nobody has anything cached, so in practice you will go further. If you go over, Vercel may pause the project.

### If you ever make it public

- **They may ask you to take it down.** The characters are Nintendo's, and being free does not protect you: it has [closed many fan games](https://en.wikipedia.org/wiki/Nintendo_and_fan_games). Sharing only with friends greatly reduces that risk.
- **No ads, donations or payments.** The sprite license does not allow it either.
- **Visible credits** for every author of sprites, tilesets and music.
- A fan-project notice, with no relation to Nintendo or The Pokémon Company.
- A privacy page and a button to delete the account.
- A plan B: if you swap names and sprites for your own creatures, the rest of the game is still yours. The architecture already allows it, because all of that is data.

This is not legal advice. If you ever want to make money from it, talk to a lawyer first.

## Step by step

Twelve phases in order. Do not move on until you meet the "Done when" and make a _commit_ at the end of each one. Where a step says **Key check**, see [Checks without tests](#checks-without-tests).

### Phase 1. Set up the project

**Goal:** an empty Phaser screen that reloads itself on save, already published privately.

1. Install the Node LTS and create the project with Vite, _vanilla_ JavaScript template.
2. Install `phaser` and `zod`. As dev dependencies: `vitest`, `eslint` and `prettier`.
3. Have `CLAUDE.md` and the skills of `.claude/skills` in place. Do it now, because they will help with everything else.
4. Create `src/app/config.js` with a game size of 480 × 270, `pixelArt`, `FIT` scale with `snap`, and Arcade physics without gravity.
5. Create the `Boot` scene, which only writes a text on screen.
6. Configure ESLint with the limits between layers and the ban on `Math.random`.
7. Start Git, push to a private GitHub repository and connect Vercel with Authentication on.

**You will learn:** how Phaser starts and what a scene is.

**Done when:** you change a text, push, and see it published.

### Phase 2. A room with geometric shapes

**Goal:** moving and shooting is fun, without a single drawing.

1. Create the `Dungeon` scene with four walls made of static rectangles.
2. Add the player as a circle with a physics body. Read WASD and normalize the direction, or you will go faster diagonally.
3. Create `platform/input.js`, which translates keys and mouse into intentions: move, aim, attack. The game never asks for a specific key.
4. Shoot toward the mouse with a `Group` of recycled projectiles and a cooldown.
5. Disable the projectile when it touches a wall.
6. Add an enemy that chases you, with health and contact damage.
7. Give the player half a second of invulnerability after each hit.
8. Add hit feel: a white blink, a small push and a very light camera shake.

**Usual trap:** contact hits repeat on every frame. Without invulnerability, you die instantly.

**Done when:** you play two minutes in a row for fun. Spend as long as needed here, because everything else rests on this.

### Phase 3. Real data and sprites

**Goal:** all 1025 Pokémon validated, every usable one with sprites, and changing Pokémon is changing one id.

1. Copy `pokemon.json` from the resource pack to `src/content/`. Do not edit it. Ratings and rarity ship inside it and are used as they are.
2. In `schemas.js`, define the Pokémon record, the sprite manifest and the type with zod. The record reads the compact keys and outputs English fields (see [The `pokemon.json` file](#the-pokemonjson-file)).
3. Write `registry.js`. It loads `pokemon.json`, `sprites/*.json` and `types/*.json` with `import.meta.glob`, reports every error together with file and field, rejects repeated ids, indexes by id, type and rarity, and freezes everything. **Key check:** 1000 generated entries validate and index in under one second.
4. Write the 18 types in `content/types` and `core/combat/effectiveness.js` (see [The rules](#the-rules)). It is ready, but damage does not use it until phase 5.
5. Write the formulas of [From rating to gameplay](#from-rating-to-gameplay) in `core/combat`, each with a list of modifiers, rounding only at the end. **Key check:** stats at 50 and power 10 give damage 10, health 140 and 50, speed 155 and 93.
6. Write `tools/fetch-pokemon.js`. It downloads sprites and portraits, resolves `CopyOf`, joins the sheets into one image, writes the manifest and the credits, and skips what it already has. Try it with a few Pokémon, then run it for all.
7. Write the loader in `game/assets`: only the requested ids, release the rest, a colored box if an image fails.
8. Replace the circles with one `Actor` for player and enemy, with a behavior each. Pick the row from the angle: the mouse's for the player and the target's for the enemy.

**Usual trap:** the collision box must not be the frame's, which carries a lot of air. Use a small fixed one at the feet.

**Done when:** you control Charmander against a Rattata, and changing Pokémon is changing `pokemonId` in `balance.js`.

### Phase 4. Menu and wiki

**Goal:** the two sections you asked for, and a way to review the data at a glance.

1. Create the `Menu` scene with _Play_ and _Wiki_.
2. Create the `Wiki` scene: a grid of portraits on the left and a sheet on the right.
3. On the sheet, show the sprite with its `Idle` animation, name, types, three bars, rarity and chance.
4. Calculate the chance with the same function the recruiting will use. Never type it by hand.
5. Show unrecruited Pokémon as a silhouette, with only number, rarity and chance. Pokémon that play as a portrait token say so on their sheet.
6. Add filters by type and rarity, and mouse wheel scrolling.
7. Load the big sprites only when a sheet opens. All 1025 at once would make you wait a long time.

**Done when:** you walk through all 1025 without errors and the chances add up to 100.

### Phase 5. Types and moves

**Goal:** each type attacks differently.

1. Move the damage calculation to `core/combat`: power, attack rating, type advantage and modifiers.
2. Define the advantage table as data. **Key check:** effective gives ×1.5, resisted ×0.67, never an immunity, and a dual type never stacks.
3. Program the `projectile` and `stream` shapes, and with them Ember, Water Gun and Razor Leaf.
4. Create the combat announcements (shoot, hit, take damage, defeat, room cleared) and connect the first effect, burn.
5. Add the other shapes: `lob`, `dash`, `fissure`, `shadowStep` and `wave`.
6. Complete the 18 attacks in `content/attacks`, one per type. From here almost everything is data.
7. Assign the second type to the right click.
8. Make enemies attack with the same system, with a visual warning before shooting.
9. Create two behaviors: chase for close attacks and keep distance for the rest.

**Usual trap:** timed effects must be stored in the actor and updated with `delta`. If you use loose timers they will stay alive after it dies.

**Done when:** there is a test room where you pick any Pokémon and enemy, and the 18 moves can be told apart without reading the name.

### Phase 6. Rooms with Tiled

**Goal:** drawn rooms that change environment by type.

1. Copy the seven tilesets and eight rooms of the resource pack, and generate one color variant for each type without its own environment. Keep the same layout of pieces in every sheet. (Since 2.0 both are replaced by [the scenery of a biome](#the-scenery-of-a-biome) and handmade rooms.) Rooms go to `src/content/rooms/`: they are bundled, so they cost no request, and validated at startup.
2. Check in Tiled that a room has the layers `floor`, `walls`, `obstacles` and the object layer `spawns`, solid tiles with the `collides` property, and the tileset **embedded** with layers as CSV. Phaser does not load external `.tsx` tilesets or compressed layers.
3. Write `roomLoader.js`: it receives template, environment and open doors, and builds the room.
4. Draw the meadow for real, and check that changing the image is enough.
5. Add doors: closed while enemies live, open when the room is clear. Wall off unused doors.
6. Draw five more combat templates to reach ten: two open, three with obstacles, two with corridors and the rest of your choice.
7. Write `tools/check-rooms.js`, which checks size, free doors, free tiles in front of doors and that every spawn is reachable.

**Usual trap:** the tileset name in Tiled must match the one you use in code. If not, Phaser returns `null`.

**Done when:** the same template looks like meadow and like cave without touching the map.

### Phase 7. Procedural floors

**Goal:** a complete floor, different every time and repeatable from its seed.

1. Write `rng.js`, a seeded generator with channels (map, encounters, boss, allies). Do not use Phaser's, so `core` stays independent.
2. Write `layout.js` from the pack's `generador.js`, with nothing graphical. Print it to the console as text.
3. **Key check** with 1,000 seeds: the right number of rooms, everything connected and the boss far from the start.
4. Write `encounters.js`: choose room type and fill with enemies by cap and budget.
5. **Key check** with the same seeds: no room goes over the cap or ends up empty.
6. Connect the doors: they close on entering and open when the room is cleared.
7. When crossing, scroll the camera or do a short fade and place the player at the opposite door.
8. Remember which rooms are cleared.
9. Create the `Hud` scene, which runs on top of the game, with health, portraits and minimap.
10. Load only the sprites the floor needs, during the floor change.

**Done when:** you walk a whole floor, type the seed again and the same one comes out.

### Phase 8. Recruiting and team

**Goal:** the mechanic that makes your game special.

1. When a combat room is cleared, use the ally already rolled for that room.
2. If it appears, roll the rarity and then the Pokémon from the allowed generations. Use the recruiting random channel.
3. Make it enter the scene with a color by rarity. A legendary deserves sound and a pause.
4. Show a card with its stats and types: recruit or let go. If you already own it, say so: you can use it this run, nothing else changes.
5. If the team is full, choose who it replaces.
6. Program leader switching with keys 1 to 6, with a one-second cooldown and a moment of invulnerability.
7. If the leader falls, the next one comes in. If all fall, the run ends.
8. Save each new Pokémon to the collection, which also removes its silhouette in the wiki.

**Key check:** 100,000 rolls show that rarities come out at their percentages.

**Done when:** you switch Pokémon in the middle of a fight because it suits you by type.

### Phase 9. Bosses

**Goal:** an end of floor that is remembered.

1. Boss data: one file per legendary in `content/bosses` and one pattern per type in `content/bossPatterns`, validated with zod.
2. The boss brain in `core/combat/bossBrain.js`: intro, attack, wait, phase change and defeated. Never three times the same attack. Seeded `boss` channel.
3. Health, damage and floor multipliers, separate, in `balance.js`.
4. Pooled floor marks (circle, band, ring, sector, zone) at least 500 ms ahead. The marked area is the damaged area.
5. Boss room: doors close, 2 s intro with the name that any key skips, big health bar with a mark at 50 %.
6. The ten formations and the eighteen type patterns, two phases each.
7. Phase change at 50 %: pause, cleanup, invulnerable, visible change.
8. Victory: slow motion, heal 25 %, guaranteed ally, exit. After floor 5, the win screen.
9. Statuses on bosses: half slow, no stun, no push.
10. Test room: any boss on any floor, start in phase 2, immortal player.
11. Wiki tab "Jefes" with the patterns.

**Key check:** every pattern leaves a safe spot reachable at the slowest speed (checked at startup), and a recruited legendary only has the moves of its types.

**Done when:** you lose to a boss and know exactly why.

### Phase 10. The complete run

**Goal:** a game you start, finish and want to repeat.

1. Chain the five floors with the difficulty table.
2. Create the leader selection screen with your collection. At first only the three starters are there.
3. Save the collection and the run in progress to `localStorage`, with a version number. Save when each room is cleared.
4. Create the end screen: floor reached, defeated, recruited and seed.
5. Add pause, volume and an option to turn off camera shake.
6. Add sounds for shooting, hit, door, recruiting and boss, and one music track per environment.
7. Create the credits screen from `CREDITS.md` and the `credits.txt` files.
8. Balance: play 10 runs, note where you die and touch only `balance.js`.
9. Ask two people to play without explaining anything. Watch and do not help.

**Done when:** someone who is not you finishes a run and starts another.

### Phase 11. Look, menus and stats

**Goal:** a game that looks finished and remembers how you play. Part 11A covers the look, the menus and the stats.

1. Sharp text: the canvas is 480 × 270 times the largest whole number that fits the window. Every camera zooms by that factor, so pixel art stays whole while text renders at full resolution (`game/ui/viewport.js`).
2. Write `game/ui/theme.js` with colors, fonts, sizes, spacing and durations: a dark dungeon lit by warm lanterns. No color or font size outside it, enforced by ESLint.
3. Build the UI kit in `game/ui/kit/`: button, panel, bar, tabs, chip, tooltip, dialog and list, with normal, hover, focus, pressed and disabled states, usable with mouse and keyboard.
4. Loading screen with logo, real progress bar and rotating tips. It shows nothing if loading takes under 300 ms.
5. Main menu over an animated dungeon made from the environment art, with Continue, Play, Wiki, Stats, Settings, Credits and the test room, open to every player.
6. One shared 250 ms scene transition that locks input while it runs.
7. Redesign leader selection, wiki, pause, settings, ally card and end screen with the kit. Same behavior, new look.
8. `core/stats/playerStats.js`: runs, wins, best floor, best time, play time, defeated, recruited, bosses, damage dealt and taken, uses per creature and per type (runs in which it was on the team) and the last 20 runs. Abandoned runs count as played, never as won.
9. Save the stats inside the collection with a new save version and a migration. **Key check:** an old save keeps its whole collection.
10. Stats scene with Summary, Creatures and History tabs, large numbers, simple bars and a message when there are no runs yet.

Rules: text contrast of at least 4.5 to 1, color is never the only signal, no changes to combat, rooms or balance.

**Done when:** a new player reads every screen without squinting and finds their records after a few runs.

### Phase 12. Bigger rooms, ten floors and the capsule machine

**Goal:** a beta that feels finished. Part 12A covers bigger rooms and movement, 12B ten floors and difficulty, 12C coins, the capsule machine and the final polish. The result is Beta 1.0.

#### 12A. Bigger rooms and movement

1. The canvas fills the whole window (`Phaser.Scale.RESIZE`). Each scene's camera zooms its layout (640 × 360 for `Dungeon` and `Hud`, 480 × 270 for menus) by the largest factor that fits, whole or not, and centers it; the strip left over shows the scene's background (`game/ui/viewport.js`). On a touch device the 640 grows up to 756 to match the shape of the phone without its notch.
2. Team column on the left, 56 px wide. The room takes the rest: 35 × 21 tiles of 16 px, centered. The minimap floats over the top right corner of the room only when the room is clear, and fades when a creature is under it.
3. Room structures of 35 × 21 with three-tile doors centered on each side, 10 to 14 spawn points and 6 to 9 empty slots of 3 × 3, 5 × 3 or 5 × 5 tiles (see [How a room is designed](#how-a-room-is-designed)).
4. 12 combat structures plus start, rest and boss.
5. At least 30 obstacle pieces of 3 × 3, 5 × 3 and 5 × 5, tagged cover, block, hazard, breakable or decoration. Mirrored variants count.
6. `core/rooms/assembly.js` fills the slots from the seed, the floor and the room. Early floors get more cover, later floors more hazards and less free space. Obstacles cover 12 % to 22 % of the floor, and a path two tiles wide always joins every door and spawn point: a piece that breaks it is removed. **Key check:** the same seed builds the same room, and no seed breaks the path.
7. Enemies are placed by role: ranged ones far away and near cover, melee ones in the middle, none closer than 7 tiles to the player. They wait a moment before their first attack.
8. Speeds, ranges and projectile travel match the new size: crossing the room takes about 3 s at medium speed.
9. Clean edges: the floor is baked into one texture with rounded corners and soft edges between floor, path and hazards, and a soft shadow under walls and obstacles. Obstacles are drawn by depth, so creatures pass behind tree tops.
10. 1 px outline in a dark tone of the environment around every creature, and positions snapped to the world pixel grid while drawing, so nothing trembles.
11. Movement with a short acceleration and braking, a slight tilt when turning, squash on start and stop, dust in the environment's color and a shadow. Aim stays instant.
12. One effect kit (`game/effects/effectKit.js`) for projectile trails, launch flashes and impacts by type.

Rules: core never imports Phaser or content, a new structure, piece or environment only needs data files, numbers in `balance.js` and colors in `theme.js`. No changes to floors, coins or menus.

**Done when:** rooms feel wide and varied, and moving feels smooth at any speed.

#### 12B. Ten floors and difficulty

1. Ten floors in `src/content/floors/` (see [Difficulty: floors and levels](#difficulty-floors-and-levels)), with cap and budget until phase 14.
2. 3 to 12 enemies per room, 8 alive at most, waves, leftover budget as a reinforced enemy.
3. Combat roles; mixed waves from floor 3.
4. Quiet, normal and intense rooms; never two intense neighbors.
5. A legendary at the end of every floor (guardians on odd floors were removed later); 6. a copy boss on floor 8 and Arceus as the final boss; 7. scatter and cone patterns scaled to the bigger room.
8. Attack cap per floor and 35 % hit cap; 9. recovery; 10. ally luck protection.
11. `FloorIntro` scene between floors: floor number and the whole team with its full stats. It says nothing about the environment or what the floor holds, so it stays a surprise.
12. Save version 3: collection and stats kept; an unfinished five-floor run is recorded as abandoned and explained in the menu.
13. Stats, records, tips and texts for ten floors. **Key check:** same seed, same floors; counts, waves, rhythm and role mixing hold on every floor.

#### 12C. Coins, capsule machine and final polish

1. `core/meta/wallet.js`: coins earned, spent and available, saved with the collection (save version 4).
2. An ally already in the collection drops one coin when it appears, once per room even after reloading (`coinCells` in the run). The coin flies to the counter in the strip below the room. `coinsPerBoss` in `balance.coins`, at 0.
3. `core/meta/capsule.js`: one pull costs one coin and uses the ally roller, with its own seed and a saved pull counter, so reloading cannot change a result. A new creature joins the collection and can lead; a repeat gives nothing back. The coin is charged and saved before the animation.
4. `CapsuleMachine` scene, from the menu: a lantern-lit machine, coin slot, lever, falling capsule, opening and reveal, light and sound by rarity, skippable, with the odds of each rarity. Without coins the lever is disabled and a text explains how to earn them. Stats show coins, pulls and creatures from the machine.
5. Polish: colors, depths and the three durations (120, 250 and 500 ms) live in `theme.js`; ambient loops (lanterns, drift, tips) are the only longer timings. One effect kit for hits, defeats, healing, statuses, doors and rewards, with the same light offset and pixel size. Every creature breathes when idle, braces before attacking, recoils when hit and shrinks away when defeated, whatever its sprite sheet has. Draw order: warnings, projectiles, numbers, health bars, effects, characters, decoration.
6. Settings add reduced effects, larger text and high contrast, applied to every Text of every scene by `viewport.js`.
7. "Beta 1.0" in the main menu.

**Done when:** a friend plays ten floors, spends their coins and reads every screen with the settings they need.

### Phase 13. The capsule machine, redesigned

**Goal:** "El Gachapon de Sableye", an original lantern workshop machine that is fun to use and easy to understand. `wallet.js` and `capsule.js` do not change: price, odds, seeded results and saving stay as they are.

1. Layout on the 480 × 270 view: machine in the center; coins, a three step guide (coin, lever, prize) with the current step marked and the help on the left; the last four prizes or the odds on the right (`Tab` switches); below, one line that says what to do now, the main button and a tip.
2. Machine art as separate pixel art layers (roof, glass back, glass front, face, slot, crank, gears, tray, body), generated by `tools/make-capsule-art.js` from the colors in `theme.js`, light from the upper left, 1 px dark outline, one art pixel per game pixel.
3. Lanterns: one sheet with off, pulsing, lit and open frames, and a separate white light layer tinted by rarity.
4. Workshop background, darker than the machine: stone wall, workbench, hanging tools, warm lamps and floating dust.
5. Idle life: lanterns sway, eyes blink and follow the cursor, light smoke, the slot glows when there are coins.
6. The pull is a state machine in `core/meta/pullFlow.js`: idle, coin, ready, crank, drop, pulse, open, reveal. It waits for the player twice: in idle for the coin and in ready for the lever. The coin is dragged to the slot, clicked or inserted with Enter. The lever is dragged a full turn clockwise, clicked or turned with Enter; it has a ratchet, so letting go keeps the progress, and without a coin it is stuck and says why. Its timings live in `balance.capsule.steps`, the only animation timings outside the three durations of `theme.js`.
7. Rarity shows only at the third pulse. Effects per rarity are data in `balance.capsule.rarityEffects`.
8. Reveal: a silhouette of light, then the creature, name, types, rarity, stats and a "Nueva" tag when it was not in the collection.
9. Skip: one press jumps to the reveal, a second one closes it. A press is handled once and the button stays locked for a moment, so one press never spends two coins.
10. New texts in `text.js`. Percentages come from the chance table, never written by hand; if `coinsPerBoss` is above 0, the texts say bosses give coins too.
11. Help panel "¿Cómo funciona?" with a small drawing per point. It opens by itself on the first visit.
12. Sounds for coin, crank, gears, rolling, pulse and opening, and a short melody per rarity. CC0, listed in `CREDITS.md`.
13. The main menu shows a small machine that lights up when there are coins to spend.
14. Reduced effects: no shaking or flashes, soft fades instead.

Rules: the coin is charged and the result saved when the lever completes its turn or is triggered by click or Enter, before the rest of the animation, so closing or reloading never loses the coin or the creature. Leaving with the coin inserted and the lever not turned costs nothing. The shelf replays the last pulls from the capsule seed instead of saving them. Rarity is always written, never shown by color alone. Everything is released when leaving the scene. No new currencies, prices, multi pulls or real money.

**Done when:** a friend spends a coin without reading anything, understands what happened, and the result survives a reload in the middle of the animation.

### Phase 14. Levels, double bosses and evolution

**Goal:** the team grows during the run, and stones make it evolve.

#### 14A. Levels, balance and double bosses

1. One set of formulas by level for every creature in `core/combat/stats.js` (see [From rating to gameplay](#from-rating-to-gameplay)).
2. Enemies are easier only through behavior: warnings, pauses and a limit of attackers at once.
3. Experience, cap and catching up in `core/run/experience.js` (see [Levels and experience](#levels-and-experience)). **Key check:** a cleared floor gives exactly its share.
4. Room levels, evolved and final forms by level, 5 enemies alive at most.
5. Allies join at the level of their room.
6. Level tag above every creature, "MÁX" in the team panel, experience bars and level-up feedback.
7. A boss on every floor and two at once from floor 5, with the director and the survivor. **Key check:** two bosses never share a type, and none repeats in a run.
8. `npm run balance-table` prints the tables; `npm run simulate` only compares one change with another, because a person dodges far better than the simulator.
9. Save version 5: collection, coins and stats are kept, and an unfinished run from before levels is closed with a message.

**Done when:** a full run feels fair from level 1 to 100 and every defeat has a clear cause.

#### 14B. Stones, evolution and wiki

1. Evolution data in `pokemon.json` and 18 stones in `content/stones` (see [Stones and evolution](#stones-and-evolution)).
2. Stone drops, run bag, bag screen, comparison and confirmation.
3. Skippable evolution animation, saved before it starts. The new form joins the collection.
4. Wiki: evolution line with stones, _Piedras_ tab and stats by level with a slider.
5. Stone icon in the team panel and the ally card.
6. Statistics: highest level, evolutions, stones found and most evolved.

**Done when:** a stone, an evolution and a reload in the middle of the animation all leave the run right.

#### 14C. HUD

1. The 12 px strip above the room holds the leader's moves (mouse button, type color and recharge), the enemies and wave of the room, and the run time. Nothing walks there, so it never hides the fight.
2. The 12 px strip below the room holds the floor, the room name, the cleared rooms, the map, team and bag keys with their labels, the items in the bag and the coins. A count blinks green when it goes up. In boss and guardian fights the health bar takes its place.
3. `M` opens the floor map over the room without pausing: a panel that fits the revealed rooms, with the progress, the legend and how to close it. It stays open between rooms and closes when a boss enters or a new floor starts.
4. The minimap shows every revealed room of the floor in a plate that grows with them, and hides during combat and while the map is open. In both maps a corridor joins two visited rooms, and a gold arrow points from a visited room to each neighbor you have not entered, drawn darker.
5. When a room is clear, each door shows the icon of the room behind it, the same one as the map (`rooms/doorSigns.js`).
6. Stepping on the exit goes down at once, unless an ally or an item is left in the room: then it says so and waits for `E` (`run/exitGate.js`).
7. Notices are drawn by `Hud`, above the map.
8. `core/run/minimap.js` gives each revealed room a state (here, in combat, cleared, unexplored) and its markers (boss, guardian, exit, unused rest, stone, ally to decide, treasure, trade, monster house, altar, dojo, lookout); special rooms show theirs as soon as they are next to a visited one. The minimap, the map and its legend draw them with `ui/mapRoom.js`; an unexplored room with no marker shows a question mark.
9. Resting the mouse on a creature of the team opens a card with attack, health, defense, speed, types and moves. It never opens while a mouse button is down. The arrow beside the column, or `Q`, opens a drawer that compares the whole team without pausing and highlights the best value of each stat; it and the map are never open together.
10. The health bar turns amber at 50 % and red at 25 %, and leaves a light trail when health drops. The leader's blinks when it is red.

#### 14D. Mixed rooms and guardians

1. Defense as a fourth stat, and the 35 % cap only for the player's team.
2. A strength band per floor for enemies and allies.
3. Rooms by biome with at least three types, symmetric obstacles and empty boss rooms.
4. Chained waves, formations and living terrain.
5. Guardian, stone and ally rooms, shown on the map.
6. Double bosses that summon in turns.
7. Run save version 6: collection, coins and stats are kept, and an unfinished run from before is closed with a message. **Key check:** `npm run simulate` before and after. It never dodges and always fights the guardian, so it only serves to compare.

### Phase 15. Accounts

**Goal:** a collection and a run that follow you across devices.

1. Create the Supabase project and run the SQL of [Accounts](#accounts).
2. Configure Google sign-in and the two environment variables, locally and in Vercel.
3. Write `cloud.js` and `sync.js`. **Key check:** merging collections never loses a recruit, and two different runs trigger the question of which to keep.
4. Add the `Account` scene with a Google button and a delete-account button.
5. Save the run right before the sign-in redirect.
6. Add the privacy page.
7. Run the SQL of [Ranking](#ranking) and add the `Ranking` and `Nickname` scenes.

**Done when:** you start on the PC and continue in another browser.

### Phase 16. Launch

**Goal:** your friends playing it for real.

1. Check requests per run against the free plan (one image per Pokémon, cache headers).
2. Send the shareable link to your friends, all the same one.
3. Make sure credits are visible and the fan-project notice is in place.
4. Watch what happens during a week: note crashes, odd balance and what they ask for.

**Done when:** five friends play for a week without serious failures.

### Phase 17. Version 2.0

**Goal:** the same game, with better looks and sound.

1. Repaint the 37 hand-drawn Pokémon from real relatives.
2. Replace the assembled rooms with handmade ones, each biome with its own scenery.
3. Give special rooms and bosses their own places.
4. Paint the attacks of the 18 types.
5. Dress the interface as a lantern-lit dungeon, with its own sounds and a circle of light between rooms.
6. Choose the [music](#music) by place, with several boss themes and one for the end.

**Done when:** a full run looks and sounds like one game, and no rule has changed.

### Phase 18. Version 2.3

**Goal:** Poké Balls instead of lanterns, creatures that stand out on the floor, and legendary items that change how a Pokémon plays.

1. Capsule machine: Poké Balls instead of lanterns (`tools/capsuleArt/ballArt.js`). The ball falls, shakes three times like a capture and may climb one kind on each shake, Poké, Super, Ultra, Lujo, Ente and Master, for common to legendary (`RARITY_BALLS` in `machineGeometry.js`, `ascendingStep` in `pullFlow.js`). The last shake shows the rarity and the ball opens.
2. Rest room: the Santuario de Celebi replaces the Farol Brote (`game/rest/restShrine.js`, `tools/restArt/shrineArt.js`). The three lights and their healing do not change.
3. Between scenes and rooms a Poké Ball closes around the center or the player (`ui/ballIris.js`). The loading screen shakes two balls, and the menu sconces hold a lit ball instead of a flame (`ui/pokeBall.js`, `menu/torch.js`). Dungeon and biome lanterns stay: they light the rooms.
4. Every fighter gets a 1 px outline by side (cream for allies, dark red for enemies, `TEAM_OUTLINES`) and a soft light under its feet (`FOOT_LIGHTS`, `balance.motion.footLight`). Bosses, guardians, dojo masters and Cynthia's team wear a pulsing aura and an outline in the color of their first type (`effects/eliteAura.js`, `balance.motion.eliteAura`).
5. Items: 20 new ones and a full review, see [Held items](#held-items). 13 new legendaries (the three orbs of Sinnoh, Orbe Rojo, Orbe Azul, Punta ADN, Tabla Legendaria, Ala Plateada, Meteorito, Rollo Oscuridad, Máscara Fuego Ascuas, Máscara Cimiento and Gracidea) and 7 others. Espada and Escudo Oxidado are remade with their own mechanics, Flauta Azur and Pila move to epic, and Rocío Bondad favors Psychic and Dragon holders. Rarity odds go to 50, 33, 14 and 3.

**Done when:** no lantern is left outside the rooms, a creature can be told apart from the floor at a glance, and each legendary makes its holder play differently.

### After

In this order, which goes from less to more work:

1. **A daily challenge** with the same seed for everybody.
2. **More dungeons**, each with its own floors and legendaries.

## Skills

The skills live in `.claude/skills/<name>/SKILL.md`, inside the project and in Git. That folder is the only source of truth: this guide describes them and never copies their text. For a short tour, see the [README](../README.md).

| Skill              | When it is used                                    | Example                      |
| ------------------ | -------------------------------------------------- | ---------------------------- |
| `pokemon-data`     | Add, review or refresh Pokémon, stats and sprites  | `/pokemon-data gengar`       |
| `clean-code`       | When writing or reviewing code                     | Automatic                    |
| `phaser-project`   | When touching `src/game`                           | Automatic                    |
| `new-attack`       | Create a move, shape or effect                     | `/new-attack Shadow Ball`    |
| `new-boss`         | Create or tune a boss and its pattern              | `/new-boss Zapdos`           |
| `new-room`         | Create or review room structures and pieces        | `/new-room combat-06`        |
| `new-tileset`      | Paint or change the scenery of a biome            | `/new-tileset swamp`         |
| `supabase-accounts`| Google sign-in, tables, sync and account deletion  | `/supabase-accounts sync`    |
| `explain`          | Understand JS or Phaser code                       | `/explain Dungeon.js`        |
| `close-phase`      | Finish a phase of this guide                       | `/close-phase 3`             |

### Phaser's official skills

Phaser 4 already ships 33 skills inside its own package, in `node_modules/phaser/skills`. They always match the version you have installed, so no generic Phaser skill is needed.

Copy the ones the game uses to `.claude/skills/`: `phaser4-core`, `scenes`, `loading-assets`, `sprites-and-images`, `animations`, `physics-arcade`, `groups-and-containers`, `tilemaps`, `input-keyboard-mouse-touch`, `scale-and-responsive`, `tweens`, `cameras`, `audio-and-sound`, `time-and-timers`, `graphics-and-shapes`, `particles` and `masks-and-stencils`. When you update Phaser, copy them again.

## Working with Claude Code

1. **One phase per conversation.** Start with "Let's do phase 2, read `docs/guide.md`" and ask for a plan before code.
2. **Small steps.** Ask for one numbered item at a time and try it in the browser.
3. **Ask with `/explain`** before accepting something you do not understand.
4. **Close with `/close-phase`** and make the _commit_.
5. **If you correct the same thing twice**, add that rule to the matching skill.

## Sources

- [PokeAPI](https://pokeapi.co): stats, types and legendaries
- [WikiDex](https://www.wikidex.net/wiki/WikiDex:Acerca_de): CC-BY-SA texts; the images have their own license
- [PMD SpriteCollab](https://github.com/PMDCollab/SpriteCollab): sprites and portraits, CC-BY-NC 4.0 license
- [Phaser](https://github.com/phaserjs/phaser): version 4.3.0 and its skills
- [Room generation in The Binding of Isaac](https://boristhebrave.com/2020/09/12/dungeon-generation-in-binding-of-isaac)
- [Supabase](https://supabase.com/docs) and [Vercel](https://vercel.com/docs)
- [Claude Code skills documentation](https://code.claude.com/docs/en/skills)
