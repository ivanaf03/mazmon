import { statsAt } from '../../core/combat/stats.js';
import { createHeldLookup, heldIdsOf } from '../../core/run/heldItems.js';
import { experienceRatio } from '../../core/run/experience.js';
import { usableStoneFor } from '../../core/run/evolve.js';
import { isMemberDefeated } from '../../core/run/team.js';

function memberView(member, { bag, cap, pokedex, balance }) {
  const isMaxLevel = member.level >= cap;
  const { boostedPokemonOf, effectsOf } = createHeldLookup(pokedex, balance.formulas);
  const pokemon = boostedPokemonOf(member);
  return {
    pokemonId: member.pokemonId,
    current: member.health.current,
    max: member.health.max,
    defeated: isMemberDefeated(member),
    level: member.level,
    isMaxLevel,
    experience: isMaxLevel ? 1 : experienceRatio(member, balance.experience),
    stats: statsAt(pokemon, member.level, balance.formulas),
    ratings: pokemon.stats,
    heldIds: heldIdsOf(member),
    heldItem: member.heldItem,
    heldBerry: member.heldBerry,
    stoneType: usableStoneFor(member, pokemon, { bag, effects: effectsOf(member) }),
  };
}

export function teamView(team, context) {
  return {
    leader: team.leader,
    switchReadyAt: team.switchReadyAt,
    switchCooldownMs: context.balance.team.switchCooldownMs,
    members: team.members.map((member) => memberView(member, context)),
  };
}
