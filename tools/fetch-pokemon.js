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
import { drawSheets } from './sprites/drawn/drawSheets.js';
import { modelFor } from './sprites/drawn/models/index.js';
import { packSheets, readPng } from './sprites/packSheet.js';
import { repaintFor } from './sprites/repaint/models/index.js';
import { repaintSheet } from './sprites/repaint/repaintSheet.js';
import { buildTokenSheet, tokenAnimations } from './sprites/portraitToken.js';
import {
  DRAWN_FILE,
  MANIFEST_FOLDER,
  SHEET_FILE,
  TOKEN_FILE,
  completeSavedSheet,
  ensurePortrait,
  padNumber,
  pathsFor,
  readJson,
  writeManifest,
} from './sprites/spriteFiles.js';

const POKEMON_FILE = 'src/content/pokemon.json';
const TYPES_FOLDER = 'src/content/types';
const CREDITS_FILE = 'public/assets/CREDITS.md';
const SHEET_DIRECTIONS = 8;
const TOKEN_DIRECTIONS = 1;
const MAX_TEXTURE_SIZE = 4096;

function expandArgument(argument) {
  const [first, last = first] = argument.split('-').map(Number);
  return Array.from({ length: last - first + 1 }, (unused, index) => first + index);
}

function selectPokemon(pokemonList, args) {
  if (args.length === 0) return pokemonList;
  const wanted = new Set(args.flatMap(expandArgument));
  return pokemonList.filter((pokemon) => wanted.has(pokemon.id));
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
  rmSync(paths.drawn, { force: true });
  await downloadTo(
    `sprite/${paths.sourceFolder}/credits.txt`,
    join(paths.assetFolder, 'credits.txt'),
  );
  await ensurePortrait(paths);
  const layout = {
    directions: SHEET_DIRECTIONS,
    animations: sheetAnimations(actions, sheet.offsets),
  };
  writeManifest(pokemon, paths, { file: SHEET_FILE, layout });
  const derived = completeSavedSheet(pokemon, paths);
  return `downloaded (${Object.keys(actions).join(', ')})${derived}${sizeWarning(sheet)}`;
}

async function saveDrawn(pokemon, paths, { model, reason }) {
  mkdirSync(paths.assetFolder, { recursive: true });
  await ensurePortrait(paths);
  const { actions, images } = drawSheets(model);
  const sheet = packSheets(images);
  writeFileSync(paths.drawn, sheet.buffer);
  rmSync(paths.token, { force: true });
  const layout = {
    directions: SHEET_DIRECTIONS,
    animations: sheetAnimations(actions, sheet.offsets),
  };
  writeManifest(pokemon, paths, { file: DRAWN_FILE, layout });
  return `drawn from its model (${reason})${sizeWarning(sheet)}`;
}

async function repaintActions({ actions, images }, { model, sourceFolder }) {
  const repainted = new Map();
  for (const anim of new Map(Object.values(actions).map((each) => [each.name, each])).values()) {
    const offsets = await download(`sprite/${sourceFolder}/${anim.name}-Offsets.png`);
    if (!offsets) throw new Error(`${anim.name}-Offsets.png not found`);
    const source = { image: images.get(anim.name), offsets: readPng(offsets), anim };
    repainted.set(anim.name, repaintSheet(source, model));
  }
  return {
    images: new Map([...repainted].map(([name, { image }]) => [name, image])),
    actions: Object.fromEntries(
      Object.entries(actions).map(([action, { name }]) => [action, repainted.get(name).anim]),
    ),
  };
}

async function saveRepainted(pokemon, paths, { model, reason }) {
  const sourceFolder = padNumber(model.baseId);
  const usable = await readUsableActions(sourceFolder);
  if (!usable.actions) throw new Error(`base ${sourceFolder}: ${usable.reason}`);
  const { actions, images } = await repaintActions(usable, { model, sourceFolder });
  const sheet = packSheets(images);
  mkdirSync(paths.assetFolder, { recursive: true });
  await ensurePortrait(paths);
  writeFileSync(paths.drawn, sheet.buffer);
  await downloadTo(`sprite/${sourceFolder}/credits.txt`, join(paths.assetFolder, 'credits.txt'));
  const layout = {
    directions: SHEET_DIRECTIONS,
    animations: sheetAnimations(actions, sheet.offsets),
  };
  writeManifest(pokemon, paths, { file: DRAWN_FILE, layout });
  const derived = completeSavedSheet(pokemon, paths, DRAWN_FILE);
  return `repainted from ${sourceFolder} (${reason})${derived}${sizeWarning(sheet)}`;
}

async function saveToken(pokemon, paths, reason) {
  if (existsSync(paths.manifest) && existsSync(paths.token)) return `token kept (${reason})`;
  mkdirSync(paths.assetFolder, { recursive: true });
  if (!(await ensurePortrait(paths))) return `not usable: ${reason}, no portrait`;
  const ringColor = readJson(join(TYPES_FOLDER, `${pokemon.types[0]}.json`)).color;
  const portrait = readFileSync(paths.portrait);
  writeFileSync(paths.token, buildTokenSheet(portrait, ringColor));
  const layout = { directions: TOKEN_DIRECTIONS, animations: tokenAnimations() };
  writeManifest(pokemon, paths, { file: TOKEN_FILE, layout });
  return `token from portrait (${reason})`;
}

async function fetchPokemon(pokemon) {
  const paths = pathsFor(pokemon);
  if (existsSync(paths.manifest) && existsSync(paths.sheet)) {
    await ensurePortrait(paths);
    return `already downloaded${completeSavedSheet(pokemon, paths)}`;
  }
  const usable = await readUsableActions(paths.sourceFolder);
  if (usable.actions) return saveSheet(pokemon, paths, usable);
  const repaint = repaintFor(pokemon.id);
  if (repaint) return saveRepainted(pokemon, paths, { model: repaint, reason: usable.reason });
  const model = modelFor(pokemon.id);
  if (model) return saveDrawn(pokemon, paths, { model, reason: usable.reason });
  return saveToken(pokemon, paths, usable.reason);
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
