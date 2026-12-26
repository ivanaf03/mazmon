import { statsAt } from '../../core/combat/stats.js';
import { experienceRatio } from '../../core/run/experience.js';
import { usableStoneFor } from '../../core/run/evolve.js';
import { isMemberDefeated } from '../../core/run/team.js';

function memberView(member, { bag, cap, pokedex, balance }) {
  const isMaxLevel = member.level >= cap;
  const pokemon = pokedex.getPokemon(member.pokemonId);
  return {
    pokemonId: member.pokemonId,
    current: member.health.current,
    max: member.health.max,
    defeated: isMemberDefeated(member),
    level: member.level,
    isMaxLevel,
    experience: isMaxLevel ? 1 : experienceRatio(member, balance.experience),
    stats: statsAt(pokemon, member.level, balance.formulas),
    heldItem: member.heldItem,
    stoneType: usableStoneFor(member, pokemon, bag),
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
