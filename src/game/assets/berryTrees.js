const TREE_PREFIX = 'tree-';
const ASSETS_FOLDER = 'assets/';

export function berryTreeKeyFor(berryId) {
  return `${TREE_PREFIX}${berryId}`;
}

export function queueBerryTrees(load, berries) {
  berries.forEach(({ id, tree }) => load.image(berryTreeKeyFor(id), `${ASSETS_FOLDER}${tree}`));
}
