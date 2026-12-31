import { MIRROR_OF, projectForward } from './directions.js';
import { copyImage, copyPixel, isOpaqueAt } from './frameImage.js';
import { mirrorRows, paintGrid } from './pixelGrid.js';
import { SOURCE_SIZE } from './sourceFrames.js';

const PIXEL_BYTES = 4;
const RED_WEIGHT = 0.299;
const GREEN_WEIGHT = 0.587;
const BLUE_WEIGHT = 0.114;
const DARK_LIMIT = 48;

function mirroredRect([x, y, width, height]) {
  return [SOURCE_SIZE - x - width, y, width, height];
}

function rectFor(model, part, direction) {
  const rects = model.parts?.[part];
  if (!rects) throw new Error(`overworld model ${model.id}: unknown part "${part}"`);
  if (rects[direction]) return rects[direction];
  const original = rects[MIRROR_OF[direction]];
  return original ? mirroredRect(original) : null;
}

function shiftOf({ forward = 0, up = 0 }, direction, amount) {
  const projected = projectForward(direction, forward);
  return {
    x: Math.round(projected.x * amount),
    y: Math.round((projected.y - up) * amount),
  };
}

function isDark(image, { x, y }) {
  const start = (y * image.width + x) * PIXEL_BYTES;
  const [red, green, blue] = image.data.subarray(start, start + 3);
  return red * RED_WEIGHT + green * GREEN_WEIGHT + blue * BLUE_WEIGHT < DARK_LIMIT;
}

function isTrailingOutline(part, from, back) {
  if (!isDark(part, from)) return false;
  return !isOpaqueAt(part, from.x - back.x, from.y - back.y);
}

function shouldSkip(part, image, { from, to, back, isFinal }) {
  if (!isOpaqueAt(part, from.x, from.y)) return true;
  if (!isFinal) return isDark(part, from);
  return isTrailingOutline(part, from, back) && isOpaqueAt(image, to.x, to.y);
}

function pastePart(part, image, { rect: [x, y, width, height], offset, back, isFinal }) {
  for (let row = y; row < y + height; row += 1) {
    for (let column = x; column < x + width; column += 1) {
      const from = { x: column, y: row };
      const to = { x: column + offset.x, y: row + offset.y };
      if (shouldSkip(part, image, { from, to, back, isFinal })) continue;
      copyPixel(part, image, { from, to });
    }
  }
}

function stretchPart(image, rect, shift) {
  const part = copyImage(image);
  const steps = Math.max(Math.abs(shift.x), Math.abs(shift.y));
  const back = { x: Math.sign(shift.x), y: Math.sign(shift.y) };
  for (let step = 1; step <= steps; step += 1) {
    const offset = {
      x: Math.round((shift.x * step) / steps),
      y: Math.round((shift.y * step) / steps),
    };
    pastePart(part, image, { rect, offset, back, isFinal: step === steps });
  }
}

function patchFor(patches, direction) {
  if (!patches) return null;
  if (patches[direction]) return patches[direction];
  const original = patches[MIRROR_OF[direction]];
  if (!original) return null;
  const width = original.rows[0].length;
  return { x: SOURCE_SIZE - original.x - width, y: original.y, rows: mirrorRows(original.rows) };
}

export function applyAccent(model, image, { name, direction, amount = 1 }) {
  const accent = model.accents?.[name];
  if (!accent) return image;
  (accent.moves ?? []).forEach((move) => {
    const rect = rectFor(model, move.part, direction);
    if (rect) stretchPart(image, rect, shiftOf(move, direction, amount));
  });
  const patch = amount >= 1 && patchFor(accent.patches, direction);
  if (!patch) return image;
  const where = `overworld model ${model.id}, accent ${name} ${direction}`;
  return paintGrid(image, patch, { palette: model.palette, where });
}
