import { readFileSync, readdirSync } from 'node:fs';
import { attackSchema } from '../../src/content/attackSchema.js';
import { balance } from '../../src/content/balance.js';
import { bossSchema } from '../../src/content/bossSchema.js';
import { roomLayout } from '../../src/content/roomLayout.js';
import { roomPropertiesOf } from '../../src/content/roomSchema.js';
import { floorSchema, pokemonSchema } from '../../src/content/schemas.js';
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

export function loadTypeChart() {
  return Object.fromEntries(readFolder('types/').map(({ id, data }) => [id, data]));
}

function readRooms() {
  return readFolder('rooms/').map(({ id, data }) => ({ id, ...roomPropertiesOf(data), map: data }));
}

export function loadDungeonContent() {
  const pool = readJson('pokemon.json').map((record) => pokemonSchema.parse(record));
  const levels = readFolder('floors/')
    .map(({ data }) => floorSchema.parse(data))
    .sort((first, second) => first.id - second.id);
  const bosses = readFolder('bosses/').map(({ data }) => bossSchema.parse(data));
  return {
    pool,
    levels,
    bosses,
    rules: balance.dungeon,
    allies: balance.recruit,
    templates: combatTemplates(readRooms(), roomLayout),
  };
}
