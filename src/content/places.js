import { SEPARATOR, filesIn, readFolder, validate } from './readFiles.js';
import { roomPropertiesOf, roomSchema } from './roomSchema.js';
import { balance } from './balance.js';
import { environmentSchema, floorSchema } from './schemas.js';

const ENVIRONMENTS_FOLDER = 'environments/';
const ROOMS_FOLDER = 'rooms/';
const FLOORS_FOLDER = 'floors/';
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

function checkFloor({ value, location }, index, { environmentsById, errors }) {
  const expectedId = index + 1;
  if (value.id !== expectedId)
    errors.push(`${location}${SEPARATOR}id: Expected floor ${expectedId}`);
  if (!environmentsById.has(value.environment)) {
    errors.push(`${location}${SEPARATOR}environment: Unknown environment ${value.environment}`);
  }
}

function damageFactor(attackRating) {
  const { base, perAttack, ratingScale } = balance.formulas.damage;
  return base + (perAttack * attackRating) / ratingScale;
}

function checkDamageGrowth(entry, previous, errors) {
  if (!previous) return;
  const growth = damageFactor(entry.value.damageCap) / damageFactor(previous.value.damageCap);
  if (growth <= 1 + balance.difficulty.maxDamageGrowth) return;
  errors.push(
    `${entry.location}${SEPARATOR}damageCap: Enemy damage grows too fast from the floor before`,
  );
}

export function readFloors(files, environmentsById, errors) {
  const entries = [...readFolder(files, FLOORS_FOLDER, floorSchema, errors).values()];
  const sorted = entries.sort((first, second) => first.value.id - second.value.id);
  sorted.forEach((entry, index) => {
    checkFloor(entry, index, { environmentsById, errors });
    checkDamageGrowth(entry, sorted[index - 1], errors);
  });
  if (sorted.length === 0) errors.push(`${FLOORS_FOLDER}: No floors`);
  return sorted.map((entry) => entry.value);
}

export function readRooms(files, errors) {
  return filesIn(files, ROOMS_FOLDER).flatMap(([location, data]) => {
    const map = validate(roomSchema, data, location, errors);
    if (!map) return [];
    return [{ id: roomIdOf(location), ...roomPropertiesOf(map), map }];
  });
}
