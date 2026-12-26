import { statsAt } from '../../core/combat/stats.js';
import { countOf } from '../../core/run/bag.js';
import {
  EVOLUTION_BLOCKS,
  evolutionBlock,
  stoneTypesFor,
  targetsWith,
} from '../../core/run/evolve.js';
import { REVIVE_ID } from '../../core/run/revives.js';
import { isMemberDefeated } from '../../core/run/team.js';
import { itemKeyFor } from '../assets/items.js';
import { stoneKeyFor } from '../assets/stones.js';
import { fillTemplate, formatPercent } from '../ui/format.js';

const FULL_PERCENT = 100;

export function createBagModel({ access, pokedex, balance, text }) {
  const labels = text.bag;
  const typeName = (type) => pokedex.typeChart[type].name;

  function blockReason(block, pokemon) {
    if (block !== EVOLUTION_BLOCKS.stone) return labels.blocks[block];
    const types = stoneTypesFor(pokemon).map(typeName).join(labels.typeSeparator);
    return fillTemplate(labels.blocks.stone, { types });
  }

  function readyText(pokemon, stoneType) {
    const targets = targetsWith(pokemon, stoneType);
    if (targets.length > 1) return fillTemplate(labels.severalTargets, { count: targets.length });
    return fillTemplate(labels.singleTarget, { name: pokedex.getPokemon(targets[0]).name });
  }

  function evolutionUse(member, pokemon, stoneType) {
    const block = evolutionBlock(member, pokemon, stoneType);
    if (block !== null) return { blocked: blockReason(block, pokemon) };
    return { blocked: null, ready: readyText(pokemon, stoneType) };
  }

  function reviveUse(member) {
    if (!isMemberDefeated(member)) return { blocked: labels.blocks.standing };
    return { blocked: null, ready: labels.canRevive };
  }

  function memberRow(member, itemId) {
    const pokemon = pokedex.getPokemon(member.pokemonId);
    const { blocked, ready } =
      itemId === REVIVE_ID ? reviveUse(member) : evolutionUse(member, pokemon, itemId);
    const isReady = blocked === null && access.canUseItems();
    const row = { member, pokemon, isReady, stoneTypes: stoneTypesFor(pokemon) };
    return { ...row, status: blocked ?? (isReady ? ready : labels.blocks.combat) };
  }

  function stoneItem({ type, name }) {
    return {
      id: type,
      textureKey: stoneKeyFor(type),
      description: fillTemplate(labels.stone, { stone: name, type: typeName(type) }),
    };
  }

  function reviveItem() {
    const percent = formatPercent(balance.revives.healthRatio * FULL_PERCENT, text);
    return {
      id: REVIVE_ID,
      textureKey: itemKeyFor(REVIVE_ID),
      description: fillTemplate(labels.revive, {
        name: pokedex.getItem(REVIVE_ID).name,
        percent,
      }),
    };
  }

  return {
    items() {
      const bag = access.bag();
      return [...pokedex.allStones().map(stoneItem), reviveItem()]
        .filter(({ id }) => countOf(bag, id) > 0)
        .map((item) => ({
          ...item,
          caption: fillTemplate(labels.amount, { count: countOf(bag, item.id) }),
        }));
    },
    rows: (itemId) => access.team().members.map((member) => memberRow(member, itemId)),
    targetsOf: ({ pokemon }, stoneType) =>
      targetsWith(pokemon, stoneType).map((id) => pokedex.getPokemon(id)),
    statsOf: (pokemon, level) => statsAt(pokemon, level, balance.formulas),
  };
}
