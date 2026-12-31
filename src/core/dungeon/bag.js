import { pickOne } from '../random/pick.js';

export function createBag(roll) {
  let used = [];
  return (items) => {
    const unused = items.filter((item) => !used.includes(item));
    if (unused.length === 0) used = [];
    const item = pickOne(unused.length > 0 ? unused : items, roll);
    used = [...used, item];
    return item;
  };
}
