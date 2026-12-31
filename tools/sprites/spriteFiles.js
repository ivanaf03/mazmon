import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { completeSheet, missingActions } from './completeSheet.js';
import { downloadTo } from './download.js';
import { headOffsetOf } from './headOffset.js';

export const MANIFEST_FOLDER = 'src/content/sprites';
export const SHEET_FILE = 'sheet.png';
export const DRAWN_FILE = 'drawn.png';
export const TOKEN_FILE = 'token.png';
const ASSET_FOLDER = 'public/assets/pokemon';
const PORTRAIT_FILE = 'portrait.png';
const ALTERNATE_FORM_FOLDERS = { 668: '0668/0000/0000/0002' };
const VERSION_LENGTH = 10;

export function padNumber(id) {
  return String(id).padStart(4, '0');
}

export function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function pathsFor(pokemon) {
  const number = padNumber(pokemon.id);
  const assetFolder = join(ASSET_FOLDER, number);
  return {
    number,
    sourceFolder: pokemon.spriteFolder ?? ALTERNATE_FORM_FOLDERS[pokemon.id] ?? number,
    assetFolder,
    sheet: join(assetFolder, SHEET_FILE),
    drawn: join(assetFolder, DRAWN_FILE),
    token: join(assetFolder, TOKEN_FILE),
    portrait: join(assetFolder, PORTRAIT_FILE),
    manifest: join(MANIFEST_FOLDER, `${number}.json`),
  };
}

function versionedImage(number, file, sheet) {
  const version = createHash('sha256').update(sheet).digest('hex').slice(0, VERSION_LENGTH);
  return `assets/pokemon/${number}/${file}?v=${version}`;
}

export function writeManifest(pokemon, paths, sprite) {
  const sheet = readFileSync(join(paths.assetFolder, sprite.file));
  const image = versionedImage(paths.number, sprite.file, sheet);
  const headOffset = headOffsetOf(sheet, sprite.layout.animations);
  const manifest = { id: pokemon.id, image, headOffset, ...sprite.layout };
  writeFileSync(paths.manifest, `${JSON.stringify(manifest)}\n`);
}

export async function ensurePortrait({ sourceFolder, number, assetFolder, portrait }) {
  if (existsSync(portrait)) return true;
  for (const folder of new Set([sourceFolder, number])) {
    if (!(await downloadTo(`portrait/${folder}/Normal.png`, portrait))) continue;
    await downloadTo(`portrait/${folder}/credits.txt`, join(assetFolder, 'portrait-credits.txt'));
    return true;
  }
  return false;
}

export function completeSavedSheet(pokemon, paths, file = SHEET_FILE) {
  const sheet = join(paths.assetFolder, file);
  const { directions, animations } = readJson(paths.manifest);
  const missing = missingActions(animations);
  if (missing.length === 0) return '';
  const completed = completeSheet(readFileSync(sheet), animations);
  writeFileSync(sheet, completed.buffer);
  const layout = { directions, animations: completed.animations };
  writeManifest(pokemon, paths, { file, layout });
  return `, derived from idle (${missing.join(', ')})`;
}
