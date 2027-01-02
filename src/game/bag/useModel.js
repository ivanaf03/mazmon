import { countOf } from '../../core/run/bag.js';
import {
  EVOLUTION_BLOCKS,
  evolutionBlock,
  stoneTypesFor,
  targetsWith,
} from '../../core/run/evolve.js';
import { createHeldLookup } from '../../core/run/heldItems.js';
import { REVIVE_ID } from '../../core/run/revives.js';
import { isMemberDefeated } from '../../core/run/team.js';
import { itemKeyFor } from '../assets/items.js';
import { stoneKeyFor } from '../assets/stones.js';
import { fillTemplate, formatPercent } from '../ui/format.js';

const FULL_PERCENT = 100;

export function createUseModel({ access, pokedex, balance, text }) {
  const labels = text.bag;
  const held = createHeldLookup(pokedex, balance.formulas);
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
    const block = evolutionBlock(member, pokemon, { stoneType, effects: held.effectsOf(member) });
    if (block !== null) return { blocked: blockReason(block, pokemon) };
    return { blocked: null, ready: readyText(pokemon, stoneType) };
  }

  function reviveUse(member) {
    if (!isMemberDefeated(member)) return { blocked: labels.blocks.standing };
    return { blocked: null, ready: labels.canRevive };
  }

  function stoneItem({ type, name }) {
    const effect = fillTemplate(labels.stoneEffect, { type: typeName(type) });
    return {
      id: type,
      textureKey: stoneKeyFor(type),
      description: fillTemplate(labels.item, { name, effect }),
    };
  }

  function owned(items) {
    const bag = access.bag();
    return items
      .map((item) => ({ ...item, count: countOf(bag, item.id) }))
      .filter(({ count }) => count > 0);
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
    slot: null,
    idleStatus: () => '',
    sections: () => [
      {
        title: labels.sections.stones,
        color: null,
        items: owned(pokedex.allStones().map(stoneItem)),
      },
      { title: labels.sections.revive, color: null, items: owned([reviveItem()]) },
    ],
    useOf: (member, pokemon, itemId) =>
      itemId === REVIVE_ID ? reviveUse(member) : evolutionUse(member, pokemon, itemId),
    iconsOf: (member, pokemon) => stoneTypesFor(pokemon).map(stoneKeyFor),
  };
}
