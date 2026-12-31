import { colorAt, pixelsOf } from './frame.js';

const MARK_COLORS = { head: '000000', center: '00ff00' };
const MERGED_CHANNELS = { center: ([, green]) => green === 255 };

function matches(name, color) {
  if (color === MARK_COLORS[name]) return true;
  return MERGED_CHANNELS[name]?.([...Buffer.from(color, 'hex')]) ?? false;
}

export function findMarks(offsets) {
  const drawn = pixelsOf(offsets)
    .map((pixel) => ({ ...pixel, color: colorAt(offsets, pixel) }))
    .filter(({ color }) => color);
  const markOf = (name) => drawn.find(({ color }) => matches(name, color));
  const head = markOf('head') ?? markOf('center');
  const center = markOf('center') ?? head;
  if (!head) throw new Error('Frame without marks');
  return { head, center };
}
