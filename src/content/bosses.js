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

function hasExclusiveBoss(bosses, floor) {
  return bosses.some(({ floors }) => floors.length === 1 && floors[0] === floor.id);
}

function sharedSeatsOf(floor, bosses) {
  const fixed = (hasExclusiveBoss(bosses, floor) ? 1 : 0) + (floor.finalBoss ? 1 : 0);
  return Math.max(0, floor.boss.count - fixed);
}

function checkBossPools(bosses, floors, errors) {
  for (const { finalBoss } of floors) {
    if (finalBoss && !bosses.some((boss) => boss.pokemonId === finalBoss.pokemonId))
      errors.push(`${BOSSES_FOLDER}: Final boss ${finalBoss.pokemonId} has no boss file`);
  }
  const seats = floors.reduce((sum, floor) => sum + sharedSeatsOf(floor, bosses), 0);
  const shared = bosses.filter((boss) => boss.floors.length > 1).length;
  if (shared < seats)
    errors.push(`${BOSSES_FOLDER}: The floors need ${seats} shared bosses, found ${shared}`);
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
