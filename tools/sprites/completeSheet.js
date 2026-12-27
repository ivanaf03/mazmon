import { PNG } from 'pngjs';
import { ACTIONS, durationsOf, motionFrames } from './motions.js';
import { packSheets, readPng } from './packSheet.js';

const DIRECTIONS = 8;
const DIRECTION_ANGLE = Math.PI / 4;
const GROUND_TILT = 0.6;
const LEAN_REACH = 0.8;
const LEG_SHARE = 0.3;
const STEP_LIFT = 2;
const FRAME_STEP = 8;
const MARGIN = 16;
const PIXEL_BYTES = 4;

export function missingActions(animations) {
  return ACTIONS.filter((action) => !animations[action]);
}

function cutRegion(sheet, { x, y, frameWidth, frameHeight, durations }) {
  const [width, height] = [frameWidth * durations.length, frameHeight * DIRECTIONS];
  const image = new PNG({ width, height });
  PNG.bitblt(sheet, image, x, y, width, height, 0, 0);
  return image;
}

function isRowDrawn(image, { left, top, frameWidth }, y) {
  const start = ((top + y) * image.width + left) * PIXEL_BYTES;
  const row = image.data.subarray(start, start + frameWidth * PIXEL_BYTES);
  return row.some((value, index) => index % PIXEL_BYTES === PIXEL_BYTES - 1 && value > 0);
}

function drawnRows(image, frame) {
  const rows = Array.from({ length: frame.frameHeight }, (unused, y) => y);
  const drawn = rows.filter((y) => isRowDrawn(image, frame, y));
  return { head: drawn[0] ?? 0, feet: drawn.at(-1) ?? frame.frameHeight - 1 };
}

function shiftOf(motion, direction, height) {
  const angle = direction * DIRECTION_ANGLE;
  const lean = motion.lean * height * LEAN_REACH;
  const side = motion.side + (motion.forward + lean) * Math.sin(angle);
  const down = motion.forward * Math.cos(angle) * GROUND_TILT - motion.lift;
  return { x: Math.round(side), y: Math.round(down) };
}

function rowSpans({ stride }, isLeg, width) {
  const half = width / 2;
  if (stride === 0 || !isLeg) return [{ from: 0, to: width, lift: 0 }];
  return [
    { from: 0, to: half, lift: stride > 0 ? STEP_LIFT : 0 },
    { from: half, to: width, lift: stride > 0 ? 0 : STEP_LIFT },
  ];
}

function copySpan(source, target, { frame, sourceY, span, start }) {
  const y = sourceY + span.lift;
  if (y < 0 || y >= frame.frameHeight) return;
  const row = ((frame.top + y) * source.width + frame.left) * PIXEL_BYTES;
  const pixels = source.data.subarray(row + span.from * PIXEL_BYTES, row + span.to * PIXEL_BYTES);
  pixels.copy(target.image.data, start + span.from * PIXEL_BYTES);
}

function drawMoved(source, target, { from, to, motion, direction }) {
  const { head, feet } = drawnRows(source, from);
  const legs = (feet - head) * LEG_SHARE;
  for (let y = 0; y < target.frameHeight; y += 1) {
    const height = feet - (y - to.marginY);
    const shift = shiftOf(motion, direction, Math.max(0, height));
    const sourceY = Math.round(feet - (height + shift.y) / motion.squash);
    const column = to.left + to.marginX + shift.x;
    const start = ((to.top + y) * target.image.width + column) * PIXEL_BYTES;
    rowSpans(motion, feet - sourceY < legs, from.frameWidth).forEach((span) =>
      copySpan(source, target, { frame: from, sourceY, span, start }),
    );
  }
}

function roundUp(size) {
  return Math.ceil(size / FRAME_STEP) * FRAME_STEP;
}

function deriveAction(source, idle, action) {
  const motions = motionFrames(action);
  const frameWidth = roundUp(idle.frameWidth) + 2 * MARGIN;
  const frameHeight = roundUp(idle.frameHeight) + 2 * MARGIN;
  const size = { width: frameWidth * motions.length, height: frameHeight * DIRECTIONS };
  const target = { image: new PNG(size), frameHeight };
  const marginX = (frameWidth - idle.frameWidth) / 2;
  const marginY = (frameHeight - idle.frameHeight) / 2;
  for (let direction = 0; direction < DIRECTIONS; direction += 1) {
    motions.forEach((motion, frame) => {
      const idleFrame = action === 'walk' ? frame % idle.durations.length : 0;
      const from = {
        ...idle,
        left: idleFrame * idle.frameWidth,
        top: direction * idle.frameHeight,
      };
      const to = { left: frame * frameWidth, top: direction * frameHeight, marginX, marginY };
      drawMoved(source, target, { from, to, motion, direction });
    });
  }
  return { image: target.image, frameWidth, frameHeight, durations: durationsOf(action) };
}

export function completeSheet(buffer, animations) {
  const sheet = readPng(buffer);
  const keyOf = ({ x, y }) => `${x},${y}`;
  const saved = Object.entries(animations).map(([action, anim]) => [action, keyOf(anim), anim]);
  const images = new Map(saved.map(([, key, anim]) => [key, cutRegion(sheet, anim)]));
  const idleImage = images.get(keyOf(animations.idle));
  const derived = missingActions(animations).map((action) => {
    const { image, ...anim } = deriveAction(idleImage, animations.idle, action);
    images.set(action, image);
    return [action, action, anim];
  });
  const packed = packSheets(images);
  const placed = [...saved, ...derived].map(([action, key, anim]) => [
    action,
    { ...anim, ...packed.offsets.get(key) },
  ]);
  return { buffer: packed.buffer, animations: Object.fromEntries(placed) };
}
