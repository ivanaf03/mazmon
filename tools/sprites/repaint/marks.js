import { colorAt, pixelsOf } from './frame.js';

const MARK_COLORS = { head: '000000', center: '00ff00' };
const MERGED_CHANNELS = { center: ([, green]) => green === 255 };

function matches(name, color) {
  if (color === MARK_COLORS[name]) return true;
  return MERGED_CHANNELS[name]?.([...Buffer.from(color, 'hex')]) ?? false;
}

export function correctMarks(marks, fixes, { drawn, side, action, column }) {
  return fixes
    .filter((fix) => fix.action === action && fix.direction === drawn)
    .filter(({ columns }) => columns.includes(column))
    .reduce((fixed, { mark, x, y }) => {
      const place = { ...fixed[mark], x: fixed[mark].x + x * side, y: fixed[mark].y + y };
      return { ...fixed, [mark]: place };
    }, marks);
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
