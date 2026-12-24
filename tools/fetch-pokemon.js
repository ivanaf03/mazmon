import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pokemonSchema } from '../src/content/schemas.js';
import { isUsable, parseAnimData, pickActions } from './sprites/animData.js';
import {
  parseCreditNames,
  readCreditEntry,
  renderSpriteCredits,
  replaceSpriteCredits,
} from './sprites/credits.js';
import { download, downloadText, downloadTo } from './sprites/download.js';
import { packSheets, readPng } from './sprites/packSheet.js';
import { buildTokenSheet, tokenAnimations } from './sprites/portraitToken.js';

const POKEMON_FILE = 'src/content/pokemon.json';
const TYPES_FOLDER = 'src/content/types';
const MANIFEST_FOLDER = 'src/content/sprites';
const ASSET_FOLDER = 'public/assets/pokemon';
const CREDITS_FILE = 'public/assets/CREDITS.md';
const SHEET_FILE = 'sheet.png';
const TOKEN_FILE = 'token.png';
const PORTRAIT_FILE = 'portrait.png';
const SHEET_DIRECTIONS = 8;
const TOKEN_DIRECTIONS = 1;
const MAX_TEXTURE_SIZE = 4096;
const ALTERNATE_FORM_FOLDERS = { 668: '0668/0000/0000/0002' };

function padNumber(id) {
  return String(id).padStart(4, '0');
}

function expandArgument(argument) {
  const [first, last = first] = argument.split('-').map(Number);
  return Array.from({ length: last - first + 1 }, (unused, index) => first + index);
}

function selectPokemon(pokemonList, args) {
  if (args.length === 0) return pokemonList;
  const wanted = new Set(args.flatMap(expandArgument));
  return pokemonList.filter((pokemon) => wanted.has(pokemon.id));
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function pathsFor(pokemon) {
  const number = padNumber(pokemon.id);
  const assetFolder = join(ASSET_FOLDER, number);
  return {
    number,
    sourceFolder: pokemon.spriteFolder ?? ALTERNATE_FORM_FOLDERS[pokemon.id] ?? number,
    assetFolder,
    sheet: join(assetFolder, SHEET_FILE),
    token: join(assetFolder, TOKEN_FILE),
    manifest: join(MANIFEST_FOLDER, `${number}.json`),
  };
}

function writeManifest(pokemon, paths, sprite) {
  const image = `assets/pokemon/${paths.number}/${sprite.file}`;
  const manifest = { id: pokemon.id, image, ...sprite.layout };
  writeFileSync(paths.manifest, `${JSON.stringify(manifest)}\n`);
}

async function downloadSheets(sourceFolder, actions) {
  const names = [...new Set(Object.values(actions).map((anim) => anim.name))];
  const images = new Map();
  for (const name of names) {
    const buffer = await download(`sprite/${sourceFolder}/${name}-Anim.png`);
    if (buffer) images.set(name, readPng(buffer));
  }
  return images;
}

function hasExpectedSize(image, anim) {
  const width = anim.frameWidth * anim.durations.length;
  return image?.width === width && image.height === anim.frameHeight * SHEET_DIRECTIONS;
}

function keepValidActions(actions, images) {
  const valid = Object.entries(actions).filter(([, anim]) =>
    hasExpectedSize(images.get(anim.name), anim),
  );
  return Object.fromEntries(valid);
}

function usedImages(actions, images) {
  const names = new Set(Object.values(actions).map((anim) => anim.name));
  return new Map([...images].filter(([name]) => names.has(name)));
}

function sheetAnimations(actions, offsets) {
  const animations = Object.entries(actions).map(([action, anim]) => {
    const { x, y } = offsets.get(anim.name);
    const { frameWidth, frameHeight, durations } = anim;
    return [action, { x, y, frameWidth, frameHeight, durations }];
  });
  return Object.fromEntries(animations);
}

async function downloadPortrait({ sourceFolder, number, assetFolder }) {
  for (const folder of new Set([sourceFolder, number])) {
    if (!(await downloadTo(`portrait/${folder}/Normal.png`, join(assetFolder, PORTRAIT_FILE)))) {
      continue;
    }
    await downloadTo(`portrait/${folder}/credits.txt`, join(assetFolder, 'portrait-credits.txt'));
    return true;
  }
  return false;
}

async function readUsableActions(sourceFolder) {
  const xml = await downloadText(`sprite/${sourceFolder}/AnimData.xml`);
  if (!xml) return { reason: 'no AnimData.xml' };
  const picked = pickActions(parseAnimData(xml));
  if (!isUsable(picked)) return { reason: `only ${Object.keys(picked).join(', ') || 'nothing'}` };
  const images = await downloadSheets(sourceFolder, picked);
  const actions = keepValidActions(picked, images);
  if (!isUsable(actions)) return { reason: 'sheets missing or with unexpected size' };
  return { actions, images: usedImages(actions, images) };
}

function sizeWarning(sheet) {
  if (sheet.width <= MAX_TEXTURE_SIZE && sheet.height <= MAX_TEXTURE_SIZE) return '';
  return ` [sheet ${sheet.width}x${sheet.height} exceeds ${MAX_TEXTURE_SIZE}]`;
}

async function saveSheet(pokemon, paths, { actions, images }) {
  const sheet = packSheets(images);
  mkdirSync(paths.assetFolder, { recursive: true });
  writeFileSync(paths.sheet, sheet.buffer);
  rmSync(paths.token, { force: true });
  await downloadTo(
    `sprite/${paths.sourceFolder}/credits.txt`,
    join(paths.assetFolder, 'credits.txt'),
  );
  await downloadPortrait(paths);
  const layout = {
    directions: SHEET_DIRECTIONS,
    animations: sheetAnimations(actions, sheet.offsets),
  };
  writeManifest(pokemon, paths, { file: SHEET_FILE, layout });
  return `downloaded (${Object.keys(actions).join(', ')})${sizeWarning(sheet)}`;
}

async function saveToken(pokemon, paths, reason) {
  if (existsSync(paths.manifest) && existsSync(paths.token)) return `token kept (${reason})`;
  mkdirSync(paths.assetFolder, { recursive: true });
  if (!(await downloadPortrait(paths))) return `not usable: ${reason}, no portrait`;
  const ringColor = readJson(join(TYPES_FOLDER, `${pokemon.types[0]}.json`)).color;
  const portrait = readFileSync(join(paths.assetFolder, PORTRAIT_FILE));
  writeFileSync(paths.token, buildTokenSheet(portrait, ringColor));
  const layout = { directions: TOKEN_DIRECTIONS, animations: tokenAnimations() };
  writeManifest(pokemon, paths, { file: TOKEN_FILE, layout });
  return `token from portrait (${reason})`;
}

async function fetchPokemon(pokemon) {
  const paths = pathsFor(pokemon);
  if (existsSync(paths.manifest) && existsSync(paths.sheet)) return 'already downloaded';
  const usable = await readUsableActions(paths.sourceFolder);
  if (!usable.actions) return saveToken(pokemon, paths, usable.reason);
  return saveSheet(pokemon, paths, usable);
}

function creditEntries(pokemonList) {
  const downloaded = new Set(readdirSync(MANIFEST_FOLDER).map((file) => Number.parseInt(file, 10)));
  return pokemonList
    .filter((pokemon) => downloaded.has(pokemon.id))
    .map((pokemon) => readCreditEntry({ ...pathsFor(pokemon), name: pokemon.name }));
}

async function updateCredits(pokemonList) {
  const names = parseCreditNames((await downloadText('credit_names.txt')) ?? '');
  const section = renderSpriteCredits(creditEntries(pokemonList), names);
  const document = existsSync(CREDITS_FILE) ? readFileSync(CREDITS_FILE, 'utf8') : '';
  writeFileSync(CREDITS_FILE, replaceSpriteCredits(document, section));
}

async function main() {
  mkdirSync(MANIFEST_FOLDER, { recursive: true });
  const pokemonList = readJson(POKEMON_FILE).map((record) => pokemonSchema.parse(record));
  for (const pokemon of selectPokemon(pokemonList, process.argv.slice(2))) {
    const outcome = await fetchPokemon(pokemon).catch((error) => `failed: ${error.message}`);
    console.log(`${padNumber(pokemon.id)} ${pokemon.name}: ${outcome}`);
  }
  await updateCredits(pokemonList);
}

await main();
