import { chase } from './chase.js';
import { keepDistance } from './keepDistance.js';

export function enemyBehavior(target, slots, config) {
  const { meleeRange, preferredRangeRatio, distanceTolerance, hurtRadius } = config;
  const reaches = slots.map((slot) => slot.attack.range + hurtRadius);
  const primaryRange = slots[0].attack.range;
  if (primaryRange <= meleeRange) return chase(target, reaches);
  return keepDistance(target, reaches, {
    preferred: primaryRange * preferredRangeRatio,
    tolerance: distanceTolerance,
  });
}
