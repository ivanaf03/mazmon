import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

const BERRIES_FOLDER = 'src/content/berries';
const ASSETS_FOLDER = 'public/assets';
const IMAGE_FOLDERS = ['berries', 'trees'];
const WIKIDEX_API = 'https://www.wikidex.net/api.php';
const REQUEST = { headers: { 'User-Agent': 'Mozilla/5.0' } };
const NAME_PREFIX = 'Baya ';
const PAUSE_MS = 1500;

async function request(url) {
  const response = await fetch(url, REQUEST);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response;
}

function filesOf({ name, image, tree }) {
  const shortName = name.replace(NAME_PREFIX, '');
  return [
    { title: `Archivo:${shortName}.png`, path: image },
    { title: `Archivo:Árbol ${shortName} (tercera generación).gif`, path: tree },
  ];
}

async function addressesOf(titles) {
  const query = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    prop: 'imageinfo',
    iiprop: 'url',
    titles: titles.join('|'),
  });
  const { query: found } = await (await request(`${WIKIDEX_API}?${query}`)).json();
  return new Map(found.pages.map(({ title, imageinfo }) => [title, imageinfo?.[0].url]));
}

const files = readdirSync(BERRIES_FOLDER).flatMap((file) =>
  filesOf(JSON.parse(readFileSync(join(BERRIES_FOLDER, file), 'utf8'))),
);
const addresses = await addressesOf(files.map(({ title }) => title));
IMAGE_FOLDERS.forEach((folder) => mkdirSync(join(ASSETS_FOLDER, folder), { recursive: true }));
for (const { title, path } of files) {
  if (!addresses.get(title)) throw new Error(`${title}: not in WikiDex`);
  const response = await request(addresses.get(title));
  writeFileSync(join(ASSETS_FOLDER, path), Buffer.from(await response.arrayBuffer()));
  await pause(PAUSE_MS);
}
console.log(`Berry images written: ${files.length}`);
