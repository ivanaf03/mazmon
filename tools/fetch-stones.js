import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const STONES_FOLDER = 'src/content/stones';
const ASSETS_FOLDER = 'public/assets';
const ITEM_SPRITES_URL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/';

async function fetchSprite({ id, image }) {
  const response = await fetch(`${ITEM_SPRITES_URL}${id}.png`);
  if (!response.ok) throw new Error(`${id}: HTTP ${response.status}`);
  writeFileSync(join(ASSETS_FOLDER, image), Buffer.from(await response.arrayBuffer()));
}

const stones = readdirSync(STONES_FOLDER).map((file) =>
  JSON.parse(readFileSync(join(STONES_FOLDER, file), 'utf8')),
);
mkdirSync(join(ASSETS_FOLDER, 'stones'), { recursive: true });
await Promise.all(stones.map(fetchSprite));
console.log(`Stone sprites written: ${stones.length}`);
