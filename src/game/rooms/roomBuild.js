import { createRandom, roomRandom } from '../../core/random/rng.js';

const TEST_CHANNEL = 'room';

function buildRules(layout, roomRules) {
  return {
    ...roomRules,
    legend: layout.pieceLegend,
    wallTiles: layout.wallTiles,
    interior: layout.interior,
    pathWidth: layout.pathWidth,
    doors: layout.doors,
  };
}

function floorProgress(floor, floorCount) {
  const lastIndex = Math.max(1, floorCount - 1);
  return Math.min(1, Math.max(0, (floor - 1) / lastIndex));
}

export function runRoomBuild({ pokedex, layout, balance }, { seed, floor, cell }) {
  return {
    pieces: pokedex.allPieces(),
    rules: buildRules(layout, balance.rooms),
    progress: floorProgress(floor, pokedex.allFloors().length),
    roll: roomRandom(seed, floor, cell),
  };
}

export function testRoomBuild({ pokedex, layout, balance }, seed) {
  return {
    pieces: pokedex.allPieces(),
    rules: buildRules(layout, balance.rooms),
    progress: balance.testRoom.roomProgress,
    roll: createRandom(seed).channel(TEST_CHANNEL),
  };
}
