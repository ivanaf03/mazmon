import { createPlayerStats, recordRun } from '../stats/playerStats.js';

export function createCollection(starterIds, { stats, wallet, capsule }) {
  return {
    recruited: Object.fromEntries(starterIds.map((id) => [id, true])),
    stats: stats ?? createPlayerStats(),
    wallet,
    capsule,
  };
}

export function recordFinishedRun(collection, summary) {
  return { ...collection, stats: recordRun(collection.stats, summary) };
}

export function has(collection, pokemonId) {
  return collection.recruited[pokemonId] === true;
}

export function add(collection, pokemonId) {
  if (has(collection, pokemonId)) return collection;
  return { ...collection, recruited: { ...collection.recruited, [pokemonId]: true } };
}

export function count(collection) {
  return Object.keys(collection.recruited).length;
}

export function recruitedIds(collection) {
  return Object.keys(collection.recruited).map(Number);
}
