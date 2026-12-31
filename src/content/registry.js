import { attackSchema } from './attackSchema.js';
import { readBossPatterns, readBosses } from './bosses.js';
import { attachEvolutions } from './evolutions.js';
import { REQUIRED_ITEM_IDS, berrySchema, itemSchema } from './itemSchema.js';
import { readLegends } from './legends.js';
import { readMasters } from './masters.js';
import { readPieces } from './pieces.js';
import { readChambers } from './chambers.js';
import { readScenery } from './scenery.js';
import { readEnvironments, readFloors, readRooms } from './places.js';
import { SEPARATOR, addUnique, deepFreeze, readFolder, validate } from './readFiles.js';
import { TYPE_IDS, pokemonSchema, spriteSchema, stoneSchema, typeSchema } from './schemas.js';

const POKEMON_FILE = 'pokemon.json';
const SPRITES_FOLDER = 'sprites/';
const TYPES_FOLDER = 'types/';
const ATTACKS_FOLDER = 'attacks/';
const STONES_FOLDER = 'stones/';
const ITEMS_FOLDER = 'items/';
const BERRIES_FOLDER = 'berries/';
const NAME_LANGUAGE = 'es';
const TYPE_BOOST = 'typePower';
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
  const pokemonById = new Map([...byId].map(([id, entry]) => [id, entry.value]));
  attachEvolutions(pokemonById, ({ id }, problem) =>
    errors.push(`${POKEMON_FILE}${SEPARATOR}id ${id}${SEPARATOR}e: ${problem}`),
  );
  return pokemonById;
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

function readOnePerType(files, { folder, schema, label }, errors) {
  const byType = new Map();
  for (const { value, location } of readFolder(files, folder, schema, errors).values()) {
    if (byType.has(value.type)) {
      errors.push(`${location}${SEPARATOR}type: Type ${value.type} already has ${label}`);
      continue;
    }
    byType.set(value.type, value);
  }
  const missing = TYPE_IDS.filter((type) => !byType.has(type));
  missing.forEach((type) => errors.push(`${folder}${type}: Missing ${label}`));
  return byType;
}

function readItems(files, errors) {
  const itemsById = readFolder(files, ITEMS_FOLDER, itemSchema, errors);
  const missing = REQUIRED_ITEM_IDS.filter((id) => !itemsById.has(id));
  missing.forEach((id) => errors.push(`items${SEPARATOR}${id}: Missing item`));
  return new Map([...itemsById].map(([id, entry]) => [id, entry.value]));
}

function readBerries(files, itemsById, errors) {
  const berries = [...readFolder(files, BERRIES_FOLDER, berrySchema, errors).values()];
  berries
    .filter(({ value }) => itemsById.has(value.id))
    .forEach(({ location }) => errors.push(`${location}${SEPARATOR}id: Repeated id`));
  return berries
    .map(({ value }) => value)
    .sort((first, second) => first.name.localeCompare(second.name, NAME_LANGUAGE));
}

function orderedHeldItems(items) {
  const held = items.filter(({ effects }) => effects !== undefined);
  const boostedType = ({ effects }) => effects.find(({ id }) => id === TYPE_BOOST)?.type;
  const ofType = (type) => held.filter((item) => boostedType(item) === type);
  return [...held.filter((item) => !boostedType(item)), ...TYPE_IDS.flatMap(ofType)];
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
  const poolEnvironments = Object.freeze(environments.filter(({ isExclusive }) => !isExclusive));
  const frozenPieces = deepFreeze(pieces);
  const frozenRooms = deepFreeze(rooms);
  const frozenFloors = deepFreeze(floors);
  const roomsById = new Map(frozenRooms.map((room) => [room.id, room]));
  const roomsByClass = groupBy(frozenRooms, (room) => [room.roomClass]);
  return {
    allEnvironments: () => environments,
    poolEnvironments: () => poolEnvironments,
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
    bossPatternsForType: (type) => lookupOrThrow(patternsByType, type, 'boss patterns for type'),
  };
}

function legendLookups({ legendsById, pokemonById }) {
  const legends = deepFreeze([...legendsById.values()]);
  const legendPokemon = Object.freeze(legends.map(({ pokemonId }) => pokemonById.get(pokemonId)));
  return {
    allLegends: () => legends,
    legendPokemon: () => legendPokemon,
    getLegend: (pokemonId) => lookupOrThrow(legendsById, pokemonId, 'legend for Pokémon'),
  };
}

function masterLookups({ mastersById }) {
  const masters = deepFreeze([...mastersById.values()]);
  return {
    allMasters: () => masters,
    getMaster: (pokemonId) => lookupOrThrow(mastersById, pokemonId, 'dojo master'),
  };
}

function createLookups(content) {
  const { pokemonById, typeChart, attacksByType, stonesByType, itemsById } = content;
  const berries = deepFreeze(content.berries);
  const berriesById = new Map(berries.map((berry) => [berry.id, berry]));
  const holdablesById = new Map([...itemsById, ...berriesById]);
  const all = deepFreeze([...pokemonById.values()]);
  const pool = Object.freeze(all.filter((pokemon) => !pokemon.isExclusive));
  const attacks = deepFreeze([...attacksByType.values()]);
  const stones = deepFreeze(TYPE_IDS.map((type) => stonesByType.get(type)));
  const items = deepFreeze([...itemsById.values()]);
  const heldItems = deepFreeze(orderedHeldItems(items));
  const poolHeldItems = Object.freeze(heldItems.filter(({ isExclusive }) => !isExclusive));
  const byType = groupBy(all, (pokemon) => pokemon.types);
  const byRarity = groupBy(all, (pokemon) => [pokemon.rarity]);

  return Object.freeze({
    typeChart: deepFreeze(typeChart),
    allPokemon: () => all,
    poolPokemon: () => pool,
    getPokemon: (id) => lookupOrThrow(pokemonById, id, 'Pokémon with id'),
    pokemonOfType: (type) => byType.get(type) ?? NO_ENTRIES,
    pokemonOfRarity: (rarity) => byRarity.get(rarity) ?? NO_ENTRIES,
    allAttacks: () => attacks,
    attackForType: (type) => lookupOrThrow(attacksByType, type, 'attack for type'),
    allStones: () => stones,
    stoneForType: (type) => lookupOrThrow(stonesByType, type, 'stone for type'),
    allItems: () => items,
    allHeldItems: () => heldItems,
    poolHeldItems: () => poolHeldItems,
    allBerries: () => berries,
    isBerry: (id) => berriesById.has(id),
    getItem: (id) => lookupOrThrow(holdablesById, id, 'item'),
    ...placeLookups(content),
    ...bossLookups(content),
    ...legendLookups(content),
    ...masterLookups(content),
  });
}

export function buildRegistry(files) {
  const errors = [];
  const pokemonById = readPokemon(files, errors);
  attachSprites(files, pokemonById, errors);
  const typesById = readTypes(files, errors);
  const attacksByType = readOnePerType(
    files,
    { folder: ATTACKS_FOLDER, schema: attackSchema, label: 'an attack' },
    errors,
  );
  const stonesByType = readOnePerType(
    files,
    { folder: STONES_FOLDER, schema: stoneSchema, label: 'a stone' },
    errors,
  );
  const itemsById = readItems(files, errors);
  const berries = readBerries(files, itemsById, errors);
  const environmentsById = readEnvironments(files, typesById, errors);
  const legendsById = readLegends(files, { pokemonById, environmentsById }, errors);
  const mastersById = readMasters(files, pokemonById, errors);
  const sceneryById = readScenery(files, errors);
  const chambers = readChambers(files, { sceneryById, environmentsById }, errors);
  const rooms = [...readRooms(files, errors), ...chambers];
  const pieces = readPieces(files, errors);
  const floors = readFloors(files, environmentsById, errors);
  const patternsByType = readBossPatterns(files, errors);
  const bossesById = readBosses(files, { pokemonById, floors }, errors);
  if (errors.length > 0) {
    throw new Error(`Invalid content (${errors.length} errors):\n${errors.join('\n')}`);
  }
  const typeChart = typeChartOf(typesById);
  return createLookups({
    pokemonById,
    typeChart,
    attacksByType,
    stonesByType,
    itemsById,
    berries,
    environmentsById,
    rooms,
    floors,
    pieces,
    patternsByType,
    bossesById,
    legendsById,
    mastersById,
  });
}

const contentFiles = import.meta.glob(
  [
    './pokemon.json',
    './sprites/*.json',
    './types/*.json',
    './attacks/*.json',
    './masters/*.json',
    './stones/*.json',
    './items/*.json',
    './berries/*.json',
    './environments/*.json',
    './rooms/*.json',
    './chambers/*.json',
    './scenery/*.json',
    './pieces/*.json',
    './floors/*.json',
    './bosses/*.json',
    './bossPatterns/*.json',
    './legends/*.json',
  ],
  { eager: true, import: 'default' },
);

export const pokedex = buildRegistry(contentFiles);
