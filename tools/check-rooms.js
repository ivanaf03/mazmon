import { roomLayout } from '../src/content/roomLayout.js';
import { readTemplate } from '../src/core/rooms/template.js';
import { checkLayout } from './rooms/checkLayout.js';
import { readChamberFiles } from './rooms/readRoomFiles.js';

const FAILURE_EXIT_CODE = 1;

function main() {
  const { chambers, errors: contentErrors } = readChamberFiles();
  contentErrors.forEach((error) => console.log(`FAIL ${error}`));
  let failures = contentErrors.length;
  for (const { id, map } of chambers) {
    const errors = checkLayout(readTemplate(map, roomLayout), roomLayout);
    failures += errors.length;
    console.log(errors.length === 0 ? `ok   ${id}` : `FAIL ${id}`);
    errors.forEach((error) => console.log(`     ${error}`));
  }
  console.log(`${chambers.length} rooms, ${failures} problems`);
  if (failures > 0) process.exitCode = FAILURE_EXIT_CODE;
}

main();
