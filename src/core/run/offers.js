import { shuffle } from '../random/pick.js';
import { createRandom } from '../random/rng.js';
import { pickByRarity } from './itemRarity.js';

function offerRoll({ seed, floor, cell, kind }) {
  return createRandom(seed).channel(`offers/${kind}/${floor}/${cell}`);
}

export function rollOffers({ ids, ...place }, count) {
  return shuffle(ids, offerRoll(place)).slice(0, count);
}

export function rollItemOffers({ items, weights, ...place }, count) {
  const roll = offerRoll(place);
  const offers = [];
  while (offers.length < Math.min(count, items.length)) {
    const left = items.filter((item) => !offers.includes(item));
    offers.push(pickByRarity(left, weights, roll));
  }
  return offers.map(({ id }) => id);
}
