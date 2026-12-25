import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { balance } from '../src/content/balance.js';
import { RARITIES, SPRITE_STATUSES } from '../src/content/schemas.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const POKEMON_FILE = join(ROOT, 'src/content/pokemon.json');
const BOSSES_FOLDER = join(ROOT, 'src/content/bosses');
const LEGENDARY = RARITIES.indexOf('legendary');
const MISSING_SPRITES = SPRITE_STATUSES.indexOf('missing');
const ID_DIGITS = 4;
const INDENT = 2;

function statSum(record) {
  return record.b.reduce((sum, value) => sum + value, 0);
}

function floorsFor(sum) {
  const tier = balance.boss.floorTiers.find(
    ({ minStatSum, maxStatSum }) => sum >= minStatSum && (maxStatSum === null || sum <= maxStatSum),
  );
  return tier?.floors ?? null;
}

function slugOf(record) {
  return (record.en ?? record.nombre)
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function fileNameOf(record) {
  return `${String(record.id).padStart(ID_DIGITS, '0')}-${slugOf(record)}.json`;
}

const records = JSON.parse(readFileSync(POKEMON_FILE, 'utf8'));
const candidates = records.filter(
  (record) => record.r === LEGENDARY && record.s !== MISSING_SPRITES,
);
mkdirSync(BOSSES_FOLDER, { recursive: true });
let written = 0;
for (const record of candidates) {
  const floors = floorsFor(statSum(record));
  const path = join(BOSSES_FOLDER, fileNameOf(record));
  if (!floors || existsSync(path)) continue;
  writeFileSync(path, `${JSON.stringify({ pokemonId: record.id, floors }, null, INDENT)}\n`);
  written += 1;
}
console.log(`Boss files written: ${written}`);
