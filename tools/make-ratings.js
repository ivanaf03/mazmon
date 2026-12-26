import { readFileSync, writeFileSync } from 'node:fs';
import { ratingLimits, ratingsOf } from './pokemon/ratings.js';

const POKEMON_FILE = new URL('../src/content/pokemon.json', import.meta.url);
const RATINGS_LINE = /("b": \[([\d, ]+)\],\s+"n": )\[[\d, ]+\]/g;

const source = readFileSync(POKEMON_FILE, 'utf8');
let written = 0;
const updated = source.replace(RATINGS_LINE, (match, prefix, base) => {
  written += 1;
  return `${prefix}[${ratingsOf(base.split(',').map(Number), ratingLimits).join(', ')}]`;
});
const expected = JSON.parse(source).length;
if (written !== expected) throw new Error(`Ratings written for ${written} of ${expected} Pokémon`);
writeFileSync(POKEMON_FILE, updated);
console.log(`Ratings written: ${written}`);
