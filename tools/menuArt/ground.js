import { hash, toneAt } from '../biomeArt/brush.js';
import { ARCH, HALL } from './hallPlan.js';
import { floorLight, paintLit } from './light.js';
import { FLOOR, GOLD, RUG } from './palette.js';

const HORIZON = 110;
const SLAB = { width: 34, firstRow: 7, growth: 1.32 };
const RUG_SHAPE = { halfWidth: 27, border: 3, fringe: 6 };
const WALL_SHADOW = 7;

function slabRows() {
  const rows = [HALL.floorY];
  let height = SLAB.firstRow;
  while (rows.at(-1) < HALL.height) {
    rows.push(Math.round(rows.at(-1) + height));
    height *= SLAB.growth;
  }
  return rows;
}

const ROWS = slabRows();

function perspective(y) {
  return (y - HALL.floorY + HORIZON) / HORIZON;
}

function slabRelief(x, y) {
  const row = ROWS.findLastIndex((top) => top <= y);
  const along = (x - ARCH.x) / perspective(y) + (row % 2) * (SLAB.width / 2);
  const index = Math.floor(along / SLAB.width);
  const inside = along - index * SLAB.width;
  const pixel = 1 / perspective(y);
  if (y === ROWS[row] || inside < pixel) return -0.6;
  const tone = (hash(index, row, 11) - 0.5) * 0.34;
  if (y === ROWS[row] + 1) return 0.38 + tone;
  return inside < pixel * 2 ? 0.16 + tone : tone;
}

function wallShade(y) {
  return Math.min(1, 0.45 + (y - HALL.floorY) / WALL_SHADOW / 2);
}

function rugColor(x, y) {
  const across = (x + 0.5 - ARCH.x) / perspective(y);
  const edge = RUG_SHAPE.halfWidth - Math.abs(across);
  if (edge < 0) return null;
  const depth = Math.log(perspective(y)) * 46;
  const light = floorLight(x, y) * 1.5 + 0.12;
  const weave = (hash(x, y, 21) - 0.5) * 0.08;
  if (edge > 1.2 && edge < RUG_SHAPE.border + 1.2) return toneAt(GOLD, light * 0.95 + weave);
  const diamond = Math.abs(across) / 11 + Math.abs((((depth % 14) + 14) % 14) - 7) / 7;
  const pattern = Math.abs(diamond - 0.8) < 0.13 ? 0.26 : 0;
  return toneAt(RUG, light + pattern + weave);
}

export function paintGround(canvas) {
  for (let y = HALL.floorY; y < HALL.height; y += 1) {
    for (let x = 0; x < HALL.width; x += 1) {
      const light = floorLight(x, y) * 1.45 * wallShade(y);
      paintLit(canvas, { x, y }, { ramp: FLOOR, light, relief: slabRelief(x, y), seed: 9 });
    }
  }
}

export function paintRug(canvas) {
  for (let y = HALL.floorY; y < HALL.height; y += 1) {
    for (let x = 0; x < HALL.width; x += 1) {
      const color = rugColor(x, y);
      if (color !== null) canvas.set(x, y, color);
    }
  }
}
