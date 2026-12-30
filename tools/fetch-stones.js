import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { shrinkSprite } from './sprites/shrinkSprite.js';

const CONTENT_FOLDER = 'src/content';
const ITEM_FOLDERS = ['stones', 'items'];
const ASSETS_FOLDER = 'public/assets';
const ITEM_SPRITES_URL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/';

async function fetchSprite({ id, image }) {
  const response = await fetch(`${ITEM_SPRITES_URL}${id}.png`);
  if (!response.ok) throw new Error(`${id}: HTTP ${response.status}`);
  const sprite = shrinkSprite(Buffer.from(await response.arrayBuffer()));
  writeFileSync(join(ASSETS_FOLDER, image), sprite);
}

function readItems(folder) {
  const path = join(CONTENT_FOLDER, folder);
  return readdirSync(path).map((file) => JSON.parse(readFileSync(join(path, file), 'utf8')));
}

ITEM_FOLDERS.forEach((folder) => mkdirSync(join(ASSETS_FOLDER, folder), { recursive: true }));
const items = ITEM_FOLDERS.flatMap(readItems).filter(({ isExclusive }) => !isExclusive);
await Promise.all(items.map(fetchSprite));
console.log(`Item sprites written: ${items.length}`);
