import { statsAt } from '../../core/combat/stats.js';
import { stoneTypesIn, stonesOf } from '../../core/run/bag.js';
import {
  EVOLUTION_BLOCKS,
  evolutionBlock,
  stoneTypesFor,
  targetsWith,
} from '../../core/run/evolve.js';
import { fillTemplate } from '../ui/format.js';

export function createBagModel({ access, pokedex, balance, text }) {
  const typeName = (type) => pokedex.typeChart[type].name;

  function blockReason(block, pokemon) {
    if (block !== EVOLUTION_BLOCKS.stone) return text.blocks[block];
    const types = stoneTypesFor(pokemon).map(typeName).join(text.typeSeparator);
    return fillTemplate(text.blocks.stone, { types });
  }

  function readyText(pokemon, stoneType) {
    const targets = targetsWith(pokemon, stoneType);
    if (targets.length > 1) return fillTemplate(text.severalTargets, { count: targets.length });
    return fillTemplate(text.singleTarget, { name: pokedex.getPokemon(targets[0]).name });
  }

  function memberRow(member, stoneType) {
    const pokemon = pokedex.getPokemon(member.pokemonId);
    const block = evolutionBlock(member, pokemon, stoneType);
    const isReady = block === null && access.canEvolveNow();
    const row = { member, pokemon, isReady, stoneTypes: stoneTypesFor(pokemon) };
    if (block !== null) return { ...row, status: blockReason(block, pokemon) };
    const status = isReady ? readyText(pokemon, stoneType) : text.blocks.combat;
    return { ...row, status };
  }

  return {
    stones() {
      const bag = access.bag();
      return pokedex
        .allStones()
        .filter(({ type }) => stoneTypesIn(bag).includes(type))
        .map(({ type, name }) => ({
          type,
          name,
          caption: fillTemplate(text.amount, { count: stonesOf(bag, type) }),
        }));
    },
    rows: (stoneType) => access.team().members.map((member) => memberRow(member, stoneType)),
    targetsOf: ({ pokemon }, stoneType) =>
      targetsWith(pokemon, stoneType).map((id) => pokedex.getPokemon(id)),
    statsOf: (pokemon, level) => statsAt(pokemon, level, balance.formulas),
  };
}
