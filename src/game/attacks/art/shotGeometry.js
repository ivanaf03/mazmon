import { packShelves } from './shelves.js';
import { TURNS } from './turns.js';

const SHEET_WIDTH = 1024;
const ROUND_REACH = 1;
const EDGE = 3;
const SIDES = 2;

const SHOT_LOOKS = {
  normal: { radii: [3, 4, 6], frames: 4 },
  fire: { radii: [3, 4, 6], frames: 3, reach: 2.2 },
  water: { radii: [2, 4, 6], frames: 2, reach: 2 },
  grass: { radii: [3, 4, 6], frames: 4, reach: 1.6 },
  electric: { radii: [3, 4, 6], frames: 2, reach: 2 },
  ice: { radii: [4, 6], frames: 2, reach: 1.8 },
  fighting: { radii: [4, 6, 8], frames: 1, reach: 1.4 },
  poison: { radii: [4, 5, 6], frames: 4 },
  ground: { radii: [4, 6], frames: 4 },
  flying: { radii: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], frames: 4 },
  psychic: { radii: [4, 5, 6, 7, 8], frames: 4 },
  bug: { radii: [4, 6], frames: 2, reach: 2.2 },
  rock: { radii: [2, 4, 6, 10], frames: 4 },
  ghost: { radii: [4, 6, 9], frames: 4 },
  dragon: { radii: [3, 4, 5, 6, 7, 8], frames: 3, reach: 1.8 },
  dark: { radii: [4, 6], frames: 2, reach: 1.8 },
  steel: { radii: [4, 6, 7, 8, 9], frames: 4 },
  fairy: { radii: [4, 6], frames: 4 },
};

function cellSize(radius, reach) {
  return SIDES * (Math.ceil((radius + 1) * reach) + EDGE);
}

function cellsOf(type, { radii, frames, reach }) {
  const turns = reach ? TURNS : 1;
  return radii.flatMap((radius) => {
    const size = cellSize(radius, reach ?? ROUND_REACH);
    return Array.from({ length: turns * frames }, (unused, index) => {
      const turn = Math.floor(index / frames);
      const frame = index % frames;
      const name = `${type}-${radius}-${turn}-${frame}`;
      return { name, type, radius, turn, frame, width: size, height: size };
    });
  });
}

export const SHOT_SHEET = packShelves(
  Object.entries(SHOT_LOOKS).flatMap(([type, look]) => cellsOf(type, look)),
  SHEET_WIDTH,
);

export function frameCountOf(type) {
  return SHOT_LOOKS[type].frames;
}
