import { stoneKeyFor } from '../assets/stones.js';
import { fillTemplate } from '../ui/format.js';
import { typeFillOf } from '../ui/typeChip.js';
import { createItemDrop } from './itemDrop.js';

const FIRST_ANGLE = 0;

export function createStoneDrop(scene, context) {
  const { flow, pokedex, text } = context;

  function pending() {
    const type = flow.pendingStone();
    if (type === null) return null;
    const values = {
      stone: pokedex.stoneForType(type).name,
      type: pokedex.typeChart[type].name,
    };
    return {
      textureKey: stoneKeyFor(type),
      color: typeFillOf(pokedex.typeChart, type),
      notice: fillTemplate(text.run.stoneFound, values),
    };
  }

  return createItemDrop(scene, context, {
    firstAngle: FIRST_ANGLE,
    pending,
    take: flow.takeStone,
  });
}
