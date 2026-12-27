import { BEASTS } from './beasts.js';
import { BIRDS } from './birds.js';
import { ODDITIES } from './oddities.js';
import { PRIMATES } from './primates.js';
import { SHELLED } from './shelled.js';

const BUILDERS = { ...BEASTS, ...BIRDS, ...ODDITIES, ...PRIMATES, ...SHELLED };

export function modelFor(pokemonId) {
  return BUILDERS[pokemonId]?.() ?? null;
}
