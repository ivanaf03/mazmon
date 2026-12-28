import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { balance } from '../src/content/balance.js';
import { pokemonSchema } from '../src/content/schemas.js';
import { ACTION_SOURCES } from './sprites/animData.js';
import { drawCaps } from './sprites/ashCap/drawCap.js';
import { download } from './sprites/download.js';
import { readPng, writePng } from './sprites/packSheet.js';
import {
  SHEET_FILE,
  ensurePortrait,
  pathsFor,
  readJson,
  writeManifest,
} from './sprites/spriteFiles.js';

const POKEMON_FILE = 'src/content/pokemon.json';
const CREDITS_FILE = 'credits.txt';
const PIKACHU_ID = 25;

function findPokemon(id) {
  return pokemonSchema.parse(readJson(POKEMON_FILE).find((record) => record.id === id));
}

async function readOffsets(sourceFolder, action) {
  const [name] = ACTION_SOURCES[action];
  const buffer = await download(`sprite/${sourceFolder}/${name}-Offsets.png`);
  if (!buffer) throw new Error(`${name}-Offsets.png not found`);
  return readPng(buffer);
}

const pikachu = pathsFor(findPokemon(PIKACHU_ID));
const ashPikachu = findPokemon(balance.recruit.elderId);
const paths = pathsFor(ashPikachu);
const { directions, animations } = readJson(pikachu.manifest);
const sheet = readPng(readFileSync(pikachu.sheet));

for (const [action, animation] of Object.entries(animations)) {
  const offsets = await readOffsets(pikachu.sourceFolder, action);
  drawCaps(sheet, { action, animation, offsets });
}

mkdirSync(paths.assetFolder, { recursive: true });
writeFileSync(paths.sheet, writePng(sheet));
copyFileSync(join(pikachu.assetFolder, CREDITS_FILE), join(paths.assetFolder, CREDITS_FILE));
if (!(await ensurePortrait(paths))) throw new Error('Portrait not found');
writeManifest(ashPikachu, paths, { file: SHEET_FILE, layout: { directions, animations } });
console.log(`${ashPikachu.name}: ${paths.sheet}`);
