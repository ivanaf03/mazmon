import { drawGate, drawPassage } from '../gates.js';
import { cropTile } from '../tileSheet.js';

const WALL_PIECES = Array.from({ length: 12 }, (unused, index) => index + 8);

export function framesOf(count, draw) {
  return Array.from({ length: count }, (unused, frame) => draw(frame));
}

function propOf(layer) {
  return (width, height, frames, extras = {}) => ({
    footprint: { width, height },
    layer,
    ...extras,
    frames: Array.isArray(frames) ? frames : [frames],
  });
}

export const flat = propOf('flat');
export const tall = propOf('tall');
export const onWall = propOf('wall');

export function composeBiome({ id, edges, floor, path, frame, wall, gate, passage, ...parts }) {
  const { breakable, hazard, props, shores } = parts;
  const [still] = hazard.frames;
  return {
    id,
    edges,
    shores,
    floor,
    path,
    frame,
    hazard,
    props,
    pieces: {
      ...Object.fromEntries(WALL_PIECES.map((piece) => [piece, wall])),
      0: cropTile(floor, 0, 0),
      1: cropTile(floor, 1, 1),
      2: cropTile(floor, 2, 2),
      4: cropTile(path, 0, 0),
      20: drawPassage(passage),
      21: drawGate(gate, true),
      22: cropTile(path, 1, 1),
      23: drawGate(gate, false),
      25: breakable,
      29: cropTile(still, 0, 0),
      30: cropTile(still, 1, 0),
    },
  };
}
