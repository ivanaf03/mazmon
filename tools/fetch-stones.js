import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const CONTENT_FOLDER = 'src/content';
const ITEM_FOLDERS = ['stones', 'items'];
const ASSETS_FOLDER = 'public/assets';
const ITEM_SPRITES_URL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/';

async function fetchSprite({ id, image }) {
  const response = await fetch(`${ITEM_SPRITES_URL}${id}.png`);
  if (!response.ok) throw new Error(`${id}: HTTP ${response.status}`);
  writeFileSync(join(ASSETS_FOLDER, image), Buffer.from(await response.arrayBuffer()));
}

function readItems(folder) {
  const path = join(CONTENT_FOLDER, folder);
  return readdirSync(path).map((file) => JSON.parse(readFileSync(join(path, file), 'utf8')));
}

ITEM_FOLDERS.forEach((folder) => mkdirSync(join(ASSETS_FOLDER, folder), { recursive: true }));
const items = ITEM_FOLDERS.flatMap(readItems);
await Promise.all(items.map(fetchSprite));
console.log(`Item sprites written: ${items.length}`);
