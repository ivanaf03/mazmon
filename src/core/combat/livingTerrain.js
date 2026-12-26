import { bandArea, circleArea } from './boss/areas.js';
import { randomPointIn } from './boss/arena.js';

function crossingBand({ x, y }, { arena, width }, roll) {
  const isHorizontal = roll() < 1 / 2;
  return isHorizontal
    ? bandArea({ x: arena.left, y }, { x: arena.right, y }, width)
    : bandArea({ x, y: arena.top }, { x, y: arena.bottom }, width);
}

const SHAPES = {
  circles: (point, { size }) => circleArea(point, size),
  bands: (point, { size, arena }, roll) => crossingBand(point, { arena, width: size }, roll),
};

export function terrainStrike({ shape, count, size }, { arena, target }, roll) {
  const points = Array.from({ length: count }, (_, index) =>
    index === 0 ? target : randomPointIn(arena, roll),
  );
  return points.map((point) => SHAPES[shape](point, { size, arena }, roll));
}
