import fs from 'node:fs';
import path from 'node:path';
import { readChambers } from '../../src/content/chambers.js';
import { readScenery } from '../../src/content/scenery.js';

const CONTENT = 'src/content';
const FOLDERS = ['chambers', 'scenery', 'environments'];
const ROOMS = 'rooms';

function readFolder(folder) {
  return fs
    .readdirSync(path.join(CONTENT, folder))
    .filter((file) => file.endsWith('.json'))
    .map((file) => [file, JSON.parse(fs.readFileSync(path.join(CONTENT, folder, file), 'utf8'))]);
}

export function readChamberFiles() {
  const files = Object.fromEntries(
    FOLDERS.flatMap((folder) =>
      readFolder(folder).map(([file, data]) => [`./${folder}/${file}`, data]),
    ),
  );
  const errors = [];
  const sceneryById = readScenery(files, errors);
  const environmentsById = new Map(
    readFolder('environments').map(([, environment]) => [environment.id, environment]),
  );
  const chambers = readChambers(files, { sceneryById, environmentsById }, errors);
  return { chambers, errors };
}

export function readRoomFiles() {
  const { chambers, errors } = readChamberFiles();
  const rooms = readFolder(ROOMS).map(([file, map]) => ({ label: file, map, hasSlots: true }));
  const handmade = chambers.map(({ id, map }) => ({ label: id, map, hasSlots: false }));
  return { rooms: [...rooms, ...handmade], errors };
}
