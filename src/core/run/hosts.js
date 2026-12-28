import { ROOM_CLASSES } from '../dungeon/layout.js';
import { rollOffers } from './offers.js';

const HOST_KIND = 'host';
const SINGLE_HOST = 1;

function hostCount(roomClass, { dojo }) {
  if (roomClass !== ROOM_CLASSES.dojo) return SINGLE_HOST;
  return dojo.rounds.reduce((total, size) => total + size, 0);
}

export function hostIdsOf({ seed, floor, cell, roomClass }, rules) {
  const ids = rules.hosts[roomClass];
  if (!ids) return [];
  if (roomClass === ROOM_CLASSES.champion) return ids;
  return rollOffers({ seed, floor, cell, kind: HOST_KIND, ids }, hostCount(roomClass, rules));
}
