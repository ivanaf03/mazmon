import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { healthPortion } from '../../core/combat/held/holders.js';
import { itemKeyFor } from '../assets/items.js';
import { DEPTHS } from '../ui/theme.js';

const ORBIT_ID = 'orbit';
const FEATHER_ITEM_ID = 'silver-wing';
const FULL_TURN = Math.PI * 2;
const QUARTER_TURN = Math.PI / 2;

function orbitingHolders(fighters) {
  return fighters.living().filter((fighter) => fighter.held?.has(ORBIT_ID));
}

export function createOrbits(scene, { fighters, attacks, now, hurt, scale }) {
  const rings = new Map();

  function ringOf(holder) {
    if (!rings.has(holder.id)) rings.set(holder.id, { feathers: [], restingUntil: new Map() });
    return rings.get(holder.id);
  }

  function fitFeathers(ring, count) {
    while (ring.feathers.length < count)
      ring.feathers.push(
        scene.add
          .image(0, 0, itemKeyFor(FEATHER_ITEM_ID))
          .setScale(scale)
          .setDepth(DEPTHS.projectiles),
      );
    ring.feathers.splice(count).forEach((feather) => feather.destroy());
  }

  function strikeNear(holder, point, { effect, ring }) {
    attacks.erase(holder, point, effect.size);
    const time = now();
    for (const foe of fighters.foesOf(holder)) {
      if (distanceBetween(point, foe.actor) > effect.size) continue;
      if (time < (ring.restingUntil.get(foe.id) ?? 0)) continue;
      ring.restingUntil.set(foe.id, time + effect.restMs);
      hurt(holder, foe, healthPortion(effect, holder));
    }
  }

  function spin(holder) {
    const effect = holder.held.find(ORBIT_ID);
    const ring = ringOf(holder);
    fitFeathers(ring, effect.count);
    const turn = ((now() % effect.periodMs) / effect.periodMs) * FULL_TURN;
    ring.feathers.forEach((feather, index) => {
      const angle = turn + (FULL_TURN * index) / effect.count;
      const point = pointAt(holder.actor, angle, effect.radius);
      feather.setPosition(point.x, point.y).setRotation(angle + QUARTER_TURN);
      feather.setVisible(holder.actor.visible);
      strikeNear(holder, point, { effect, ring });
    });
  }

  function dropGone(holders) {
    const kept = new Set(holders.map(({ id }) => id));
    for (const [id, ring] of rings) {
      if (kept.has(id)) continue;
      ring.feathers.forEach((feather) => feather.destroy());
      rings.delete(id);
    }
  }

  return {
    update() {
      const holders = orbitingHolders(fighters);
      dropGone(holders);
      holders.forEach(spin);
    },
  };
}
