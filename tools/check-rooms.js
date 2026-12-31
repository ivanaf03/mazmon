import { roomLayout } from '../src/content/roomLayout.js';
import { checkRoom } from './rooms/checkRoom.js';
import { readRoomFiles } from './rooms/readRoomFiles.js';

const FAILURE_EXIT_CODE = 1;

function main() {
  const { rooms, errors: contentErrors } = readRoomFiles();
  contentErrors.forEach((error) => console.log(`FAIL ${error}`));
  let failures = contentErrors.length;
  for (const { label, map, hasSlots } of rooms) {
    const errors = checkRoom(map, roomLayout, { hasSlots });
    failures += errors.length;
    console.log(errors.length === 0 ? `ok   ${label}` : `FAIL ${label}`);
    errors.forEach((error) => console.log(`     ${error}`));
  }
  console.log(`${rooms.length} rooms, ${failures} problems`);
  if (failures > 0) process.exitCode = FAILURE_EXIT_CODE;
}

main();
