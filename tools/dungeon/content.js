import { readFileSync, readdirSync } from 'node:fs';
import { attackSchema } from '../../src/content/attackSchema.js';
import { balance } from '../../src/content/balance.js';
import { bossPatternSetSchema, bossSchema } from '../../src/content/bossSchema.js';
import { attachEvolutions } from '../../src/content/evolutions.js';
import { roomLayout } from '../../src/content/roomLayout.js';
import { roomPropertiesOf } from '../../src/content/roomSchema.js';
import { environmentSchema, floorSchema, pokemonSchema } from '../../src/content/schemas.js';
import { combatRoleOf } from '../../src/core/combat/roles.js';
import { combatTemplates } from '../../src/core/dungeon/templates.js';

const CONTENT_FOLDER = new URL('../../src/content/', import.meta.url);

function readJson(relativePath) {
  return JSON.parse(readFileSync(new URL(relativePath, CONTENT_FOLDER), 'utf8'));
}

function readFolder(folder) {
  return readdirSync(new URL(folder, CONTENT_FOLDER))
    .filter((file) => file.endsWith('.json'))
    .map((file) => ({ id: file.replace('.json', ''), data: readJson(`${folder}${file}`) }));
}

export function loadAttacks() {
  return readFolder('attacks/').map(({ id, data }) => {
    const result = attackSchema.safeParse(data);
    if (!result.success) throw new Error(`attacks/${id}.json: ${result.error.message}`);
    return result.data;
  });
}

export function loadBossPatterns() {
  return readFolder('bossPatterns/').map(({ data }) => bossPatternSetSchema.parse(data));
}

export function loadTypeChart() {
  return Object.fromEntries(readFolder('types/').map(({ id, data }) => [id, data]));
}

function readRooms() {
  return readFolder('rooms/').map(({ id, data }) => ({ id, ...roomPropertiesOf(data), map: data }));
}

function roleLookup(attacks) {
  const attackByType = new Map(attacks.map((attack) => [attack.type, attack]));
  const rules = {
    meleeRange: balance.enemy.meleeRange,
    supportEffects: balance.enemy.supportEffects,
  };
  return (pokemon) => combatRoleOf(pokemon, attackByType.get(pokemon.types[0]), rules);
}

export function loadDungeonContent() {
  const pokemon = readJson('pokemon.json').map((record) => pokemonSchema.parse(record));
  const pokemonById = new Map(pokemon.map((entry) => [entry.id, entry]));
  attachEvolutions(pokemonById, ({ id }, problem) => {
    throw new Error(`pokemon.json, id ${id}: ${problem}`);
  });
  const floors = readFolder('floors/')
    .map(({ data }) => floorSchema.parse(data))
    .sort((first, second) => first.id - second.id);
  const bosses = readFolder('bosses/').map(({ data }) => bossSchema.parse(data));
  return {
    pokemon,
    pool: pokemon.filter(({ isExclusive }) => !isExclusive),
    legends: pokemon.filter(({ isExclusive }) => isExclusive),
    floors,
    bosses,
    rules: balance.dungeon,
    experience: balance.experience,
    allies: balance.recruit,
    rewards: balance.rewards,
    environments: readFolder('environments/')
      .map(({ data }) => environmentSchema.parse(data))
      .filter(({ isExclusive }) => !isExclusive),
    templates: combatTemplates(readRooms(), roomLayout),
    pokemonOf: (id) => pokemonById.get(id),
    roleOf: roleLookup(loadAttacks()),
  };
}
