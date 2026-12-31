import { colorAt, erase, isInside, paint, pixelsOf } from './frame.js';

const EMPTY = '.';

function relativeTo({ mark, side }, { x, y }) {
  return { x: (x - mark.x) * side, y: y - mark.y };
}

function isWithin({ left, top, right, bottom }, { x, y }) {
  return x >= left && x <= right && y >= top && y <= bottom;
}

export function recolor(frame, { colors, within }, place) {
  for (const pixel of pixelsOf(frame)) {
    const color = colorAt(frame, pixel);
    if (!color || !colors[color]) continue;
    if (within && !isWithin(within, relativeTo(place, pixel))) continue;
    paint(frame, pixel, colors[color]);
  }
}

export function clearArea(frame, area, place) {
  pixelsOf(frame)
    .filter((pixel) => isWithin(area, relativeTo(place, pixel)))
    .forEach((pixel) => erase(frame, pixel));
}

export function stamp(frame, { left, top, rows, onlyOver, isBehind }, { mark, side, palette }) {
  return rows.flatMap((row, rowIndex) =>
    [...row].flatMap((symbol, column) => {
      if (symbol === EMPTY) return [];
      const pixel = { x: mark.x + side * (left + column), y: mark.y + top + rowIndex };
      if (!isInside(frame, pixel)) return [];
      if (isBehind && colorAt(frame, pixel)) return [];
      if (onlyOver && !onlyOver.includes(colorAt(frame, pixel))) return [];
      paint(frame, pixel, palette[symbol]);
      return [pixel];
    }),
  );
}
