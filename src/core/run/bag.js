export const EMPTY_BAG = Object.freeze({});

export function countOf(bag, itemId) {
  return bag[itemId] ?? 0;
}

export function totalOf(bag) {
  return Object.values(bag).reduce((total, count) => total + count, 0);
}

export function addItem(bag, itemId) {
  return { ...bag, [itemId]: countOf(bag, itemId) + 1 };
}

export function removeItem(bag, itemId) {
  const left = countOf(bag, itemId) - 1;
  if (left < 0) throw new Error(`No ${itemId} in the bag`);
  const { [itemId]: count, ...others } = bag;
  return left > 0 ? { ...others, [itemId]: count - 1 } : others;
}

export function isEmpty(bag) {
  return Object.keys(bag).length === 0;
}
