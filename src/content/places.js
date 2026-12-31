import { SEPARATOR, readFolder } from './readFiles.js';
import { environmentSchema, floorSchema } from './schemas.js';

const ENVIRONMENTS_FOLDER = 'environments/';
const FLOORS_FOLDER = 'floors/';

export function readEnvironments(files, typesById, errors) {
  const environmentsById = readFolder(files, ENVIRONMENTS_FOLDER, environmentSchema, errors);
  for (const { value, location } of typesById.values()) {
    const environment = environmentsById.get(value.environment)?.value;
    if (environment?.types[0] === value.id) continue;
    const problem = environment ? `Main type is not ${value.id} in` : 'Unknown environment';
    errors.push(`${location}${SEPARATOR}environment: ${problem} ${value.environment}`);
  }
  return new Map([...environmentsById].map(([id, entry]) => [id, entry.value]));
}

function checkFloor({ value, location }, index, { environmentsById, errors }) {
  const expectedId = index + 1;
  if (value.id !== expectedId)
    errors.push(`${location}${SEPARATOR}id: Expected floor ${expectedId}`);
  const arena = value.finalBoss?.environment;
  if (arena && !environmentsById.has(arena)) {
    errors.push(`${location}${SEPARATOR}finalBoss: Unknown environment ${arena}`);
  }
}

function checkLevelRise({ value, location }, previous, errors) {
  if (!previous || value.levels.first >= previous.value.levels.boss) return;
  errors.push(`${location}${SEPARATOR}levels: Starts below the boss of the floor before`);
}

export function readFloors(files, environmentsById, errors) {
  const entries = [...readFolder(files, FLOORS_FOLDER, floorSchema, errors).values()];
  const sorted = entries.sort((first, second) => first.value.id - second.value.id);
  sorted.forEach((entry, index) => {
    checkFloor(entry, index, { environmentsById, errors });
    checkLevelRise(entry, sorted[index - 1], errors);
  });
  if (sorted.length === 0) errors.push(`${FLOORS_FOLDER}: No floors`);
  return sorted.map((entry) => entry.value);
}
