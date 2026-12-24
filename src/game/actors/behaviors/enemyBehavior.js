import { chase } from './chase.js';
import { keepDistance } from './keepDistance.js';

export function enemyBehavior(target, slots, config) {
  const { meleeRange, preferredRangeRatio, distanceTolerance, hurtRadius, navigator } = config;
  const plan = {
    reaches: slots.map((slot) => slot.attack.range + hurtRadius),
    rules: slots.map((slot) => slot.attack.obstacles),
    navigator,
  };
  const primaryRange = slots[0].attack.range;
  if (primaryRange <= meleeRange) return chase(target, plan);
  return keepDistance(target, plan, {
    preferred: primaryRange * preferredRangeRatio,
    tolerance: distanceTolerance,
  });
}
