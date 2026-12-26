export const EMPTY_BAG = Object.freeze({});

export function stonesOf(bag, type) {
  return bag[type] ?? 0;
}

export function addStone(bag, type) {
  return { ...bag, [type]: stonesOf(bag, type) + 1 };
}

export function removeStone(bag, type) {
  const left = stonesOf(bag, type) - 1;
  if (left < 0) throw new Error(`No ${type} stone in the bag`);
  const { [type]: removed, ...others } = bag;
  return left > 0 ? { ...others, [type]: removed - 1 } : others;
}

export function stoneTypesIn(bag) {
  return Object.keys(bag).filter((type) => stonesOf(bag, type) > 0);
}
