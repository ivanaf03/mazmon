import { readFileSync, writeFileSync } from 'node:fs';

const POKEMON_FILE = 'src/content/pokemon.json';
const SPECIES_URL =
  'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species.csv';
const LINE_WIDTH = 100;

async function readParents() {
  const response = await fetch(SPECIES_URL);
  if (!response.ok) throw new Error(`pokemon_species.csv: HTTP ${response.status}`);
  const [header, ...rows] = (await response.text()).trim().split(/\r?\n/);
  const columns = header.split(',');
  const idColumn = columns.indexOf('id');
  const parentColumn = columns.indexOf('evolves_from_species_id');
  return rows
    .map((row) => row.split(','))
    .filter((cells) => cells[parentColumn])
    .map((cells) => ({ id: Number(cells[idColumn]), parent: Number(cells[parentColumn]) }));
}

function inline(value) {
  if (!Array.isArray(value)) return JSON.stringify(value);
  return `[${value.map(inline).join(', ')}]`;
}

function renderField([key, value]) {
  const line = `    ${JSON.stringify(key)}: ${inline(value)}`;
  if (line.length < LINE_WIDTH) return line;
  const items = value.map((item) => `      ${inline(item)}`).join(',\n');
  return `    ${JSON.stringify(key)}: [\n${items}\n    ]`;
}

function renderRecord(record) {
  return `  {\n${Object.entries(record).map(renderField).join(',\n')}\n  }`;
}

const records = JSON.parse(readFileSync(POKEMON_FILE, 'utf8'));
const knownIds = new Set(records.map((record) => record.id));
const parents = (await readParents()).filter(({ id }) => knownIds.has(id));
const updated = records.map((current) => {
  const record = { ...current };
  delete record.e;
  const targets = parents.filter(({ parent }) => parent === record.id);
  if (targets.length === 0) return record;
  return { ...record, e: targets.map(({ id }) => [id, record.t]) };
});
writeFileSync(POKEMON_FILE, `[\n${updated.map(renderRecord).join(',\n')}\n]\n`);
const evolving = updated.filter((record) => record.e).length;
console.log(`Pokémon that evolve: ${evolving} of ${records.length}`);
