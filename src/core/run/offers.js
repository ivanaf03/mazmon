import { shuffle } from '../random/pick.js';
import { createRandom } from '../random/rng.js';

export function rollOffers({ seed, floor, cell, kind, ids }, count) {
  const roll = createRandom(seed).channel(`offers/${kind}/${floor}/${cell}`);
  return shuffle(ids, roll).slice(0, count);
}
