import { colorAt, isInside, paint, pixelsOf } from './frame.js';
import { shadeOf } from './ramp.js';

const OUTLINE = '000000';
const SIDES = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];
const AROUND = [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => ({ x, y })));
const SMALLEST_AREA = 10;
const HEIGHT_WEIGHT = 0.68;
const LIMITS = { shine: -0.62, light: -0.34, dark: 0.36, deep: 0.7 };

const TEXTURES = {
  smooth: { waves: [0], tufts: [] },
  fur: {
    waves: [0, 0.14, 0.3, 0.14],
    tufts: ['x.....', '.x.x..', '..x...', '......', '...x..', 'x...x.', '.....x', '......'],
  },
  rock: {
    waves: [0, 0, 0.22, 0.22, 0.1],
    tufts: ['.......x', '..xx....', '....x...', '........', 'x.......', '.....xx.', '........'],
  },
  leaf: {
    waves: [0, 0.24, 0.1],
    tufts: ['x...', '.x..', '..x.', '....', '..x.', '.x..', 'x...', '....'],
  },
};

const wrap = (value, size) => ((value % size) + size) % size;
const move = (pixel, side) => ({ x: pixel.x + side.x, y: pixel.y + side.y });
const keyOf = ({ x, y }) => `${x},${y}`;

function reachOf(isSame, pixel, side) {
  let steps = 0;
  let next = move(pixel, side);
  while (isSame(next)) {
    steps += 1;
    next = move(next, side);
  }
  return steps;
}

function balance(isSame, pixel, [after, before]) {
  const ahead = reachOf(isSame, pixel, after);
  const behind = reachOf(isSame, pixel, before);
  return (behind - ahead) / (behind + ahead + 1);
}

function stepOf(slope, { tufts }, { x, y }) {
  const isTuft = tufts.length > 0 && tufts[wrap(y, tufts.length)][wrap(x, tufts[0].length)] === 'x';
  if (slope < LIMITS.shine) return isTuft ? null : 'shine';
  if (slope < LIMITS.light) return isTuft ? null : 'light';
  if (slope > LIMITS.deep) return 'deep';
  if (slope > LIMITS.dark) return isTuft ? 'deep' : 'dark';
  return isTuft ? 'dark' : null;
}

function areasOf(frame, color) {
  const pending = new Map(
    pixelsOf(frame)
      .filter((pixel) => colorAt(frame, pixel) === color)
      .map((pixel) => [keyOf(pixel), pixel]),
  );
  const areas = [];
  while (pending.size > 0) {
    const area = [pending.values().next().value];
    pending.delete(keyOf(area[0]));
    for (const pixel of area) {
      SIDES.map((side) => keyOf(move(pixel, side)))
        .filter((key) => pending.has(key))
        .forEach((key) => {
          area.push(pending.get(key));
          pending.delete(key);
        });
    }
    areas.push(area);
  }
  return areas;
}

function shadeArea(area, { color, texture, mark, side }) {
  const keys = new Set(area.map(keyOf));
  const isSame = (pixel) => keys.has(keyOf(pixel));
  return area.flatMap((pixel) => {
    const place = { x: (pixel.x - mark.x) * side, y: pixel.y - mark.y };
    const slope =
      balance(isSame, pixel, [SIDES[2], SIDES[3]]) * HEIGHT_WEIGHT +
      balance(isSame, pixel, [SIDES[0], SIDES[1]]) * (1 - HEIGHT_WEIGHT) +
      texture.waves[wrap(place.x, texture.waves.length)];
    const step = stepOf(slope, texture, place);
    return step ? [{ pixel, color: shadeOf(color, step) }] : [];
  });
}

export function addRelief(frame, materials, place) {
  const changes = Object.entries(materials).flatMap(([color, texture]) =>
    areasOf(frame, color)
      .filter((area) => area.length >= SMALLEST_AREA)
      .flatMap((area) => shadeArea(area, { color, texture: TEXTURES[texture], ...place })),
  );
  changes.forEach(({ pixel, color }) => paint(frame, pixel, color));
}

export function softenLines(frame, stamped, keptColors) {
  const changes = stamped.flatMap((pixel) => {
    if (colorAt(frame, pixel) !== OUTLINE) return [];
    const around = AROUND.map((side) => move(pixel, side));
    if (around.some((near) => !isInside(frame, near) || !colorAt(frame, near))) return [];
    const colors = around.map((near) => colorAt(frame, near)).filter((color) => color !== OUTLINE);
    if (colors.length === 0 || colors.some((color) => keptColors.includes(color))) return [];
    const beside = SIDES.map((side) => colorAt(frame, move(pixel, side)));
    const color = beside.find((near) => near !== OUTLINE) ?? colors[0];
    return [{ pixel, color: shadeOf(color, 'line') }];
  });
  changes.forEach(({ pixel, color }) => paint(frame, pixel, color));
}
