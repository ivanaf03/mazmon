import { chienPao } from './chienPao.js';
import { ironCrown } from './ironCrown.js';
import { simisear } from './simisear.js';
import { throh } from './throh.js';

const REPAINTS = { 514: simisear, 538: throh, 1002: chienPao, 1023: ironCrown };

export function repaintFor(pokemonId) {
  return REPAINTS[pokemonId] ?? null;
}
