export function pickOne(list, roll) {
  return list[Math.floor(roll() * list.length)];
}

export function pickWeighted(list, weightOf, roll) {
  const totalWeight = list.reduce((sum, item) => sum + weightOf(item), 0);
  let remaining = roll() * totalWeight;
  for (const item of list) {
    remaining -= weightOf(item);
    if (remaining < 0) return item;
  }
  return list.at(-1);
}
