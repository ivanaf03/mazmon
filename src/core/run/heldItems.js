import { benchShareOf, boostedRatings, healingMultiplier } from '../combat/held/heldEffects.js';
import { effectsForHolder } from '../combat/held/kinship.js';
import { resizeHealth } from '../combat/health.js';
import { maxHealthAt } from '../combat/stats.js';
import { createRandom } from '../random/rng.js';
import { pickByRarity } from './itemRarity.js';
import { replace } from './team.js';

export const HELD_SLOTS = Object.freeze({ item: 'heldItem', berry: 'heldBerry' });

export function rollHeldItem({ seed, floor, cell, items }, weights) {
  return pickByRarity(items, weights, createRandom(seed).channel(`item/${floor}/${cell}`)).id;
}

export function heldIdsOf(member) {
  return Object.values(HELD_SLOTS)
    .map((slot) => member[slot])
    .filter((id) => id !== null);
}

export function holdItem(team, index, { slot, itemId, maxHealthOf }) {
  const member = team.members[index];
  if (!member) return team;
  const holder = { ...member, [slot]: itemId };
  const health = resizeHealth(member.health, maxHealthOf(holder));
  return replace(team, index, { ...holder, health });
}

export function createHeldLookup({ getItem, getPokemon }, formulas) {
  const effectsOf = (member) =>
    effectsForHolder(
      heldIdsOf(member).flatMap((id) => getItem(id).effects),
      getPokemon(member.pokemonId).types,
    );

  function boostedPokemonOf(member) {
    const pokemon = getPokemon(member.pokemonId);
    return { ...pokemon, stats: boostedRatings(pokemon.stats, effectsOf(member), formulas) };
  }

  return {
    effectsOf,
    boostedPokemonOf,
    healingOf: (member) => healingMultiplier(effectsOf(member)),
    maxHealthOf: (member) =>
      maxHealthAt(boostedPokemonOf(member).stats.health, member.level, formulas),
  };
}

export function bestBenchShare(members, effectsOf) {
  return Math.max(0, ...members.map((member) => benchShareOf(effectsOf(member))));
}
