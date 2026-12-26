const ITEM_PREFIX = 'item-';
const ASSETS_FOLDER = 'assets/';

export function itemKeyFor(id) {
  return `${ITEM_PREFIX}${id}`;
}

export function queueItems(load, items) {
  items.forEach(({ id, image }) => load.image(itemKeyFor(id), `${ASSETS_FOLDER}${image}`));
}
