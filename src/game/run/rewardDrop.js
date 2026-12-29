import { REWARD_KINDS } from '../../core/dungeon/rewards.js';
import { itemKeyFor } from '../assets/items.js';
import { stoneKeyFor } from '../assets/stones.js';
import { fillTemplate } from '../ui/format.js';
import { rarityColorOf } from '../ui/itemRarity.js';
import { FILLS } from '../ui/theme.js';
import { typeFillOf } from '../ui/typeChip.js';
import { createItemDrop } from './itemDrop.js';

const FIRST_ANGLES = {
  [REWARD_KINDS.stone]: 0,
  [REWARD_KINDS.revive]: Math.PI / 2,
  [REWARD_KINDS.item]: Math.PI,
};

export const DROP_KINDS = Object.keys(FIRST_ANGLES);

function stoneLook(type, { pokedex, text }) {
  const values = { stone: pokedex.stoneForType(type).name, type: pokedex.typeChart[type].name };
  return {
    textureKey: stoneKeyFor(type),
    color: typeFillOf(pokedex.typeChart, type),
    glow: null,
    notice: fillTemplate(text.run.stoneFound, values),
  };
}

function itemLook(id, { pokedex, text }) {
  const item = pokedex.getItem(id);
  const { name } = item;
  const glow = rarityColorOf(item);
  return {
    textureKey: itemKeyFor(id),
    color: glow ?? FILLS.accent,
    glow,
    notice: fillTemplate(text.run.itemFound, { name }),
  };
}

export function rewardLook(kind, id, context) {
  return kind === REWARD_KINDS.stone ? stoneLook(id, context) : itemLook(id, context);
}

export function createRewardDrop(scene, context, kind) {
  const { flow } = context;

  function pending() {
    const id = flow.pendingDrop(kind);
    return id === null ? null : rewardLook(kind, id, context);
  }

  return createItemDrop(scene, context, {
    firstAngle: FIRST_ANGLES[kind],
    pending,
    take: () => flow.takeDrop(kind),
  });
}
