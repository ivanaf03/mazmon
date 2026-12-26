const STONE_PREFIX = 'stone-';
const ASSETS_FOLDER = 'assets/';

export function stoneKeyFor(type) {
  return `${STONE_PREFIX}${type}`;
}

export function queueStones(load, stones) {
  stones.forEach(({ type, image }) => load.image(stoneKeyFor(type), `${ASSETS_FOLDER}${image}`));
}
