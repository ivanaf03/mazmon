import { PNG } from 'pngjs';
import { clearArea, recolor, stamp } from './brushes.js';
import { despeckle } from './despeckle.js';
import { bodyPixels, dropFragments } from './fragments.js';
import { colorAt, cutFrame, pixelsOf } from './frame.js';
import { findMarks } from './marks.js';
import { resizeBySeams } from './seams.js';
import { addVolume } from './volume.js';

const DIRECTIONS = 8;
const LAST_DRAWN_DIRECTION = 4;
const MARGIN = 24;
const FRAME_STEP = 8;

function facingOf(direction) {
  if (direction <= LAST_DRAWN_DIRECTION) return { drawn: direction, side: 1 };
  return { drawn: DIRECTIONS - direction, side: -1 };
}

function lowestRow(frame) {
  return Math.max(
    ...pixelsOf(frame)
      .filter((pixel) => colorAt(frame, pixel))
      .map(({ y }) => y),
  );
}

function resized(frame, marks, { seams, side }) {
  if (!seams) return { frame, marks };
  return resizeBySeams(frame, seams, { marks, side, feet: lowestRow(frame) });
}

function repaintFrame(source, sourceMarks, { model, direction, action }) {
  const { drawn, side } = facingOf(direction);
  const { frame, marks } = resized(source, sourceMarks, { seams: model.seams?.[drawn], side });
  const originalBody = bodyPixels(frame);
  const placeAt = (name) => ({ mark: marks[name], side, palette: model.palette });
  model.recolors.forEach((change) => recolor(frame, change, placeAt(change.mark ?? 'head')));
  despeckle(frame, model.keptColors);
  const pieces = model.pieces.filter(
    ({ directions, actions }) => directions[drawn] && (!actions || actions.includes(action)),
  );
  pieces.forEach(({ mark, directions }) =>
    (directions[drawn].clears ?? []).forEach((area) => clearArea(frame, area, placeAt(mark))),
  );
  dropFragments(frame, originalBody);
  pieces.forEach(({ mark, directions }) => stamp(frame, directions[drawn], placeAt(mark)));
  addVolume(frame, model.tones);
  return frame;
}

function repaintedFrames({ image, offsets, anim }, model) {
  const { frameWidth: width, frameHeight: height, durations } = anim;
  return Array.from({ length: DIRECTIONS }, (unused, direction) =>
    durations.map((duration, column) => {
      const place = { left: column * width, top: direction * height, width, height };
      const marks = findMarks(cutFrame(offsets, place, MARGIN));
      return repaintFrame(cutFrame(image, place, MARGIN), marks, {
        model,
        direction,
        action: anim.name.toLowerCase(),
      });
    }),
  );
}

function roundUp(size) {
  return Math.ceil(size / FRAME_STEP) * FRAME_STEP;
}

function trimmedSize(frames, { frameWidth, frameHeight }) {
  const full = { width: frameWidth + MARGIN * 2, height: frameHeight + MARGIN * 2 };
  const drawn = frames.flatMap((frame) => pixelsOf(frame).filter((pixel) => colorAt(frame, pixel)));
  const reach = (axis, size) =>
    drawn.reduce((most, pixel) => {
      const distance = Math.max(size / 2 - pixel[axis], pixel[axis] + 1 - size / 2);
      return Math.max(most, distance);
    }, 0);
  return {
    frameWidth: roundUp(reach('x', full.width) * 2),
    frameHeight: roundUp(reach('y', full.height) * 2),
  };
}

export function repaintSheet(source, model) {
  const rows = repaintedFrames(source, model);
  const size = trimmedSize(rows.flat(), source.anim);
  const { frameWidth, frameHeight } = size;
  const image = new PNG({ width: frameWidth * rows[0].length, height: frameHeight * DIRECTIONS });
  rows.forEach((frames, row) =>
    frames.forEach((frame, column) => {
      const [left, top] = [(frame.width - frameWidth) / 2, (frame.height - frameHeight) / 2];
      const [x, y] = [column * frameWidth, row * frameHeight];
      PNG.bitblt(frame, image, left, top, frameWidth, frameHeight, x, y);
    }),
  );
  return { image, anim: { ...source.anim, ...size } };
}
