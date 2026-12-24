import { SEPARATOR, filesIn, readFolder, validate } from './readFiles.js';
import { roomPropertiesOf, roomSchema } from './roomSchema.js';
import { environmentSchema } from './schemas.js';

const ENVIRONMENTS_FOLDER = 'environments/';
const ROOMS_FOLDER = 'rooms/';
const JSON_EXTENSION = '.json';

export function readEnvironments(files, typesById, errors) {
  const environmentsById = readFolder(files, ENVIRONMENTS_FOLDER, environmentSchema, errors);
  for (const { value, location } of typesById.values()) {
    if (environmentsById.has(value.environment)) continue;
    errors.push(`${location}${SEPARATOR}environment: Unknown environment ${value.environment}`);
  }
  return new Map([...environmentsById].map(([id, entry]) => [id, entry.value]));
}

function roomIdOf(location) {
  return location.slice(ROOMS_FOLDER.length, -JSON_EXTENSION.length);
}

export function readRooms(files, errors) {
  return filesIn(files, ROOMS_FOLDER).flatMap(([location, data]) => {
    const map = validate(roomSchema, data, location, errors);
    if (!map) return [];
    return [{ id: roomIdOf(location), ...roomPropertiesOf(map), map }];
  });
}
