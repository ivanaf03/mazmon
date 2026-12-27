import { rollOffers } from './offers.js';

const HOST_KIND = 'host';

export function hostIdOf({ seed, floor, cell, roomClass }, hosts) {
  const ids = hosts[roomClass];
  if (!ids) return null;
  const [id] = rollOffers({ seed, floor, cell, kind: HOST_KIND, ids }, 1);
  return id;
}
