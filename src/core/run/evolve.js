import { resizeHealth } from '../combat/health.js';
import { stonesOf } from './bag.js';
import { isMemberDefeated, replace } from './team.js';

export const EVOLUTION_BLOCKS = Object.freeze({
  final: 'final',
  defeated: 'defeated',
  stone: 'stone',
});

export function stoneTypesFor(pokemon) {
  return [...new Set(pokemon.evolutions.flatMap(({ types }) => types))];
}

export function targetsWith(pokemon, stoneType) {
  return pokemon.evolutions.filter(({ types }) => types.includes(stoneType)).map(({ id }) => id);
}

export function evolutionBlock(member, pokemon, stoneType) {
  if (pokemon.evolutions.length === 0) return EVOLUTION_BLOCKS.final;
  if (targetsWith(pokemon, stoneType).length === 0) return EVOLUTION_BLOCKS.stone;
  return isMemberDefeated(member) ? EVOLUTION_BLOCKS.defeated : null;
}

export function usableStoneFor(member, pokemon, bag) {
  const usable = stoneTypesFor(pokemon).find(
    (type) => stonesOf(bag, type) > 0 && evolutionBlock(member, pokemon, type) === null,
  );
  return usable ?? null;
}

export function evolveMember(team, index, { targetId, maxHealth }) {
  const member = team.members[index];
  return replace(team, index, {
    ...member,
    pokemonId: targetId,
    health: resizeHealth(member.health, maxHealth),
    cooldowns: [],
  });
}
