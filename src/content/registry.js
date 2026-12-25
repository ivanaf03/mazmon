import { attackSchema } from './attackSchema.js';
import { readBossPatterns, readBosses } from './bosses.js';
import { readPieces } from './pieces.js';
import { readEnvironments, readFloors, readRooms } from './places.js';
import { SEPARATOR, addUnique, deepFreeze, readFolder, validate } from './readFiles.js';
import { TYPE_IDS, pokemonSchema, spriteSchema, typeSchema } from './schemas.js';

const POKEMON_FILE = 'pokemon.json';
const SPRITES_FOLDER = 'sprites/';
const TYPES_FOLDER = 'types/';
const ATTACKS_FOLDER = 'attacks/';
const NO_ENTRIES = Object.freeze([]);

function pokemonLocation(record, index) {
  const entry = Number.isInteger(record?.id) ? `id ${record.id}` : `entry ${index}`;
  return `${POKEMON_FILE}${SEPARATOR}${entry}`;
}

function readPokemon(files, errors) {
  const byId = new Map();
  const records = files[`./${POKEMON_FILE}`];
  if (!records) errors.push(`${POKEMON_FILE}: File not found`);
  (records ?? []).forEach((record, index) => {
    const location = pokemonLocation(record, index);
    const pokemon = validate(pokemonSchema, record, location, errors);
    if (pokemon) addUnique(byId, { value: { ...pokemon, sprite: null }, location }, errors);
  });
  return new Map([...byId].map(([id, entry]) => [id, entry.value]));
}

function attachSprites(files, pokemonById, errors) {
  for (const { value, location } of readFolder(
    files,
    SPRITES_FOLDER,
    spriteSchema,
    errors,
  ).values()) {
    if (!pokemonById.has(value.id)) {
      errors.push(`${location}${SEPARATOR}id: No Pokémon with id ${value.id}`);
      continue;
    }
    pokemonById.get(value.id).sprite = value;
  }
}

function readTypes(files, errors) {
  const typesById = readFolder(files, TYPES_FOLDER, typeSchema, errors);
  const missing = TYPE_IDS.filter((id) => !typesById.has(id));
  missing.forEach((id) => errors.push(`types${SEPARATOR}${id}: Missing type`));
  return typesById;
}

function typeChartOf(typesById) {
  const present = TYPE_IDS.filter((id) => typesById.has(id));
  return Object.fromEntries(present.map((id) => [id, typesById.get(id).value]));
}

function readAttacks(files, errors) {
  const attacksByType = new Map();
  const attacksById = readFolder(files, ATTACKS_FOLDER, attackSchema, errors);
  for (const { value, location } of attacksById.values()) {
    if (attacksByType.has(value.type)) {
      errors.push(`${location}${SEPARATOR}type: Type ${value.type} already has an attack`);
      continue;
    }
    attacksByType.set(value.type, value);
  }
  const missing = TYPE_IDS.filter((type) => !attacksByType.has(type));
  missing.forEach((type) => errors.push(`attacks${SEPARATOR}${type}: Missing attack`));
  return attacksByType;
}

function groupBy(list, keysOf) {
  const groups = new Map();
  for (const item of list) {
    for (const key of keysOf(item)) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
  }
  groups.forEach(Object.freeze);
  return groups;
}

function lookupOrThrow(map, key, label) {
  if (!map.has(key)) throw new Error(`No ${label} ${key}`);
  return map.get(key);
}

function placeLookups({ typeChart, environmentsById, rooms, floors, pieces }) {
  const environments = deepFreeze([...environmentsById.values()]);
  const frozenPieces = deepFreeze(pieces);
  const frozenRooms = deepFreeze(rooms);
  const frozenFloors = deepFreeze(floors);
  const roomsById = new Map(frozenRooms.map((room) => [room.id, room]));
  const roomsByClass = groupBy(frozenRooms, (room) => [room.roomClass]);
  return {
    allEnvironments: () => environments,
    getEnvironment: (id) => lookupOrThrow(environmentsById, id, 'environment'),
    environmentForType: (type) =>
      lookupOrThrow(environmentsById, typeChart[type]?.environment, 'environment for type'),
    allRooms: () => frozenRooms,
    getRoom: (id) => lookupOrThrow(roomsById, id, 'room'),
    roomsOfClass: (roomClass) => roomsByClass.get(roomClass) ?? NO_ENTRIES,
    allFloors: () => frozenFloors,
    allPieces: () => frozenPieces,
  };
}

function bossLookups({ bossesById, patternsByType }) {
  const bosses = deepFreeze([...bossesById.values()]);
  const patterns = deepFreeze([...patternsByType.values()]);
  return {
    allBosses: () => bosses,
    getBoss: (pokemonId) => lookupOrThrow(bossesById, pokemonId, 'boss for Pokémon'),
    bossesOnFloor: (floor) => bosses.filter((boss) => boss.floors.includes(floor)),
    allBossPatterns: () => patterns,
    bossPatternForType: (type) => lookupOrThrow(patternsByType, type, 'boss pattern for type'),
  };
}

function createLookups(content) {
  const { pokemonById, typeChart, attacksByType } = content;
  const all = deepFreeze([...pokemonById.values()]);
  const attacks = deepFreeze([...attacksByType.values()]);
  const byType = groupBy(all, (pokemon) => pokemon.types);
  const byRarity = groupBy(all, (pokemon) => [pokemon.rarity]);

  return Object.freeze({
    typeChart: deepFreeze(typeChart),
    allPokemon: () => all,
    getPokemon: (id) => lookupOrThrow(pokemonById, id, 'Pokémon with id'),
    pokemonOfType: (type) => byType.get(type) ?? NO_ENTRIES,
    pokemonOfRarity: (rarity) => byRarity.get(rarity) ?? NO_ENTRIES,
    allAttacks: () => attacks,
    attackForType: (type) => lookupOrThrow(attacksByType, type, 'attack for type'),
    ...placeLookups(content),
    ...bossLookups(content),
  });
}

export function buildRegistry(files) {
  const errors = [];
  const pokemonById = readPokemon(files, errors);
  attachSprites(files, pokemonById, errors);
  const typesById = readTypes(files, errors);
  const attacksByType = readAttacks(files, errors);
  const environmentsById = readEnvironments(files, typesById, errors);
  const rooms = readRooms(files, errors);
  const pieces = readPieces(files, errors);
  const floors = readFloors(files, environmentsById, errors);
  const patternsByType = readBossPatterns(files, errors);
  const bossesById = readBosses(files, { pokemonById, floorCount: floors.length }, errors);
  if (errors.length > 0) {
    throw new Error(`Invalid content (${errors.length} errors):\n${errors.join('\n')}`);
  }
  const typeChart = typeChartOf(typesById);
  return createLookups({
    pokemonById,
    typeChart,
    attacksByType,
    environmentsById,
    rooms,
    floors,
    pieces,
    patternsByType,
    bossesById,
  });
}

const contentFiles = import.meta.glob(
  [
    './pokemon.json',
    './sprites/*.json',
    './types/*.json',
    './attacks/*.json',
    './environments/*.json',
    './rooms/*.json',
    './pieces/*.json',
    './floors/*.json',
    './bosses/*.json',
    './bossPatterns/*.json',
  ],
  { eager: true, import: 'default' },
);

export const pokedex = buildRegistry(contentFiles);
