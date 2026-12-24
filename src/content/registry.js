import { attackSchema } from './attackSchema.js';
import { TYPE_IDS, pokemonSchema, spriteSchema, typeSchema } from './schemas.js';

const POKEMON_FILE = 'pokemon.json';
const SPRITES_FOLDER = 'sprites/';
const TYPES_FOLDER = 'types/';
const ATTACKS_FOLDER = 'attacks/';
const SEPARATOR = ' › ';
const NO_ENTRIES = Object.freeze([]);

function fileLabel(path) {
  return path.replace(/^\.\//, '');
}

function filesIn(files, folder) {
  return Object.entries(files)
    .map(([path, data]) => [fileLabel(path), data])
    .filter(([label]) => label.startsWith(folder));
}

function deepFreeze(value) {
  if (value === null || typeof value !== 'object') return value;
  Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

function validate(schema, data, location, errors) {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  for (const issue of result.error.issues) {
    errors.push(`${location}${SEPARATOR}${issue.path.join('.')}: ${issue.message}`);
  }
  return null;
}

function addUnique(byId, entry, errors) {
  if (byId.has(entry.value.id)) {
    errors.push(`${entry.location}${SEPARATOR}id: Repeated id`);
    return;
  }
  byId.set(entry.value.id, entry);
}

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

function readFolder(files, folder, schema, errors) {
  const byId = new Map();
  for (const [location, data] of filesIn(files, folder)) {
    const value = validate(schema, data, location, errors);
    if (value) addUnique(byId, { value, location }, errors);
  }
  return byId;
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

function readTypeChart(files, errors) {
  const typesById = readFolder(files, TYPES_FOLDER, typeSchema, errors);
  const missing = TYPE_IDS.filter((id) => !typesById.has(id));
  missing.forEach((id) => errors.push(`types${SEPARATOR}${id}: Missing type`));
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

function createLookups({ pokemonById, typeChart, attacksByType }) {
  const all = deepFreeze([...pokemonById.values()]);
  const attacks = deepFreeze([...attacksByType.values()]);
  const byType = groupBy(all, (pokemon) => pokemon.types);
  const byRarity = groupBy(all, (pokemon) => [pokemon.rarity]);

  return Object.freeze({
    typeChart: deepFreeze(typeChart),
    allPokemon: () => all,
    getPokemon(id) {
      if (!pokemonById.has(id)) throw new Error(`No Pokémon with id ${id}`);
      return pokemonById.get(id);
    },
    pokemonOfType: (type) => byType.get(type) ?? NO_ENTRIES,
    pokemonOfRarity: (rarity) => byRarity.get(rarity) ?? NO_ENTRIES,
    allAttacks: () => attacks,
    attackForType(type) {
      if (!attacksByType.has(type)) throw new Error(`No attack for type ${type}`);
      return attacksByType.get(type);
    },
  });
}

export function buildRegistry(files) {
  const errors = [];
  const pokemonById = readPokemon(files, errors);
  attachSprites(files, pokemonById, errors);
  const typeChart = readTypeChart(files, errors);
  const attacksByType = readAttacks(files, errors);
  if (errors.length > 0) {
    throw new Error(`Invalid content (${errors.length} errors):\n${errors.join('\n')}`);
  }
  return createLookups({ pokemonById, typeChart, attacksByType });
}

const contentFiles = import.meta.glob(
  ['./pokemon.json', './sprites/*.json', './types/*.json', './attacks/*.json'],
  { eager: true, import: 'default' },
);

export const pokedex = buildRegistry(contentFiles);
