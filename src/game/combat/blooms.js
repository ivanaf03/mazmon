import { distanceBetween } from '../../core/combat/geometry.js';
import { itemKeyFor } from '../assets/items.js';
import { DURATIONS } from '../ui/theme.js';

const FLOWER_ITEM_ID = 'gracidea';
const APPEAR_EASE = 'Back.easeOut';

export function createBlooms(scene, { fighters, now, apply, rules }) {
  let flowers = [];

  function wither(flower) {
    scene.tweens.add({
      targets: flower.sprite,
      alpha: 0,
      duration: DURATIONS.fast,
      onComplete: () => flower.sprite.destroy(),
    });
  }

  function plant({ x, y }) {
    const sprite = scene.add.image(x, y, itemKeyFor(FLOWER_ITEM_ID)).setDepth(y).setScale(0);
    scene.tweens.add({
      targets: sprite,
      scale: rules.scale,
      duration: DURATIONS.medium,
      ease: APPEAR_EASE,
    });
    return sprite;
  }

  function pickerOf({ sprite, team, radius }) {
    return (
      fighters.team(team).find(({ actor }) => distanceBetween(sprite, actor) <= radius) ?? null
    );
  }

  function pick(flower, picker) {
    apply({ kind: 'heal', targetId: picker.id, amount: flower.amount });
    if (flower.boost) apply({ kind: 'applyStatus', targetId: picker.id, effect: flower.boost });
    wither(flower);
  }

  function keeps(flower) {
    if (now() >= flower.expiresAt) {
      wither(flower);
      return false;
    }
    const picker = pickerOf(flower);
    if (!picker) return true;
    pick(flower, picker);
    return false;
  }

  return {
    bloom({ centerId, team, flower, boost }) {
      const { actor } = fighters.get(centerId);
      if (flowers.length >= rules.maxActive) wither(flowers.shift());
      const sprite = plant(actor);
      flowers.push({ ...flower, sprite, team, boost, expiresAt: now() + flower.lifeMs });
    },
    update() {
      flowers = flowers.filter(keeps);
    },
  };
}
