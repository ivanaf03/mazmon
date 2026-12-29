import { mkdirSync, writeFileSync } from 'node:fs';
import { pokemonSchema } from '../src/content/schemas.js';
import {
  drawGlitchPortrait,
  drawGlitchSheets,
  glitchAnimations,
} from './sprites/missingno/drawGlitch.js';
import { DIRECTIONS } from './sprites/missingno/glitchShapes.js';
import { packSheets, writePng } from './sprites/packSheet.js';
import { SHEET_FILE, pathsFor, readJson, writeManifest } from './sprites/spriteFiles.js';

const POKEMON_FILE = 'src/content/pokemon.json';
const MISSINGNO_ID = 20000;

const record = readJson(POKEMON_FILE).find(({ id }) => id === MISSINGNO_ID);
const missingno = pokemonSchema.parse(record);
const paths = pathsFor(missingno);
const sheet = packSheets(drawGlitchSheets());

mkdirSync(paths.assetFolder, { recursive: true });
writeFileSync(paths.sheet, sheet.buffer);
writeFileSync(paths.portrait, writePng(drawGlitchPortrait()));
writeManifest(missingno, paths, {
  file: SHEET_FILE,
  layout: { directions: DIRECTIONS.length, animations: glitchAnimations(sheet.offsets) },
});
console.log(`${missingno.name}: ${paths.sheet}`);
