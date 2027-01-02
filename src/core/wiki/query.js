export const SORT_KEYS = ['number', 'name', 'attack', 'health', 'defense', 'speed'];

export const DEFAULT_FILTERS = Object.freeze({
  type: null,
  rarity: null,
  search: '',
  sort: 'number',
});

const NAME_LOCALE = 'es';
const COMBINING_MARKS = /\p{M}/gu;

export function normalizeName(name) {
  return name.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase().trim();
}

function byNumber(first, second) {
  return first.id - second.id;
}

function byName(first, second) {
  return first.name.localeCompare(second.name, NAME_LOCALE) || byNumber(first, second);
}

function byStatDescending(stat) {
  return (first, second) => second.stats[stat] - first.stats[stat] || byNumber(first, second);
}

const COMPARATORS = {
  number: byNumber,
  name: byName,
  attack: byStatDescending('attack'),
  health: byStatDescending('health'),
  defense: byStatDescending('defense'),
  speed: byStatDescending('speed'),
};

function matchesFilters(pokemon, filters, isKnown) {
  if (filters.rarity && pokemon.rarity !== filters.rarity) return false;
  if (filters.type && !(isKnown(pokemon) && pokemon.types.includes(filters.type))) return false;
  if (filters.search === '') return true;
  return isKnown(pokemon) && normalizeName(pokemon.name).includes(filters.search);
}

export function queryWiki(pokemonList, filters, isKnown) {
  const normalized = { ...filters, search: normalizeName(filters.search) };
  const matching = pokemonList.filter((pokemon) => matchesFilters(pokemon, normalized, isKnown));
  if (filters.sort === 'number') return matching.toSorted(byNumber);
  const known = matching.filter(isKnown).toSorted(COMPARATORS[filters.sort]);
  const hidden = matching.filter((pokemon) => !isKnown(pokemon)).toSorted(byNumber);
  return [...known, ...hidden];
}
