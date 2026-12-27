import { PNG } from 'pngjs';
import { ACTIONS, durationsOf, motionFrames } from '../motions.js';
import { CANVAS_SIZE, CENTER, renderFrame } from './render.js';

const DIRECTIONS = 8;
const FRAME_STEP = 8;

function reachOf(image) {
  const reach = { x: 0, y: 0 };
  for (let index = 3; index < image.data.length; index += 4) {
    if (image.data[index] === 0) continue;
    const pixel = (index - 3) / 4;
    const column = pixel % CANVAS_SIZE;
    const row = Math.floor(pixel / CANVAS_SIZE);
    reach.x = Math.max(reach.x, CENTER - column, column + 1 - CENTER);
    reach.y = Math.max(reach.y, CENTER - row, row + 1 - CENTER);
  }
  return reach;
}

function frameSide(reaches) {
  return Math.ceil((2 * Math.max(...reaches)) / FRAME_STEP) * FRAME_STEP;
}

function joinFrames(rows, { frameWidth, frameHeight }) {
  const image = new PNG({ width: frameWidth * rows[0].length, height: frameHeight * rows.length });
  const left = CENTER - frameWidth / 2;
  const top = CENTER - frameHeight / 2;
  rows.forEach((frames, row) =>
    frames.forEach((frame, column) => {
      const [x, y] = [column * frameWidth, row * frameHeight];
      PNG.bitblt(frame, image, left, top, frameWidth, frameHeight, x, y);
    }),
  );
  return image;
}

function drawAction(model, action) {
  const motions = motionFrames(action);
  const rows = Array.from({ length: DIRECTIONS }, (unused, direction) =>
    motions.map((motion) => renderFrame(model, direction, motion)),
  );
  const reaches = rows.flat().map(reachOf);
  const size = {
    frameWidth: frameSide(reaches.map(({ x }) => x)),
    frameHeight: frameSide(reaches.map(({ y }) => y)),
  };
  const anim = { name: action, ...size, durations: durationsOf(action) };
  return { anim, image: joinFrames(rows, size) };
}

export function drawSheets(model) {
  const drawn = ACTIONS.map((action) => [action, drawAction(model, action)]);
  return {
    actions: Object.fromEntries(drawn.map(([action, { anim }]) => [action, anim])),
    images: new Map(drawn.map(([action, { image }]) => [action, image])),
  };
}
