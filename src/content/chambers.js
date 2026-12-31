import { z } from 'zod';
import { balance } from './balance.js';
import { chamberMap } from './chamberMap.js';
import { SEPARATOR, filesIn, validate } from './readFiles.js';
import { roomLayout } from './roomLayout.js';
import { TYPE_IDS } from './schemas.js';

const CHAMBERS_FOLDER = 'chambers/';
const JSON_EXTENSION = '.json';
const MIRROR_SUFFIX = '-mirror';
const { widthInTiles, heightInTiles, roomClasses, chamber } = roomLayout;
const { bossClass, legendClass } = roomLayout;
const knownCells = Object.values(chamber.cells);

const chamberSchema = z.strictObject({
  name: z.string().min(1),
  class: z.enum(roomClasses),
  environment: z.string().min(1),
  types: z.array(z.enum(TYPE_IDS)).min(1),
  ambience: z.enum(Object.keys(balance.ambience)).optional(),
  props: z.record(z.string().length(1), z.string()),
  rows: z.array(z.string().length(widthInTiles)).length(heightInTiles),
});

function isWholeBlock(rows, { cell, x, y }, { width, height }) {
  return rows.slice(y, y + height).every((row) => row.slice(x, x + width) === cell.repeat(width));
}

function placeProps(rows, propOf, report) {
  const taken = new Set();
  const placed = [];
  rows.forEach((row, y) =>
    [...row].forEach((cell, x) => {
      const prop = propOf(cell);
      if (!prop || taken.has(`${x},${y}`)) return;
      const { width, height } = prop.footprint;
      if (!isWholeBlock(rows, { cell, x, y }, prop.footprint)) {
        report(`rows: "${cell}" at ${x},${y} needs a whole ${width} x ${height} block`);
      }
      for (let index = 0; index < width * height; index += 1) {
        taken.add(`${x + (index % width)},${y + Math.floor(index / width)}`);
      }
      placed.push({ prop: prop.name, x, y });
    }),
  );
  return placed;
}

function chamberIdOf(location) {
  return location.slice(CHAMBERS_FOLDER.length, -JSON_EXTENSION.length);
}

function unknownCells({ rows, props }) {
  const used = new Set(rows.join(''));
  return [...used].filter((cell) => !knownCells.includes(cell) && !(cell in props));
}

function chamberFrom(sheet, location, { sceneryById, report }) {
  const scenery = sceneryById.get(sheet.environment);
  if (!scenery) return report(`environment: No scenery for ${sheet.environment}`);
  Object.values(sheet.props)
    .filter((name) => !scenery.props[name])
    .forEach((name) => report(`props: Unknown prop ${name}`));
  unknownCells(sheet).forEach((cell) => report(`rows: Unknown cell "${cell}"`));
  const propOf = (cell) => {
    const name = sheet.props[cell];
    return scenery.props[name] ? { name, ...scenery.props[name] } : null;
  };
  return {
    id: chamberIdOf(location),
    roomClass: sheet.class,
    name: sheet.name,
    environment: sheet.environment,
    types: sheet.types,
    ambience: sheet.ambience ?? null,
    scenery,
    props: placeProps(sheet.rows, propOf, report),
    map: chamberMap(sheet, propOf),
    isMirror: false,
  };
}

function mirrorOf(sheet) {
  return { ...sheet, rows: sheet.rows.map((row) => [...row].reverse().join('')) };
}

function chamberPair(sheet, location, context) {
  const chamber = chamberFrom(sheet, location, context);
  if (!chamber || sheet.class !== roomLayout.combatClass) return chamber ?? [];
  const mirrored = mirrorOf(sheet);
  if (mirrored.rows.every((row, y) => row === sheet.rows[y])) return chamber;
  const twin = chamberFrom(mirrored, location, context);
  return [chamber, { ...twin, id: `${chamber.id}${MIRROR_SUFFIX}`, isMirror: true }];
}

export function readChambers(files, { sceneryById, environmentsById }, errors) {
  return filesIn(files, CHAMBERS_FOLDER).flatMap(([location, data]) => {
    const sheet = validate(chamberSchema, data, location, errors);
    if (!sheet) return [];
    const report = (problem) => {
      errors.push(`${location}${SEPARATOR}${problem}`);
      return null;
    };
    if (!environmentsById.has(sheet.environment)) report('environment: Unknown environment');
    return chamberPair(sheet, location, { sceneryById, report });
  });
}

function arenaEnvironments({ typesById, floors }) {
  const finales = floors.flatMap(({ finalBoss }) => finalBoss?.environment ?? []);
  return [...[...typesById.values()].map(({ value }) => value.environment), ...finales];
}

export function checkSpecialRooms(rooms, { typesById, floors, legendsById }, errors) {
  const exists = (roomClass, environment) =>
    rooms.some((room) => room.roomClass === roomClass && room.environment === environment);
  roomClasses
    .filter((roomClass) => !rooms.some((room) => room.roomClass === roomClass))
    .forEach((roomClass) => errors.push(`${CHAMBERS_FOLDER}: No room of class ${roomClass}`));
  arenaEnvironments({ typesById, floors })
    .filter((environment) => !exists(bossClass, environment))
    .forEach((environment) => errors.push(`${CHAMBERS_FOLDER}: No boss arena in ${environment}`));
  [...legendsById.values()]
    .filter(({ environment }) => !exists(legendClass, environment))
    .forEach(({ environment }) =>
      errors.push(`${CHAMBERS_FOLDER}: No legend room in ${environment}`),
    );
}
