import { hasEffect } from '../combat/held/heldEffects.js';
import { resizeHealth } from '../combat/health.js';
import { countOf } from './bag.js';
import { isMemberDefeated, replace } from './team.js';

export const EVOLUTION_BLOCKS = Object.freeze({
  final: 'final',
  defeated: 'defeated',
  stone: 'stone',
  held: 'held',
});

export function stoneTypesFor(pokemon) {
  return [...new Set(pokemon.evolutions.flatMap(({ types }) => types))];
}

export function targetsWith(pokemon, stoneType) {
  return pokemon.evolutions.filter(({ types }) => types.includes(stoneType)).map(({ id }) => id);
}

export function evolutionBlock(member, pokemon, { stoneType, effects }) {
  if (pokemon.evolutions.length === 0) return EVOLUTION_BLOCKS.final;
  if (targetsWith(pokemon, stoneType).length === 0) return EVOLUTION_BLOCKS.stone;
  if (hasEffect(effects, 'preventEvolution')) return EVOLUTION_BLOCKS.held;
  return isMemberDefeated(member) ? EVOLUTION_BLOCKS.defeated : null;
}

export function usableStoneFor(member, pokemon, { bag, effects }) {
  const usable = stoneTypesFor(pokemon).find(
    (stoneType) =>
      countOf(bag, stoneType) > 0 &&
      evolutionBlock(member, pokemon, { stoneType, effects }) === null,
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
