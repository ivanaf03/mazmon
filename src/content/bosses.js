import { bossPatternSetSchema, bossSchema } from './bossSchema.js';
import { SEPARATOR, filesIn, validate } from './readFiles.js';
import { TYPE_IDS } from './schemas.js';

const BOSSES_FOLDER = 'bosses/';
const PATTERNS_FOLDER = 'bossPatterns/';
const BOSS_RARITY = 'legendary';
const MISSING_SPRITES = 'missing';

function readValid(files, folder, schema, errors) {
  return filesIn(files, folder).flatMap(([location, data]) => {
    const value = validate(schema, data, location, errors);
    return value ? [{ value, location }] : [];
  });
}

export function readBossPatterns(files, errors) {
  const patternsByType = new Map();
  for (const { value, location } of readValid(
    files,
    PATTERNS_FOLDER,
    bossPatternSetSchema,
    errors,
  )) {
    if (patternsByType.has(value.type)) {
      errors.push(`${location}${SEPARATOR}type: Type ${value.type} already has a boss pattern`);
      continue;
    }
    patternsByType.set(value.type, value);
  }
  const missing = TYPE_IDS.filter((type) => !patternsByType.has(type));
  missing.forEach((type) => errors.push(`${PATTERNS_FOLDER}${type}: Missing boss pattern`));
  return patternsByType;
}

function bossProblem(boss, { pokemonById, floors }) {
  const pokemon = pokemonById.get(boss.pokemonId);
  if (!pokemon) return `pokemonId: No Pokémon with id ${boss.pokemonId}`;
  if (pokemon.rarity !== BOSS_RARITY) return `pokemonId: ${pokemon.name} is not legendary`;
  if (pokemon.spriteStatus === MISSING_SPRITES) return `pokemonId: ${pokemon.name} has no sprites`;
  const floorIds = floors.map((floor) => floor.id);
  const unknownFloor = boss.floors.find((floor) => !floorIds.includes(floor));
  return unknownFloor ? `floors: No floor ${unknownFloor}` : null;
}

function checkBossPools(bosses, floors, errors) {
  for (const floor of floors) {
    const finalBossId = floor.finalBoss?.pokemonId ?? null;
    if (finalBossId !== null && !bosses.some((boss) => boss.pokemonId === finalBossId))
      errors.push(`${BOSSES_FOLDER}: Final boss ${finalBossId} has no boss file`);
    const pool = bosses.filter(
      (boss) => boss.floors.includes(floor.id) && boss.pokemonId !== finalBossId,
    );
    const sharing = new Set(pool.flatMap((boss) => boss.floors));
    if (pool.length < Math.max(1, sharing.size)) {
      errors.push(
        `${BOSSES_FOLDER}: Floor ${floor.id} needs ${sharing.size} bosses, found ${pool.length}`,
      );
    }
  }
}

export function readBosses(files, context, errors) {
  const bossesById = new Map();
  for (const { value, location } of readValid(files, BOSSES_FOLDER, bossSchema, errors)) {
    const problem = bossProblem(value, context);
    if (problem) errors.push(`${location}${SEPARATOR}${problem}`);
    else if (bossesById.has(value.pokemonId))
      errors.push(`${location}${SEPARATOR}pokemonId: Repeated boss`);
    else bossesById.set(value.pokemonId, value);
  }
  checkBossPools([...bossesById.values()], context.floors, errors);
  return bossesById;
}
