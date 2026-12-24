export function createCollection(starterIds) {
  return { recruited: Object.fromEntries(starterIds.map((id) => [id, true])) };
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
