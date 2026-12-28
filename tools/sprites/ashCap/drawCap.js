import { CAPS_BY_DIRECTION, CAP_COLORS, POSES_BY_ACTION, shiftOf } from './capShapes.js';

const PIXEL_BYTES = 4;
const ALPHA = 3;
const OPAQUE = 255;
const EMPTY = '.';

function pixelIndex(image, x, y) {
  return (y * image.width + x) * PIXEL_BYTES;
}

function isHeadMark(offsets, x, y) {
  const [red, green, blue, alpha] = offsets.data.subarray(pixelIndex(offsets, x, y));
  return alpha > 0 && red + green + blue === 0;
}

function findHead(offsets, { left, top, frameWidth, frameHeight }) {
  for (let y = 0; y < frameHeight; y += 1) {
    for (let x = 0; x < frameWidth; x += 1) {
      if (isHeadMark(offsets, left + x, top + y)) return { x, y };
    }
  }
  throw new Error(`No head mark in the frame at ${left},${top}`);
}

function capCells({ shape, isMirrored = false }, pose) {
  const shift = shiftOf(shape, pose);
  const side = isMirrored ? -1 : 1;
  return shape.rows.flatMap((row, rowIndex) =>
    [...row]
      .map((symbol, column) => ({
        symbol,
        x: side * (shape.left + column + shift.x),
        y: shape.top + rowIndex + shift.y,
        isBehindEars: shape.top + rowIndex < shape.earsAbove,
      }))
      .filter(({ symbol }) => symbol !== EMPTY),
  );
}

function drawCell(sheet, frame, { x, y, symbol, isBehindEars }) {
  if (x < 0 || y < 0 || x >= frame.frameWidth || y >= frame.frameHeight) return;
  const index = pixelIndex(sheet, frame.x + frame.left + x, frame.y + frame.top + y);
  if (isBehindEars && sheet.data[index + ALPHA] > 0) return;
  sheet.data.set([...CAP_COLORS[symbol], OPAQUE], index);
}

export function drawCaps(sheet, { action, animation, offsets }) {
  const poses = POSES_BY_ACTION[action];
  if (poses.length !== animation.durations.length) {
    throw new Error(`${action}: ${animation.durations.length} frames, ${poses.length} poses`);
  }
  const { frameWidth, frameHeight } = animation;
  CAPS_BY_DIRECTION.forEach((cap, direction) =>
    poses.forEach((pose, index) => {
      const frame = { ...animation, left: index * frameWidth, top: direction * frameHeight };
      const head = findHead(offsets, frame);
      capCells(cap, pose).forEach((cell) =>
        drawCell(sheet, frame, { ...cell, x: head.x + cell.x, y: head.y + cell.y }),
      );
    }),
  );
}
