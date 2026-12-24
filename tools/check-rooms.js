import fs from 'node:fs';
import path from 'node:path';
import { roomLayout } from '../src/content/roomLayout.js';
import { checkRoom } from './rooms/checkRoom.js';

const ROOMS_FOLDER = 'src/content/rooms';
const FAILURE_EXIT_CODE = 1;

function readRoom(file) {
  return JSON.parse(fs.readFileSync(path.join(ROOMS_FOLDER, file), 'utf8'));
}

function main() {
  const files = fs.readdirSync(ROOMS_FOLDER).filter((file) => file.endsWith('.json'));
  let failures = 0;
  for (const file of files) {
    const errors = checkRoom(readRoom(file), roomLayout);
    failures += errors.length;
    console.log(errors.length === 0 ? `ok   ${file}` : `FAIL ${file}`);
    errors.forEach((error) => console.log(`     ${error}`));
  }
  console.log(`${files.length} rooms, ${failures} problems`);
  if (failures > 0) process.exitCode = FAILURE_EXIT_CODE;
}

main();
