import { eachPixel, hash } from '../biomeArt/brush.js';
import { COLUMNS, HALL } from './hallPlan.js';
import { paintLit, wallLight } from './light.js';
import { STONE } from './palette.js';

const COURSE = 14;
const BRICK = { width: 27, jitter: 9 };
const RELIEF = { mortar: -0.62, lit: 0.34, soft: 0.12, shade: -0.3, spread: 0.3 };
const SKIRTING = { height: 9, relief: 0.1 };
const CEILING = { height: 26, depth: 0.75 };
const COLUMN = { halfWidth: 10, capital: 9, base: 11, flare: 4, top: 40 };

function brickEdge(course, index) {
  return (
    index * BRICK.width + (course % 2) * (BRICK.width / 2) + hash(index, course) * BRICK.jitter
  );
}

function brickAt(x, y) {
  const course = Math.floor(y / COURSE);
  let index = Math.floor(x / BRICK.width) - 1;
  while (brickEdge(course, index + 1) <= x) index += 1;
  const left = Math.round(brickEdge(course, index));
  const right = Math.round(brickEdge(course, index + 1));
  return { course, index, dx: x - left, dy: y % COURSE, width: right - left };
}

function brickRelief({ course, index, dx, dy, width }) {
  const corner = (dx === 1 || dx === width - 1) && (dy === 1 || dy === COURSE - 1);
  if (dx === 0 || dy === 0 || corner) return RELIEF.mortar;
  const tone = (hash(index, course, 3) - 0.5) * RELIEF.spread;
  if (dy === 1) return RELIEF.lit + tone;
  if (dx === 1) return RELIEF.soft + tone;
  if (dy === COURSE - 1 || dx === width - 1) return RELIEF.shade + tone;
  const chipped = hash(Math.floor(dx / 3) + index * 31, Math.floor(dy / 2) + course * 17, 5) > 0.94;
  return tone + (chipped ? RELIEF.shade : 0);
}

function ceilingShade(y) {
  return Math.min(1, 1 - CEILING.depth * (1 - y / CEILING.height));
}

export function paintWall(canvas) {
  eachPixel({ width: HALL.width, height: HALL.floorY }, (x, y) => {
    const fromFloor = HALL.floorY - y;
    const isSkirting = fromFloor <= SKIRTING.height;
    const relief = isSkirting ? skirtingRelief(x, fromFloor) : brickRelief(brickAt(x, y));
    paintLit(canvas, { x, y }, { ramp: STONE, light: wallLight(x, y) * ceilingShade(y), relief });
  });
}

function skirtingRelief(x, fromFloor) {
  if (fromFloor === SKIRTING.height) return RELIEF.lit;
  if (fromFloor === 1 || x % 40 === 0) return RELIEF.mortar;
  return SKIRTING.relief;
}

function columnHalf(y) {
  const fromBase = HALL.floorY + 4 - y;
  if (fromBase <= COLUMN.base) return COLUMN.halfWidth + (fromBase <= 6 ? COLUMN.flare : 2);
  const fromTop = y - COLUMN.top;
  if (fromTop >= 0 && fromTop < COLUMN.capital) return COLUMN.halfWidth + (fromTop < 5 ? 4 : 2);
  return COLUMN.halfWidth;
}

function columnRelief(share, y) {
  const drum = (y - COLUMN.top) % 34;
  const fluting = Math.round(share * 10) % 4 === 0 ? -0.16 : 0;
  const roundness = 0.42 - Math.abs(share + 0.15) ** 2 * 1.05;
  return roundness + fluting + (drum === 0 ? -0.45 : 0) + (drum === 1 ? 0.2 : 0);
}

export function paintColumns(canvas) {
  COLUMNS.forEach((center) => {
    for (let y = 0; y < HALL.floorY + 4; y += 1) {
      const half = columnHalf(y);
      for (let dx = -half; dx <= half + 4; dx += 1) {
        const x = center + dx;
        const isShadow = dx > half;
        const isEdge = Math.abs(dx) === half;
        const relief = isShadow || isEdge ? -0.7 : columnRelief(dx / half, y);
        const light = wallLight(x, y) * 1.15 * ceilingShade(y);
        paintLit(canvas, { x, y }, { ramp: STONE, light, relief, seed: 7 });
      }
    }
  });
}
