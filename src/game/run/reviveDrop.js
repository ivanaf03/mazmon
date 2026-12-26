import { REVIVE_ID } from '../../core/run/revives.js';
import { itemKeyFor } from '../assets/items.js';
import { fillTemplate } from '../ui/format.js';
import { FILLS } from '../ui/theme.js';
import { createItemDrop } from './itemDrop.js';

const OPPOSITE_TO_STONES = Math.PI;

export function createReviveDrop(scene, context) {
  const { flow, pokedex, text } = context;

  function pending() {
    if (!flow.hasPendingRevive()) return null;
    const { name } = pokedex.getItem(REVIVE_ID);
    return {
      textureKey: itemKeyFor(REVIVE_ID),
      color: FILLS.accent,
      notice: fillTemplate(text.run.itemFound, { name }),
    };
  }

  return createItemDrop(scene, context, {
    firstAngle: OPPOSITE_TO_STONES,
    pending,
    take: flow.takeRevive,
  });
}
