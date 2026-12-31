import { blankImage, copyPixel, isOpaqueAt, mirrorImage } from './frameImage.js';
import { gridToImage } from './pixelGrid.js';
import { SOURCE_SIZE, WALK_STEPS, readSourceFrames } from './sourceFrames.js';

export const DIRECTIONS = [
  'down',
  'downRight',
  'right',
  'upRight',
  'up',
  'upLeft',
  'left',
  'downLeft',
];
export const MIRROR_OF = { upLeft: 'upRight', downLeft: 'downRight', left: 'right' };
const GROUND_TILT = 0.75;
const DIRECTION_ANGLE = Math.PI / 4;
const DRAWN_DIRECTIONS = ['downRight', 'upRight'];
const LIFTED_HALF = { 1: 'left', 3: 'right' };

export function projectForward(direction, forward) {
  const angle = DIRECTIONS.indexOf(direction) * DIRECTION_ANGLE;
  return { x: forward * Math.sin(angle), y: forward * Math.cos(angle) * GROUND_TILT };
}

function topRow(image) {
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) if (isOpaqueAt(image, x, y)) return y;
  }
  return image.height;
}

function isInHalf(x, half) {
  return half === 'left' ? x < SOURCE_SIZE / 2 : x >= SOURCE_SIZE / 2;
}

function stepFrame(stand, { bob, legLine, half }) {
  const image = blankImage(SOURCE_SIZE, SOURCE_SIZE);
  for (let y = 0; y < SOURCE_SIZE; y += 1) {
    for (let x = 0; x < SOURCE_SIZE; x += 1) {
      const lifted = legLine !== null && half && y >= legLine && isInHalf(x, half);
      const to = { x, y: y + bob - (lifted ? 1 : 0) };
      copyPixel(stand, image, { from: { x, y }, to });
    }
  }
  return image;
}

function drawnSteps(stand, { sideSteps, legLine }) {
  const standTop = topRow(sideSteps[0]);
  return Array.from({ length: WALK_STEPS }, (unused, step) => {
    const bob = topRow(sideSteps[step]) - standTop;
    return step === 0 ? stand : stepFrame(stand, { bob, legLine, half: LIFTED_HALF[step] });
  });
}

function drawnDirection(model, direction, sideSteps) {
  const where = `overworld model ${model.id}, ${direction}`;
  const stand = gridToImage(model.diagonals[direction], {
    palette: model.palette,
    size: SOURCE_SIZE,
    where,
  });
  return drawnSteps(stand, { sideSteps, legLine: model.legLine?.[direction] ?? null });
}

export function buildDirectionFrames(model) {
  const source = readSourceFrames(model.id);
  const frames = new Map([
    ['down', source.down],
    ['right', source.right],
    ['up', source.up],
    ['left', source.left],
  ]);
  DRAWN_DIRECTIONS.forEach((direction) =>
    frames.set(direction, drawnDirection(model, direction, source.right)),
  );
  ['upLeft', 'downLeft'].forEach((direction) => {
    const drawn = model.diagonals[direction];
    const steps = drawn
      ? drawnDirection(model, direction, source.left)
      : frames.get(MIRROR_OF[direction]).map(mirrorImage);
    frames.set(direction, steps);
  });
  return frames;
}
