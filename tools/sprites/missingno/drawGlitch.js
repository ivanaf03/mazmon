import { PNG } from 'pngjs';
import { pickOne, pickWeighted } from '../../../src/core/random/pick.js';
import { createRandom } from '../../../src/core/random/rng.js';
import { ACTIONS, durationsOf, motionFrames } from '../motions.js';
import { BODY, COLORS, DIRECTIONS, FRAME_SIZES, glitchesOf } from './glitchShapes.js';

const SEED = 151;
const PIXEL_BYTES = 4;
const OPAQUE = 255;
const WHITE = 0xffffff;
const STRAY_CHANCE = 0.05;
const FLICKER_CHANCE = 0.08;
const TEAR_CHANCE = 0.35;
const VERTICAL_REACH = 0.7;
const PORTRAIT = { size: 40, scale: 2, bandEvery: 6, bandHeight: 2, left: -4, top: 4 };

const random = createRandom(SEED);
const COLUMNS = BODY.width / BODY.cell;
const ROWS = BODY.height / BODY.cell;

function parseHex(hex) {
  return Number.parseInt(hex.slice(1), 16);
}

function channelsOf(color) {
  return [color >> 16, (color >> 8) & OPAQUE, color & OPAQUE, OPAQUE];
}

function noiseColor(roll) {
  if (roll() < STRAY_CHANCE) return parseHex(pickOne(COLORS.strays, roll));
  const shade = pickWeighted([...COLORS.noise.keys()], (index) => COLORS.weights[index], roll);
  return parseHex(COLORS.noise[shade]);
}

function createNoise() {
  const roll = random.channel('noise');
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLUMNS }, () => noiseColor(roll)),
  );
}

const NOISE = createNoise();

function isInside(column, row, facing) {
  const { width, height } = BODY.column;
  const x = column * BODY.cell;
  const y = row * BODY.cell;
  if (y >= height) return true;
  return x >= facing.column && x < facing.column + width;
}

function isFacingEdge(column, row, facing) {
  const next = [column + Math.round(facing.x), row + Math.round(facing.y)];
  const isOutside = next[0] < 0 || next[0] >= COLUMNS || next[1] < 0 || next[1] >= ROWS;
  return isOutside || !isInside(...next, facing);
}

function bodyCells(facing) {
  return NOISE.flatMap((colors, row) =>
    colors
      .map((color, column) => ({ column, row, color }))
      .filter(({ column }) => isInside(column, row, facing))
      .map((cell) =>
        isFacingEdge(cell.column, row, facing) ? { ...cell, color: parseHex(COLORS.edge) } : cell,
      ),
  );
}

function tearsOf(tear, roll) {
  return Array.from({ length: ROWS }, () => {
    if (tear === 0 || roll() >= TEAR_CHANCE) return 0;
    return Math.round((roll() * 2 - 1) * tear);
  });
}

function glitchCell(cell, { glitch, tears, facing }, roll) {
  const color = roll() < FLICKER_CHANCE ? noiseColor(roll) : cell.color;
  const isLoose = roll() < glitch.holes;
  const distance = isLoose ? glitch.scatter * (0.5 + roll()) : 0;
  return {
    x: cell.column * BODY.cell + tears[cell.row] + Math.round(facing.x * distance),
    y: cell.row * BODY.cell + Math.round(facing.y * distance * VERTICAL_REACH),
    color: glitch.inverted ? WHITE - color : color,
    isGone: isLoose && glitch.scatter === 0,
  };
}

function paintSquare(image, { x, y, size, color }) {
  for (let row = Math.max(0, y); row < Math.min(image.height, y + size); row += 1) {
    for (let column = Math.max(0, x); column < Math.min(image.width, x + size); column += 1) {
      image.data.set(channelsOf(color), (row * image.width + column) * PIXEL_BYTES);
    }
  }
}

function originOf({ width, height }, motion, facing) {
  const forward = { x: facing.x * motion.forward, y: facing.y * motion.forward * VERTICAL_REACH };
  return {
    x: Math.round(width / 2 - BODY.width / 2 + motion.side + forward.x),
    y: Math.round(height / 2 + BODY.feetBelowCenter - BODY.height - motion.lift + forward.y),
  };
}

function drawFrame({ action, size, facing, motion, glitch, index }) {
  const image = new PNG(size);
  const roll = random.channel(`${action}/${index}`);
  const tears = tearsOf(glitch.tear, roll);
  const origin = originOf(size, motion, facing);
  bodyCells(facing)
    .map((cell) => glitchCell(cell, { glitch, tears, facing }, roll))
    .filter(({ isGone }) => !isGone)
    .forEach(({ x, y, color }) =>
      paintSquare(image, { x: origin.x + x, y: origin.y + y, size: BODY.cell, color }),
    );
  return image;
}

function drawAction(action) {
  const size = FRAME_SIZES[action];
  const motions = motionFrames(action);
  const glitches = glitchesOf(action);
  const image = new PNG({
    width: size.width * motions.length,
    height: size.height * DIRECTIONS.length,
  });
  DIRECTIONS.forEach((facing, row) =>
    motions.forEach((motion, index) => {
      const frame = drawFrame({ action, size, facing, motion, glitch: glitches[index], index });
      const [x, y] = [index * size.width, row * size.height];
      PNG.bitblt(frame, image, 0, 0, size.width, size.height, x, y);
    }),
  );
  return image;
}

export function drawGlitchSheets() {
  return new Map(ACTIONS.map((action) => [action, drawAction(action)]));
}

export function glitchAnimations(offsets) {
  return Object.fromEntries(
    ACTIONS.map((action) => {
      const { width, height } = FRAME_SIZES[action];
      const frame = { frameWidth: width, frameHeight: height, durations: durationsOf(action) };
      return [action, { ...offsets.get(action), ...frame }];
    }),
  );
}

export function drawGlitchPortrait() {
  const { size, scale, bandEvery, bandHeight, left, top } = PORTRAIT;
  const image = new PNG({ width: size, height: size });
  for (let y = 0; y < size; y += 1) {
    const isBand = y % bandEvery < bandHeight;
    const color = parseHex(isBand ? COLORS.backdropBand : COLORS.backdrop);
    for (let x = 0; x < size; x += 1) paintSquare(image, { x, y, size: 1, color });
  }
  const [facing] = DIRECTIONS;
  const cellSize = BODY.cell * scale;
  bodyCells(facing).forEach(({ column, row, color }) =>
    paintSquare(image, {
      x: left + column * cellSize,
      y: top + row * cellSize,
      size: cellSize,
      color,
    }),
  );
  return image;
}
